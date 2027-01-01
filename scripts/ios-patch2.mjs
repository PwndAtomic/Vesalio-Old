// Second set of iPhone patches: the separate BodyParts3D model (the switch sits in the top bar, see PhoneChrome.tsx), labels only on tap, a faster parts list
// and the Atlas tab (Anatomy Standard pages and pictures of a structure from the 3D model, see ui/AtlasHub.tsx).
// Makes models/bodyparts3d-set/*.glb and data-bp/*.json from models/bodyparts3D (scripts/bodyparts3d-model.mjs) and teaches the app to read them.
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';

const ENGINE = 'src/renderer/viewer/engine.ts';
const SHIM = 'src/renderer/ios/osteoShim.ts';
const NL = String.fromCharCode(10);
const BT = String.fromCharCode(96);
const Q = String.fromCharCode(39);

const PATCHES = [
  { file: ENGINE, marker: "modelFolder === 'bodyparts3d-set'", find: "const zana = rt.info.modelFolder === 'z-anatomy';", replace: "const zana = rt.info.modelFolder === 'z-anatomy' || rt.info.modelFolder === 'bodyparts3d-set';" },
  { file: SHIM, marker: 'const dataDir = ', find: 'async function json<T>(url: string): Promise<T> {', replace: "const dataDir = (): string => { const selected=new URLSearchParams(location.search).get('model-set'); let saved='';try{saved=localStorage.getItem('osteo.modelSet')||'';}catch{} return (selected==='bodyparts3d'||(selected!=='z-anatomy'&&saved==='bodyparts3d'))?'data-bp':'data'; };" + NL + 'async function json<T>(url: string): Promise<T> {' },
  { file: SHIM, marker: "dataDir() + '/layers.json'", find: "json<{ layers: LayerDef[] }>('data/layers.json')", replace: "json<{ layers: LayerDef[] }>(dataDir() + '/layers.json')" },
  { file: SHIM, marker: BT + '${dataDir()}/${def.dataFile}' + BT, find: BT + 'data/${def.dataFile}' + BT, replace: BT + '${dataDir()}/${def.dataFile}' + BT },
  { file: SHIM, marker: "dataDir() + '/regions.json'", find: "('data/regions.json')", replace: "(dataDir() + '/regions.json')" },
  { file: SHIM, marker: "dataDir() + '/landmarks.json'", find: "('data/landmarks.json')", replace: "(dataDir() + '/landmarks.json')" },
  { file: SHIM, marker: "dataDir() + '/landmark-anchors.default.json'", find: "('data/landmark-anchors.default.json')", replace: "(dataDir() + '/landmark-anchors.default.json')" },
  // labels: only the part you tapped gets a label (no names for a whole region)
  { file: ENGINE, marker: '// a label only for the part you tapped', find: "      if (!picked && !(this.selectionId === null && this.zoom === 'region')) continue; // the selected part, or the main parts of a region you zoomed to", replace: "      if (!picked) continue; // a label only for the part you tapped" },
  // lists: no 3D thumbnails in the phone sheets (each one was a render of the whole scene) and long lists are shown in steps
  { file: 'src/renderer/App.tsx', marker: 'progress={progress} thumbs={null} tab={leftTab}', find: 'layers={<LeftPanel lang={lang} boot={boot} vs={state} engine={engine} progress={progress} thumbs={thumbs} tab={leftTab}', replace: 'layers={<LeftPanel lang={lang} boot={boot} vs={state} engine={engine} progress={progress} thumbs={null} tab={leftTab}' },
  { file: 'src/renderer/ui/LeftPanel.tsx', marker: 'listLimit', find: '  const [openRegion, setOpenRegion] = useState<string | null>(null);', replace: '  const [openRegion, setOpenRegion] = useState<string | null>(null);' + NL + '  const [listLimit, setListLimit] = useState(60);' },
  { file: 'src/renderer/ui/LeftPanel.tsx', marker: 'items.slice(0, listLimit)', find: '<ul className="structure-list">{items.map((s) => <li key={s.id}><StructureButton s={s} lang={lang} active={vs.selectionId === s.id} onPick={onPick} thumbs={thumbs} /></li>)}</ul>}',
    replace: '<ul className="structure-list">{items.slice(0, listLimit).map((s) => <li key={s.id}><StructureButton s={s} lang={lang} active={vs.selectionId === s.id} onPick={onPick} thumbs={thumbs} /></li>)}{items.length > listLimit && <li><button className="tree-btn" onClick={() => setListLimit((n) => n + 120)}>{lang === ' + Q + 'nl' + Q + ' ? ' + Q + 'Toon meer' + Q + ' : ' + Q + 'Show more' + Q + '} ({items.length - listLimit})</button></li>}</ul>}' },
  { file: 'src/renderer/phone2.css', marker: '.sheet .thumb { display: none; }', find: '/* top bar */', replace: '/* lists in the sheets: no thumbnails, cheap off-screen rows */' + NL + '.sheet .thumb { display: none; } .sheet .structure-list li { content-visibility: auto; contain-intrinsic-size: auto 44px; }' + NL + NL + '/* top bar */' },
  // Atlas tab: a picture of the structure from the 3D model (several views) with the positions of its landmarks, for the atlas pages and their quiz
  { file: ENGINE, marker: "dir: THREE.Vector3 | null = null", find: "  renderThumbnail(target: FocusTarget, size = 160, layer: LayerId = 'skeleton'): string | null {", replace: "  renderThumbnail(target: FocusTarget, size = 160, layer: LayerId = 'skeleton', dir: THREE.Vector3 | null = null, out: { cam?: THREE.PerspectiveCamera } | null = null): string | null {" },
  { file: ENGINE, marker: 'const viewDir = dir ?', find: "    cam.position.copy(sphere.center).addScaledVector(new THREE.Vector3(0, 0.12, 1).normalize(), (r / Math.sin(THREE.MathUtils.degToRad(14))) * 1.08);" + NL + "    cam.lookAt(sphere.center);" + NL + "    cam.updateMatrixWorld(true);",
    replace: "    const viewDir = dir ? dir.clone().normalize() : new THREE.Vector3(0, 0.12, 1).normalize();" + NL + "    if (Math.abs(viewDir.y) > 0.95) cam.up.set(0, 0, -Math.sign(viewDir.y));" + NL + "    cam.position.copy(sphere.center).addScaledVector(viewDir, (r / Math.sin(THREE.MathUtils.degToRad(14))) * 1.08);" + NL + "    cam.lookAt(sphere.center);" + NL + "    cam.updateMatrixWorld(true);" + NL + "    if (out) out.cam = cam;" },
  { file: ENGINE, marker: 'atlasView(id: string', find: '  hasEntry(id: string): boolean { return this.entries.has(id); }',
    replace: [
      '  /** One view of a structure for the atlas: a clean picture plus the screen positions of its landmarks that can be seen from there. */',
      '  atlasView(id: string, dir: [number, number, number], size = 720): { url: string; points: { key: string; latin: string; x: number; y: number }[] } | null {',
      '    const e = this.entries.get(id);',
      '    if (!e) return null;',
      '    const out: { cam?: THREE.PerspectiveCamera } = {};',
      "    const url = this.renderThumbnail({ kind: 'structure', id }, size, e.layer, new THREE.Vector3(dir[0], dir[1], dir[2]), out);",
      '    if (!url || !out.cam) return null;',
      '    const cam = out.cam;',
      '    const ids = e.structure.members && e.structure.members.length ? e.structure.members : [id];',
      '    const meshes: THREE.Object3D[] = [];',
      '    for (const m of ids) { const x = this.entries.get(m); if (x) meshes.push(...x.meshes); }',
      '    const rc = new THREE.Raycaster();',
      '    const points: { key: string; latin: string; x: number; y: number }[] = [];',
      '    const v = new THREE.Vector3(), d = new THREE.Vector3();',
      '    for (const m of this.markers) {',
      '      if (!ids.includes(m.entryId)) continue;',
      '      m.mesh.updateWorldMatrix(true, false);',
      '      m.mesh.getWorldPosition(v);',
      '      const dist = cam.position.distanceTo(v);',
      '      d.copy(v).sub(cam.position).normalize();',
      '      rc.set(cam.position, d); rc.near = 0; rc.far = dist * 1.5;',
      '      const hit = rc.intersectObjects(meshes, false)[0];',
      '      if (hit && hit.distance < dist - Math.max(0.002, dist * 0.02)) continue;',
      '      const p = v.clone().project(cam);',
      '      if (Math.abs(p.x) > 1 || Math.abs(p.y) > 1) continue;',
      '      points.push({ key: m.key, latin: m.latin, x: (p.x * 0.5 + 0.5) * size, y: (1 - (p.y * 0.5 + 0.5)) * size });',
      '    }',
      '    return { url, points };',
      '  }',
      '',
      '  hasEntry(id: string): boolean { return this.entries.has(id); }',
    ].join(NL) },
  { file: 'src/renderer/ui/PhoneChrome.tsx', marker: "from './AtlasHub'", find: "import { Icon } from './States';", replace: "import { Icon } from './States';" + NL + "import { AtlasHub } from './AtlasHub';" },
  { file: 'src/renderer/ui/PhoneChrome.tsx', marker: "| 'study' | 'atlas'", find: "type SheetId = 'layers' | 'more' | 'info' | 'quiz' | 'learn' | 'study';", replace: "type SheetId = 'layers' | 'more' | 'info' | 'quiz' | 'learn' | 'study' | 'atlas';" },
  { file: 'src/renderer/ui/PhoneChrome.tsx', marker: "id: 'atlas', label", find: "    { id: 'layers', label: nl ? 'Lagen' : 'Layers', icon: 'layers', active: sheet === 'layers', run: () => open('layers') },",
    replace: "    { id: 'atlas', label: 'Atlas', icon: 'book', active: sheet === 'atlas', run: () => open('atlas') }," + NL + "    { id: 'layers', label: nl ? 'Lagen' : 'Layers', icon: 'layers', active: sheet === 'layers', run: () => open('layers') }," },
  { file: 'src/renderer/ui/PhoneChrome.tsx', marker: "sheet === 'atlas' && <AtlasHub", find: "      <nav className=\"tabbar\" aria-label={nl ? 'Hoofdmenu' : 'Main menu'}>",
    replace: "      {sheet === 'atlas' && <AtlasHub lang={lang} boot={p.boot} engine={engine} onClose={() => setSheet(null)} onShow3D={(id) => { setSheet(null); engine.focusTarget({ kind: 'structure', id }); }} />}" + NL + "      <nav className=\"tabbar\" aria-label={nl ? 'Hoofdmenu' : 'Main menu'}>" },
  { file: 'src/renderer/ui/States.tsx', marker: 'book:', find: "  info: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zm0 7v5m0-8h.010'," + NL + "};", replace: "  info: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zm0 7v5m0-8h.010'," + NL + "  book: 'M4 5.500A2.500 2.500 0 0 1 6.500 3H20v15H6.500A2.500 2.500 0 0 0 4 20.500v-15zM4 20.500A2.500 2.500 0 0 0 6.500 23H20v-5M9 7h7M9 11h5'," + NL + "};" },
  // the Atlas list can show a source switch above its search box (Anatomy Standard / 3D model)
  { file: 'src/renderer/ui/Atlas.tsx', marker: 'type ReactNode', find: "import { useEffect, useMemo, useRef, useState } from 'react';", replace: "import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';" },
  { file: 'src/renderer/ui/Atlas.tsx', marker: 'switcher?: ReactNode', find: 'onShow3D: (id: string) => void }' + NL, replace: 'onShow3D: (id: string) => void; switcher?: ReactNode }' + NL },
  { file: 'src/renderer/ui/Atlas.tsx', marker: 'onShow3D, switcher }', find: 'export function Atlas({ lang, boot, engine, onClose, onShow3D }: Props) {', replace: 'export function Atlas({ lang, boot, engine, onClose, onShow3D, switcher }: Props) {' },
  { file: 'src/renderer/ui/Atlas.tsx', marker: '{switcher}', find: '      <div className="atlas-search">', replace: '      {switcher}' + NL + '      <div className="atlas-search">' },
];

let applied = 0, skipped = 0;
for (const p of PATCHES) {
  if (!fs.existsSync(p.file)) { console.log('::warning title=BodyParts3D switch::file missing: ' + p.file); continue; }
  const text = fs.readFileSync(p.file, 'utf8');
  if (text.includes(p.marker)) { skipped++; continue; }
  if (!text.includes(p.find)) { console.log('::warning title=BodyParts3D switch::cannot find in ' + p.file + ': ' + p.find.slice(0, 80)); continue; }
  fs.writeFileSync(p.file, text.replace(p.find, () => p.replace));
  applied++;
}
console.log('BodyParts3D switch: ' + applied + ' applied, ' + skipped + ' already there.');

if (fs.existsSync('models/bodyparts3D/bodyparts3d_isa_element_parts.json') && fs.existsSync('scripts/bodyparts3d-model.mjs')) {
  try {
    execFileSync(process.execPath, ['--max-old-space-size=4096', 'scripts/bodyparts3d-model.mjs'], { stdio: 'inherit' });
  } catch (e) {
    console.log('::warning title=BodyParts3D model::the model could not be made. ' + String(e).split(NL).join(' '));
  }
}
