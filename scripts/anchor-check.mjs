// Anchor check: do the default landmark points (data/landmark-anchors.default.json) still lie on the models they were made for?
// A landmark is stored in the local space of its structure (the named node of the GLB) and drawn as a child of that node. When a file is rewritten so that the node's own scale or offset changes
// (quantisation merged into the node), the stored points land in the wrong place. This reads the header of every layer file, works out the box of each structure in the space of its node,
// and checks two things: how many stored points fall inside that box (with some margin), and where in the box they lie (a point made for this geometry spreads over the box; if the node space was changed, the box is much bigger and the points hug its middle).
// Reads only the GLB headers. Changes nothing. Use: node scripts/anchor-check.mjs [--models models/z-anatomy] [--data data]
import fs from 'node:fs';
import path from 'node:path';

const arg = (n, d) => { const i = process.argv.indexOf(n); return i >= 0 ? process.argv[i + 1] : d; };
const MODELS = arg('--models', 'models/z-anatomy'), DATA = arg('--data', 'data'), OUT = arg('--out', '.');
const sanitize = (s) => String(s ?? '').replace(/\s/g, '_').replace(/[\[\].:/]/g, '');
const FILE_OF_LAYER = { bodyregions: 'regions' };

function readHeader(file) {
  const fd = fs.openSync(file, 'r');
  try {
    const head = Buffer.alloc(20); fs.readSync(fd, head, 0, 20, 0);
    if (head.readUInt32LE(0) !== 0x46546c67) throw new Error('not a GLB file');
    const buf = Buffer.alloc(head.readUInt32LE(12)); fs.readSync(fd, buf, 0, buf.length, 20);
    return JSON.parse(buf.toString('utf8'));
  } finally { fs.closeSync(fd); }
}
const I = () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const mul = (a, b) => { const o = new Array(16).fill(0); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; };
function nodeMatrix(n) {
  if (n.matrix) return n.matrix;
  const [x, y, z, w] = n.rotation ?? [0, 0, 0, 1], [sx, sy, sz] = n.scale ?? [1, 1, 1], [tx, ty, tz] = n.translation ?? [0, 0, 0];
  return [(1 - 2 * (y * y + z * z)) * sx, 2 * (x * y + z * w) * sx, 2 * (x * z - y * w) * sx, 0, 2 * (x * y - z * w) * sy, (1 - 2 * (x * x + z * z)) * sy, 2 * (y * z + x * w) * sy, 0, 2 * (x * z + y * w) * sz, 2 * (y * z - x * w) * sz, (1 - 2 * (x * x + y * y)) * sz, 0, tx, ty, tz, 1];
}
const NORM = { 5120: 127, 5121: 255, 5122: 32767, 5123: 65535 };
function accessorBox(json, i) {
  const a = json.accessors?.[i];
  if (!a?.min || !a?.max) return null;
  const d = a.normalized ? NORM[a.componentType] ?? 1 : 1;
  const f = (v) => (a.normalized && (a.componentType === 5120 || a.componentType === 5122) ? Math.max(v / d, -1) : v / d);
  return { min: a.min.map(f), max: a.max.map(f) };
}
/** Box of a node in its own local space: its meshes and everything below it (through the matrices of the children). */
function localBox(json, idx) {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  const visit = (i, m, depth) => {
    const n = json.nodes[i];
    if (!n || depth > 30) return;
    if (n.mesh !== undefined) for (const p of json.meshes?.[n.mesh]?.primitives ?? []) {
      const b = p.attributes?.POSITION !== undefined ? accessorBox(json, p.attributes.POSITION) : null;
      if (!b) continue;
      for (let c = 0; c < 8; c++) {
        const v = [c & 1 ? b.max[0] : b.min[0], c & 2 ? b.max[1] : b.min[1], c & 4 ? b.max[2] : b.min[2]];
        for (let r = 0; r < 3; r++) { const w = m[r] * v[0] + m[4 + r] * v[1] + m[8 + r] * v[2] + m[12 + r]; lo[r] = Math.min(lo[r], w); hi[r] = Math.max(hi[r], w); }
      }
    }
    for (const c of n.children ?? []) visit(c, mul(m, nodeMatrix(json.nodes[c])), depth + 1);
  };
  visit(idx, I(), 0);
  return Number.isFinite(lo[0]) ? { min: lo, max: hi } : null;
}

const structs = new Map();
for (const f of fs.existsSync(DATA) ? fs.readdirSync(DATA).filter((x) => x.endsWith('.json')) : []) {
  let j; try { j = JSON.parse(fs.readFileSync(path.join(DATA, f), 'utf8')); } catch { continue; }
  if (!j || !Array.isArray(j.structures)) continue;
  for (const s of j.structures) if (s?.id && s.meshName) structs.set(s.id, { meshName: s.meshName, layer: s.layer || j.layer || f.replace(/\.json$/, '') });
}
const anchorFile = path.join(DATA, 'landmark-anchors.default.json');
const anchors = fs.existsSync(anchorFile) ? JSON.parse(fs.readFileSync(anchorFile, 'utf8')) : {};

const byLayer = new Map();
const cache = new Map();
const get = (layer) => {
  if (cache.has(layer)) return cache.get(layer);
  const file = path.join(MODELS, (FILE_OF_LAYER[layer] ?? layer) + '.glb');
  let r = null;
  if (fs.existsSync(file)) {
    try {
      const json = readHeader(file);
      const names = new Map();
      (json.nodes ?? []).forEach((n, i) => { for (const k of [n.name, sanitize(n.name)]) if (k && !names.has(k)) names.set(k, i); });
      r = { json, names, quant: (json.extensionsUsed ?? []).includes('KHR_mesh_quantization'), meshopt: (json.extensionsUsed ?? []).includes('EXT_meshopt_compression'), file };
    } catch (e) { r = { error: String(e) }; }
  }
  cache.set(layer, r);
  return r;
};
for (const [key, a] of Object.entries(anchors)) {
  const id = key.slice(key.lastIndexOf('@') + 1);
  const s = structs.get(id);
  const layer = s?.layer ?? id.split('.')[0];
  const L = byLayer.get(layer) ?? { tested: 0, inside: 0, noNode: 0, noBox: 0, bad: [], spread: [] };
  byLayer.set(layer, L);
  const m = get(layer);
  const idx = m?.names?.get(s?.meshName ?? '');
  if (!m || m.error || idx === undefined) { L.noNode++; continue; }
  const box = localBox(m.json, idx);
  if (!box) { L.noBox++; continue; }
  const ext = Math.max(...box.max.map((v, i) => v - box.min[i]));
  const pad = Math.max(0.005, 0.25 * ext);
  const p = a.local;
  const ok = p.every((v, i) => v >= box.min[i] - pad && v <= box.max[i] + pad);
  L.tested++;
  // how far from the middle of the box the point lies, 0 = at the middle, 1 = at the edge. Points that were made for this geometry spread over the box; points that hug the middle belong to a box that is much bigger (the node space changed).
  L.spread.push(Math.max(...p.map((v, i) => { const h = (box.max[i] - box.min[i]) / 2; return h > 1e-9 ? Math.abs(v - (box.max[i] + box.min[i]) / 2) / h : 0; })));
  if (ok) L.inside++; else if (L.bad.length < 3) L.bad.push(`${key.slice(0, 60)}: point (${p.map((v) => v.toFixed(3)).join(', ')}) box (${box.min.map((v) => v.toFixed(3)).join(', ')}) to (${box.max.map((v) => v.toFixed(3)).join(', ')})`);
}
const median = (a) => { if (!a.length) return NaN; const b = [...a].sort((x, y) => x - y); return b[Math.floor(b.length / 2)]; };
const rows = ['| Layer | File | Quantized | Meshopt | Points tested | Inside | Outside | Median place in box | Verdict | Node not found |', '|---|---|---|---|---:|---:|---:|---:|---|---:|'];
const notes = [];
for (const [layer, L] of [...byLayer].sort()) {
  const m = get(layer);
  const med = median(L.spread);
  const verdict = !L.tested ? '-' : L.inside / L.tested < 0.8 ? 'WRONG: points outside the models' : med < 0.1 ? 'WRONG: points hug the middle of a much bigger box' : 'fine';
  rows.push(`| ${layer} | ${m?.file ? path.basename(m.file) : 'missing'} | ${m?.quant ? 'yes' : 'no'} | ${m?.meshopt ? 'yes' : 'no'} | ${L.tested} | ${L.inside} | ${L.tested - L.inside} | ${Number.isNaN(med) ? '-' : med.toFixed(2)} | ${verdict} | ${L.noNode} |`);
  for (const b of L.bad) notes.push(`- ${layer}: ${b}`);
}

// Spotlight: what the file says about a few structures (node transform, how the positions are stored, box in node space)
const SPOT = ['skeleton.humerus.dexter', 'skeleton.femur.dexter', 'skeleton.skull', 'organs.liver'];
const spotLines = [];
for (const id of SPOT) {
  const s = structs.get(id);
  const m = s ? get(s.layer) : null;
  const idx = m?.names?.get(s?.meshName ?? '');
  if (!m || m.error || idx === undefined) { spotLines.push(`- ${id}: not found in the file`); continue; }
  const n = m.json.nodes[idx];
  const prim = n.mesh !== undefined ? m.json.meshes?.[n.mesh]?.primitives?.[0] : null;
  const acc = prim && prim.attributes?.POSITION !== undefined ? m.json.accessors?.[prim.attributes.POSITION] : null;
  const box = localBox(m.json, idx);
  const own = Object.entries(anchors).filter(([k]) => k.endsWith('@' + id)).slice(0, 3).map(([k, a]) => `${k.split('@')[0].slice(0, 28)}=(${a.local.map((v) => v.toFixed(3)).join(', ')})`);
  spotLines.push(`- ${id}: node scale ${JSON.stringify(n.scale ?? null)}, translation ${JSON.stringify(n.translation ?? null)}, matrix ${n.matrix ? 'yes' : 'no'}, own mesh ${n.mesh !== undefined ? 'yes' : 'no'}, children ${(n.children ?? []).length}, positions ${acc ? (acc.normalized ? 'normalized ' : '') + 'componentType ' + acc.componentType : 'n/a'}, box in node space ${box ? '(' + box.min.map((v) => v.toFixed(3)).join(', ') + ') to (' + box.max.map((v) => v.toFixed(3)).join(', ') + ')' : 'n/a'}; stored points ${own.join('; ') || 'none'}`);
}
const md = ['# Anchor check', '', `${Object.keys(anchors).length} default landmark points, ${structs.size} structures with data. A point counts as inside when it lies in the box of its structure (in the space of its node) plus a margin of a quarter of the size.`, '', ...rows, '', notes.length ? '## Examples of points outside' : '', ...notes, '', '## Spotlight', '', ...spotLines].join('\n');
fs.writeFileSync(path.join(OUT, 'anchor-check.md'), md);
if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, md + '\n');
console.log(md);
