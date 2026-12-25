// Seventh browser patch: faster zooming on a computer.
// With a mouse or touchpad (fine pointer) the zoom speed goes from 1 to 2.6 and the camera follows more directly (damping 0.09 -> 0.17), so one wheel notch
// takes you clearly closer and the stop comes sooner. Phones keep their own pinch feel. Skipped when the patch has already been applied.
import fs from 'node:fs';

const NL = String.fromCharCode(10);
const L = (...lines) => lines.join(NL);
const ENGINE = 'src/renderer/viewer/engine.ts';

const PATCHES = [
  {
    marker: 'zoomSpeed = fine',
    find: '    this.controls.zoomToCursor = true;',
    replace: L(
      '    this.controls.zoomToCursor = true;',
      '    { // web-patch7: quicker zoom with a mouse or touchpad',
      '      const fine = typeof window !== \'undefined\' && !!window.matchMedia && window.matchMedia(\'(pointer: fine)\').matches;',
      '      this.controls.zoomSpeed = fine ? 2.6 : this.controls.zoomSpeed;',
      '      this.controls.dampingFactor = fine ? 0.17 : this.controls.dampingFactor;',
      '    }'),
  },
];

let applied = 0, skipped = 0;
if (!fs.existsSync(ENGINE)) console.log('::warning title=Web patch 7::file missing: ' + ENGINE);
else {
  let text = fs.readFileSync(ENGINE, 'utf8');
  for (const p of PATCHES) {
    if (text.includes(p.marker)) { skipped++; continue; }
    if (!text.includes(p.find)) { console.log('::warning title=Web patch 7::cannot find: ' + p.find.slice(0, 90)); continue; }
    text = text.replace(p.find, () => p.replace);
    applied++;
  }
  fs.writeFileSync(ENGINE, text);
}
console.log('Web patch 7: ' + applied + ' applied, ' + skipped + ' already there.');
