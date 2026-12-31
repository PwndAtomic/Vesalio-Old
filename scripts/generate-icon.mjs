// Render the Windows icon from the same artwork as the site favicon.
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const SIZES = [16, 24, 32, 48, 64, 128, 256];
const artwork = fs.readFileSync(new URL('../public/logo.svg', import.meta.url));
const pngs = await Promise.all(SIZES.map(async size => ({
  size,
  data: await sharp(artwork).resize(size, size).png().toBuffer(),
})));
const header = Buffer.alloc(6); header.writeUInt16LE(0, 0); header.writeUInt16LE(1, 2); header.writeUInt16LE(pngs.length, 4);
let offset = 6 + 16 * pngs.length;
const entries = pngs.map((p) => {
  const e = Buffer.alloc(16);
  e[0] = p.size >= 256 ? 0 : p.size; e[1] = p.size >= 256 ? 0 : p.size;
  e.writeUInt16LE(1, 4); e.writeUInt16LE(32, 6);
  e.writeUInt32LE(p.data.length, 8); e.writeUInt32LE(offset, 12);
  offset += p.data.length;
  return e;
});
const outDir = path.resolve('build');
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'icon.ico'), Buffer.concat([header, ...entries, ...pngs.map((p) => p.data)]));
fs.writeFileSync(path.join(outDir, 'icon-256.png'), pngs[pngs.length - 1].data);
console.log('Icon written: build/icon.ico with sizes ' + SIZES.join(', ') + ' px');
