// Thirteenth set of patches: Study mode (Studie) no longer zooms out. In a portrait window the body (or the chosen body part) is fitted by its height in the free part of the screen,
// instead of by its width (the outstretched arms made the body tiny), and it is fitted again when the sheet at the bottom has settled.
import fs from 'node:fs';

const NL = String.fromCharCode(10);
const ENGINE = 'src/renderer/viewer/engine.ts';
const L = (...lines) => lines.join(NL);

const FILL = L(
  '  /** Study: in a portrait window the part is fitted by its height in the free part of the screen (outstretched arms may reach past the sides), so it fills the picture. */',
  '  private studyFill(box: THREE.Box3): void {',
  '    if (this.camera.aspect >= 0.9) return;',
  '    const size = box.getSize(new THREE.Vector3());',
  '    const dir = this.camera.position.clone().sub(this.controls.target);',
  '    if (dir.lengthSq() < 1e-8) return;',
  '    dir.normalize();',
  '    const vHalf = THREE.MathUtils.degToRad(this.camera.fov / 2);',
  '    const h = (1 - Math.abs(dir.y)) * size.y + Math.abs(dir.y) * size.z;',
  '    const d = Math.abs(dir.z) * size.z + Math.abs(dir.x) * size.x + Math.abs(dir.y) * size.y;',
  '    const free = Math.min(1, Math.max(0.4, this.insetFree));',
  '    const dist = (((h / 2) / Math.tan(vHalf) + d / 2) / free) * 0.95;',
  '    this.camera.position.copy(this.controls.target).addScaledVector(dir, dist);',
  '    this.controls.update();',
  '    this.markMotion();',
  '  }',
  '',
  '  /** Double tap: the part is shown on its own and framed close. */');

const PATCHES = [
  { file: ENGINE, marker: 'private insetFree', find: 'private insetShift = 0;', replace: 'private insetShift = 0;' + NL + '  private insetFree = 1; // share of the screen height that is free between the top bar and the sheet' + NL + "  private lastStudy = 'ventral';" },
  { file: ENGINE, marker: 'this.lastStudy = view;', find: 'studyView(view: string): void {', replace: 'studyView(view: string): void {' + NL + '    this.lastStudy = view;' },
  { file: ENGINE, marker: 'this.studyFill(box);', find: 'this.fitCameraToBox(box, true, true, 1.08);', replace: 'this.fitCameraToBox(box, true, true, 1.08);' + NL + '    this.studyFill(box);' },
  { file: ENGINE, marker: 'private studyFill', find: '  /** Double tap: the part is shown on its own and framed close. */', replace: FILL },
  { file: ENGINE, marker: 'this.insetFree =', find: 'if (shift === this.insetShift) return;', replace: L(
    'const free = Math.max(0.3, Math.min(1, (this.viewH - top - bottom) / Math.max(1, this.viewH)));',
    '    const freeChanged = Math.abs(free - this.insetFree) > 0.02;',
    '    this.insetFree = free;',
    '    if (freeChanged && this.studyOn && this.selectionId === null && !this.isolatedIds) this.studyView(this.lastStudy); // the sheet has settled: fit again',
    '    if (shift === this.insetShift) return;') },
];

let applied = 0, skipped = 0;
for (const p of PATCHES) {
  if (!fs.existsSync(p.file)) { console.log('::warning title=Patch 13::file missing: ' + p.file); continue; }
  const text = fs.readFileSync(p.file, 'utf8');
  if (text.includes(p.marker)) { skipped++; continue; }
  if (!text.includes(p.find)) { console.log('::warning title=Patch 13::cannot find in ' + p.file + ': ' + p.find.slice(0, 90)); continue; }
  fs.writeFileSync(p.file, text.replace(p.find, () => p.replace));
  applied++;
}
console.log('Patch 13: ' + applied + ' applied, ' + skipped + ' already there.');
