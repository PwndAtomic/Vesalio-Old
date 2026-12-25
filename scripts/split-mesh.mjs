// Splits a merged mesh into its connected components (one component ~ one bone) so each can be named and mapped.
// Usage: npm run split-mesh -- models/skeleton/skeleton-source.glb [--min-triangles 50]
// Output: <name>-split.glb (nodes part_0001 ...), <name>-parts.json (size and position of every part) and
// models/<layer>/mapping.template.json, which you fill in: "part_0001": "skeleton.humerus.dexter".
import fs from 'node:fs';
import path from 'node:path';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { weld, dequantize, flatten } from '@gltf-transform/functions';
import { MeshoptDecoder } from 'meshoptimizer';
import draco3d from 'draco3dgltf';

const args = process.argv.slice(2);
const input = args.find((a) => !a.startsWith('--'));
if (!input || !fs.existsSync(input)) { console.error('Usage: npm run split-mesh -- <file.glb> [--min-triangles N]'); process.exit(1); }
const minIdx = args.indexOf('--min-triangles');
const minTriangles = minIdx >= 0 ? Number(args[minIdx + 1]) : 50;

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  'draco3d.decoder': await draco3d.createDecoderModule(),
  'meshopt.decoder': MeshoptDecoder,
});
const doc = await io.read(input);
// Merge duplicated seam vertices first, otherwise UV seams would cut one bone into several components.
await doc.transform(dequantize(), weld(), flatten());
const root = doc.getRoot();
const buffer = root.listBuffers()[0] ?? doc.createBuffer();
const scene = root.listScenes()[0] ?? doc.createScene();
const parts = [];

for (const node of root.listNodes()) {
  const mesh = node.getMesh();
  if (!mesh) continue;
  for (const prim of mesh.listPrimitives()) {
    const pos = prim.getAttribute('POSITION');
    if (!pos) continue;
    const vcount = pos.getCount();
    const indexAcc = prim.getIndices();
    const ind = indexAcc ? indexAcc.getArray() : Uint32Array.from({ length: vcount }, (_, i) => i);

    // Union-find over vertices; every triangle joins its three vertices.
    const parent = new Int32Array(vcount).map((_, i) => i);
    const find = (a) => { while (parent[a] !== a) { parent[a] = parent[parent[a]]; a = parent[a]; } return a; };
    const union = (a, b) => { const ra = find(a), rb = find(b); if (ra !== rb) parent[ra] = rb; };
    for (let i = 0; i + 2 < ind.length; i += 3) { union(ind[i], ind[i + 1]); union(ind[i + 1], ind[i + 2]); }

    const groups = new Map(); // component root -> triangle start offsets
    for (let i = 0; i + 2 < ind.length; i += 3) {
      const r = find(ind[i]);
      let g = groups.get(r);
      if (!g) { g = []; groups.set(r, g); }
      g.push(i);
    }

    const semantics = prim.listSemantics();
    const remap = new Int32Array(vcount).fill(-1);
    const p = pos.getArray();
    for (const tris of groups.values()) {
      if (tris.length < minTriangles) continue;
      const used = [];
      const newIdx = new Uint32Array(tris.length * 3);
      let k = 0;
      for (const t of tris) {
        for (let c = 0; c < 3; c++) {
          const v = ind[t + c];
          if (remap[v] < 0) { remap[v] = used.length; used.push(v); }
          newIdx[k++] = remap[v];
        }
      }
      const newPrim = doc.createPrimitive().setMaterial(prim.getMaterial());
      newPrim.setIndices(doc.createAccessor().setType('SCALAR').setArray(newIdx).setBuffer(buffer));
      for (const sem of semantics) {
        const acc = prim.getAttribute(sem);
        const es = acc.getElementSize();
        const src = acc.getArray();
        const out = new src.constructor(used.length * es);
        for (let i = 0; i < used.length; i++) for (let c = 0; c < es; c++) out[i * es + c] = src[used[i] * es + c];
        newPrim.setAttribute(sem, doc.createAccessor().setType(acc.getType()).setArray(out).setNormalized(acc.getNormalized()).setBuffer(buffer));
      }
      // Bounding box and centroid (local coordinates of the source node) to help with manual naming.
      const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
      for (const v of used) for (let c = 0; c < 3; c++) { min[c] = Math.min(min[c], p[v * 3 + c]); max[c] = Math.max(max[c], p[v * 3 + c]); }
      parts.push({ newPrim, node, triangles: tris.length, min, max, centroid: min.map((m, c) => (m + max[c]) / 2) });
      for (const v of used) remap[v] = -1;
    }
  }
}

if (!parts.length) { console.error('No components found (check --min-triangles).'); process.exit(1); }
// Stable order: top to bottom, then by x, so numbering is reproducible.
parts.sort((a, b) => b.centroid[1] - a.centroid[1] || a.centroid[0] - b.centroid[0]);
const info = [];
parts.forEach((part, i) => {
  const name = 'part_' + String(i + 1).padStart(4, '0');
  const newMesh = doc.createMesh(name).addPrimitive(part.newPrim);
  const n = doc.createNode(name).setMesh(newMesh)
    .setTranslation(part.node.getTranslation()).setRotation(part.node.getRotation()).setScale(part.node.getScale());
  scene.addChild(n);
  info.push({ name, triangles: part.triangles, min: part.min, max: part.max, centroid: part.centroid });
});
for (const node of root.listNodes()) if (node.getMesh() && !node.getName().startsWith('part_')) node.dispose();
for (const mesh of root.listMeshes()) if (!mesh.getName().startsWith('part_') && mesh.listParents().every((x) => x.propertyType === 'Root')) mesh.dispose();

const base = input.replace(/\.glb$/i, '');
await io.write(base + '-split.glb', doc);
fs.writeFileSync(base + '-parts.json', JSON.stringify(info, null, 2));
const template = Object.fromEntries(info.map((x) => [x.name, '']));
fs.writeFileSync(path.join(path.dirname(input), 'mapping.template.json'), JSON.stringify(template, null, 2));
console.log(`Split into ${info.length} parts.\nFiles: ${base}-split.glb, ${base}-parts.json, ${path.join(path.dirname(input), 'mapping.template.json')}`);
console.log('Next: copy mapping.template.json to mapping.json and fill in the meshName of each part (see ADDING_MODELS.md).');
