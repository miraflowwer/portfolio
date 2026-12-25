import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { basename, dirname, extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Script } from 'node:vm';
import assert from 'node:assert/strict';

const root = dirname(fileURLToPath(import.meta.url));
const limit = 25 * 1024 * 1024;
const types = { png:'image/png', webp:'image/webp', jpeg:'image/jpeg', svg:'image/svg+xml',
  woff2:'font/woff2', pdf:'application/pdf', mp4:'video/mp4' };
const hash = bytes => createHash('sha256').update(bytes).digest('hex').slice(0,10);

function read(file, encoding = 'utf8') {
  assert(/^(?:[\w-]+\/)*[\w-]+\.\w+$/.test(file), file);
  return readFileSync(join(root, 'src', file), encoding);
}

function inline(file) {
  const type = types[extname(file).slice(1)];
  assert(type, file);
  return 'data:' + type + ';base64,' + read(file, 'base64');
}

// Hosted files carry their content hash, so the browser can keep them for good.
const output = new Map();
function publish(name, bytes) {
  const url = 'media/' + basename(name, extname(name)).replace(/-[0-9a-f]{10}$/,'') + '-' + hash(bytes) + extname(name);
  output.set(url, bytes);
  return url;
}
const external = file => {
  assert(types[extname(file).slice(1)], file);
  return publish(file, read(file, null));
};

// Reserve space for project media by reading each picture's own header.
function dimensions(file) {
  const b = read(file, null);
  if (b.toString('latin1',1,4) === 'PNG') return [b.readUInt32BE(16), b.readUInt32BE(20)];
  if (b.toString('latin1',8,12) === 'WEBP') {
    const kind = b.toString('latin1',12,16);
    if (kind === 'VP8X') return [b.readUIntLE(24,3)+1, b.readUIntLE(27,3)+1];
    if (kind === 'VP8L') { const bits = b.readUInt32LE(21); return [(bits & 0x3fff)+1, (bits >>> 14 & 0x3fff)+1]; }
    return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
  }
  for (let i=2; b[i] === 0xff; i += 2 + b.readUInt16BE(i+2))
    if (b[i+1] >= 0xc0 && b[i+1] <= 0xc3) return [b.readUInt16BE(i+7), b.readUInt16BE(i+5)];
  assert.fail('Unknown picture format: ' + file);
}

const projects = JSON.parse(read('features/work/projects.json'));
const {experience, events} = JSON.parse(read('features/about/history.json'));
const records = [...experience, ...events];
const files = JSON.parse(read('media.json'));
const slugs = projects.map(p => p.slug);
assert.equal(new Set(slugs).size, projects.length);
for (const project of projects) {
  assert(/^[a-z0-9-]+$/.test(project.slug), project.slug);
  assert(Object.hasOwn(files, project.cover), project.cover);
  assert(/^film\d+$/.test(project.reel) && Object.hasOwn(files, project.reel), project.reel);
  for (const [, , key] of project.parts) assert(Object.hasOwn(files, key), key);
}
for (const [logo,,,,,visual,,index] of records) {
  assert(Object.hasOwn(files, logo), logo);
  if (visual) assert(Object.hasOwn(files, visual), visual);
  if (index !== undefined) assert(Number.isInteger(index) && projects[index], String(index));
}

const escape = text => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const links = projects.map((p,i) => `            <a class="project" href="#work/${p.slug}">
              <span class="ordinal" aria-hidden="true">${String(i+1).padStart(2,'0')}</span>
              <span class="project-title">${escape(p.title)}</span>
              <span class="project-win">${escape(p.listResult)}</span>
              <span class="project-info">${escape(p.role)}<span>${escape(p.tag)}</span></span><svg class="icon external" aria-hidden="true"><use href="#external"></use></svg>
            </a>`).join('\n');
const cases = slugs.map((slug,i) =>
  `    <article class="page case-study" id="case-${slug}" data-page="work" data-project="${i}" data-scene="${projects[i].scene}" aria-labelledby="case-title-${i}" tabindex="-1" hidden></article>`
).join('\n');

// A copy made from an older source would show the wrong picture on some screens.
const variants = JSON.parse(read('variants.json'));
for (const [source,{sha}] of Object.entries(variants))
  assert.equal(hash(read(source, null)), sha, source + ' changed. Run node portfolio/optimize-media.mjs');

const expand = text => text.replace(/{{include ([^}]+)}}\n/g, (_,file) => expand(read(file)));
// Comments and indentation stay in the source. Only whole-line comments go, so no string or address is ever touched.
const slim = {
  style:css => css.replace(/\/\*[^]*?\*\//g, '').replace(/\n\s*/g, '\n').replace(/\n+/g, '\n'),
  script:js => js.replace(/^[ \t]*\/\/.*\n/gm, '').replace(/^[ \t]+/gm, '').replace(/\n{2,}/g, '\n')
};
const template = expand(read('index.html'))
  .replace(/(<(style|script)(?: id="app")?>)([^]*?)(<\/\2>)/g, (_,open,tag,body,close) => open + slim[tag](body) + close);

function render(edition, address, data) {
  const other = edition === 'hosted' ? 'portable' : 'hosted';
  const html = template
    .replace(new RegExp(`[ \\t]*{{#${other}}}[^]*?{{/${other}}}\\n?`,'g'), '')
    .replace(new RegExp(`{{[#/]${edition}}}\\n?`,'g'), '')
    .replace(/{{asset ([^}]+)}}/g, (_,file) => address(file))
    .replace('{{links}}', () => links)
    .replace('{{cases}}', () => cases);
  assert(!html.replace('{{data}}','').replace('{{app}}','').includes('{{'));
  const lines = Object.entries({...data, projects, slugs, records, experienceCount:experience.length}).map(([name,value]) =>
    '    const ' + name + ' = ' + JSON.stringify(value).replaceAll('<','\\u003c') + ';'
  ).join('\n');
  const page = html.replace('{{data}}', () => lines);
  // The scripts share one browser scope, so check them together for repeated names.
  new Script([...page.matchAll(/<script(?: id="app")?>([^]*?)<\/script>/g)].map(match => match[1]).join('\n'));
  return page;
}

const urls = {}, embedded = {}, sizes = {}, small = {}, low = {};
for (const [key,file] of Object.entries(files)) {
  assert(/^\w+$/.test(key), key);
  urls[key] = external(file);
  embedded[key] = inline(file);
  if (extname(file) !== '.mp4') sizes[key] = dimensions(file);
  const extra = variants[file]?.files;
  if (extra?.small) small[key] = [external(extra.small), dimensions(extra.small)[0]];
  if (extra?.low) low[key] = external(extra.low);
}

// The portable file holds one copy of everything. Hosting can offer lighter copies and cache the script.
const hosted = render('hosted', external, {media:urls, mediaSizes:sizes, mediaSmall:small, mediaLow:low})
  .replace(/<script id="app">([^]*?)<\/script>/, (_,script) => `<script src="${publish('app.js', Buffer.from(script))}"></script>`)
  .replace('{{app}}', () => [...output.keys()].find(name => name.startsWith('media/app-')));
const portable = render('portable', inline, {media:embedded, mediaSizes:sizes, mediaSmall:{}, mediaLow:{}});
output.set('index.html', Buffer.from(hosted));
output.set('_headers', Buffer.from(`/*
  X-Content-Type-Options: nosniff

/
  Cache-Control: public, max-age=0, must-revalidate

/index.html
  Cache-Control: public, max-age=0, must-revalidate

/media/*
  Cache-Control: public, max-age=31536000, immutable
`));

const pages = join(root, 'pages');
for (const [name,bytes] of output) assert(bytes.length <= limit, name);
const stale = [];
if (existsSync(pages)) {
  for (const name of readdirSync(pages, {recursive:true})) {
    if (name === 'media' || output.has(name)) continue;
    // Finder leaves this behind when the folder is opened. It must not reach the upload.
    if (basename(name) === '.DS_Store') { stale.push(name); continue; }
    assert(/^media\/[\w-]+-[0-9a-f]{10}\.\w+$/.test(name), 'Unexpected Pages entry: ' + name);
    stale.push(name);
  }
}
mkdirSync(join(pages, 'media'), {recursive:true});
for (const [name,bytes] of output) writeFileSync(join(pages,name), bytes);
for (const name of stale) unlinkSync(join(pages,name));
if (process.argv.includes('--portable')) writeFileSync(join(root,'afterglow-rail-full.html'), portable);
console.log(output.size, 'Pages files,', output.get('index.html').length, 'bytes of HTML,', Buffer.byteLength(portable), 'portable');
