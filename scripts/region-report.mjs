// Region report: how big is each body part inside each layer file, and how well does each file compress further (gzip, brotli)?
// Reads only the header of each GLB (no dependencies), plus the structure data in data/*.json (meshName, layer, bodyPart). It changes nothing.
// Use: node scripts/region-report.mjs [--models models/z-anatomy] [--data data]
// Run by .github/workflows/region-report.yml; the tables go to the run summary and to region-report.md / region-report.json.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { measure, groupByBodyPart } from './lib/region-report-core.mjs';

const arg = (name, def) => { const i = process.argv.indexOf(name); return i >= 0 ? process.argv[i + 1] : def; };
const MODELS = arg('--models', 'models/z-anatomy');
const DATA = arg('--data', 'data');
const OUT = arg('--out', '.');
const MB = (n) => (n / 1048576).toFixed(2);
const PCT = (n, t) => (t > 0 ? ((100 * n) / t).toFixed(0) : '0') + '%';

function readHeader(file) {
  const fd = fs.openSync(file, 'r');
  try {
    const head = Buffer.alloc(20);
    fs.readSync(fd, head, 0, 20, 0);
    if (head.readUInt32LE(0) !== 0x46546c67) throw new Error('not a GLB file');
    const buf = Buffer.alloc(head.readUInt32LE(12));
    fs.readSync(fd, buf, 0, buf.length, 20);
    return JSON.parse(buf.toString('utf8'));
  } finally { fs.closeSync(fd); }
}

// structure data: every data/*.json with { layer, structures: [{ id, meshName, bodyPart }] }
const structures = new Map(); // id -> { id, bodyPart, layer }
const byLayerName = new Map(); // layer -> Map(meshName -> structure)
const anyName = new Map();
for (const f of fs.existsSync(DATA) ? fs.readdirSync(DATA).filter((x) => x.endsWith('.json')) : []) {
  let j; try { j = JSON.parse(fs.readFileSync(path.join(DATA, f), 'utf8')); } catch { continue; }
  if (!j || !Array.isArray(j.structures)) continue;
  const layer = j.layer || f.replace(/\.json$/, '');
  const names = byLayerName.get(layer) ?? new Map();
  byLayerName.set(layer, names);
  for (const s of j.structures) {
    if (!s || !s.id || !s.meshName) continue;
    const st = { id: s.id, bodyPart: s.bodyPart || '', layer };
    structures.set(s.id, st); names.set(s.meshName, st);
    if (!anyName.has(s.meshName)) anyName.set(s.meshName, st);
  }
}

const files = fs.existsSync(MODELS) ? fs.readdirSync(MODELS).filter((f) => f.endsWith('.glb')).sort() : [];
const results = [];
for (const f of files) {
  const file = path.join(MODELS, f);
  const size = fs.statSync(file).size;
  const stem = f.replace(/\.glb$/, '');
  const preferred = byLayerName.get(stem) ?? new Map();
  const lookup = (name) => (name === undefined ? undefined : preferred.get(name) ?? anyName.get(name));
  try {
    const json = readHeader(file);
    const ext = json.extensionsUsed ?? [];
    const kind = ext.includes('EXT_meshopt_compression') ? 'meshopt' : ext.includes('KHR_draco_mesh_compression') ? 'draco' : 'no';
    const m = measure(json, lookup);
    const raw = fs.readFileSync(file);
    const gz = zlib.gzipSync(raw, { level: 9 }).length;
    const br = zlib.brotliCompressSync(raw, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 11, [zlib.constants.BROTLI_PARAM_LGWIN]: 24, [zlib.constants.BROTLI_PARAM_SIZE_HINT]: raw.length } }).length;
    results.push({ file: f, size, kind, gz, br, geometry: m.total, unmatched: m.unmatched, other: Math.max(0, size - m.total), parts: groupByBodyPart(m.byStructure, structures) });
  } catch (e) { results.push({ file: f, size, error: String(e) }); }
}

const ok = results.filter((r) => !r.error);
const totalSize = ok.reduce((a, r) => a + r.size, 0);
const L = [];
L.push('# Region report', '', `${ok.length} layer files in ${MODELS}, ${MB(totalSize)} MB. ${structures.size} structures with data; each file is split by the body part (bodyPart) of its structures.`, '');

L.push('## Does more compression pay off? (whole file, as stored)', '', '| File | Geometry compression | MB | gzip MB | brotli MB | gzip gain | brotli gain |', '|---|---|---:|---:|---:|---:|---:|');
for (const r of ok) L.push(`| ${r.file} | ${r.kind} | ${MB(r.size)} | ${MB(r.gz)} | ${MB(r.br)} | ${PCT(r.size - r.gz, r.size)} | ${PCT(r.size - r.br, r.size)} |`);
const sumGz = ok.reduce((a, r) => a + r.gz, 0), sumBr = ok.reduce((a, r) => a + r.br, 0);
L.push(`| **Total** | | ${MB(totalSize)} | ${MB(sumGz)} | ${MB(sumBr)} | ${PCT(totalSize - sumGz, totalSize)} | ${PCT(totalSize - sumBr, totalSize)} |`, '');

const partNames = [...new Set(ok.flatMap((r) => [...r.parts.keys()]))].sort();
L.push('## Size per body part and layer (MB; geometry as stored in the file)', '', `| Body part | ${ok.map((r) => r.file.replace(/\.glb$/, '')).join(' | ')} | All layers |`, `|---|${ok.map(() => '---:').join('|')}|---:|`);
const partTotals = new Map();
for (const p of partNames) {
  const cells = ok.map((r) => r.parts.get(p)?.bytes ?? 0);
  const sum = cells.reduce((a, b) => a + b, 0);
  partTotals.set(p, sum);
  L.push(`| ${p} | ${cells.map((c) => (c ? MB(c) : '')).join(' | ')} | ${MB(sum)} |`);
}
const baseCells = ok.map((r) => r.unmatched + r.other);
L.push(`| (not in a structure, plus textures and overhead) | ${baseCells.map((c) => (c ? MB(c) : '')).join(' | ')} | ${MB(baseCells.reduce((a, b) => a + b, 0))} |`, '');

const base = baseCells.reduce((a, b) => a + b, 0);
L.push('## What a region would cost to download', '', 'Everything that belongs to no structure (and the overhead) would have to travel with every region, so it is counted in each row.', '', `| Region only | MB | Share of ${MB(totalSize)} MB |`, '|---|---:|---:|');
for (const p of partNames) { const mb = (partTotals.get(p) ?? 0) + base; L.push(`| ${p} | ${MB(mb)} | ${PCT(mb, totalSize)} |`); }
L.push('', `Files that could not be read: ${results.filter((r) => r.error).map((r) => r.file + ' (' + r.error + ')').join(', ') || 'none'}.`);

const md = L.join('\n');
fs.writeFileSync(path.join(OUT, 'region-report.md'), md);
fs.writeFileSync(path.join(OUT, 'region-report.json'), JSON.stringify(results.map((r) => ({ ...r, parts: r.parts ? Object.fromEntries(r.parts) : undefined })), null, 2));
if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, md + '\n');
console.log(md);
