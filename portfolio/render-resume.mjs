// Draws the résumé PDF as a sharp SVG page and lays its real text and links over it.
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const src = join(dirname(fileURLToPath(import.meta.url)), 'src');
const assets = join(src, 'shared/assets');
const pdfs = readdirSync(assets).filter(name => /^resume-.+\.pdf$/.test(name));
assert.equal(pdfs.length, 1, 'Keep one résumé PDF in shared/assets');
const pdf = join(assets, pdfs[0]);
const run = (tool, args) => execFileSync(tool, args, {encoding:'utf8', maxBuffer:32 * 1024 * 1024});

assert.match(run('pdfinfo', [pdf]), /^Pages:\s+1$/m, 'The viewer shows a single page');
run('pdftocairo', ['-svg', pdf, join(src, 'features/resume/assets/page.svg')]);
// Three decimals are finer than any screen can show, even at the closest zoom.
const sheet = join(src, 'features/resume/assets/page.svg');
writeFileSync(sheet, readFileSync(sheet, 'utf8').replace(/\d+\.\d{4,}/g, value => String(+Number(value).toFixed(3))));

const box = /xMin="([\d.]+)" yMin="([\d.]+)" xMax="([\d.]+)" yMax="([\d.]+)"/;
const markup = run('pdftotext', ['-bbox-layout', pdf, '-']);
const [, width, height] = markup.match(/<page width="([\d.]+)" height="([\d.]+)"/).map(Number);
const numbers = tag => tag.match(box).slice(1).map(Number);
const round = value => +value.toFixed(2);
// Ascent and descent of the résumé's Times face, as shares of its line box.
const LINE_BOX = 1.107, DESCENT = .216;

const lines = [...markup.matchAll(/<line [^>]+>[^]*?<\/line>/g)].map(([line]) => {
  const words = [...line.matchAll(/<word [^>]+>([^<]*)<\/word>/g)].map(([tag, text]) => ({text, area:numbers(tag)}));
  return {area:numbers(line), words};
}).sort((a,b) => Math.abs(a.area[1] - b.area[1]) > 3 ? a.area[1] - b.area[1] : a.area[0] - b.area[0]);

const texts = [], links = [];
for (const {area:[x,top,right,bottom], words} of lines) {
  const size = (bottom - top) / LINE_BOX;
  texts.push(`<text x="${round(x)}" y="${round(bottom - size * DESCENT)}" font-size="${round(size)}" textLength="${round(right - x)}" lengthAdjust="spacingAndGlyphs">${words.map(word => word.text).join(' ')}</text>`);
  for (const {text, area:[left,up,end,down]} of words) {
    const href = /^github\.com\/[\w./?=-]+$/.test(text) ? 'https://' + text : /^[\w.]+@[\w.]+$/.test(text) ? 'mailto:' + text : '';
    if (!href) continue;
    // Project links carry a mark on each side, so the target covers both.
    const side = /^github\.com\/[^/]+\/./.test(text) ? 14 : 2;
    const target = href.startsWith('https') ? ' target="_blank" rel="noopener noreferrer"' : '';
    links.push(`<a href="${href}"${target} aria-label="${text}"><rect x="${round(left - side)}" y="${round(up - 2)}" width="${round(end - left + side * 2)}" height="${round(down - up + 4)}"/></a>`);
  }
}
writeFileSync(join(src, 'features/resume/page.html'),
  `<svg class="words" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">\n${[...texts, ...links].join('\n')}\n</svg>\n`);
console.log(texts.length, 'lines,', links.length, 'links');
