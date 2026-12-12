// Generates favicon.ico, icon.png, apple-icon.png and manifest icons from the logo's "360" mark. Run: node scripts/make-icons.mjs
import sharp from 'sharp';
import { writeFileSync, mkdirSync } from 'node:fs';
const logo = sharp('public/media/logo.webp');
const mark = await logo.extract({ left: 30, top: 75, width: 948, height: 300 }).png().toBuffer(); // the 360 numerals
const tile = async (size, { pad = 0.07, radius = 0.22 } = {}) => {
  const inner = Math.round(size * (1 - pad * 2));
  const m = await sharp(mark).resize({ width: inner, height: inner, fit: 'inside' }).toBuffer();
  const bg = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><rect width="${size}" height="${size}" rx="${Math.round(size * radius)}" fill="#080808"/></svg>`);
  return sharp(bg).composite([{ input: m, gravity: 'centre' }]).png().toBuffer();
};
const full = async (size) => { // opaque square (apple-touch / maskable): system applies its own mask
  const inner = Math.round(size * 0.8);
  const m = await sharp(mark).resize({ width: inner, height: inner, fit: 'inside' }).toBuffer();
  return sharp({ create: { width: size, height: size, channels: 4, background: '#080808' } }).composite([{ input: m, gravity: 'centre' }]).png().toBuffer();
};
mkdirSync('public/icons', { recursive: true });
writeFileSync('src/app/icon.png', await tile(512));
writeFileSync('src/app/apple-icon.png', await full(180));
writeFileSync('public/icons/icon-192.png', await tile(192));
writeFileSync('public/icons/icon-512.png', await tile(512));
writeFileSync('public/icons/maskable-512.png', await full(512));
// ICO with 16/32/48 PNG frames
const sizes = [16, 32, 48], pngs = [];
for (const s of sizes) pngs.push(await tile(s, { pad: 0.08, radius: 0.2 }));
const head = Buffer.alloc(6); head.writeUInt16LE(1, 2); head.writeUInt16LE(sizes.length, 4);
let off = 6 + 16 * sizes.length; const dir = [];
pngs.forEach((p, i) => { const d = Buffer.alloc(16); d[0] = sizes[i]; d[1] = sizes[i]; d.writeUInt16LE(1, 4); d.writeUInt16LE(32, 6); d.writeUInt32LE(p.length, 8); d.writeUInt32LE(off, 12); off += p.length; dir.push(d); });
writeFileSync('src/app/favicon.ico', Buffer.concat([head, ...dir, ...pngs]));
console.log('icons written');
