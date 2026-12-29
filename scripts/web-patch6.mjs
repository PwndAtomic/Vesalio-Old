// Browser version, round 6: the compass sits in the right dock, under the view cube (same card), the left rail has an About button,
// and the arrow keys are left to the engine (they turn the model smoothly); before, this file's key handler also panned the view with them, so both fought.
import fs from 'node:fs';

const NL = String.fromCharCode(10);
const L = (...lines) => lines.join(NL);
const FILE = 'src/renderer/ui/WebExtras.tsx';

const ARROWS = L(
  "        case 'ArrowUp': e.preventDefault(); if (turn) api.tiltBy(-6); else api.panBy(0, 0.06); break;",
  "        case 'ArrowDown': e.preventDefault(); if (turn) api.tiltBy(6); else api.panBy(0, -0.06); break;",
  "        case 'ArrowLeft': e.preventDefault(); if (turn) api.yawBy(-8); else api.panBy(-0.06, 0); break;",
  "        case 'ArrowRight': e.preventDefault(); if (turn) api.yawBy(8); else api.panBy(0.06, 0); break;");

const PATCHES = [
  { marker: "from './Compass'", find: "import { NerveMapTab } from './NerveMapTab';", replace: L("import { NerveMapTab } from './NerveMapTab';", "import { Compass } from './Compass';") },
  { marker: 'web-compass-dock', find: '      <span className="web-cube-cap" ref={cap} />', replace: L('      <span className="web-cube-cap" ref={cap} />', '      <Compass lang={lang} engine={engine} className="web-compass-dock" />') },
  { marker: '  about: ', find: "  search: 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16z|M21 21l-4.35-4.35',", replace: L("  search: 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16z|M21 21l-4.35-4.35',", "  about: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z|M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3|M12 17h.01',") },
  { marker: "B('about'", find: "      {B('gear', nl ? 'Instellingen' : 'Settings', false, p.onSettings)}", replace: L("      {B('gear', nl ? 'Instellingen' : 'Settings', false, p.onSettings)}", "      {B('about', nl ? 'Over Vesalio' : 'About Vesalio', false, p.onAbout)}") },
  { marker: 'arrows are handled by the engine', find: ARROWS, replace: "        // arrows are handled by the engine (smooth turning, ZQSD move, A and E zoom)" },
  // the cases above were the only users of `turn`; without them the variable is reported as unused
  { marker: 'no turn variable', find: '      const turn = e.shiftKey;', replace: '      // (Shift is left to the engine: no turn variable here)' },
];

let applied = 0, skipped = 0;
if (!fs.existsSync(FILE)) console.log('::warning title=Web patch 6::file missing: ' + FILE);
else {
  let text = fs.readFileSync(FILE, 'utf8');
  for (const p of PATCHES) {
    if (text.includes(p.marker)) { skipped++; continue; }
    if (!text.includes(p.find)) { console.log('::warning title=Web patch 6::cannot find: ' + p.find.slice(0, 90)); continue; }
    text = text.replace(p.find, () => p.replace);
    applied++;
  }
  fs.writeFileSync(FILE, text);
}
console.log('Web patch 6: ' + applied + ' applied, ' + skipped + ' already there.');
