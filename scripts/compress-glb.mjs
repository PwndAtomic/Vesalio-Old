// Compresses Z-Anatomy GLB files in place with Meshopt (the viewer already reads Meshopt: see setMeshoptDecoder in the engine).
// Usage: node scripts/compress-glb.mjs vessels nerves
//
// THE BUG OF THE EARLIER RUNS: the result was written to a file called <layer>.glb.tmp. gltf-transform chooses the format by the file extension, and ".tmp" is not ".glb",
// so it wrote glTF JSON (1.5 MB!) with the geometry in a separate <layer>.glb.bin, and only the .glb was committed. The viewer then said: Failed to load buffer "nerves.glb.bin".
// Now the file is made in memory with io.writeBinary() (always a real GLB, geometry inside), checked, and then written to <layer>.glb.
//
// What the quantizer does to the scene tree: a node that has a transform gets a NEW unnamed child node that carries the mesh (so the dequantisation scale does not reach the other children of that node).
// So the extra level is merged back. For a named node W without mesh that has exactly one nameless leaf child C with a mesh (C is only a translation and a scale):
//   W.matrix := W.matrix * C.matrix, W gets the mesh, C is removed, and every other child D of W gets D.matrix := inverse(C.matrix) * D.matrix,
//   so the position of D in the world (W * C * inverse(C) * D = W * D) is the same as before.
// The node tree is then exactly the original one (same nodes, same names, same hierarchy), only the meshes are smaller.
// A file is only replaced when:
//  - the output starts with the GLB header, and has the geometry inside (a single binary chunk, no external buffer);
//  - the number of nodes and the number of meshes are the same as before;
//  - every named node of the original is still there, with the same triangles and vertices on and under it;
//  - the total number of triangles is unchanged;
//  - every named node that carried a mesh itself in the original still does, and the others still do not (nothing moved to another level);
//  - no new node carries a name;
//  - every mesh is in the same place in the world (the middle of its box within 0.5 mm; meshes are matched by name and by the order in which that name occurs, because names are not unique);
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

/** Inverse of a matrix that is only a translation and a scale (what the quantizer writes). Returns null when the node has a rotation or a zero scale. */
function inverseTS(node) {
  const [qx, qy, qz, qw] = node.getRotation();
  if (Math.abs(qx) > 1e-9 || Math.abs(qy) > 1e-9 || Math.abs(qz) > 1e-9 || Math.abs(Math.abs(qw) - 1) > 1e-9) return null;
  const [sx, sy, sz] = node.getScale();
  const [tx, ty, tz] = node.getTranslation();
  if (!sx || !sy || !sz) return null;
  return [1 / sx, 0, 0, 0, 0, 1 / sy, 0, 0, 0, 0, 1 / sz, 0, -tx / sx, -ty / sy, -tz / sz, 1];
}

/** Merges the nameless child that the quantizer added back into its named parent. Returns how many were merged. */
function mergeWrappers(doc) {
  let merged = 0;
  for (const node of doc.getRoot().listNodes()) {
    if (node.getMesh() || !node.getName()) continue;
    const wrappers = node.listChildren().filter((c) => c.getMesh() && c.listChildren().length === 0 && !c.getName() && !c.getSkin() && !c.getCamera());
    if (wrappers.length !== 1) continue;
    const child = wrappers[0];
    const inv = inverseTS(child);
    if (!inv) continue;
    const cm = child.getMatrix();
    for (const other of node.listChildren()) {
      if (other === child) continue;
      other.setMatrix(mul(inv, other.getMatrix()));
    }
    node.setMatrix(mul(node.getMatrix(), cm));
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

// world position of the centre of the bounding box of every named mesh node. Key: name + order of occurrence (names are not unique, for example the left and right sides of a structure).
function centres(doc) {
  const out = new Map();
  const seen = new Map();
  const world = (node) => { let m = node.getMatrix(); let p = node.getParentNode(); while (p) { m = mul(p.getMatrix(), m); p = p.getParentNode(); } return m; };
  const visit = (node) => {
    const mesh = node.getMesh(), name = node.getName();
    if (mesh && name) {
      const k = seen.get(name) ?? 0;
      seen.set(name, k + 1);
      const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
      for (const prim of mesh.listPrimitives()) {
        const pos = prim.getAttribute('POSITION');
        if (!pos) continue;
        const a = pos.getMin([]), b = pos.getMax([]);
        for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], a[i]); hi[i] = Math.max(hi[i], b[i]); }
      }
      if (Number.isFinite(lo[0])) {
        const m = world(node);
        const c = [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2];
        out.set(name + '#' + k, [0, 1, 2].map((r) => m[r] * c[0] + m[4 + r] * c[1] + m[8 + r] * c[2] + m[12 + r]));
      }
    }
    for (const child of node.listChildren()) visit(child);
  };
  for (const scene of doc.getRoot().listScenes()) for (const n of scene.listChildren()) visit(n);
  return out;
}

function compare(a, b, ca, cb) {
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
  if (ca.size !== cb.size) problems.push(`${ca.size} meshes with a name before, ${cb.size} after`);
  // position check: the middle of every mesh may differ by at most 0.5 mm (the model is in metres; quantisation to 14 bits stays well below that)
  let off = 0, worst = '', worstD = 0;
  for (const [key, p] of ca) {
    const q = cb.get(key);
    if (!q) { off++; if (!worst) worst = `"${key}" is gone`; continue; }
    const d = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
    if (d > 0.0005) { off++; if (d > worstD) { worstD = d; worst = `"${key}" moved ${(d * 1000).toFixed(1)} mm`; } }
  }
  if (off > 0) problems.push(`${off} mesh(es) moved in the world, for example ${worst}`);
  return problems;
}

/** Checks the container itself: a real GLB (magic "glTF", version 2, the length in the header is the length of the file) with the geometry in its own binary chunk and no external buffer. */
function checkContainer(bin) {
  const problems = [];
  const b = Buffer.from(bin.buffer, bin.byteOffset, bin.byteLength);
  if (b.length < 28 || b.toString('ascii', 0, 4) !== 'glTF') { problems.push('output is not a GLB (no glTF header)'); return problems; }
  if (b.readUInt32LE(4) !== 2) problems.push('GLB version is not 2');
  if (b.readUInt32LE(8) !== b.length) problems.push('GLB length in the header does not match the file');
  const jsonLen = b.readUInt32LE(12);
  if (b.toString('ascii', 16, 20) !== 'JSON') { problems.push('first chunk is not JSON'); return problems; }
  let json;
  try { json = JSON.parse(b.toString('utf8', 20, 20 + jsonLen)); } catch { problems.push('JSON chunk cannot be read'); return problems; }
  const binStart = 20 + jsonLen;
  if (b.length < binStart + 8 || b.toString('ascii', binStart + 4, binStart + 8) !== 'BIN\u0000') problems.push('no binary chunk in the GLB');
  const external = (json.buffers ?? []).filter((x) => x.uri);
  if (external.length > 0) problems.push(`${external.length} buffer(s) refer to another file (${external[0].uri})`);
  return problems;
}

const mb = (x) => (x / 1048576).toFixed(1) + ' MB';
let failed = false;
const lines = [];
for (const layer of process.argv.slice(2)) {
  const file = `models/z-anatomy/${layer}.glb`;
  if (!fs.existsSync(file)) { lines.push(`| ${layer} | missing | | | |`); failed = true; continue; }
  const before = fs.statSync(file).size;
  let doc;
  try { doc = await io.read(file); } catch (e) { lines.push(`| ${layer} | FAILED, original kept | ${mb(before)} | | cannot read the file: ${String(e).slice(0, 160)} |`); failed = true; continue; }
  if (doc.getRoot().listExtensionsUsed().some((e) => e.extensionName === 'EXT_meshopt_compression')) { lines.push(`| ${layer} | already compressed | ${mb(before)} | | |`); continue; }
  const p0 = profile(doc);
  const c0 = centres(doc);
  await doc.transform(meshopt({ encoder: MeshoptEncoder, level: 'high' }));
  const merged = mergeWrappers(doc);
  const bin = await io.writeBinary(doc);
  const back = await io.readBinary(bin);
  const after = bin.byteLength;
  const p1 = profile(back);
  const c1 = centres(back);
  const problems = [...checkContainer(bin), ...compare(p0, p1, c0, c1)];
  if (after >= before) problems.push('file did not get smaller');
  const info = `nodes ${p0.nodeCount} -> ${p1.nodeCount} (${merged} wrapper nodes merged back), meshes ${p0.meshes} -> ${p1.meshes}, ${p0.total.toLocaleString('en-GB')} triangles`;
  if (problems.length) {
    lines.push(`| ${layer} | FAILED, original kept | ${mb(before)} | ${mb(after)} | ${info}; ${problems.join('; ')} |`);
    failed = true;
    continue;
  }
  fs.writeFileSync(file, bin);
  lines.push(`| ${layer} | compressed | ${mb(before)} | ${mb(after)} | ${info}; real GLB with the geometry inside, same node tree, same names, same totals, every mesh in the same place (within 0.5 mm) |`);
}
const md = ['## Model compression', '', '| Layer | Result | Before | After | Check |', '|---|---|---:|---:|---|', ...lines].join('\n');
console.log(md);
if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, md + '\n');
process.exit(failed ? 1 : 0);
