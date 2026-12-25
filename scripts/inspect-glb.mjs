// Reads the header of every .glb under models/ (no dependencies) and writes a table: size, meshes, triangles, textures and whether the geometry is compressed.
// Run by .github/workflows/inspect-models.yml; the table is shown in the run summary and saved as models-report.md.
import fs from 'node:fs';
import path from 'node:path';

function readJson(file) {
  const fd = fs.openSync(file, 'r');
  try {
    const head = Buffer.alloc(20);
    fs.readSync(fd, head, 0, 20, 0);
    if (head.readUInt32LE(0) !== 0x46546c67) throw new Error('not a GLB file');
    const len = head.readUInt32LE(12);
    const buf = Buffer.alloc(len);
    fs.readSync(fd, buf, 0, len, 20);
    return JSON.parse(buf.toString('utf8'));
  } finally { fs.closeSync(fd); }
}

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out); else if (p.endsWith('.glb')) out.push(p);
  }
  return out;
}

const rows = [];
for (const f of walk('models')) {
  try {
    const j = readJson(f);
    const acc = j.accessors ?? [];
    let tris = 0, prims = 0;
    for (const m of j.meshes ?? []) for (const p of m.primitives ?? []) {
      prims++;
      const a = p.indices !== undefined ? acc[p.indices] : acc[p.attributes?.POSITION];
      if (a) tris += p.indices !== undefined ? a.count / 3 : a.count / 3;
    }
    const ext = j.extensionsUsed ?? [];
    const compressed = ext.includes('EXT_meshopt_compression') ? 'meshopt' : ext.includes('KHR_draco_mesh_compression') ? 'draco' : 'no';
    const quant = ext.includes('KHR_mesh_quantization') ? 'yes' : 'no';
    rows.push({ file: f.replace(/\\/g, '/'), mb: fs.statSync(f).size / 1048576, nodes: (j.nodes ?? []).length, meshes: (j.meshes ?? []).length, prims, tris: Math.round(tris), mats: (j.materials ?? []).length, tex: (j.textures ?? []).length, compressed, quant });
  } catch (e) { rows.push({ file: f, error: String(e) }); }
}
rows.sort((a, b) => (b.mb ?? 0) - (a.mb ?? 0));

const lines = ['| File | MB | Nodes | Meshes | Triangles | Materials | Textures | Compressed | Quantized |', '|---|---:|---:|---:|---:|---:|---:|---|---|'];
let total = 0, plain = 0;
for (const r of rows) {
  if (r.error) { lines.push(`| ${r.file} | | | | | | | ${r.error} | |`); continue; }
  total += r.mb;
  if (r.compressed === 'no') plain += r.mb;
  lines.push(`| ${r.file} | ${r.mb.toFixed(1)} | ${r.nodes} | ${r.meshes} | ${r.tris.toLocaleString('en-GB')} | ${r.mats} | ${r.tex} | ${r.compressed} | ${r.quant} |`);
}
const md = ['# Model report', '', `${rows.length} GLB files, ${total.toFixed(1)} MB in total. ${plain.toFixed(1)} MB of it has no geometry compression (meshopt or draco).`, '', ...lines, '',
  'A file with "no" under Compressed can be made much smaller with `npx gltf-transform meshopt in.glb out.glb` (and `quantize` for less GPU memory). Check the result in the viewer before replacing the original.'].join('\n');
fs.writeFileSync('models-report.md', md);
if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, md + '\n');
console.log(md);
