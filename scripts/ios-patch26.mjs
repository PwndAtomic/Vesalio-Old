// Twenty-sixth set of patches: phone camera.
// 1. Study mode (Studie) can zoom: pinch and the wheel work again, one finger moves the picture (it still does not turn, so the labelled directions stay true).
// 2. Study mode fits the part a little closer (0.84 instead of 0.95 of the free height).
// 3. phoneStart(): the whole body from the front, fitted by its height in the free part of the screen. The phone layout calls it once when the skeleton has loaded.
import fs from 'node:fs';

const NL = String.fromCharCode(10);
const L = (...lines) => lines.join(NL);
const ENGINE = 'src/renderer/viewer/engine.ts';

const PHONE_START = L(
  '  /** Phone start: the whole body seen from the front, fitted by its height in the free part of the screen (between the top bar and the tab bar or sheet). */',
  '  phoneStart(): void {',
  '    const box = this.bodyBox();',
  '    if (box.isEmpty()) return;',
  '    if (this.flying) this.cancelFlight();',
  '    const c = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3());',
  '    const vHalf = THREE.MathUtils.degToRad(this.camera.fov / 2);',
  '    const free = Math.min(1, Math.max(0.4, this.insetFree));',
  '    const dist = (((size.y / 2) / Math.tan(vHalf) + size.z / 2) / free) * 0.9;',
  '    this.controls.target.copy(c);',
  '    this.camera.position.set(c.x, c.y, c.z + dist);',
  '    this.camera.lookAt(c);',
  '    this.camera.updateMatrixWorld();',
  '    this.rigStale = true;',
  '    this.rigEnsure();',
  '    this.markMotion();',
  '    this.invalidate();',
  '  }',
  '',
  '  private rigUnlisten(): void {');

const PATCHES = [
  { marker: "if (ev.pointerType === 'mouse' && ev.button > 2) return;", find: "    if (this.studyOn || (ev.pointerType === 'mouse' && ev.button > 2)) return;", replace: "    if (ev.pointerType === 'mouse' && ev.button > 2) return;" },
  { marker: 'ev.preventDefault();\n    const k = ev.deltaMode', find: L('    if (this.studyOn) return;', '    ev.preventDefault();', '    const k = ev.deltaMode'), replace: L('    ev.preventDefault();', '    const k = ev.deltaMode') },
  { marker: "this.rigMode === 'rotate' && this.studyOn", find: "      if (this.rigMode === 'rotate') {", replace: L("      if (this.rigMode === 'rotate' && this.studyOn) {", '        const f0 = this.rigFocalPx();', '        this.rigPan(-dx / f0, dy / f0, 30);', "      } else if (this.rigMode === 'rotate') {") },
  { marker: '/ free) * 0.84;', find: '/ free) * 0.95;', replace: '/ free) * 0.84;' },
  { marker: 'phoneStart(): void', find: '  private rigUnlisten(): void {', replace: PHONE_START },
];

let applied = 0, skipped = 0;
if (!fs.existsSync(ENGINE)) console.log('::warning title=Patch 26::file missing: ' + ENGINE);
else {
  let text = fs.readFileSync(ENGINE, 'utf8');
  for (const p of PATCHES) {
    if (text.includes(p.marker)) { skipped++; continue; }
    if (!text.includes(p.find)) { console.log('::warning title=Patch 26::cannot find: ' + p.find.slice(0, 90)); continue; }
    text = text.replace(p.find, () => p.replace);
    applied++;
  }
  fs.writeFileSync(ENGINE, text);
}
console.log('Patch 26: ' + applied + ' applied, ' + skipped + ' already there.');
