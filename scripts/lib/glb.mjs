// Minimal GLB reader/writer (JSON chunk + optional BIN chunk). No dependencies.
import fs from 'node:fs';

export function readGlb(file) {
  const buf = fs.readFileSync(file);
  if (buf.length < 20 || buf.toString('ascii', 0, 4) !== 'glTF') throw new Error('not a GLB file: ' + file);
  const jsonLen = buf.readUInt32LE(12);
  if (buf.toString('ascii', 16, 20) !== 'JSON') throw new Error('first GLB chunk is not JSON');
  const json = JSON.parse(buf.toString('utf8', 20, 20 + jsonLen));
  let bin = null;
  const binStart = 20 + jsonLen;
  if (binStart + 8 <= buf.length && buf.toString('ascii', binStart + 4, binStart + 8) === 'BIN\0') {
    bin = buf.subarray(binStart + 8, binStart + 8 + buf.readUInt32LE(binStart));
  }
  return { json, bin };
}

export function writeGlb(file, json, bin) {
  let js = Buffer.from(JSON.stringify(json), 'utf8');
  js = Buffer.concat([js, Buffer.alloc((4 - (js.length % 4)) % 4, 0x20)]);
  const binPad = bin ? Buffer.concat([bin, Buffer.alloc((4 - (bin.length % 4)) % 4, 0)]) : null;
  const total = 12 + 8 + js.length + (binPad ? 8 + binPad.length : 0);
  const out = Buffer.alloc(total);
  out.write('glTF', 0, 'ascii'); out.writeUInt32LE(2, 4); out.writeUInt32LE(total, 8);
  out.writeUInt32LE(js.length, 12); out.write('JSON', 16, 'ascii'); js.copy(out, 20);
  if (binPad) { const o = 20 + js.length; out.writeUInt32LE(binPad.length, o); out.write('BIN\0', o + 4, 'binary'); binPad.copy(out, o + 8); }
  fs.writeFileSync(file, out);
}

/** Node names that carry a mesh, plus the glTF "extras" of each. */
export function meshNodes(json) {
  const out = [];
  for (const n of json.nodes ?? []) if (n.name && n.mesh !== undefined) out.push({ name: n.name, extras: n.extras ?? {} });
  return out;
}

/** What three.js calls the node after loading (spaces become underscores, [ ] . : / are removed). */
export const sanitizeNodeName = (name) => name.replace(/\s/g, '_').replace(/[\[\].:/]/g, '');

/** Reads only the JSON chunk of a GLB (fast, even for files of 100 MB). */
export function readGlbJson(file) {
  const fd = fs.openSync(file, 'r');
  try {
    const head = Buffer.alloc(20);
    fs.readSync(fd, head, 0, 20, 0);
    if (head.toString('ascii', 0, 4) !== 'glTF') throw new Error('not a GLB file: ' + file);
    const len = head.readUInt32LE(12);
    const buf = Buffer.alloc(len);
    fs.readSync(fd, buf, 0, len, 20);
    return JSON.parse(buf.toString('utf8'));
  } finally { fs.closeSync(fd); }
}
