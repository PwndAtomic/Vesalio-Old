// Seventh set of iPhone patches: the Cursus tab (guided labs of Anatomy Studio on the BodyParts3D model, in Dutch) and the engine methods it needs.
import fs from 'node:fs';

const NL = String.fromCharCode(10);
const ENGINE = 'src/renderer/viewer/engine.ts';
const CHROME = 'src/renderer/ui/PhoneChrome.tsx';
const L = (...lines) => lines.join(NL);

const PATCHES = [
  { file: ENGINE, marker: 'courseShow(', find: '  hasEntry(id: string): boolean { return this.entries.has(id); }', replace: L(
    '  private courseClick: ((id: string | null) => void) | null = null;',
    '  setCourseClick(h: ((id: string | null) => void) | null): void { this.courseClick = h; }',
    '',
    '  /** Course: shows only these structures, lights the ones to learn and turns the camera to them (angle in degrees around the body, 0 = from the front). */',
    '  courseShow(only: string[], highlight: string[], focus: string[], angle: number | null): void {',
    '    const layers = new Set<string>();',
    '    for (const id of [...only, ...highlight]) { const en = this.entries.get(id); if (en) layers.add(en.layer); }',
    '    for (const l of layers) { const rt = this.layers.get(l as LayerId); if (rt && !rt.state.visible) { rt.state.visible = true; rt.group.visible = true; } }',
    '    const shown = new Set<string>([...only, ...highlight]);',
    '    this.isolatedIds = shown.size > 0 ? shown : null;',
    '    this.recompute();',
    '    const hi = new Set(highlight);',
    '    for (const en of this.entries.values()) { en.glow.target = hi.has(en.id) ? 0.9 : (en.id === this.selectionId ? 0.55 : 0); this.applyEntry(en); }',
    '    const ids = (focus.length ? focus : highlight.length ? highlight : only).filter((id) => this.entries.has(id));',
    '    const box = new THREE.Box3();',
    '    for (const id of ids) { const en = this.entries.get(id); if (en) box.union(new THREE.Box3().setFromObject(en.root)); }',
    '    if (!box.isEmpty()) {',
    '      const c = box.getCenter(new THREE.Vector3());',
    '      const direction = this.camera.position.clone().sub(this.controls.target);',
    '      if (angle !== null) { const a = THREE.MathUtils.degToRad(angle); direction.set(Math.sin(a), 0.12, Math.cos(a)); }',
    '      if (direction.lengthSq() < 1e-8) direction.set(0, 0.12, 1);',
    '      this.camera.position.copy(c).addScaledVector(direction.normalize(), 3);',
    '      this.controls.target.copy(c);',
    "      this.setFocus({ kind: 'body' }, { record: false, keepCamera: true });",
    '      this.framePrecise(box, true);',
    '    }',
    '    this.shadowDirty = true; this.invalidate(); this.emit();',
    '  }',
    '',
    '  courseClear(): void {',
    '    this.isolatedIds = null;',
    '    for (const en of this.entries.values()) { en.glow.target = en.id === this.selectionId ? 0.55 : 0; this.applyEntry(en); }',
    '    this.recompute(); this.invalidate(); this.emit();',
    '  }',
    '',
    '  hasEntry(id: string): boolean { return this.entries.has(id); }') },
  { file: ENGINE, marker: 'if (this.courseClick)', find: '  private handleClick(ev: PointerEvent): void {', replace: L(
    '  private handleClick(ev: PointerEvent): void {',
    '    if (this.courseClick) { const h = this.pick(ev.clientX, ev.clientY); this.courseClick(h.entry ? h.entry.id : null); return; }') },
  { file: CHROME, marker: "from './CourseTab'", find: "import { AtlasHub } from './AtlasHub';", replace: "import { AtlasHub } from './AtlasHub';" + NL + "import { CourseTab } from './CourseTab';" },
  { file: CHROME, marker: "| 'atlas' | 'course'", find: "'study' | 'atlas';", replace: "'study' | 'atlas' | 'course';" },
  { file: CHROME, marker: "id: 'course', label", find: "    { id: 'atlas', label: 'Atlas', icon: 'book', active: sheet === 'atlas', run: () => open('atlas') },", replace: L(
    "    { id: 'atlas', label: 'Atlas', icon: 'book', active: sheet === 'atlas', run: () => open('atlas') },",
    "    { id: 'course', label: 'Cursus', icon: 'check', active: sheet === 'course', run: () => open('course') },") },
  { file: CHROME, marker: "sheet === 'course' && <CourseTab", find: "      <nav className=\"tabbar\" aria-label={nl ? 'Hoofdmenu' : 'Main menu'}>", replace: L(
    "      {sheet === 'course' && <CourseTab lang={lang} boot={p.boot} engine={engine} onClose={() => setSheet(null)} />}",
    "      <nav className=\"tabbar\" aria-label={nl ? 'Hoofdmenu' : 'Main menu'}>") },
];

let applied = 0, skipped = 0;
for (const p of PATCHES) {
  if (!fs.existsSync(p.file)) { console.log('::warning title=Course patch::file missing: ' + p.file); continue; }
  const text = fs.readFileSync(p.file, 'utf8');
  if (text.includes(p.marker)) { skipped++; continue; }
  if (!text.includes(p.find)) { console.log('::warning title=Course patch::cannot find in ' + p.file + ': ' + p.find.slice(0, 90)); continue; }
  fs.writeFileSync(p.file, text.replace(p.find, () => p.replace));
  applied++;
}
console.log('Course patch: ' + applied + ' applied, ' + skipped + ' already there.');
