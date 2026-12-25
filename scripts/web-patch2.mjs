// Browser version, round 3 (look of Anatomy Studio): data-layer on the layer rows (system colours), the scene colour, and the section / opacity / spread tools with the first-time hints.
import fs from 'node:fs';

const NL = String.fromCharCode(10);
const APP = 'src/renderer/App.tsx';
const L = (...lines) => lines.join(NL);

const PATCHES = [
  { file: 'src/renderer/ui/LeftPanel.tsx', marker: 'data-layer={info.id}', find: "<li className={'layer-row'", replace: "<li data-layer={info.id} className={'layer-row'" },
  { file: 'src/renderer/viewer/engine.ts', marker: '0x1b1e1e', find: '{ dark: 0x1a1d22, light: 0xe8eaed }', replace: '{ dark: 0x1b1e1e, light: 0xeeede9 }' },
  { file: APP, marker: "from './ui/WebStudio'", find: "import { WebExtras, WebRail } from './ui/WebExtras';", replace: L("import { WebExtras, WebRail } from './ui/WebExtras';", "import { WebStudio } from './ui/WebStudio';") },
  { file: APP, marker: '<WebStudio', find: "          {!phone && ui && !presentation && mode === 'explore' && <WebExtras", replace: L(
    "          {!phone && ui && !presentation && mode === 'explore' && <WebStudio lang={lang} engine={engine} vs={state} />}",
    "          {!phone && ui && !presentation && mode === 'explore' && <WebExtras") },
];

let applied = 0, skipped = 0;
for (const p of PATCHES) {
  if (!fs.existsSync(p.file)) { console.log('::warning title=Web patch 2::file missing: ' + p.file); continue; }
  const text = fs.readFileSync(p.file, 'utf8');
  if (text.includes(p.marker)) { skipped++; continue; }
  if (!text.includes(p.find)) { console.log('::warning title=Web patch 2::cannot find in ' + p.file + ': ' + p.find.slice(0, 90)); continue; }
  fs.writeFileSync(p.file, text.replace(p.find, () => p.replace));
  applied++;
}
console.log('Web patch 2: ' + applied + ' applied, ' + skipped + ' already there.');
