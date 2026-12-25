// Nineteenth set of patches (builds on the camera rig of patch 18): the point the camera turns around is the true centre of what is shown
// (the body, or the structure you look at). It is set after every flight or jump of the camera (at once) and when you take hold of the model (glides in),
// never while you turn, so turning is a pure orbit and the model stays in the middle of the picture.
import fs from 'node:fs';

const NL = String.fromCharCode(10);
const L = (...lines) => lines.join(NL);
const ENGINE = 'src/renderer/viewer/engine.ts';

const RECENTRE = L(
  '  /** The turn point goes to the centre of the body (or of the structure you look at) and the shift of the picture goes back to zero; with snap it happens at once. */',
  '  private rigRecentre(snap = false): void {',
  '    const now = performance.now();',
  '    if (snap || now - this.rigCentreAt > 400) {',
  '      this.rigCentreAt = now;',
  "      const e = this.focus.kind === 'structure' ? this.entries.get(this.focus.id) : undefined;",
  '      if (e) this.rigCentre.copy(e.baseCenter);',
  '      else { const b = this.bodyBox(); if (b.isEmpty()) return; b.getCenter(this.rigCentre); }',
  '      this.rigCentreOk = true;',
  '    }',
  '    if (!this.rigCentreOk) return;',
  '    this.rigGoalP.copy(this.rigCentre);',
  '    this.rigGoal.ax = 0; this.rigGoal.ay = 0;',
  '    if (snap) { this.rig.P.copy(this.rigCentre); this.rig.ax = 0; this.rig.ay = 0; }',
  '  }',
  '',
  '  /** Shift the picture (fractions of the distance): positive');

const EASE_P = L(
  '    if (r.P.distanceToSquared(this.rigGoalP) > 1e-12) {',
  '      moving = true;',
  '      if (r.P.distanceToSquared(this.rigGoalP) < 1e-10) r.P.copy(this.rigGoalP); else r.P.lerp(this.rigGoalP, t);',
  '    }',
  '    r.ax = ease(r.ax, g.ax, 1e-5);');

const PATCHES = [
  { marker: 'rigGoalP = new', find: "  private rigMode: 'none' | 'rotate' | 'pan' | 'pinch' = 'none';", replace: L("  private rigMode: 'none' | 'rotate' | 'pan' | 'pinch' = 'none';", '  private readonly rigGoalP = new THREE.Vector3();', '  private readonly rigCentre = new THREE.Vector3();', '  private rigCentreAt = 0;', '  private rigCentreOk = false;') },
  { marker: 'this.rigRecentre(true)', find: '    this.rigStale = false;', replace: L('    this.rigGoalP.copy(T);', '    this.rigStale = false;', '    this.rigRecentre(true);') },
  { marker: 'private rigRecentre(', find: '  /** Shift the picture (fractions of the distance): positive', replace: RECENTRE },
  { marker: '    this.rigEnsure();\n    this.rigRecentre();', find: '    this.rigEnsure();\n    this.rigPts.set(ev.pointerId', replace: L('    this.rigEnsure();', '    this.rigRecentre();', '    this.rigPts.set(ev.pointerId') },
  { marker: 'r.P.lerp(this.rigGoalP, t)', find: '    r.ax = ease(r.ax, g.ax, 1e-5);', replace: EASE_P },
];

let applied = 0, skipped = 0;
if (!fs.existsSync(ENGINE)) console.log('::warning title=Patch 19::file missing: ' + ENGINE);
else {
  let text = fs.readFileSync(ENGINE, 'utf8');
  for (const p of PATCHES) {
    if (text.includes(p.marker)) { skipped++; continue; }
    if (!text.includes(p.find)) { console.log('::warning title=Patch 19::cannot find: ' + p.find.slice(0, 90)); continue; }
    text = text.replace(p.find, () => p.replace);
    applied++;
  }
  fs.writeFileSync(ENGINE, text);
}
console.log('Patch 19: ' + applied + ' applied, ' + skipped + ' already there.');
