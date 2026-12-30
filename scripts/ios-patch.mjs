// Applies the iPhone changes to the shared source before the iOS web build (idempotent: a change that is already there is skipped).
// Loaded by vite.ios.config.ts. Each change: file, text to find, replacement, and a marker that shows it was applied.
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';

const ENGINE = 'src/renderer/viewer/engine.ts';
const APP = 'src/renderer/App.tsx';
const QUIZ = 'src/renderer/quiz/QuizPanel.tsx';
const MAT = 'src/renderer/viewer/materials.ts';
const NL = String.fromCharCode(10);
const CR = String.fromCharCode(13);
const Q = String.fromCharCode(34);
const COARSE = "window.matchMedia('(pointer: coarse)').matches";

const PATCHES = [
  // camera: fit by what is shown from this side, so a tall body in a portrait window is big
  { file: ENGINE, marker: 'extent based fit',
    find: `    let dist = (r / Math.sin(Math.min(vHalf, hHalf))) * factor;
`,
    replace: `    // extent based fit: the width and height shown from this side decide the distance (a tall body in a portrait window is much bigger than with a bounding sphere)
    const size = box.getSize(new THREE.Vector3());
    const d0 = (keepDirection ? this.camera.position.clone().sub(this.controls.target) : new THREE.Vector3(0, 0.12, 1)).normalize();
    const shownW = Math.abs(d0.z) * size.x + Math.abs(d0.x) * size.z + Math.abs(d0.y) * size.x;
    const shownH = (1 - Math.abs(d0.y)) * size.y + Math.abs(d0.y) * size.z;
    const shownD = Math.abs(d0.z) * size.z + Math.abs(d0.x) * size.x + Math.abs(d0.y) * size.y;
    const sphereDist = r / Math.sin(Math.min(vHalf, hHalf));
    const extentDist = Math.max((shownH / 2) / Math.tan(vHalf), (shownW / 2) / Math.tan(hHalf)) + shownD / 2;
    let dist = Math.min(sphereDist, Math.max(extentDist, sphereDist * 0.4)) * factor;
` },
  // selecting a structure: more context around it, never a tight close-up (unless the detail zoom is asked for)
  { file: ENGINE, marker: '(o.detail ? 1.0 : 2.4)', find: `const factor = t.kind === 'body' ? 1.1 : t.kind === 'structure' ? (o.detail ? 0.85 : 1.5) : 1.15;`,
    replace: `const factor = t.kind === 'body' ? 1.1 : t.kind === 'structure' ? (o.detail ? 1.0 : 2.4) : 1.35;` },
  { file: ENGINE, marker: 'o.minDist ?? (t.kind', find: `(!o.forceCamera || o.minDist !== undefined), o.minDist ?? 0);`,
    replace: `(!o.forceCamera || o.minDist !== undefined), o.minDist ?? (t.kind === 'structure' && !o.detail ? 0.3 : 0));` },
  { file: ENGINE, marker: 'context dims more', find: `if (this.contextSet && this.contextSet.has(e.id)) return 0.62;`,
    replace: `if (this.contextSet && this.contextSet.has(e.id)) return 0.3; // context dims more so the selected part stands out` },
  // touch: speed, quality and cost
  { file: ENGINE, marker: 'touch: faster rotation', find: `    this.controls.rotateSpeed = 0.7;
`,
    replace: `    this.controls.rotateSpeed = 0.7;
    if (${COARSE}) { // touch: faster rotation and zoom, pinch zooms to the middle, a little more inertia
      this.controls.rotateSpeed = 1.15; this.controls.zoomSpeed = 1.3; this.controls.zoomToCursor = false; this.controls.dampingFactor = 0.12;
    }
` },
  { file: ENGINE, marker: 'Math.min(dpr, 2.5)', find: `const want = this.quality === 'high' ? Math.max(1.5, Math.min(dpr * 1.25, 2.5))`,
    replace: `const want = this.quality === 'high' ? (${COARSE} ? Math.min(dpr, 2.5) : Math.max(1.5, Math.min(dpr * 1.25, 2.5)))` },
  { file: ENGINE, marker: 'fancy && !window.matchMedia', find: `this.useComposer = this.tools.ambientOcclusion && fancy;`,
    replace: `this.useComposer = this.tools.ambientOcclusion && fancy && !${COARSE}; // no ambient occlusion pass on a phone: it costs the frame rate` },
  { file: ENGINE, marker: 'this.tools.shadows && !window', find: `this.keyLight.castShadow = fancy && this.tools.shadows;`,
    replace: `this.keyLight.castShadow = fancy && this.tools.shadows && !${COARSE};` },
  // labels: no depth read-back on touch devices (it hid every label), names for a whole region too
  { file: ENGINE, marker: 'tools.xray && !window', find: `const heavy = this.quality !== 'low' && !this.tools.xray;`,
    replace: `const heavy = this.quality !== 'low' && !this.tools.xray && !${COARSE};` },
  { file: ENGINE, marker: 'const picked = e.id', find: `      if (this.selectionId === null || (e.id !== this.selectionId && !this.selectionMembers.has(e.id))) continue;
`,
    replace: `      const picked = e.id === this.selectionId || this.selectionMembers.has(e.id);
      if (!picked && !(this.selectionId === null && this.zoom === 'region')) continue; // the selected part, or the main parts of a region you zoomed to
` },
  // double tap: the part on its own
  { file: ENGINE, marker: 'this.openApart(hit.entry.id)', find: `    if (hit.entry) { this.clickEntry(hit.entry); return; }
`,
    replace: `    if (hit.entry) {
      const now = performance.now();
      if (this.lastTap && this.lastTap.id === hit.entry.id && now - this.lastTap.t < 380) { this.lastTap = null; this.openApart(hit.entry.id); return; }
      this.lastTap = { id: hit.entry.id, t: now };
      this.clickEntry(hit.entry);
      return;
    }
` },
  // view offset: keep the model in the free part of the screen
  { file: ENGINE, marker: 'this.insetShift === 0', find: `      if (this.camera.view && this.camera.view.enabled) { this.camera.clearViewOffset(); this.invalidate(); }
`,
    replace: `      if (this.insetShift === 0) { if (this.camera.view && this.camera.view.enabled) { this.camera.clearViewOffset(); this.invalidate(); } }
      else if (!this.camera.view || !this.camera.view.enabled || this.camera.view.offsetY !== this.insetShift || this.camera.view.fullHeight !== this.viewH) { this.camera.setViewOffset(this.viewW, this.viewH, 0, this.insetShift, this.viewW, this.viewH); this.invalidate(); }
` },
  { file: ENGINE, marker: 'ny + this.insetShift', find: `this.camera.setViewOffset(this.viewW, this.viewH, nx, ny, this.viewW, this.viewH);`,
    replace: `this.camera.setViewOffset(this.viewW, this.viewH, nx, ny + this.insetShift, this.viewW, this.viewH);` },
  // new engine methods
  { file: ENGINE, marker: 'deselect(): void', find: `  private clearSelection(): void {`,
    replace: `  private insetShift = 0;
  private studyOn = false;
  private lastTap: { id: string; t: number } | null = null;

  /** Drops the selection (and a single-part view) and leaves the camera where it is. */
  deselect(): void {
    if (this.isolatedIds) { this.isolatedIds = null; this.recompute(); }
    this.clearSelection();
  }

  /** Keeps the model in the free part of the screen (phone: between the top bar and the sheet at the bottom). */
  setViewInsets(top: number, bottom: number): void {
    const shift = Math.round(Math.max(-this.viewH * 0.3, Math.min(this.viewH * 0.3, (bottom - top) / 2)));
    if (shift === this.insetShift) return;
    this.insetShift = shift;
    this.invalidate();
  }

  /** Study mode: a still picture to tap (zoom and name), no rotating. */
  setStudyMode(on: boolean): void {
    if (this.studyOn === on) return;
    this.studyOn = on;
    this.controls.enableRotate = !on;
    this.controls.enablePan = !on;
    this.emit();
  }

  /** Looks at the shown body (or body part) from one of the anatomical directions. */
  studyView(view: string): void {
    const dirs: Record<string, [number, number, number]> = {
      ventral: [0, 0.04, 1], dorsal: [0, 0.04, -1], 'lateral-left': [1, 0.04, 0], 'lateral-right': [-1, 0.04, 0], cranial: [0, 1, 0.002], caudal: [0, -1, 0.002],
    };
    const d = dirs[view] ?? [0, 0.04, 1];
    const box = this.bodyBox();
    if (box.isEmpty()) return;
    const c = box.getCenter(new THREE.Vector3());
    this.camera.position.copy(c).add(new THREE.Vector3(d[0], d[1], d[2]).normalize().multiplyScalar(3));
    this.controls.target.copy(c);
    this.setFocus({ kind: 'body' }, { record: false, keepCamera: true });
    this.fitCameraToBox(box, true, true, 1.08);
  }

  /** Double tap: the part is shown on its own and framed close. */
  openApart(id: string): void {
    this.isolateStructure(id);
    this.setFocus({ kind: 'structure', id }, { detail: true, forceCamera: true });
  }

  private clearSelection(): void {` },
  // materials: every part gets its own slight shade, so neighbours (vertebrae, ribs, muscles) can be told apart
  { file: MAT, marker: 'offsetHSL(j', find: `    m.vertexColors = hasVertexColors;
    const ph = m as THREE.MeshPhysicalMaterial;`,
    replace: `    m.vertexColors = hasVertexColors;
    { const j = hash01(seed) - 0.5; m.color.offsetHSL(j * 0.03, j * 0.12, j * 0.16); } // own shade per part
    const ph = m as THREE.MeshPhysicalMaterial;` },
  // Anatomy Standard is removed: no tab in the quiz panel
  { file: QUIZ, optional: true, find: `import { AsQuiz } from './AsQuiz';
`, replace: `` },
  { file: QUIZ, optional: true, find: `          <button role="tab" aria-selected={tab === 'as'} className={tab === 'as' ? 'selected' : ''} onClick={() => setTab('as')}>Anatomy Standard</button>
`, replace: `` },
  { file: QUIZ, optional: true, find: `      <div className="quiz-body" hidden={tab !== 'as'}>
        <AsQuiz lang={lang} data={boot.anatomyStandard} />
      </div>
`, replace: `` },
  // more ligaments: joints-extra.glb (made by scripts/blender/export_joints_missing.py) is read for the joints and ligaments layers when it is there
  { file: 'scripts/build-z-anatomy-data.mjs', marker: `'joints-extra.glb'`, find: `joints: ['joints.glb'],`, replace: `joints: ['joints.glb', 'joints-extra.glb'],` },
  { file: 'scripts/build-z-anatomy-data.mjs', marker: `'joints-extra.glb', 'insertions.glb'`, find: `new Set(['insertions.glb', `, replace: `new Set(['joints-extra.glb', 'insertions.glb', ` },
  { file: 'data/layers.json', marker: 'joints-extra.glb', all: true, find: `"modelFile": "joints.glb",`, replace: `"modelFile": "joints.glb",\n   "extraModelFiles": ["joints-extra.glb"],` },
  // every layer can read its own -extra.glb (made by scripts/blender/export_missing_parts.py)
  { file: 'scripts/build-z-anatomy-data.mjs', marker: `'skeleton-extra.glb'`, find: `skeleton: ['skeleton.glb'],`, replace: `skeleton: ['skeleton.glb', 'skeleton-extra.glb'], ` },
  { file: 'scripts/build-z-anatomy-data.mjs', marker: `'muscles-extra.glb'`, find: `muscles: ['muscles.glb'],`, replace: `muscles: ['muscles.glb', 'muscles-extra.glb'], ` },
  { file: 'scripts/build-z-anatomy-data.mjs', marker: `'vessels-extra.glb'`, find: `vessels: ['vessels.glb'],`, replace: `vessels: ['vessels.glb', 'vessels-extra.glb'], ` },
  { file: 'scripts/build-z-anatomy-data.mjs', marker: `'nerves-extra.glb'`, find: `nerves: ['nerves.glb'],`, replace: `nerves: ['nerves.glb', 'nerves-extra.glb'], ` },
  { file: 'scripts/build-z-anatomy-data.mjs', marker: `'organs-extra.glb'`, find: `organs: ['organs.glb', 'lymphoid.glb'],`, replace: `organs: ['organs.glb', 'lymphoid.glb', 'organs-extra.glb'], ` },
  { file: 'scripts/build-z-anatomy-data.mjs', marker: `'organs-extra.glb', 'joints-extra.glb'`, find: `new Set(['joints-extra.glb', `, replace: `new Set(['skeleton-extra.glb', 'muscles-extra.glb', 'vessels-extra.glb', 'nerves-extra.glb', 'organs-extra.glb', 'joints-extra.glb', ` },
  { file: 'data/layers.json', marker: 'skeleton-extra.glb', find: `"modelFile": "skeleton.glb",`, replace: `"modelFile": "skeleton.glb",\n   "extraModelFiles": ["skeleton-extra.glb"],` },
  { file: 'data/layers.json', marker: 'muscles-extra.glb', find: `"modelFile": "muscles.glb",`, replace: `"modelFile": "muscles.glb",\n   "extraModelFiles": ["muscles-extra.glb"],` },
  { file: 'data/layers.json', marker: 'nerves-extra.glb', find: `"modelFile": "nerves.glb",`, replace: `"modelFile": "nerves.glb",\n   "extraModelFiles": ["nerves-extra.glb"],` },
  { file: 'data/layers.json', marker: 'vessels-extra.glb', find: `"modelFile": "vessels.glb",`, replace: `"modelFile": "vessels.glb",\n   "extraModelFiles": ["vessels-extra.glb"],` },
  { file: 'data/layers.json', marker: 'organs-extra.glb', find: `"lymphoid.glb"`, replace: `"lymphoid.glb", "organs-extra.glb"` },
  // BodyParts3D: the parts Z-Anatomy does not have (made by scripts/bodyparts3d-extra.mjs) are read as <layer>-bp.glb
  { file: 'scripts/build-z-anatomy-data.mjs', marker: `'skeleton-bp.glb'`, find: `'skeleton-extra.glb'],`, replace: `'skeleton-extra.glb', 'skeleton-bp.glb'],` },
  { file: 'scripts/build-z-anatomy-data.mjs', marker: `'muscles-bp.glb'`, find: `'muscles-extra.glb'],`, replace: `'muscles-extra.glb', 'muscles-bp.glb'],` },
  { file: 'scripts/build-z-anatomy-data.mjs', marker: `'vessels-bp.glb'`, find: `'vessels-extra.glb'],`, replace: `'vessels-extra.glb', 'vessels-bp.glb'],` },
  { file: 'scripts/build-z-anatomy-data.mjs', marker: `'nerves-bp.glb'`, find: `'nerves-extra.glb'],`, replace: `'nerves-extra.glb', 'nerves-bp.glb'],` },
  { file: 'scripts/build-z-anatomy-data.mjs', marker: `'joints-bp.glb'`, find: `'joints-extra.glb'],`, replace: `'joints-extra.glb', 'joints-bp.glb'],` },
  { file: 'scripts/build-z-anatomy-data.mjs', marker: `'organs-bp.glb'`, find: `'organs-extra.glb'],`, replace: `'organs-extra.glb', 'organs-bp.glb'],` },
  { file: 'scripts/build-z-anatomy-data.mjs', marker: `new Set(['skeleton-bp.glb', `, find: `new Set(['skeleton-extra.glb', `, replace: `new Set(['skeleton-bp.glb', 'muscles-bp.glb', 'vessels-bp.glb', 'nerves-bp.glb', 'joints-bp.glb', 'organs-bp.glb', 'skeleton-extra.glb', ` },
  { file: 'data/layers.json', marker: 'skeleton-bp.glb', find: `${Q}skeleton-extra.glb${Q}]`, replace: `${Q}skeleton-extra.glb${Q}, ${Q}skeleton-bp.glb${Q}]` },
  { file: 'data/layers.json', marker: 'joints-bp.glb', all: true, find: `${Q}joints-extra.glb${Q}]`, replace: `${Q}joints-extra.glb${Q}, ${Q}joints-bp.glb${Q}]` },
  { file: 'data/layers.json', marker: 'muscles-bp.glb', find: `${Q}muscles-extra.glb${Q}]`, replace: `${Q}muscles-extra.glb${Q}, ${Q}muscles-bp.glb${Q}]` },
  { file: 'data/layers.json', marker: 'nerves-bp.glb', find: `${Q}nerves-extra.glb${Q}]`, replace: `${Q}nerves-extra.glb${Q}, ${Q}nerves-bp.glb${Q}]` },
  { file: 'data/layers.json', marker: 'vessels-bp.glb', find: `${Q}vessels-extra.glb${Q}]`, replace: `${Q}vessels-extra.glb${Q}, ${Q}vessels-bp.glb${Q}]` },
  { file: 'data/layers.json', marker: 'organs-bp.glb', find: `${Q}organs-extra.glb${Q}`, replace: `${Q}organs-extra.glb${Q}, ${Q}organs-bp.glb${Q}` },
  // colours by tissue (bone ivory, muscle red, tendon pearl, ligament pale yellow, nerve yellow, artery red, vein blue, own colour per organ)
  { file: ENGINE, marker: "from './tissue'", find: `import { kindOf, makeMaterial } from './materials';`, replace: `import { kindOf, makeMaterial } from './materials';\nimport { applyTissue } from './tissue';` },
  { file: ENGINE, marker: 'applyTissue(mat, rt.info.id, s);', find: `      m.material = mat; m.castShadow = true; m.receiveShadow = true; m.userData.entryId = s.id;`,
    replace: `      applyTissue(mat, rt.info.id, s);\n      m.material = mat; m.castShadow = true; m.receiveShadow = true; m.userData.entryId = s.id;` },
  // the phone layout
  { file: APP, marker: `from './ui/PhoneChrome'`, find: `import { LoadingBar, NavBar, Notices, StatsPanel } from './ui/Overlays';`,
    replace: `import { LoadingBar, NavBar, Notices, StatsPanel } from './ui/Overlays';
import { PhoneChrome, usePhone } from './ui/PhoneChrome';` },
  { file: APP, marker: `const phone = usePhone();`, find: `  const [presentation, setPresentation] = useState(false);`,
    replace: `  const [presentation, setPresentation] = useState(false);
  const phone = usePhone();` },
  { file: APP, marker: `(phone ? ' phone' : '')`, find: `<div className={'app' + (presentation ? ' presentation' : '')}>`,
    replace: `<div className={'app' + (presentation ? ' presentation' : '') + (phone ? ' phone' : '')}>` },
  { file: APP, marker: `{!presentation && !phone && (`, find: `      {!presentation && (
        <TopBar`, replace: `      {!presentation && !phone && (
        <TopBar` },
  { file: APP, marker: `!presentation && !phone && sidebarOpen`, find: `{!presentation && sidebarOpen && (`, replace: `{!presentation && !phone && sidebarOpen && (` },
  { file: APP, marker: `!presentation && !phone && panels.infoOpen`, find: `{!presentation && panels.infoOpen && mode === 'explore' && (`, replace: `{!presentation && !phone && panels.infoOpen && mode === 'explore' && (` },
  { file: APP, marker: `!presentation && !phone && <footer`, find: `{!presentation && <footer className="footer">`, replace: `{!presentation && !phone && <footer className="footer">` },
  { file: APP, marker: `<PhoneChrome`, find: `          {toast && <div className="toast glass"`,
    replace: `          {phone && ui && !presentation && (
            <PhoneChrome lang={lang} boot={boot} vs={state} engine={engine} mode={mode} selectionId={selectionId} nameDisplay={settings.nameDisplay}
              layers={<LeftPanel lang={lang} boot={boot} vs={state} engine={engine} progress={progress} thumbs={thumbs} tab={leftTab} onTab={(tab) => setPanels({ ...panels, leftTab: tab })} onPick={(id) => void goToStructure(id, false)} />}
              info={<InfoPanel lang={lang} engine={engine} boot={boot} selectionId={selectionId} nameDisplay={settings.nameDisplay} pronunciation={settings.pronunciation} voicesReady={voicesReady} progress={progress} loading={!ui}
                onToggleFavorite={(id) => op({ type: 'toggleFavorite', id })} onToggleLearned={(id) => op({ type: 'setLearned', id, learned: !progress.learned[id] })} onClose={() => engine.deselect()} />}
              tools={<ToolsPanel lang={lang} boot={boot} vs={state} engine={engine} />}
              modePanel={mode !== 'explore' && quiz ? (
                <Suspense fallback={<Skeleton lines={6} label={t(lang, 'loading')} />}>
                  {mode === 'quiz'
                    ? <QuizPanel lang={lang} boot={boot} engine={engine} quiz={quiz} updateQuiz={updateQuiz} onExit={exitQuiz} onToast={setToast} />
                    : <Flashcards lang={lang} boot={boot} engine={engine} quiz={quiz} updateQuiz={updateQuiz} onExit={exitQuiz} />}
                </Suspense>
              ) : null}
              onSearch={() => setDialog('palette')} onQuiz={() => (mode === 'quiz' ? exitQuiz() : enterQuiz())} onFlash={() => (mode === 'flash' ? exitQuiz() : enterFlash())}
              onSettings={() => setDialog('settings')} onAbout={() => setDialog('about')}
              onLanguage={() => update({ language: lang === 'nl' ? 'en' : 'nl' })} onTour={() => { void import('./extras/tour3d').then(m => m.startTour3d(true)); }}
            />
          )}
          {toast && <div className="toast glass"` },
];

const annotate = (title, text) => console.log('::error title=' + title + '::' + String(text).split('%').join('%25').split(CR).join('%0D').split(NL).join('%0A'));
let applied = 0;
let skipped = 0;
for (const p of PATCHES) {
  if (!fs.existsSync(p.file)) { if (p.optional) { skipped++; continue; } annotate('iOS patch: file missing', p.file); process.exit(1); }
  const text = fs.readFileSync(p.file, 'utf8');
  if (p.marker && text.includes(p.marker)) { skipped++; continue; }
  if (!text.includes(p.find)) {
    if (p.optional) { skipped++; continue; }
    annotate('iOS patch does not fit', p.file + ': cannot find' + NL + p.find.slice(0, 160));
    process.exit(1);
  }
  fs.writeFileSync(p.file, p.all ? text.split(p.find).join(p.replace) : text.replace(p.find, () => p.replace));
  applied++;
}
console.log('iOS patch: ' + applied + ' applied, ' + skipped + ' already there.');

// BodyParts3D files in the repository: make the <layer>-bp.glb files with the parts Z-Anatomy does not have (skipped when the fit is poor).
if (fs.existsSync('models/bodyparts3D/bodyparts3d_isa_element_parts.json') && fs.existsSync('scripts/bodyparts3d-extra.mjs')) {
  try {
    execFileSync(process.execPath, ['--max-old-space-size=4096', 'scripts/bodyparts3d-extra.mjs'], { stdio: 'inherit' });
  } catch (e) {
    console.log('::warning title=BodyParts3D::the extra parts could not be made. ' + String(e).split(NL).join(' '));
  }
}

// With the extra ligament file in the repository the data files are made again, so the new parts get entries.
if (['joints', 'skeleton', 'muscles', 'vessels', 'nerves', 'organs'].some((n) => fs.existsSync('models/z-anatomy/' + n + '-extra.glb') || fs.existsSync('models/z-anatomy/' + n + '-bp.glb')) && fs.existsSync('scripts/build-z-anatomy-data.mjs')) {
  try {
    execFileSync(process.execPath, ['scripts/build-z-anatomy-data.mjs'], { stdio: 'inherit' });
    console.log('iOS patch: data made again with the -extra.glb files.');
  } catch (e) {
    console.log('::warning title=Extra ligaments::the data could not be made again; the old data is used. ' + String(e).split(NL).join(' '));
  }
}
