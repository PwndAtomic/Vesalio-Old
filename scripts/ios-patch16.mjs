// Sixteenth set of patches (shared by the iPhone and browser builds): camera methods (view cube, zoom, turn), the tissue colours of Live Anatomy Atlas, the same colours in the layer legend, and a small view cube on the phone.
import fs from 'node:fs';

const NL = String.fromCharCode(10);
const APP = 'src/renderer/App.tsx';
const ENGINE = 'src/renderer/viewer/engine.ts';
const TISSUE = 'src/renderer/viewer/tissue.ts';
const PHONE = 'src/renderer/ui/PhoneChrome.tsx';
const L = (...lines) => lines.join(NL);

// Camera methods for the on-screen controls and the view cube.
const CAMERA_METHODS = L(
  '  /** On-screen controls: rotation part of the camera view matrix (world to view), row by row, for the view cube. */',
  '  cameraRotation(): number[] {',
  '    const e = this.camera.matrixWorldInverse.elements;',
  '    return [e[0], e[4], e[8], e[1], e[5], e[9], e[2], e[6], e[10]];',
  '  }',
  '',
  '  /** View cube: look at the target from this direction (anatomical: +z front, +x left of the body, +y up), keeping the distance. */',
  '  lookFrom(x: number, y: number, z: number): void {',
  '    const t = this.controls.target.clone();',
  '    const len = Math.max(0.05, this.camera.position.distanceTo(t));',
  '    const d = new THREE.Vector3(x, y, z);',
  '    if (d.lengthSq() < 1e-9) return;',
  '    this.flyTo(t.clone().addScaledVector(d.normalize(), len), t);',
  '  }',
  '',
  '  /** Zoom buttons: factor below 1 comes closer, above 1 goes further away (never beyond the zoom limit). */',
  '  zoomBy(f: number): void {',
  '    const t = this.controls.target.clone();',
  '    const off = this.camera.position.clone().sub(t);',
  '    const len = Math.min(3.6, Math.max(0.05, off.length() * f));',
  '    this.flyTo(t.clone().addScaledVector(off.normalize(), len), t);',
  '  }',
  '',
  '  /** Turn buttons: orbit around the vertical axis through the target. */',
  '  orbitBy(deg: number): void {',
  '    const t = this.controls.target.clone();',
  '    const off = this.camera.position.clone().sub(t);',
  '    off.applyAxisAngle(new THREE.Vector3(0, 1, 0), THREE.MathUtils.degToRad(deg));',
  '    this.flyTo(t.clone().add(off), t);',
  '  }',
  '',
  '  courseClear(): void {');

// Tissue colours of Live Anatomy Atlas (layerColors.ts): muted bone, amber nerves, red arteries, blue veins, pink tendons, lilac sheaths, ochre bile ducts.
const COLOURS = L(
  'function tissueColor(layer: LayerId, s: Structure): number | null {',
  '  const base = tissueColorBase(layer, s);',
  '  const text = `${s.latin} ${s.category} ${s.dutchSynonyms.join(\' \')}`;',
  '  if (/bursa/i.test(text)) return 0xe0a07a;',
  '  if (/vagina synovialis|tendon sheath|\\bsheath/i.test(text)) return 0xa99bd1;',
  '  if (/vesica biliaris|gallbladder|ductus (cysticus|choledochus|hepaticus)|bile duct/i.test(text)) return 0x8e9a3a;',
  '  if (base === null) return null;',
  '  switch (layer) {',
  '    case \'skeleton\': return base === 0xf4f1e6 || base === 0xb9d0e2 ? base : 0xc8ba9d;',
  '    case \'joints\': return base === 0xf2d98a || base === 0xe6cfc0 ? base : 0x9dbac6;',
  '    case \'ligaments\': return 0xaba08a;',
  '    case \'muscles\': return /^(tendo|tendines|tendin|aponeurosis|fascia|retinacul|raphe|linea alba|vagina|ligament)|\\btendo\\b|\\baponeur/i.test(s.latin) ? 0xe3bbaf : 0xb05b5c;',
  '    case \'nerves\': return base === 0xf2d95c ? 0xc98508 : base;',
  '    case \'vessels\': return base === 0xd1352c ? 0xc53644 : base === 0x3b5bb8 ? 0x2f65aa : base === 0xcfe08a ? 0x5c8d5a : base;',
  '    default: return base;',
  '  }',
  '}',
  '',
  'function tissueColorBase(layer: LayerId, s: Structure): number | null {');

const PATCHES = [
  { file: APP, marker: "from './ui/PhoneCube'", find: "import { TourOverlay } from './lab/TourOverlay';", replace: L("import { TourOverlay } from './lab/TourOverlay';", "import { PhoneCube } from './ui/PhoneCube';") },
  { file: APP, marker: '<PhoneCube', find: '          {toast && <div className="toast glass"', replace: L(
    "          {phone && ui && mode === 'explore' && <PhoneCube lang={lang} engine={engine} />}",
    '          {toast && <div className="toast glass"') },
  { file: ENGINE, marker: 'cameraRotation()', find: '  courseClear(): void {', replace: CAMERA_METHODS },
  { file: TISSUE, marker: 'function tissueColorBase', find: 'export function tissueColor(layer: LayerId, s: Structure): number | null {', replace: 'export ' + COLOURS },
  { file: PHONE, marker: "en: 'Skeleton', color: 0xc8ba9d", find: "en: 'Skeleton', color: 0xe8dcc0", replace: "en: 'Skeleton', color: 0xc8ba9d" },
  { file: PHONE, marker: "en: 'Joints', color: 0x9dbac6", find: "en: 'Joints', color: 0xb9d0e2", replace: "en: 'Joints', color: 0x9dbac6" },
  { file: PHONE, marker: "en: 'Ligaments', color: 0xaba08a", find: "en: 'Ligaments', color: 0xf2e6b0", replace: "en: 'Ligaments', color: 0xaba08a" },
  { file: PHONE, marker: "en: 'Muscles', color: 0xb05b5c", find: "en: 'Muscles', color: 0xa8322c", replace: "en: 'Muscles', color: 0xb05b5c" },
  { file: PHONE, marker: "en: 'Vessels', color: 0xc53644", find: "en: 'Vessels', color: 0xd1352c", replace: "en: 'Vessels', color: 0xc53644" },
  { file: PHONE, marker: "en: 'Nerves', color: 0xc98508", find: "en: 'Nerves', color: 0xf2d95c", replace: "en: 'Nerves', color: 0xc98508" },
];

let applied = 0, skipped = 0;
for (const p of PATCHES) {
  if (!fs.existsSync(p.file)) { console.log('::warning title=Patch 16::file missing: ' + p.file); continue; }
  const text = fs.readFileSync(p.file, 'utf8');
  if (text.includes(p.marker)) { skipped++; continue; }
  if (!text.includes(p.find)) { console.log('::warning title=Patch 16::cannot find in ' + p.file + ': ' + p.find.slice(0, 90)); continue; }
  fs.writeFileSync(p.file, text.replace(p.find, () => p.replace));
  applied++;
}
console.log('Patch 16: ' + applied + ' applied, ' + skipped + ' already there.');
