// Patches for the browser version only (loaded by vite.web.config.ts, after the iPhone patches that also improve the shared viewer).
import fs from 'node:fs';

const NL = String.fromCharCode(10);
const APP = 'src/renderer/App.tsx';
const ENGINE = 'src/renderer/viewer/engine.ts';
const TISSUE = 'src/renderer/viewer/tissue.ts';
const L = (...lines) => lines.join(NL);
const INSET = "ce.setViewInsets(70, open ? Math.round(window.innerHeight * 0.56) : 150);";
const INSET_WEB = "if (window.innerWidth >= 900) ce.setViewInsets(0, 0); else ce.setViewInsets(70, open ? Math.round(window.innerHeight * 0.56) : 150);";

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
  { file: APP, marker: "from './ui/WebExtras'", find: "import { TourOverlay } from './lab/TourOverlay';", replace: L("import { TourOverlay } from './lab/TourOverlay';", "import { WebExtras } from './ui/WebExtras';") },
  { file: APP, marker: "'./web2.css'", find: "import { TourOverlay } from './lab/TourOverlay';", replace: L("import { TourOverlay } from './lab/TourOverlay';", "import './web2.css';") },
  { file: APP, marker: '<WebExtras', find: '          {toast && <div className="toast glass"', replace: L(
    "          {!phone && ui && !presentation && mode === 'explore' && <WebExtras lang={lang} boot={boot} engine={engine} vs={state} />}",
    '          {toast && <div className="toast glass"') },
  // the rail with the three tabs of the left panel (layers, regions, my list) and the info toggle
  { file: APP, marker: 'WebRail }', find: "import { WebExtras } from './ui/WebExtras';", replace: "import { WebExtras, WebRail } from './ui/WebExtras';" },
  { file: APP, marker: '<WebRail', find: '      <div className="body">', replace: L(
    '      <div className="body">',
    "        {!presentation && !phone && mode === 'explore' && <WebRail lang={lang} tab={leftTab} open={sidebarOpen} infoOpen={panels.infoOpen} onTab={(tb) => { if (sidebarOpen && leftTab === tb) setSidebarOpen(false); else { setSidebarOpen(true); setPanels({ ...panels, leftTab: tb }); } }} onInfo={() => setPanels({ ...panels, infoOpen: !panels.infoOpen })} />}") },
  // camera methods and colours
  { file: ENGINE, marker: 'cameraRotation()', find: '  courseClear(): void {', replace: CAMERA_METHODS },
  { file: TISSUE, marker: 'function tissueColorBase', find: 'export function tissueColor(layer: LayerId, s: Structure): number | null {', replace: 'export ' + COLOURS },
  { file: 'src/renderer/ui/MrcsTab.tsx', marker: 'window.innerWidth >= 900', find: INSET, replace: INSET_WEB },
  { file: 'src/renderer/ui/NerveMapTab.tsx', marker: 'window.innerWidth >= 900', find: INSET, replace: INSET_WEB },
  { file: 'src/renderer/ui/CourseTab.tsx', marker: 'window.innerWidth >= 900', find: 'ce.setViewInsets(70, h);', replace: 'if (window.innerWidth >= 900) ce.setViewInsets(0, 0); else ce.setViewInsets(70, h);' },
  // the site can leave Anatomy Standard out (VITE_NO_AS=1)
  { file: 'src/renderer/ui/asData.ts', marker: 'VITE_NO_AS', find: 'export async function loadAS(): Promise<Data | null> {', replace: L('export async function loadAS(): Promise<Data | null> {', "  if (import.meta.env.VITE_NO_AS) return null; // Anatomy Standard is not shown") },
];

let applied = 0, skipped = 0;
for (const p of PATCHES) {
  if (!fs.existsSync(p.file)) { console.log('::warning title=Web patch::file missing: ' + p.file); continue; }
  const text = fs.readFileSync(p.file, 'utf8');
  if (text.includes(p.marker)) { skipped++; continue; }
  if (!text.includes(p.find)) { console.log('::warning title=Web patch::cannot find in ' + p.file + ': ' + p.find.slice(0, 90)); continue; }
  fs.writeFileSync(p.file, text.replace(p.find, () => p.replace));
  applied++;
}
console.log('Web patch: ' + applied + ' applied, ' + skipped + ' already there.');
