// Report on the BodyParts3D files in models/bodyparts3D (no changes to the app): which parts exist, how they group into layers, and where they sit
// compared with the Z-Anatomy skeleton, so the missing parts can be placed in the same space. Output goes to the run summary.
import fs from 'node:fs';
import path from 'node:path';

const DIR = 'models/bodyparts3D';
const OBJ = path.join(DIR, 'isa_BP3D_4.0_obj_99');
const out = [];
const say = (s = '') => out.push(s);

const element = JSON.parse(fs.readFileSync(path.join(DIR, 'bodyparts3d_isa_element_parts.json'), 'utf8'));
const rows = Array.isArray(element) ? element : Object.values(element).flat();
const conceptSize = new Map(); const conceptName = new Map(); const fjConcepts = new Map();
for (const r of rows) {
  const c = r.concept_id, f = r.element_file_id;
  if (!c || !f) continue;
  conceptName.set(c, r.name);
  (conceptSize.get(c) ?? conceptSize.set(c, new Set()).get(c)).add(f);
  (fjConcepts.get(f) ?? fjConcepts.set(f, new Set()).get(f)).add(c);
}
const files = fs.existsSync(OBJ) ? fs.readdirSync(OBJ).filter((n) => n.endsWith('.obj')) : [];
const present = new Set(files.map((n) => n.replace(/M?\.obj$/, '')));
say('## BodyParts3D report');
say(`Rows in element file: ${rows.length}. Concepts: ${conceptSize.size}. Files referenced: ${fjConcepts.size}. OBJ files in folder: ${files.length} (${files.filter((n) => /M\.obj$/.test(n)).length} with M).`);
const missing = [...fjConcepts.keys()].filter((f) => !present.has(f));
say(`Referenced but not in the folder: ${missing.length}${missing.length ? ' e.g. ' + missing.slice(0, 15).join(', ') : ''}`);

const names = (f) => [...(fjConcepts.get(f) ?? [])].map((c) => conceptName.get(c) ?? '');
const layerOf = (f) => {
  const n = names(f).join('|').toLowerCase();
  if (/(^|\|)(bone organ|bone|skeleton|skeletal system)(\||$)/.test(n)) return 'skeleton';
  if (/(^|\|)(cartilage organ|ligament|joint)(\||$)/.test(n)) return 'joints';
  if (/(^|\|)(muscle organ|skeletal muscle|muscle)(\||$)/.test(n)) return 'muscles';
  if (/(^|\|)(artery|vein|vascular tree|lymphatic vessel)(\||$)|segment of (artery|vein)/.test(n)) return 'vessels';
  if (/(^|\|)(nerve|brain|spinal cord)(\||$)/.test(n)) return 'nerves';
  return 'organs';
};
const byLayer = {};
for (const f of fjConcepts.keys()) (byLayer[layerOf(f)] ??= []).push(f);
say('');
say('Files per layer (first guess): ' + Object.entries(byLayer).map(([k, v]) => `${k} ${v.length}`).join(', '));
say('');
say('Largest concepts (name: number of files):');
say([...conceptSize.entries()].sort((a, b) => b[1].size - a[1].size).slice(0, 60).map(([c, s]) => `${conceptName.get(c)}: ${s.size}`).join('; '));
const own = (f) => [...fjConcepts.get(f)].sort((a, b) => conceptSize.get(a).size - conceptSize.get(b).size)[0];
say('');
say('Sample of part names (file: smallest concept):');
say([...fjConcepts.keys()].filter((_, i) => i % 40 === 0).slice(0, 40).map((f) => `${f}: ${conceptName.get(own(f))} [${layerOf(f)}]`).join('; '));

function objBounds(file) {
  const t = fs.readFileSync(file, 'utf8').split('\n');
  const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
  for (const l of t) {
    if (l.charCodeAt(0) !== 118 || l.charCodeAt(1) !== 32) continue;
    const p = l.trim().split(/\s+/).slice(1, 4).map(Number);
    for (let i = 0; i < 3; i++) { if (p[i] < mn[i]) mn[i] = p[i]; if (p[i] > mx[i]) mx[i] = p[i]; }
  }
  return { mn, mx };
}
const union = (bs) => ({ mn: [0, 1, 2].map((i) => Math.min(...bs.map((b) => b.mn[i]))), mx: [0, 1, 2].map((i) => Math.max(...bs.map((b) => b.mx[i]))) });
const fmt = (b) => `min ${b.mn.map((v) => v.toFixed(3)).join(', ')} | max ${b.mx.map((v) => v.toFixed(3)).join(', ')}`;
const skel = (byLayer.skeleton ?? []).filter((f) => fs.existsSync(path.join(OBJ, f + '.obj')));
say('');
if (skel.length) { try { say(`BodyParts3D skeleton bounds (${skel.length} files, OBJ units): ${fmt(union(skel.map((f) => objBounds(path.join(OBJ, f + '.obj')))))}`); } catch (e) { say('bounds failed ' + e); } }

function glbBounds(file) {
  const b = fs.readFileSync(file);
  const jl = b.readUInt32LE(12);
  const doc = JSON.parse(b.subarray(20, 20 + jl).toString('utf8'));
  const mul = (a, c) => { const r = new Array(16).fill(0); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) r[j * 4 + i] += a[k * 4 + i] * c[j * 4 + k]; return r; };
  const local = (n) => {
    if (n.matrix) return n.matrix;
    const [x, y, z, w] = n.rotation ?? [0, 0, 0, 1], [sx, sy, sz] = n.scale ?? [1, 1, 1], [tx, ty, tz] = n.translation ?? [0, 0, 0];
    return [(1 - 2 * (y * y + z * z)) * sx, 2 * (x * y + z * w) * sx, 2 * (x * z - y * w) * sx, 0, 2 * (x * y - z * w) * sy, (1 - 2 * (x * x + z * z)) * sy, 2 * (y * z + x * w) * sy, 0, 2 * (x * z + y * w) * sz, 2 * (y * z - x * w) * sz, (1 - 2 * (x * x + y * y)) * sz, 0, tx, ty, tz, 1];
  };
  const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
  const walk = (i, parent) => {
    const n = doc.nodes[i]; const m = mul(parent, local(n));
    if (n.mesh !== undefined) for (const pr of doc.meshes[n.mesh].primitives) {
      const a = doc.accessors[pr.attributes.POSITION];
      for (const cx of [a.min[0], a.max[0]]) for (const cy of [a.min[1], a.max[1]]) for (const cz of [a.min[2], a.max[2]]) {
        const p = [0, 1, 2].map((r) => m[r] * cx + m[4 + r] * cy + m[8 + r] * cz + m[12 + r]);
        for (let k = 0; k < 3; k++) { if (p[k] < mn[k]) mn[k] = p[k]; if (p[k] > mx[k]) mx[k] = p[k]; }
      }
    }
    for (const c of n.children ?? []) walk(c, m);
  };
  const I = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  for (const r of doc.scenes[doc.scene ?? 0].nodes) walk(r, I);
  return { mn, mx, nodes: doc.nodes.length };
}
for (const g of ['skeleton', 'muscles', 'vessels', 'nerves', 'organs']) {
  const p = `models/z-anatomy/${g}.glb`;
  if (!fs.existsSync(p)) { say(`Z-Anatomy ${g}.glb: not in the repository`); continue; }
  try { const b = glbBounds(p); say(`Z-Anatomy ${g}.glb bounds (${b.nodes} nodes, metres, Y up): ${fmt(b)}`); } catch (e) { say(`Z-Anatomy ${g}.glb failed: ${e}`); }
}
const text = out.join('\n');
console.log(text);
if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, text + '\n');
