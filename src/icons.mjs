// Renders the favicon SVG to the PNG sizes browsers and phones ask for.
import sharp from 'sharp';
import { writeFile } from 'node:fs/promises';
const png = n => sharp('favicons/favicon.svg', { density: 72 * n / 64 }).resize(n).png().toBuffer();
await writeFile('favicons/apple-touch-icon.png', await png(180));
for (const n of [192, 512]) await writeFile(`favicons/icon-${n}.png`, await png(n));
const p = await png(32), h = Buffer.alloc(22); // .ico container around one 32px PNG
h.writeUInt16LE(1, 2); h.writeUInt16LE(1, 4); h[6] = 32; h[7] = 32; h.writeUInt16LE(1, 10); h.writeUInt16LE(32, 12); h.writeUInt32LE(p.length, 14); h.writeUInt32LE(22, 18);
await writeFile('favicons/favicon.ico', Buffer.concat([h, p]));
