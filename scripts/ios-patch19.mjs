// Nineteenth set of patches (builds on the camera rig of patch 18): when you turn the model (mouse, finger, arrow keys, pads) the turn point glides to the centre of the body, or of the structure you look at,
// and the sideways shift of the picture glides back to zero, so the model stays in the middle of the picture while it turns.
import fs from 'node:fs';

const NL = String.fromCharCode(10);
const L = (...lines) => lines.join(NL);
const ENGINE = 'src/renderer/viewer/engine.ts';

const RECENTRE = L(
  '  /** Turning brings the model to the middle: the turn point goes to the centre of the body (or of the structure you look at) and the shift of the picture goes back to zero. */',
  '  private rigRecentre(): void {',
  '    const now = performance.now();',
  '    if (now - this.rigCentreAt > 400) {',
  '      this.rigCentreAt = now;',
  "      const e = this.focus.kind === 'structure' ? this.entries.get(this.focus.id) : undefined;",
  '      if (e) this.rigCentre.copy(e.baseCenter);',
  '      else { const b = this.bodyBox(); if (b.isEmpty()) return; b.getCenter(this.rigCentre); }',
  '      this.rigCentreOk = true;',
  '    }',
  '    if (!this.rigCentreOk) return;',
  '    this.rigGoalP.copy(this.rigCentre);',
  '    this.rigGoal.ax = 0; this.rigGoal.ay = 0;',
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
  { marker: 'this.rigGoalP.copy(T)', find: '    g.yaw = r.yaw; g.pitch = r.pitch; g.dist = r.dist; g.ax = 0; g.ay = 0;', replace: L('    g.yaw = r.yaw; g.pitch = r.pitch; g.dist = r.dist; g.ax = 0; g.ay = 0;', '    this.rigGoalP.copy(T);') },
  { marker: 'private rigRecentre(', find: '  /** Shift the picture (fractions of the distance): positive', replace: RECENTRE },
  { marker: '    this.rigRecentre();\n    this.rigGoal.yaw += dyaw', find: '    this.rigGoal.yaw += dyaw; this.rigGoal.pitch += dpitch;', replace: L('    if (dyaw !== 0 || dpitch !== 0) this.rigRecentre();', '    this.rigGoal.yaw += dyaw; this.rigGoal.pitch += dpitch;') },
  { marker: 'this.keyVel[4] !== 0) this.rigRecentre()', find: '    g.yaw += this.keyVel[3] * 1.4 * sdt;', replace: L('    if (this.keyVel[3] !== 0 || this.keyVel[4] !== 0) this.rigRecentre();', '    g.yaw += this.keyVel[3] * 1.4 * sdt;') },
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
