// Compresses Z-Anatomy GLB files in place with Meshopt (the viewer already reads Meshopt: see setMeshoptDecoder in the engine).
// Usage: node scripts/compress-glb.mjs vessels nerves
// Each file is only replaced when the result passes a check: same number of nodes with the same names, same meshes, same triangle count, and smaller than the original.
// Files that are already compressed are skipped. Exit code 1 means a file failed the check (the original is then left untouched).
import fs from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { meshopt } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';

await MeshoptEncoder.ready;
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });

const triangles = (doc) => {
  let t = 0;
  for (const mesh of doc.getRoot().listMeshes()) for (const p of mesh.listPrimitives()) {
    const idx = p.getIndices(), pos = p.getAttribute('POSITION');
    t += idx ? idx.getCount() / 3 : pos ? pos.getCount() / 3 : 0;
  }
  return Math.round(t);
};
const names = (doc) => doc.getRoot().listNodes().map((n) => n.getName()).sort();
const mb = (b) => (b / 1048576).toFixed(1) + ' MB';

let failed = false;
const lines = [];
for (const layer of process.argv.slice(2)) {
  const file = `models/z-anatomy/${layer}.glb`;
  if (!fs.existsSync(file)) { lines.push(`| ${layer} | missing | | | |`); failed = true; continue; }
  const before = fs.statSync(file).size;
  const doc = await io.read(file);
  if (doc.getRoot().listExtensionsUsed().some((e) => e.extensionName === 'EXT_meshopt_compression')) { lines.push(`| ${layer} | already compressed | ${mb(before)} | | |`); continue; }
  const t0 = triangles(doc), n0 = names(doc), m0 = doc.getRoot().listMeshes().length;
  await doc.transform(meshopt({ encoder: MeshoptEncoder, level: 'high' }));
  const tmp = file + '.tmp';
  await io.write(tmp, doc);
  const back = await io.read(tmp);
  const after = fs.statSync(tmp).size;
  const ok = triangles(back) === t0 && back.getRoot().listMeshes().length === m0 && JSON.stringify(names(back)) === JSON.stringify(n0) && after < before;
  if (!ok) {
    fs.rmSync(tmp, { force: true });
    lines.push(`| ${layer} | FAILED the check, original kept | ${mb(before)} | ${mb(after)} | triangles ${t0} -> ${triangles(back)} |`);
    failed = true;
    continue;
  }
  fs.renameSync(tmp, file);
  lines.push(`| ${layer} | compressed | ${mb(before)} | ${mb(after)} | ${t0.toLocaleString('en-GB')} triangles, ${n0.length} nodes unchanged |`);
}
const md = ['## Model compression', '', '| Layer | Result | Before | After | Check |', '|---|---|---:|---:|---|', ...lines].join('\n');
console.log(md);
if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, md + '\n');
process.exit(failed ? 1 : 0);
