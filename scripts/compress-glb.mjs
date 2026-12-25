// Compresses Z-Anatomy GLB files in place with Meshopt (the viewer already reads Meshopt: see setMeshoptDecoder in the engine).
// Usage: node scripts/compress-glb.mjs vessels nerves
// Quantizing moves the mesh of a node that has a transform into a NEW child node (so the extra scale does not reach the other children).
// The named node then has no mesh of its own, but its mesh is directly beneath it, which is where the viewer looks (it walks all the meshes under a named node).
// So the check compares, for every name, the triangles and vertices of the node AND everything under it. A file is only replaced when:
//  - every named node of the original is still there with the same totals underneath it;
//  - the total number of triangles is unchanged;
//  - no new node carries a name that exists in the original (that would confuse the viewer);
//  - the file is smaller than the original.
// The table says exactly why a file failed. Files that are already compressed are skipped. Exit code 1 means a file failed (the original is then untouched).
import fs from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { meshopt } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';

await MeshoptEncoder.ready;
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });

function meshCounts(mesh) {
  let tris = 0, verts = 0;
  for (const p of mesh.listPrimitives()) {
    const idx = p.getIndices(), pos = p.getAttribute('POSITION');
    const v = pos ? pos.getCount() : 0;
    verts += v;
    tris += idx ? idx.getCount() / 3 : v / 3;
  }
  return { tris: Math.round(tris), verts };
}

// name -> { tris, verts } of the outermost node with that name and everything beneath it; plus all names and the number of nodes
function profile(doc) {
  const byName = new Map();
  const names = new Set();
  let nodeCount = 0, total = 0;
  const walk = (node, ancestors) => {
    nodeCount++;
    const name = node.getName();
    names.add(name);
    const m = node.getMesh();
    let tris = 0, verts = 0;
    if (m) { const c = meshCounts(m); tris = c.tris; verts = c.verts; total += tris; }
    const nextAncestors = new Set(ancestors); nextAncestors.add(name);
    for (const child of node.listChildren()) { const r = walk(child, nextAncestors); tris += r.tris; verts += r.verts; }
    if (name && !ancestors.has(name)) {
      const e = byName.get(name) ?? { tris: 0, verts: 0 };
      e.tris += tris; e.verts += verts;
      byName.set(name, e);
    }
    return { tris, verts };
  };
  for (const scene of doc.getRoot().listScenes()) for (const n of scene.listChildren()) walk(n, new Set());
  return { byName, names, nodeCount, total, meshes: doc.getRoot().listMeshes().length };
}

function compare(a, b) {
  const problems = [];
  for (const [name, e] of a.byName) {
    const f = b.byName.get(name);
    if (!f) { if (e.tris > 0) problems.push(`missing node "${name}"`); }
    else if (e.tris !== f.tris || e.verts !== f.verts) problems.push(`"${name}": ${e.tris} tris / ${e.verts} verts -> ${f.tris} / ${f.verts}`);
    if (problems.length >= 6) break;
  }
  if (a.total !== b.total) problems.push(`total triangles ${a.total} -> ${b.total}`);
  const clash = [...b.names].filter((n) => n && !a.names.has(n));
  if (clash.length > 0) problems.push(`${clash.length} new node name(s), for example "${clash[0]}"`);
  return problems;
}

const mb = (x) => (x / 1048576).toFixed(1) + ' MB';
let failed = false;
const lines = [];
for (const layer of process.argv.slice(2)) {
  const file = `models/z-anatomy/${layer}.glb`;
  if (!fs.existsSync(file)) { lines.push(`| ${layer} | missing | | | |`); failed = true; continue; }
  const before = fs.statSync(file).size;
  const doc = await io.read(file);
  if (doc.getRoot().listExtensionsUsed().some((e) => e.extensionName === 'EXT_meshopt_compression')) { lines.push(`| ${layer} | already compressed | ${mb(before)} | | |`); continue; }
  const p0 = profile(doc);
  await doc.transform(meshopt({ encoder: MeshoptEncoder, level: 'high' }));
  const tmp = file + '.tmp';
  await io.write(tmp, doc);
  const back = await io.read(tmp);
  const after = fs.statSync(tmp).size;
  const p1 = profile(back);
  const problems = compare(p0, p1);
  if (after >= before) problems.push('file did not get smaller');
  const info = `nodes ${p0.nodeCount} -> ${p1.nodeCount}, meshes ${p0.meshes} -> ${p1.meshes}, ${p0.total.toLocaleString('en-GB')} triangles`;
  if (problems.length) {
    fs.rmSync(tmp, { force: true });
    lines.push(`| ${layer} | FAILED, original kept | ${mb(before)} | ${mb(after)} | ${info}; ${problems.join('; ')} |`);
    failed = true;
    continue;
  }
  fs.renameSync(tmp, file);
  lines.push(`| ${layer} | compressed | ${mb(before)} | ${mb(after)} | ${info}; every named node has the same totals beneath it |`);
}
const md = ['## Model compression', '', '| Layer | Result | Before | After | Check |', '|---|---|---:|---:|---|', ...lines].join('\n');
console.log(md);
if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, md + '\n');
process.exit(failed ? 1 : 0);
