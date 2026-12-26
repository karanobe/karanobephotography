// Downloads each stock photo once (into .cache), then writes AVIF and WebP sizes to assets/photos.
// Also writes src/photos.json with real dimensions and an average colour for placeholders.
import { existsSync } from 'node:fs';
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import sharp from 'sharp';
import { photos } from './data.mjs';

const cache = '.cache/originals', out = 'assets/photos';
const wide = [640, 1100, 1700, 2300], tall = [480, 860, 1300];
await mkdir(cache, { recursive: true });
await mkdir(out, { recursive: true });

async function source(id) {
  if (id === 'karan') return 'src/karan-seville.webp';
  const file = `${cache}/${id}.jpg`;
  if (!existsSync(file)) {
    const r = await fetch(`https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=2400`);
    if (!r.ok) throw new Error(`${id}: ${r.status}`);
    await writeFile(file, Buffer.from(await r.arrayBuffer()));
  }
  return file;
}

const info = {};
async function process(id) {
  const src = await source(id);
  const { width, height } = await sharp(src).metadata();
  const { channels } = await sharp(src).resize(40).removeAlpha().toColourspace('srgb').stats();
  const color = '#' + channels.slice(0, 3).map(c => Math.round(c.mean).toString(16).padStart(2, '0')).join('');
  const widths = (width > height ? wide : tall).filter(w => w <= width);
  info[id] = { w: width, h: height, color, widths };
  for (const w of widths) {
    const file = `${out}/${id}-${w}.avif`;
    if (!existsSync(file)) await sharp(src).resize(w).avif({ quality: 52, effort: 4 }).toFile(file);
  }
  const jpg = `${out}/${id}-${widths[1]}.webp`;
  if (!existsSync(jpg)) await sharp(src).resize(widths[1]).webp({ quality: 74 }).toFile(jpg);
}

const queue = ['karan', ...Object.keys(photos)];
await Promise.all(Array.from({ length: 4 }, async () => { while (queue.length) await process(queue.shift()); }));
await writeFile('src/photos.json', JSON.stringify(info, null, 1));
console.log(`${Object.keys(info).length} photos ready`);
