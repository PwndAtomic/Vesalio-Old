// Prints what is inside GLB files: size, vertices, triangles, materials, textures, normals, UVs, extensions, and the mesh nodes with their parent.
// Usage: npm run inspect-model -- <file.glb>      or without argument: every GLB in models/z-anatomy
import fs from 'node:fs';
import path from 'node:path';
import { readGlbJson } from './lib/glb.mjs';

const arg = process.argv[2];
const dir = path.join('models', 'z-anatomy');
const files = arg ? [arg] : fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.toLowerCase().endsWith('.glb')).sort().map((f) => path.join(dir, f)) : [];
if (files.length === 0) { console.log('inspect-model: no file given and models/z-anatomy has no GLB files'); process.exit(0); }
const out = [], summary = [];
for (const f of files) {
  const json = readGlbJson(f);
  const nodes = json.nodes ?? [];
  const parent = new Map();
  nodes.forEach((n, i) => (n.children ?? []).forEach((c) => parent.set(c, i)));
  let verts = 0, tris = 0, withNormal = 0, withUv = 0, prims = 0, withColor = 0;
  for (const m of json.meshes ?? []) for (const p of m.primitives ?? []) {
    prims++;
    verts += json.accessors?.[p.attributes?.POSITION]?.count ?? 0;
    tris += p.indices !== undefined ? Math.floor((json.accessors?.[p.indices]?.count ?? 0) / 3) : Math.floor((json.accessors?.[p.attributes?.POSITION]?.count ?? 0) / 3);
    if (p.attributes?.NORMAL !== undefined) withNormal++;
    if (p.attributes?.TEXCOORD_0 !== undefined) withUv++;
    if (p.attributes?.COLOR_0 !== undefined) withColor++;
  }
  const compressed = (json.extensionsUsed ?? []).filter((e) => /draco|meshopt|quantiz|basisu|ktx/i.test(e));
  const line = `${path.basename(f)}: ${(fs.statSync(f).size / 1048576).toFixed(1)} MB, ${nodes.length} nodes, ${(json.meshes ?? []).length} meshes, ${prims} primitives, ${verts.toLocaleString('en-GB')} vertices, ${tris.toLocaleString('en-GB')} triangles; normals ${withNormal}/${prims}, UVs ${withUv}/${prims}, vertex colours ${withColor}/${prims}; ${(json.materials ?? []).length} materials, ${(json.textures ?? []).length} textures, ${(json.images ?? []).length} images; compression: ${compressed.join(', ') || 'none'}; extensions: ${(json.extensionsUsed ?? []).join(', ') || 'none'}`;
  summary.push(line);
  out.push('# ' + line);
  nodes.forEach((n, i) => { if (n.mesh !== undefined) out.push(`${n.name}\t${nodes[parent.get(i)]?.name ?? ''}`); });
  out.push('');
}
fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(path.join(dir, 'inspect-report.md'), ['# Model report', '', ...summary.map((s) => '- ' + s), '', ...out].join('\n') + '\n');
console.log(summary.join('\n'));
console.log(`Report: ${path.join(dir, 'inspect-report.md')}`);
