// Twenty-sixth set of patches: phone camera, the close button of the selection card, and the Anatomy Standard message.
// 1. Study mode (Studie) can zoom: pinch and the wheel work again, one finger moves the picture (it still does not turn, so the labelled directions stay true).
// 2. Study mode fits the part a little closer (0.84 instead of 0.95 of the free height).
// 3. phoneStart(): the whole body from the front, fitted by its height in the free part of the screen. The phone layout calls it once when the skeleton has loaded.
// 4. The close button of the selection card also shows everything again and returns to the whole body.
// 5. When the Anatomy Standard pages cannot be loaded, the page says what went wrong at each place (jsDelivr, GitHub, the copy in the app).
//    asProblem is imported on its own line after the Icon import, whatever form the loadAS import of patch 4 has by now (before, a patch looked for the exact line "import { loadAS } from './asData';", did not find it,
//    and the message then called asProblem() without an import: an error exactly when the pages could not be loaded).
// 6. Patch 27 (the project name Vesalio in every text) and global patch 3 (the English title of the MRCS tab) are loaded from here, so the web and phone builds get them without a change in their config files.
import fs from 'node:fs';
import './ios-patch27.mjs';
import './global-patch3.mjs';

const NL = String.fromCharCode(10);
const L = (...lines) => lines.join(NL);
const ENGINE = 'src/renderer/viewer/engine.ts';
const CHROME = 'src/renderer/ui/PhoneChrome.tsx';
const AS = 'src/renderer/ui/AnatomyStandard.tsx';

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

const AS_OLD = "{data === null && <div className=\"atlas-empty\">{nl ? 'De Anatomy Standard-pagina\u2019s zijn nog niet in de app gezet. Gebruik de workflow \u201cAnatomy Standard import\u201d en bouw de app opnieuw.' : 'The Anatomy Standard pages are not in the app yet. Run the workflow \u201cAnatomy Standard import\u201d and build the app again.'}</div>}";
const AS_NEW = "{data === null && <div className=\"atlas-empty\">{nl ? 'De Anatomy Standard-pagina\u2019s konden niet worden geladen.' : 'The Anatomy Standard pages could not be loaded.'}{asProblem() && <small style={{ display: 'block', marginTop: 8, opacity: 0.7 }}>{asProblem()}</small>}</div>}";

const PATCHES = [
  { file: ENGINE, marker: "if (ev.pointerType === 'mouse' && ev.button > 2) return;", find: "    if (this.studyOn || (ev.pointerType === 'mouse' && ev.button > 2)) return;", replace: "    if (ev.pointerType === 'mouse' && ev.button > 2) return;" },
  { file: ENGINE, marker: 'ev.preventDefault();\n    const k = ev.deltaMode', find: L('    if (this.studyOn) return;', '    ev.preventDefault();', '    const k = ev.deltaMode'), replace: L('    ev.preventDefault();', '    const k = ev.deltaMode') },
  { file: ENGINE, marker: "this.rigMode === 'rotate' && this.studyOn", find: "      if (this.rigMode === 'rotate') {", replace: L("      if (this.rigMode === 'rotate' && this.studyOn) {", '        const f0 = this.rigFocalPx();', '        this.rigPan(-dx / f0, dy / f0, 30);', "      } else if (this.rigMode === 'rotate') {") },
  { file: ENGINE, marker: '/ free) * 0.84;', find: '/ free) * 0.95;', replace: '/ free) * 0.84;' },
  { file: ENGINE, marker: 'phoneStart(): void', find: '  private rigUnlisten(): void {', replace: PHONE_START },
  { file: CHROME, marker: 'engine.deselect(); if (p.vs.isolated)', find: '{ e.stopPropagation(); engine.deselect(); }', replace: '{ e.stopPropagation(); engine.deselect(); if (p.vs.isolated) engine.showAll(); engine.backToBody(); }' },
  { file: AS, marker: "asProblem } from './asData'", find: "import { Icon } from './States';", replace: "import { Icon } from './States';" + NL + "import { asProblem } from './asData';" },
  { file: AS, marker: 'asProblem() &&', find: AS_OLD, replace: AS_NEW },
];

let applied = 0, skipped = 0;
const texts = new Map();
for (const p of PATCHES) {
  if (!fs.existsSync(p.file)) { console.log('::warning title=Patch 26::file missing: ' + p.file); continue; }
  if (!texts.has(p.file)) texts.set(p.file, fs.readFileSync(p.file, 'utf8'));
  const text = texts.get(p.file);
  if (text.includes(p.marker)) { skipped++; continue; }
  if (!text.includes(p.find)) { console.log('::warning title=Patch 26::cannot find in ' + p.file + ': ' + p.find.slice(0, 90)); continue; }
  texts.set(p.file, text.replace(p.find, () => p.replace));
  applied++;
}
for (const [file, text] of texts) fs.writeFileSync(file, text);
console.log('Patch 26: ' + applied + ' applied, ' + skipped + ' already there.');
