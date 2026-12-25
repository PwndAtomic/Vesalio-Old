// Twenty-third set of patches: turning on a computer.
// 1. The parallax (the picture drifting a little with the position of the cursor) is switched off for good. With a mouse the cursor moves all the time, also while you drag to turn,
//    so the camera was pushed sideways during every turn and the model seemed to move or circle. Phones have no cursor, which is why only the PC browser showed it.
// 2. Taking hold of the model no longer sets the sideways/up shift of the picture back to zero (that glided the model back to the middle the moment you started to turn).
//    The shift only goes back to zero after a flight, a jump, the Home pad or a new selection (the pose is then taken over again), so a turn is a pure turn in place.
import fs from 'node:fs';

const NL = String.fromCharCode(10);
const L = (...lines) => lines.join(NL);
const ENGINE = 'src/renderer/viewer/engine.ts';

const PATCHES = [
  {
    marker: 'get parallaxOn()',
    find: '  private parallaxOn = true;',
    replace: L(
      '  // the picture never drifts with the cursor (ios-patch23): any assignment is accepted and ignored',
      '  private get parallaxOn(): boolean { return false; }',
      '  private set parallaxOn(_v: boolean) { /* off */ }'),
  },
  {
    marker: 'if (snap) { this.rigGoal.ax = 0; this.rigGoal.ay = 0; }',
    find: L('    this.rigGoal.ax = 0; this.rigGoal.ay = 0;', '    if (snap) {'),
    replace: L('    if (snap) { this.rigGoal.ax = 0; this.rigGoal.ay = 0; }', '    if (snap) {'),
  },
];

let applied = 0, skipped = 0;
if (!fs.existsSync(ENGINE)) console.log('::warning title=Patch 23::file missing: ' + ENGINE);
else {
  let text = fs.readFileSync(ENGINE, 'utf8');
  for (const p of PATCHES) {
    if (text.includes(p.marker)) { skipped++; continue; }
    if (!text.includes(p.find)) { console.log('::warning title=Patch 23::cannot find: ' + p.find.slice(0, 90)); continue; }
    text = text.replace(p.find, () => p.replace);
    applied++;
  }
  fs.writeFileSync(ENGINE, text);
}
console.log('Patch 23: ' + applied + ' applied, ' + skipped + ' already there.');
