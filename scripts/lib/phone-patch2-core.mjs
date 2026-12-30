// Phone: tabs with a panel over the model (Course, nerve maps, CT ...). Build-time patches, applied by scripts/phone-patch2.mjs; the logic lives here so that it can be tested.
// 1. The panel hides the model: PhoneChrome measured only the normal sheets and the selection card (".sheet, .peek") and, every time the shown set changed, put the free part of the screen back to "tab bar only".
//    The course panel (".crs-sheet", 58% of the screen) was not counted, so the model was centred behind it. It is counted now.
// 2. The parts that the course shows are fitted into the free part of the screen (between the top bar and the panel), not into the whole window. Phone only (below 900 px); on the computer the view is made smaller instead.
//    When the panel is folded or opened (the free part changes) the shown parts are fitted again, keeping the viewing direction.
// 3. Folding the panel reset the model to the whole body: the panels clear the course in the cleanup of an effect that runs on every fold, and set the panel size again at once.
//    Clearing the course now waits a moment (80 ms) and is cancelled by that new panel size; closing the tab for real sets no new size, so the course is still cleared then.
const NL = String.fromCharCode(10);
const L = (...lines) => lines.join(NL);
export const ENGINE = 'src/renderer/viewer/engine.ts';
export const CHROME = 'src/renderer/ui/PhoneChrome.tsx';

const COURSE_MEMBERS = L(
  '  private courseBox: THREE.Box3 | null = null;',
  '  private courseClearTimer: number | undefined;',
  '',
  '  /** Phone: fit the shown parts into the free part of the screen (between the top bar and the panel). The camera only moves back; the viewing direction stays. */',
  '  private fitIntoFree(box: THREE.Box3): void {',
  '    if (window.innerWidth >= 900) return;',
  '    this.courseBox = box.clone();',
  '    const free = Math.min(1, Math.max(0.4, this.insetFree));',
  '    if (free > 0.97 || box.isEmpty()) return;',
  '    this.rigStale = true; this.rigEnsure();',
  '    this.camera.updateMatrixWorld(true);',
  '    const v = new THREE.Vector3();',
  '    let lo = Infinity, hi = -Infinity;',
  '    for (let i = 0; i < 8; i++) {',
  '      v.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).project(this.camera);',
  '      lo = Math.min(lo, v.y); hi = Math.max(hi, v.y);',
  '    }',
  '    const scale = (hi - lo) / 2 / (free * 0.92);',
  '    if (!(scale > 1.02) || !Number.isFinite(scale)) return;',
  '    this.rig.dist = Math.min(this.controls.maxDistance, this.rig.dist * scale);',
  '    this.rigGoal.dist = this.rig.dist;',
  '    this.rigApply(); this.markMotion(); this.invalidate();',
  '  }',
  '',
  '  /** The free part of the screen changed (the panel was folded or opened): fit the course parts again. */',
  '  private refitCourse(): void {',
  '    const b = this.courseBox;',
  '    if (!b || b.isEmpty() || this.disposed) return;',
  '    this.framePrecise(b, true);',
  '    this.fitIntoFree(b);',
  '  }',
  '',
  '  /** Clears the course after a moment; a new panel size (setViewInsets) in that moment cancels it, because then the panel was only folded or opened. */',
  '  courseClear(): void {',
  '    window.clearTimeout(this.courseClearTimer);',
  '    this.courseClearTimer = window.setTimeout(() => { this.courseClearTimer = undefined; this.courseClearNow(); }, 80);',
  '  }',
  '',
  '  private courseClearNow(): void {',
  '    this.courseBox = null;');

export const PATCHES = [
  { file: CHROME, marker: ".sheet, .peek, .crs-sheet", find: "document.querySelector('.sheet, .peek')", replace: "document.querySelector('.sheet, .peek, .crs-sheet')" },
  { file: ENGINE, marker: 'private courseClearNow(', find: '  courseClear(): void {', replace: COURSE_MEMBERS },
  { file: ENGINE, marker: 'this.fitIntoFree(box);', regex: /courseShow\(only: string\[\], highlight: string\[\], focus: string\[\], angle: number \| null\): void \{[\s\S]*?this\.(?:fitCameraToBox\(box, true, true, 1\.25\)|framePrecise\(box, true\));/, after: NL + '      this.fitIntoFree(box);' },
  { file: ENGINE, marker: 'this.courseClearTimer !== undefined) { window.clearTimeout', regex: /setViewInsets\(top: number, bottom: number\): void \{/, after: NL + '    if (top > 0 && bottom > 0 && this.courseClearTimer !== undefined) { window.clearTimeout(this.courseClearTimer); this.courseClearTimer = undefined; }' },
  { file: ENGINE, marker: 'if (freeChanged && this.courseBox)', regex: /const freeChanged = [^;]+;\s*this\.insetFree = free;/, after: NL + '    if (freeChanged && this.courseBox) this.refitCourse();' },
];

/** Applies the patches to the files that `read(file)` returns (null when the file is missing); `write(file, text)` stores the result. */
export function applyPatches(patches, read, write, warn = () => {}) {
  let applied = 0, skipped = 0;
  const texts = new Map();
  for (const p of patches) {
    if (!texts.has(p.file)) { const t = read(p.file); if (t === null || t === undefined) { warn('file missing: ' + p.file); continue; } texts.set(p.file, t); }
    const text = texts.get(p.file);
    if (text.includes(p.marker)) { skipped++; continue; }
    if (p.regex) {
      if (!p.regex.test(text)) { warn('cannot find in ' + p.file + ': ' + String(p.regex).slice(0, 90)); continue; }
      texts.set(p.file, text.replace(p.regex, (m) => m + p.after));
    } else {
      if (!text.includes(p.find)) { warn('cannot find in ' + p.file + ': ' + p.find.slice(0, 90)); continue; }
      texts.set(p.file, text.replace(p.find, () => p.replace));
    }
    applied++;
  }
  for (const [file, text] of texts) write(file, text);
  return { applied, skipped };
}
