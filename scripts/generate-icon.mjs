// Generates build/icon.ico (16-256 px, PNG-compressed entries) and build/icon-256.png.
// Design: a liquid-glass rounded tile with a realistic long-bone silhouette (epiphyses with condyles + shaft).
// Pure Node.js, no external dependencies.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const SIZES = [16, 24, 32, 48, 64, 128, 256];
const SS = 3; // supersampling per axis

// ---- minimal PNG encoder -------------------------------------------------
const crcTable = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function encodePng(w, h, rgba) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; ihdr[9] = 6; // 8-bit RGBA
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * 4 + 1)] = 0;
    rgba.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0)),
  ]);
}

// ---- signed distance helpers (unit square coordinates 0..1) --------------
const sdRoundBox = (x, y, cx, cy, hx, hy, r) => {
  const qx = Math.abs(x - cx) - hx + r, qy = Math.abs(y - cy) - hy + r;
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
};
const sdCircle = (x, y, cx, cy, r) => Math.hypot(x - cx, y - cy) - r;
function sdSegment(x, y, ax, ay, bx, by, r) {
  const pax = x - ax, pay = y - ay, bax = bx - ax, bay = by - ay;
  const h = Math.min(1, Math.max(0, (pax * bax + pay * bay) / (bax * bax + bay * bay)));
  return Math.hypot(pax - bax * h, pay - bay * h) - r;
}
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };

// Bone: diagonal shaft from lower-left to upper-right with two condyles at each end.
const A = [0.27, 0.73], B = [0.73, 0.27];
function sdBone(x, y) {
  let d = sdSegment(x, y, A[0], A[1], B[0], B[1], 0.055);
  const ux = (B[0] - A[0]), uy = (B[1] - A[1]); const L = Math.hypot(ux, uy);
  const tx = ux / L, ty = uy / L, nx = -ty, ny = tx;
  for (const [P, s] of [[A, -1], [B, 1]]) {
    const ex = P[0] + tx * 0.035 * s, ey = P[1] + ty * 0.035 * s;
    d = smin(d, sdCircle(x, y, ex + nx * 0.075, ey + ny * 0.075, 0.088), 0.05);
    d = smin(d, sdCircle(x, y, ex - nx * 0.075, ey - ny * 0.075, 0.088), 0.05);
  }
  return d;
}

const mix = (a, b, t) => a + (b - a) * t;
const clamp01 = (v) => Math.min(1, Math.max(0, v));

function shade(x, y) {
  // returns [r,g,b,a] in 0..1 (non-premultiplied) for one sample
  const dTile = sdRoundBox(x, y, 0.5, 0.5, 0.46, 0.46, 0.2);
  if (dTile > 0) return [0, 0, 0, 0];
  // glass tile: deep blue-teal gradient + soft inner glow + top specular
  const t = clamp01((x * 0.4 + y * 0.9));
  let r = mix(0.10, 0.04, t), g = mix(0.32, 0.12, t), b = mix(0.42, 0.24, t);
  const rim = clamp01(1 + dTile / 0.035); // bright thin rim near the edge
  r += 0.28 * rim * rim; g += 0.34 * rim * rim; b += 0.38 * rim * rim;
  const spec = clamp01(1 - Math.hypot((x - 0.38) / 0.55, (y - 0.10) / 0.22));
  r += 0.30 * spec; g += 0.32 * spec; b += 0.34 * spec;
  let a = 0.96;

  const dBone = sdBone(x, y);
  // drop shadow below the bone
  const dSh = sdBone(x - 0.012, y - 0.02);
  if (dSh < 0.03) { const s = clamp01(1 - (dSh + 0.0) / 0.03) * 0.35; r *= 1 - s; g *= 1 - s; b *= 1 - s; }
  if (dBone < 0) {
    // ivory with soft edge lighting from SDF depth
    const depth = clamp01(-dBone / 0.07);
    const lx = x - 0.4, ly = y - 0.3; const light = clamp01(0.75 - (lx * 0.6 + ly * 0.8) * 0.9);
    const base = [0.93, 0.89, 0.78];
    const edge = [0.66, 0.60, 0.48];
    const k = 0.45 + 0.55 * depth;
    r = mix(edge[0], base[0], k) * (0.82 + 0.28 * light);
    g = mix(edge[1], base[1], k) * (0.82 + 0.28 * light);
    b = mix(edge[2], base[2], k) * (0.82 + 0.28 * light);
    a = 1;
  }
  return [clamp01(r), clamp01(g), clamp01(b), a];
}

function render(size) {
  const out = Buffer.alloc(size * size * 4);
  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      let R = 0, G = 0, B = 0, Aa = 0;
      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          const s = shade((px + (sx + 0.5) / SS) / size, (py + (sy + 0.5) / SS) / size);
          R += s[0] * s[3]; G += s[1] * s[3]; B += s[2] * s[3]; Aa += s[3];
        }
      }
      const n = SS * SS, o = (py * size + px) * 4;
      const a = Aa / n;
      out[o] = a ? Math.round((R / Aa) * 255) : 0;
      out[o + 1] = a ? Math.round((G / Aa) * 255) : 0;
      out[o + 2] = a ? Math.round((B / Aa) * 255) : 0;
      out[o + 3] = Math.round(a * 255);
    }
  }
  return encodePng(size, size, out);
}

const pngs = SIZES.map((s) => ({ size: s, data: render(s) }));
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
