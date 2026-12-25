// Compresses Z-Anatomy GLB files in place with Meshopt (the viewer already reads Meshopt: see setMeshoptDecoder in the engine).
// Usage: node scripts/compress-glb.mjs vessels nerves
// Each file is only replaced when the result passes a check that compares every node of the original with the result:
//  - every node that has a mesh is still there under the same name, with the same triangle and vertex count;
//  - a node without a mesh may only disappear when it was an empty leaf (no children);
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

function profile(doc) {
  const nodes = new Map(); // name -> { tris, verts, meshes, children }
  let total = 0;
  for (const n of doc.getRoot().listNodes()) {
    const name = n.getName();
    const e = nodes.get(name) ?? { tris: 0, verts: 0, meshes: 0, children: 0, count: 0 };
    const m = n.getMesh();
    if (m) { const c = meshCounts(m); e.tris += c.tris; e.verts += c.verts; e.meshes++; total += c.tris; }
    e.children += n.listChildren().length; e.count++;
    nodes.set(name, e);
  }
  return { nodes, total, meshes: doc.getRoot().listMeshes().length, nodeCount: doc.getRoot().listNodes().length };
}

function compare(a, b) {
  const problems = [];
  let removedEmpty = 0;
  for (const [name, e] of a.nodes) {
    const f = b.nodes.get(name);
    if (!f) {
      if (e.meshes === 0 && e.children === 0) { removedEmpty += e.count; continue; }
      problems.push(`missing node "${name}"`);
    } else if (e.tris !== f.tris || e.verts !== f.verts) {
      problems.push(`"${name}": ${e.tris} tris / ${e.verts} verts -> ${f.tris} / ${f.verts}`);
    }
    if (problems.length >= 6) break;
  }
  for (const name of b.nodes.keys()) if (!a.nodes.has(name) && problems.length < 6) problems.push(`new node "${name}"`);
  if (a.total !== b.total) problems.push(`total triangles ${a.total} -> ${b.total}`);
  return { problems, removedEmpty };
}

const mb = (b) => (b / 1048576).toFixed(1) + ' MB';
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
  const { problems, removedEmpty } = compare(p0, p1);
  if (after >= before) problems.push('file did not get smaller');
  const info = `nodes ${p0.nodeCount} -> ${p1.nodeCount} (${removedEmpty} empty leaf nodes removed), meshes ${p0.meshes} -> ${p1.meshes}, ${p0.total.toLocaleString('en-GB')} triangles`;
  if (problems.length) {
    fs.rmSync(tmp, { force: true });
    lines.push(`| ${layer} | FAILED, original kept | ${mb(before)} | ${mb(after)} | ${info}; ${problems.join('; ')} |`);
    failed = true;
    continue;
  }
  fs.renameSync(tmp, file);
  lines.push(`| ${layer} | compressed | ${mb(before)} | ${mb(after)} | ${info} |`);
}
const md = ['## Model compression', '', '| Layer | Result | Before | After | Check |', '|---|---|---:|---:|---|', ...lines].join('\n');
console.log(md);
if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, md + '\n');
process.exit(failed ? 1 : 0);
