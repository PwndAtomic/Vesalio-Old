// Twelfth set of patches: Z-Anatomy colours. The colours that come with the Z-Anatomy files (textures, emission, glossy or see-through settings from Blender) are not reliable,
// so for the Z-Anatomy layers (except organs, regions and the reference layer, which may rely on their textures) the tissue colour wins: muscle red, tendon pearl, nerve yellow, artery red, vein blue.
import fs from 'node:fs';

const NL = String.fromCharCode(10);
const L = (...lines) => lines.join(NL);

const PATCHES = [
  { file: 'src/renderer/viewer/tissue.ts', marker: 'force = false', find: L(
    'export function applyTissue(mat: THREE.MeshStandardMaterial, layer: LayerId, s: Structure): void {',
    '  if (mat.map) return;'), replace: L(
    'export function applyTissue(mat: THREE.MeshStandardMaterial, layer: LayerId, s: Structure, force = false): void {',
    '  if (mat.map && !force) return;',
    '  if (force) { // Z-Anatomy files: textures, emission and glossy or see-through settings from Blender must not change the tissue colour',
    '    mat.map = null; mat.emissiveMap = null; mat.alphaMap = null; mat.metalnessMap = null; mat.aoMap = null;',
    '    mat.metalness = 0; mat.opacity = 1; mat.emissive.setRGB(0, 0, 0);',
    '    const ph = mat as THREE.MeshPhysicalMaterial;',
    '    if (ph.isMeshPhysicalMaterial) { ph.transmission = 0; ph.attenuationDistance = Infinity; }',
    '  }') },
  { file: 'src/renderer/viewer/engine.ts', marker: "'z-anatomy' && !['organs'", find: 'applyTissue(mat, rt.info.id, s);', replace: "applyTissue(mat, rt.info.id, s, rt.info.modelFolder === 'z-anatomy' && !['organs', 'bodyregions', 'reference'].includes(rt.info.id));" },
];

let applied = 0, skipped = 0;
for (const p of PATCHES) {
  if (!fs.existsSync(p.file)) { console.log('::warning title=Patch 12::file missing: ' + p.file); continue; }
  const text = fs.readFileSync(p.file, 'utf8');
  if (text.includes(p.marker)) { skipped++; continue; }
  if (!text.includes(p.find)) { console.log('::warning title=Patch 12::cannot find in ' + p.file + ': ' + p.find.slice(0, 90)); continue; }
  fs.writeFileSync(p.file, text.replace(p.find, () => p.replace));
  applied++;
}
console.log('Patch 12: ' + applied + ' applied, ' + skipped + ' already there.');
