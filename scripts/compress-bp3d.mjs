// Compresses the BodyParts3D models (models/bodyparts3d-set/*.glb) with Meshopt. The build makes them as plain, unquantized meshes (scripts/bodyparts3d-model.mjs), which is
// 174 MiB of the 220 MiB of models. This runs the same compression with the same safety checks as for the Z-Anatomy models (scripts/compress-glb.mjs): a file is only
// replaced when it is a real GLB, has the same nodes, names, triangles and positions, and is smaller. The viewer already reads Meshopt.
// Usage: node scripts/compress-bp3d.mjs [folder]   (default: models/bodyparts3d-set). Called by scripts/web-prepare.mjs and scripts/ios-prepare.mjs right after the renderer build,
// before the models are copied and fingerprinted. Switch off with the environment variable BP3D_COMPRESS=0.
// compress-glb.mjs works on models/z-anatomy/<layer>.glb of the folder it runs in. So it runs here in a temporary folder in which models/z-anatomy is a link to the BodyParts3D folder.
// A file that fails a check stays as it was. This script still ends with exit code 0 and writes a warning, so the site is built with the uncompressed file instead of not at all.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const dir = path.resolve(process.argv[2] ?? 'models/bodyparts3d-set');
const script = path.resolve('scripts/compress-glb.mjs');
const layers = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.glb')).map((f) => f.slice(0, -4)).sort() : [];
if (process.env.BP3D_COMPRESS === '0') { console.log('BodyParts3D compression is switched off (BP3D_COMPRESS=0).'); process.exit(0); }
if (layers.length === 0) { console.log(`No BodyParts3D models in ${dir}: nothing to compress.`); process.exit(0); }

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'bp3d-'));
const link = path.join(tmp, 'models', 'z-anatomy');
fs.mkdirSync(path.dirname(link), { recursive: true });
fs.symlinkSync(dir, link, 'junction');

const realExit = process.exit.bind(process);
process.exit = (code) => {
  let linkGone = false;
  try { fs.unlinkSync(link); linkGone = true; } catch { /* a Windows junction cannot be unlinked here: leave the temporary folder */ }
  if (linkGone) { try { fs.rmSync(tmp, { recursive: true, force: true }); } catch { /* ignore */ } }
  if (code) console.log('::warning title=BodyParts3D compression::At least one BodyParts3D model did not pass the checks and was kept uncompressed (see the table above). The site is built with it as it is.');
  realExit(0);
};

process.chdir(tmp);
process.argv = [process.argv[0], script, ...layers];
console.log(`Compressing ${layers.length} BodyParts3D models: ${layers.join(', ')}`);
try {
  await import(pathToFileURL(script).href);
} catch (e) {
  console.log('::warning title=BodyParts3D compression::' + String(e instanceof Error ? e.message : e).slice(0, 300));
  process.exit(1);
}
