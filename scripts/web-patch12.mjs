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

const ENGINE_CODE = "private selectionMembers = new Set<string>();\n  // web-patch12 move: drag parts loose (shared desktop and touch controls)\n  private moveMode = false;\n  private moveGroup: string[] | null = null;\n  private readonly userMoves = new Map<string, THREE.Vector3>();\n  private moveDrag: { pointerId: number; plane: THREE.Plane; start: THREE.Vector3; bases: Map<string, THREE.Vector3> } | null = null;\n  private ignoredMovePointers = new Set<number>();\n  private moveRevision = 0;\n  private moveUndo: Map<string, THREE.Vector3>[] = [];\n  private moveRedo: Map<string, THREE.Vector3>[] = [];\n  private moveBefore: Map<string, THREE.Vector3> | null = null;\n  private moveSnapshot(): Map<string, THREE.Vector3> { return new Map([...this.userMoves].map(([id,v])=>[id,v.clone()])); }\n  private saveMoveStep(before: Map<string, THREE.Vector3>): void {\n    this.moveUndo.push(before); if (this.moveUndo.length > 30) this.moveUndo.shift();\n    this.moveRedo.length = 0;\n  }\n  private restoreMoveSnapshot(s: Map<string, THREE.Vector3>): void {\n    this.userMoves.clear(); for (const [id,v] of s) this.userMoves.set(id,v.clone());\n    this.refreshUserMoves();\n    window.dispatchEvent(new Event('vesalio:part-moved'));\n  }\n  undoMove(): boolean {\n    if (this.quizMode || this.moveDrag) return false;\n    const prev = this.moveUndo.pop(); if (!prev) return false;\n    this.moveRedo.push(this.moveSnapshot()); this.restoreMoveSnapshot(prev); return true;\n  }\n  redoMove(): boolean {\n    if (this.quizMode || this.moveDrag) return false;\n    const next = this.moveRedo.pop(); if (!next) return false;\n    this.moveUndo.push(this.moveSnapshot()); this.restoreMoveSnapshot(next); return true;\n  }\n\n  private readonly onMoveDown = (ev: PointerEvent): void => {\n    if (!this.moveMode || this.quizMode || ev.target !== this.renderer.domElement) return;\n    if (this.moveDrag) { this.ignoredMovePointers.add(ev.pointerId); ev.stopImmediatePropagation(); ev.preventDefault(); return; }\n    if ((ev.pointerType !== 'touch' && ev.button !== 0) || !ev.isPrimary) return;\n    const hit = this.pick(ev.clientX, ev.clientY, undefined, this.moveGroup ? new Set(this.moveGroup) : null);\n    if (!hit.entry || !hit.point) return;\n    const ids = this.moveGroup ?? [hit.entry.id];\n    if (!ids.includes(hit.entry.id)) return;\n    ev.stopImmediatePropagation(); ev.preventDefault();\n    this.cancelFlight();\n    const dir = this.camera.getWorldDirection(new THREE.Vector3());\n    const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(dir, hit.point);\n    this.moveBefore = this.moveSnapshot();\n    this.moveDrag = { pointerId: ev.pointerId, plane, start: hit.point.clone(), bases: new Map(ids.map(id => [id, (this.userMoves.get(id) ?? new THREE.Vector3()).clone()])) };\n    try { this.renderer.domElement.setPointerCapture(ev.pointerId); } catch { /* capture not available */ }\n    this.renderer.domElement.style.cursor = 'grabbing';\n    this.labels.setHover(null, 0, 0);\n  };\n\n  private readonly onMoveMove = (ev: PointerEvent): void => {\n    if (this.ignoredMovePointers.has(ev.pointerId)) { ev.stopImmediatePropagation(); return; }\n    const d = this.moveDrag;\n    if (!d || d.pointerId !== ev.pointerId) return;\n    ev.stopImmediatePropagation(); ev.preventDefault();\n    const rect = this.renderer.domElement.getBoundingClientRect();\n    if (!rect.width || !rect.height) return;\n    this.raycaster.setFromCamera(new THREE.Vector2(((ev.clientX - rect.left) / rect.width) * 2 - 1, -((ev.clientY - rect.top) / rect.height) * 2 + 1), this.camera);\n    const p = new THREE.Vector3();\n    if (!this.raycaster.ray.intersectPlane(d.plane, p)) return;\n    const delta = p.sub(d.start);\n    for (const [id, base] of d.bases) this.userMoves.set(id, base.clone().add(delta).clampLength(0, 3));\n    this.refreshUserMoves();\n  };\n\n  private readonly onMoveUp = (ev: PointerEvent): void => {\n    if (this.ignoredMovePointers.delete(ev.pointerId)) { ev.stopImmediatePropagation(); return; }\n    if (this.moveDrag?.pointerId !== ev.pointerId) return;\n    ev.stopImmediatePropagation(); ev.preventDefault();\n    const moved = ev.type === 'pointerup' && [...this.moveDrag.bases].some(([id,base]) => (this.userMoves.get(id) ?? new THREE.Vector3()).distanceTo(base) > 0.0005);\n    const before = this.moveBefore; this.moveBefore = null;\n    this.finishMoveDrag();\n    if (moved && before) { this.saveMoveStep(before); window.dispatchEvent(new Event('vesalio:part-moved')); }\n    else if (ev.type === 'pointercancel' && before) this.restoreMoveSnapshot(before);\n  };\n\n  private finishMoveDrag(): void {\n    const pointer = this.moveDrag?.pointerId;\n    this.moveDrag = null;\n    if (pointer !== undefined) try { this.renderer.domElement.releasePointerCapture(pointer); } catch { /* nothing captured */ }\n    this.renderer.domElement.style.cursor = this.moveMode ? 'move' : 'grab';\n    this.labelsDirty = true;\n    this.invalidate();\n  }\n\n  private refreshUserMoves(): void {\n    this.moveRevision++;\n    this.applyExplode();\n    this.shadowDirty = true;\n    this.labelsDirty = true;\n    this.invalidate();\n  }\n\n  isMoveMode(): boolean { return this.moveMode; }\n  setMoveGroup(ids: string[] | null): void { this.moveGroup = ids ? [...new Set(ids)] : null; }\n\n  /** Move mode on: dragging a part moves it, or the selected group. */\n  setMoveMode(on: boolean): void {\n    this.moveMode = on && !this.quizMode;\n    if (this.moveMode) {\n      window.addEventListener('pointerdown', this.onMoveDown, true);\n      window.addEventListener('pointermove', this.onMoveMove, true);\n      window.addEventListener('pointerup', this.onMoveUp, true);\n      window.addEventListener('pointercancel', this.onMoveUp, true);\n      this.renderer.domElement.style.cursor = 'move';\n    } else {\n      window.removeEventListener('pointerdown', this.onMoveDown, true);\n      window.removeEventListener('pointermove', this.onMoveMove, true);\n      window.removeEventListener('pointerup', this.onMoveUp, true);\n      window.removeEventListener('pointercancel', this.onMoveUp, true);\n      this.ignoredMovePointers.clear();\n      if (this.moveBefore) { this.restoreMoveSnapshot(this.moveBefore); this.moveBefore = null; }\n      this.finishMoveDrag();\n    }\n    this.invalidate();\n  }\n\n  /** World-coordinate movements, in metres, independent of the camera. */\n  moveBy(ids: string[], x: number, y: number, z: number): void {\n    if (this.quizMode || ![x,y,z].every(Number.isFinite)) return;\n    const delta = new THREE.Vector3(x,y,z);\n    if (!ids.length || delta.lengthSq() === 0) return;\n    this.saveMoveStep(this.moveSnapshot());\n    for (const id of new Set(ids)) {\n      if (!this.index.structures.has(id)) continue;\n      this.userMoves.set(id, (this.userMoves.get(id) ?? new THREE.Vector3()).clone().add(delta).clampLength(0,3));\n    }\n    this.refreshUserMoves();\n    if (ids.length && delta.lengthSq() > 0) window.dispatchEvent(new Event('vesalio:part-moved'));\n  }\n\n  /** Puts every moved part, or just the given group, back where it was. */\n  resetMoves(ids?: string[]): void {\n    if (!this.userMoves.size || (ids && !ids.some(id=>this.userMoves.has(id)))) return;\n    this.saveMoveStep(this.moveSnapshot());\n    if (ids) for (const id of ids) this.userMoves.delete(id);\n    else this.userMoves.clear();\n    this.refreshUserMoves();\n  }\n\n  /** Group isolation is a display filter; it does not edit geometry. */\n  isolateMoveGroup(ids: string[]): void {\n    if (!ids.length || this.quizMode) return;\n    this.traceIds = null; this.traceRequest++;\n    this.tools = { ...this.tools, bodyPart: null };\n    this.isolatedIds = new Set(ids);\n    for (const id of ids) this.hidden.delete(id);\n    this.setFocus({ kind: 'body' }, { keepCamera: true, record: false });\n    this.recompute();\n    this.frameMoveGroup(ids);\n    this.emit();\n  }\n\n  frameMoveGroup(ids: string[]): boolean {\n    const box = new THREE.Box3();\n    for (const id of ids) {\n      const e = this.entries.get(id);\n      if (e?.meshes.length && this.layers.get(e.layer)?.state.visible) for (const m of e.meshes) { if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); if (m.geometry.boundingBox) { m.updateWorldMatrix(true,false); box.union(m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld)); } }\n    }\n    if (box.isEmpty()) return false;\n    this.framePrecise(box, false, 0.82);\n    return true;\n  }".split('\n').join(NL);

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
  { file: ENGINE, marker: 'moveTargets?: ReadonlySet<string>', find: 'onlyEntry?: string): { entry?: Entry; marker?: Marker; point?: THREE.Vector3 }', replace: 'onlyEntry?: string, moveTargets?: ReadonlySet<string> | null): { entry?: Entry; marker?: Marker; point?: THREE.Vector3 }' },
  { file: ENGINE, marker: 'if (!onlyEntry && moveTargets === undefined)', find: 'if (!onlyEntry) {', replace: 'if (!onlyEntry && moveTargets === undefined) {' },
  { file: ENGINE, marker: 'moveTargets.has(e.id)', find: 'if (!e.pickable || (onlyEntry && e.id !== onlyEntry)) continue;', replace: 'if (!e.pickable || (onlyEntry && e.id !== onlyEntry) || (moveTargets && !moveTargets.has(e.id))) continue;' },
  { file: ENGINE, marker: 'web-patch12 move: drag parts loose', find: 'private selectionMembers = new Set<string>();', replace: ENGINE_CODE },
  { file: ENGINE, marker: 'this.userMoves.get(e.id)', find: 'wp.copy(e.baseWorldPos).add(off);', replace: 'wp.copy(e.baseWorldPos).add(off);' + NL + '      const um = this.userMoves.get(e.id);' + NL + '      if (um) wp.add(um);' },
  { file: ENGINE, marker: 'this.userMoves.has(s.id)', find: 'this.entries.set(s.id, entry);', replace: 'this.entries.set(s.id, entry);' + NL + '    if (this.userMoves.has(s.id)) this.applyExplode();' },
  { file: ENGINE, marker: 'this.setMoveMode(false); // clean up movement', find: 'this.disposed = true;', replace: 'this.setMoveMode(false); // clean up movement' + NL + '    this.disposed = true;' },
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
