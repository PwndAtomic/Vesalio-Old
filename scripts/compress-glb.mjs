// Compresses Z-Anatomy GLB files in place with Meshopt (the viewer already reads Meshopt: see setMeshoptDecoder in the engine).
// Usage: node scripts/compress-glb.mjs vessels nerves
//
// Second attempt. The first version left what the quantizer does to the scene tree: a node that has a transform gets a NEW unnamed child node that carries the mesh (so the extra
// scale does not reach the other children). The viewer then found a named node without a mesh and a nameless child under it, and selecting the parts gave trouble.
// Now that extra level is merged back: when a named node has no mesh and exactly one child, which has a mesh and no children, the mesh moves up into the named node and
// the transform of the child is multiplied into that of the named node. The node tree is then exactly the original one (same nodes, same names, same hierarchy), only the meshes are smaller.
// A file is only replaced when:
//  - the number of nodes and the number of meshes are the same as before;
//  - every named node of the original is still there, with the same triangles and vertices on and under it;
//  - the total number of triangles is unchanged;
//  - every node with a mesh in the original still has a mesh, and nodes without a mesh in the original still have none (nothing moved to another level);
//  - no new node carries a name;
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

// 4x4 matrices, column-major (as glTF): a * b
function mul(a, b) {
  const o = new Array(16).fill(0);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; }
  return o;
}

/** Merges the nameless child that the quantizer added back into its named parent. Returns how many were merged. */
function mergeWrappers(doc) {
  let merged = 0;
  for (const node of doc.getRoot().listNodes()) {
    if (node.getMesh() || node.listChildren().length !== 1) continue;
    const child = node.listChildren()[0];
    if (!child.getMesh() || child.listChildren().length !== 0 || child.getName()) continue;
    if (child.getSkin() || child.getCamera()) continue;
    node.setMatrix(mul(node.getMatrix(), child.getMatrix()));
    node.setMesh(child.getMesh());
    node.removeChild(child);
    child.setMesh(null);
    child.dispose();
    merged++;
  }
  return merged;
}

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

// name -> { tris, verts } of the outermost node with that name and everything beneath it; plus all names, the number of nodes and which named nodes carry a mesh themselves
function profile(doc) {
  const byName = new Map();
  const names = new Set();
  const own = new Map();
  let nodeCount = 0, total = 0;
  const walk = (node, ancestors) => {
    nodeCount++;
    const name = node.getName();
    names.add(name);
    const m = node.getMesh();
    let tris = 0, verts = 0;
    if (m) { const c = meshCounts(m); tris = c.tris; verts = c.verts; total += tris; }
    if (name) own.set(name, (own.get(name) ?? 0) + (m ? 1 : 0));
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
  return { byName, names, own, nodeCount, total, meshes: doc.getRoot().listMeshes().length };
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
  if (a.nodeCount !== b.nodeCount) problems.push(`nodes ${a.nodeCount} -> ${b.nodeCount}`);
  if (a.meshes !== b.meshes) problems.push(`meshes ${a.meshes} -> ${b.meshes}`);
  const clash = [...b.names].filter((n) => n && !a.names.has(n));
  if (clash.length > 0) problems.push(`${clash.length} new node name(s), for example "${clash[0]}"`);
  const moved = [];
  for (const [name, n] of a.own) if ((b.own.get(name) ?? 0) !== n) moved.push(name);
  if (moved.length > 0) problems.push(`${moved.length} named node(s) carry their mesh on another level, for example "${moved[0]}"`);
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
  const merged = mergeWrappers(doc);
  const tmp = file + '.tmp';
  await io.write(tmp, doc);
  const back = await io.read(tmp);
  const after = fs.statSync(tmp).size;
  const p1 = profile(back);
  const problems = compare(p0, p1);
  if (after >= before) problems.push('file did not get smaller');
  const info = `nodes ${p0.nodeCount} -> ${p1.nodeCount} (${merged} wrapper nodes merged back), meshes ${p0.meshes} -> ${p1.meshes}, ${p0.total.toLocaleString('en-GB')} triangles`;
  if (problems.length) {
    fs.rmSync(tmp, { force: true });
    lines.push(`| ${layer} | FAILED, original kept | ${mb(before)} | ${mb(after)} | ${info}; ${problems.join('; ')} |`);
    failed = true;
    continue;
  }
  fs.renameSync(tmp, file);
  lines.push(`| ${layer} | compressed | ${mb(before)} | ${mb(after)} | ${info}; same node tree, same names, same totals |`);
}
const md = ['## Model compression', '', '| Layer | Result | Before | After | Check |', '|---|---|---:|---:|---|', ...lines].join('\n');
console.log(md);
if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, md + '\n');
process.exit(failed ? 1 : 0);
