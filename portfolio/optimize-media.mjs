// Prepare right-sized copies of the source media. Needs cwebp and ffmpeg on this machine.
// The builder never runs this. Rerun it after replacing any source listed below.
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const src = join(dirname(fileURLToPath(import.meta.url)), 'src');
const about = 'features/about/assets/', work = 'features/work/assets/',
  contact = 'features/contact/assets/', shared = 'shared/assets/';
const photo = ['-q', '82', '-m', '6', '-sharp_yuv'];
const cutout = ['-q', '86', '-alpha_q', '92', '-m', '6', '-sharp_yuv'];
const mark = ['-near_lossless', '60', '-m', '6'];

// Each row is a source, the variant name, its width and the encoder settings.
const stills = [
  [shared + 'shared-537d2da74f.png', 'display', 160, cutout],
  [about + 'lectern-cutout.webp', 'small', 600, cutout],
  [about + 'lotus-near.webp', 'small', 1200, cutout],
  [about + 'cyber.webp', 'small', 960, photo],
  [about + 'award.webp', 'small', 960, photo],
  [about + 'uplb.jpeg', 'small', 960, photo],
  [about + 'space.jpeg', 'small', 720, photo],
  [about + 'willow.webp', 'small', 960, cutout],
  [shared + 'pond.webp', 'mid', 1920, photo],
  [shared + 'pond.webp', 'small', 1280, photo],
  [shared + 'pond-tall.webp', 'mid', 960, photo],
  [shared + 'pond-tall.webp', 'small', 760, photo]
];
for (const name of ['WILD', 'TANIM', 'en', 'tl', 'frame0', 'frame1', 'frame4', 'kulambo', 'kulambo_peak', 'kulambo_after', 'kulambo_brief', 'kulambo_results'])
  stills.push([work + name + '.webp', 'small', 800, photo]);
const markup = readFileSync(join(src, 'features/about/about.html'), 'utf8');
for (const [, name] of markup.matchAll(/assets\/(about-[0-9a-f]{10})(?:-64\.webp|\.png)}}">/g))
  stills.push([about + name + '.png', 'display', 64, mark]);
stills.push([contact + 'contact-244b723669.png', 'display', 64, mark]);

const variants = {};
function record(source, name, file) {
  const sha = createHash('sha256').update(readFileSync(join(src, source))).digest('hex').slice(0, 10);
  variants[source] ??= {sha, files:{}};
  variants[source].files[name] = file;
  console.log(file, statSync(join(src, source)).size, '->', statSync(join(src, file)).size);
}
for (const [source, name, width, settings] of stills) {
  const file = source.replace(/\.\w+$/, `-${width}.webp`);
  execFileSync('cwebp', ['-quiet', ...settings, '-resize', String(width), '0', join(src, source), '-o', join(src, file)]);
  record(source, name, file);
}
// Phones and the Low tier get a smaller walkthrough. The originals keep their own frame timing.
for (const name of ['film0', 'film1', 'film3', 'film4']) {
  const film = work + name + '.mp4', compact = work + name + '-low.mp4';
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', join(src, film), '-c:a', 'aac', '-b:a', '64k', '-ac', '1', '-vf', "scale='min(800,iw)':-2", '-fpsmax', '24',
    '-c:v', 'libx264', '-profile:v', 'main', '-pix_fmt', 'yuv420p', '-preset', 'veryslow', '-crf', '27', '-movflags', '+faststart', join(src, compact)]);
  record(film, 'low', compact);
}
writeFileSync(join(src, 'variants.json'), JSON.stringify(variants, null, 2) + '\n');
