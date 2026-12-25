// Model optimizer: npm run optimize-models
// For every models/<layer>/<layer>-source.glb: weld, simplify (meshoptimizer) to a per-layer triangle budget,
// resize textures, compress textures (KTX2 if the toktx tool is installed, otherwise WebP), then Meshopt-compress
// the geometry and write models/<layer>/<layer>.glb plus a lower level of detail <layer>.lod1.glb (25% of the
// triangles, 1024 px textures) that the viewer switches to at a distance. Triangle counts before/after are logged
// and saved in models/optimization-report.json.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawnSync } from 'node:child_process';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { weld, simplify, prune, dedup, textureCompress, meshopt } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import draco3d from 'draco3dgltf';
import sharp from 'sharp';

const LAYERS = ['skeleton', 'joints', 'ligaments', 'muscles', 'nerves', 'vessels', 'organs'];
const DEFAULT_CFG = {
  skeleton: { targetTriangles: 1000000, maxTexture: 4096 },
  joints: { targetTriangles: 150000, maxTexture: 2048 },
  ligaments: { targetTriangles: 150000, maxTexture: 2048 },
  muscles: { targetTriangles: 1000000, maxTexture: 2048 }, // same: the muscles are not reduced further
  nerves: { targetTriangles: 150000, maxTexture: 2048 },
  vessels: { targetTriangles: 250000, maxTexture: 2048 },
  organs: { targetTriangles: 300000, maxTexture: 2048 },
};
const cfgFile = path.resolve('models', 'optimize.config.json');
const CFG = fs.existsSync(cfgFile) ? { ...DEFAULT_CFG, ...JSON.parse(fs.readFileSync(cfgFile, 'utf8')) } : DEFAULT_CFG;

function countTriangles(doc) {
  let tris = 0;
  for (const mesh of doc.getRoot().listMeshes()) {
    for (const prim of mesh.listPrimitives()) {
      const idx = prim.getIndices();
      const pos = prim.getAttribute('POSITION');
      tris += idx ? idx.getCount() / 3 : (pos ? pos.getCount() / 3 : 0);
    }
  }
  return Math.round(tris);
}
const mb = (bytes) => (bytes / 1048576).toFixed(1) + ' MB';
const toktxAvailable = spawnSync('toktx', ['--version'], { shell: true }).status === 0;

await MeshoptEncoder.ready;
await MeshoptSimplifier.ready;
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({
    'draco3d.decoder': await draco3d.createDecoderModule(),
    'draco3d.encoder': await draco3d.createEncoderModule(),
    'meshopt.decoder': MeshoptDecoder,
    'meshopt.encoder': MeshoptEncoder,
  });

const report = [];

// Runs the whole pipeline for one output file (full detail or lod1).
async function processModel(layer, src, dst, targetTriangles, maxTexture, tag) {
  const doc = await io.read(src);
  const before = countTriangles(doc);
  const meshNodes = doc.getRoot().listNodes().filter((n) => n.getMesh()).length;
  if (tag === 'full' && meshNodes < 5 && before > 100000) {
    console.warn(`[${layer}] WARNING: only ${meshNodes} mesh node(s) for ${before} triangles - the model looks merged. Run: npm run split-mesh -- ${path.relative('.', src)}`);
  }
  await doc.transform(dedup(), weld());
  const ratio = Math.min(1, targetTriangles / Math.max(1, before));
  if (ratio < 1) {
    // lockBorder keeps boundaries between parts closed; the low error bound avoids visible loss of surface detail.
    await doc.transform(simplify({ simplifier: MeshoptSimplifier, ratio, error: tag === 'full' ? 0.0005 : 0.003, lockBorder: true }));
  }
  await doc.transform(prune());
  const hasTextures = doc.getRoot().listTextures().length > 0;
  if (hasTextures) {
    await doc.transform(textureCompress({ encoder: sharp, resize: [maxTexture, maxTexture], targetFormat: toktxAvailable ? undefined : 'webp', quality: 92 }));
  }
  // Stage 1: write without geometry compression (needed as input for KTX2 conversion).
  const tmp = path.join(os.tmpdir(), `osteo-${layer}-${tag}-${process.pid}.glb`);
  await io.write(tmp, doc);
  let stageFile = tmp;
  let textureCodec = hasTextures ? 'webp' : 'none';
  if (hasTextures && toktxAvailable) {
    const ktx = tmp.replace('.glb', '-ktx2.glb');
    const r = spawnSync('npx', ['gltf-transform', 'uastc', tmp, ktx, '--level', '2', '--zstd', '18'], { stdio: 'inherit', shell: true });
    if (r.status === 0 && fs.existsSync(ktx)) { stageFile = ktx; textureCodec = 'ktx2-uastc'; }
    else { console.warn(`[${layer}] KTX2 conversion failed, textures stay uncompressed (resized only).`); textureCodec = 'resized-only'; }
  } else if (hasTextures) {
    console.warn(`[${layer}] toktx not found: WebP used instead of KTX2. Install KTX-Software to enable KTX2.`);
  }
  // Stage 2: Meshopt geometry compression, then write the final file.
  const finalDoc = await io.read(stageFile);
  await finalDoc.transform(meshopt({ encoder: MeshoptEncoder, level: 'high' }));
  await io.write(dst, finalDoc);
  const after = countTriangles(finalDoc);
  fs.rmSync(tmp, { force: true });
  if (stageFile !== tmp) fs.rmSync(stageFile, { force: true });
  const entry = { layer, level: tag, trianglesBefore: before, trianglesAfter: after, sizeBefore: mb(fs.statSync(src).size), sizeAfter: mb(fs.statSync(dst).size), textureCodec, targetTriangles };
  report.push(entry);
  console.log(`[${layer}] ${tag}: triangles ${before.toLocaleString('en-GB')} -> ${after.toLocaleString('en-GB')}, size ${entry.sizeBefore} -> ${entry.sizeAfter}, textures: ${textureCodec}`);
}

let processed = 0;
for (const layer of LAYERS) {
  const src = path.resolve('models', layer, layer + '-source.glb');
  if (!fs.existsSync(src)) { console.log(`[${layer}] no ${layer}-source.glb, skipped`); continue; }
  const { targetTriangles, maxTexture } = CFG[layer];
  console.log(`[${layer}] reading ${src} (${mb(fs.statSync(src).size)})`);
  await processModel(layer, src, path.resolve('models', layer, layer + '.glb'), targetTriangles, maxTexture, 'full');
  await processModel(layer, src, path.resolve('models', layer, layer + '.lod1.glb'), Math.round(targetTriangles / 4), Math.min(maxTexture, 1024), 'lod1');
  processed++;
}
if (report.length) fs.writeFileSync(path.resolve('models', 'optimization-report.json'), JSON.stringify(report, null, 2));
console.log(processed ? `Optimized ${processed} layer(s). Report: models/optimization-report.json` : 'No source models found; nothing to optimize.');
