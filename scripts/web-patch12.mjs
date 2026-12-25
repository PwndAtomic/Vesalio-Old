// Twelfth browser patch (PC site only): MOVE mode, in the spirit of the Explore view of Anatomy Studio (MIT licence, github.com/anaba5is/anatomy-studio).
// The idea is the same (separate the parts and move them around); the code is written for this engine, nothing is copied.
// What it adds:
//   - a Move button in the right dock: while it is on, dragging a part moves THAT part loose (in the plane facing the camera) instead of turning the view; dragging empty space still turns the view.
//   - the moves come on top of the Spread slider, so you can pull everything apart first and then place single parts where you want them.
//   - a button that puts every moved part back.
//   - the progress of loading all layers is a tall vertical bar just left of the right dock, from the bottom to the top of the screen; it is gone when everything is loaded
//     (src/renderer/loadbar.css hides the wide horizontal bar on the computer layout).
// Parts are only moved for display (rigid translation, in world coordinates); the models and the data are not changed. Moves are not saved: a reload puts everything back.
import fs from 'node:fs';

const NL = String.fromCharCode(10);
const ENGINE = 'src/renderer/viewer/engine.ts';
const EXTRAS = 'src/renderer/ui/WebExtras.tsx';

const ENGINE_CODE = [
  'private selectionMembers = new Set<string>();',
  '  // web-patch12 move: drag parts loose',
  '  private moveMode = false;',
  '  private readonly userMoves = new Map<string, THREE.Vector3>();',
  '  private moveDrag: { id: string; plane: THREE.Plane; start: THREE.Vector3; base: THREE.Vector3 } | null = null;',
  '',
  '  private readonly onMoveDown = (ev: PointerEvent): void => {',
  '    if (!this.moveMode || this.quizMode || ev.button !== 0 || ev.target !== this.renderer.domElement) return;',
  '    const hit = this.pick(ev.clientX, ev.clientY);',
  '    if (!hit.entry || !hit.point) return; // empty space: the view turns as usual',
  '    ev.stopImmediatePropagation();',
  '    ev.preventDefault();',
  '    this.cancelFlight();',
  '    const dir = this.camera.getWorldDirection(new THREE.Vector3());',
  '    const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(dir, hit.point);',
  '    this.moveDrag = { id: hit.entry.id, plane, start: hit.point.clone(), base: (this.userMoves.get(hit.entry.id) ?? new THREE.Vector3()).clone() };',
  '    try { this.renderer.domElement.setPointerCapture(ev.pointerId); } catch { /* capture not available */ }',
  "    this.renderer.domElement.style.cursor = 'grabbing';",
  '    this.labels.setHover(null, 0, 0);',
  '  };',
  '',
  '  private readonly onMoveMove = (ev: PointerEvent): void => {',
  '    const d = this.moveDrag;',
  '    if (!d) return;',
  '    const rect = this.renderer.domElement.getBoundingClientRect();',
  '    this.raycaster.setFromCamera(new THREE.Vector2(((ev.clientX - rect.left) / rect.width) * 2 - 1, -((ev.clientY - rect.top) / rect.height) * 2 + 1), this.camera);',
  '    const p = new THREE.Vector3();',
  '    if (!this.raycaster.ray.intersectPlane(d.plane, p)) return;',
  '    this.userMoves.set(d.id, d.base.clone().add(p.sub(d.start)));',
  '    this.applyExplode();',
  '    this.shadowDirty = true;',
  '    this.invalidate();',
  '  };',
  '',
  '  private readonly onMoveUp = (ev: PointerEvent): void => {',
  '    if (!this.moveDrag) return;',
  '    this.moveDrag = null;',
  '    try { this.renderer.domElement.releasePointerCapture(ev.pointerId); } catch { /* nothing captured */ }',
  '    this.labelsDirty = true;',
  '    this.invalidate();',
  '  };',
  '',
  '  /** Move mode on: dragging a part moves that part. Off: dragging turns the view again. */',
  '  setMoveMode(on: boolean): void {',
  '    this.moveMode = on;',
  '    if (on) {',
  "      window.addEventListener('pointerdown', this.onMoveDown, true);",
  "      window.addEventListener('pointermove', this.onMoveMove);",
  "      window.addEventListener('pointerup', this.onMoveUp);",
  "      window.addEventListener('pointercancel', this.onMoveUp);",
  '    } else {',
  "      window.removeEventListener('pointerdown', this.onMoveDown, true);",
  "      window.removeEventListener('pointermove', this.onMoveMove);",
  "      window.removeEventListener('pointerup', this.onMoveUp);",
  "      window.removeEventListener('pointercancel', this.onMoveUp);",
  '      this.moveDrag = null;',
  '    }',
  '    this.invalidate();',
  '  }',
  '',
  '  /** Puts every moved part back where it was. */',
  '  resetMoves(): void {',
  '    this.userMoves.clear();',
  '    this.applyExplode();',
  '    this.shadowDirty = true;',
  '    this.labelsDirty = true;',
  '    this.invalidate();',
  '  }',
].join(NL);

const MOVE_ICON = "  spread: 'M15 3h6v6|M9 21H3v-6|M21 3l-7 7|M3 21l7-7'," + NL +
  "  move: 'M5 9l-3 3 3 3|M9 5l3-3 3 3|M15 19l-3 3-3-3|M19 9l3 3-3 3|M2 12h20|M12 2v20'," + NL +
  "  putback: 'M1 4v6h6|M3.51 15a9 9 0 1 0 2.13-9.36L1 10',";

const STATE = 'const [pop, setPop] = useState<Pop>(null);' + NL +
  '  const [moveOn, setMoveOn] = useState(false);' + NL +
  '  const moveApi = engine as unknown as MoveApi;' + NL +
  '  const dockRef = useRef<HTMLDivElement>(null);' + NL +
  '  const [loadRight, setLoadRight] = useState(120);' + NL +
  '  useEffect(() => {' + NL +
  '    const measure = (): void => { const r = dockRef.current?.getBoundingClientRect(); if (r) setLoadRight(Math.round(window.innerWidth - r.left + 10)); };' + NL +
  '    measure();' + NL +
  '    const t = window.setTimeout(measure, 600);' + NL +
  "    window.addEventListener('resize', measure);" + NL +
  "    return () => { window.clearTimeout(t); window.removeEventListener('resize', measure); };" + NL +
  '  }, [vs?.preload.active]);';

const LOAD_BAR = [
  '{vs?.preload.active && (() => {',
  '        const pct = vs.preload.total > 0 ? Math.round((vs.preload.done / vs.preload.total) * 100) : 0;',
  "        const label = (nl ? 'Alle lagen laden' : 'Loading all layers') + ' ' + vs.preload.done + '/' + vs.preload.total;",
  '        return (',
  '          <div className="web-load" style={{ right: loadRight }} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label={label} title={label}>',
  '            <i style={{ height: pct + "%" }} />',
  '          </div>',
  '        );',
  '      })()}',
  '      {pop && t && (',
].join(NL);

const PATCHES = [
  { file: ENGINE, marker: 'web-patch12 move: drag parts loose', find: 'private selectionMembers = new Set<string>();', replace: ENGINE_CODE },
  { file: ENGINE, marker: 'this.userMoves.get(e.id)', find: 'wp.copy(e.baseWorldPos).add(off);', replace: 'wp.copy(e.baseWorldPos).add(off);' + NL + '      const um = this.userMoves.get(e.id);' + NL + '      if (um) wp.add(um);' },
  { file: ENGINE, marker: 'this.moveMode && this.hoverId', find: "'pointer' : 'grab';", replace: "'pointer' : (this.moveMode && this.hoverId ? 'move' : 'grab');" },
  { file: EXTRAS, marker: 'type MoveApi', find: 'const ICONS: Record<string, string> = {', replace: 'type MoveApi = { setMoveMode(on: boolean): void; resetMoves(): void };' + NL + 'const ICONS: Record<string, string> = {' },
  { file: EXTRAS, marker: "putback: 'M1 4v6h6", find: "  spread: 'M15 3h6v6|M9 21H3v-6|M21 3l-7 7|M3 21l7-7',", replace: MOVE_ICON },
  { file: EXTRAS, marker: 'const [moveOn, setMoveOn]', find: 'const [pop, setPop] = useState<Pop>(null);', replace: STATE },
  { file: EXTRAS, marker: 'ref={dockRef}', find: '<div className="web-right" aria-label={nl ? \'Besturing\' : \'Controls\'}>', replace: '<div className="web-right" ref={dockRef} aria-label={nl ? \'Besturing\' : \'Controls\'}>' },
  {
    file: EXTRAS, marker: "D('move',",
    find: "{D('back', nl ? 'Vorige weergave' : 'Previous view'",
    replace: "{D('move', nl ? 'Onderdelen verplaatsen: sleep een onderdeel los' : 'Move parts: drag a part loose', moveOn, () => { const on = !moveOn; setMoveOn(on); moveApi.setMoveMode(on); })}" + NL +
      "            {D('putback', nl ? 'Verplaatste onderdelen terugzetten' : 'Put moved parts back', undefined, () => moveApi.resetMoves())}" + NL +
      "            {D('back', nl ? 'Vorige weergave' : 'Previous view'",
  },
  { file: EXTRAS, marker: "import '../loadbar.css';", find: "import '../web4.css';", replace: "import '../web4.css';" + NL + "import '../loadbar.css';" },
  { file: EXTRAS, marker: 'className="web-load"', find: '{pop && t && (', replace: LOAD_BAR },
];

let applied = 0, skipped = 0;
const cache = new Map();
for (const p of PATCHES) {
  if (!fs.existsSync(p.file)) { console.log('::warning title=Web patch 12::file missing: ' + p.file); continue; }
  if (!cache.has(p.file)) cache.set(p.file, fs.readFileSync(p.file, 'utf8'));
  const text = cache.get(p.file);
  if (text.includes(p.marker)) { skipped++; continue; }
  if (!text.includes(p.find)) { console.log('::warning title=Web patch 12::cannot find in ' + p.file + ': ' + p.find.slice(0, 90)); continue; }
  cache.set(p.file, text.replace(p.find, () => p.replace));
  applied++;
}
for (const [file, text] of cache) fs.writeFileSync(file, text);
console.log('Web patch 12: ' + applied + ' applied, ' + skipped + ' already there.');
