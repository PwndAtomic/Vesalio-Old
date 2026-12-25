// Tenth set of iPhone patches: MRCS notes (under Leren).
import fs from 'node:fs';

const NL = String.fromCharCode(10);
const CHROME = 'src/renderer/ui/PhoneChrome.tsx';
const L = (...lines) => lines.join(NL);

const PATCHES = [
  { file: CHROME, marker: "from './MrcsTab'", find: "import { CtTab } from './CtTab';", replace: L("import { CtTab } from './CtTab';", "import { MrcsTab } from './MrcsTab';") },
  { file: CHROME, marker: "| 'ear' | 'mrcs'", find: "| 'ct' | 'ear';", replace: "| 'ct' | 'ear' | 'mrcs';" },
  { file: CHROME, marker: "sheet === 'mrcs'", find: "|| sheet === 'ct' || sheet === 'ear'", replace: "|| sheet === 'ct' || sheet === 'ear' || sheet === 'mrcs'" },
  { file: CHROME, marker: 'MRCS-notities', find: "<button onClick={() => setSheet('ear')}>{nl ? 'Oor (3D)' : 'Ear (3D)'}</button>", replace: L(
    "<button onClick={() => setSheet('ear')}>{nl ? 'Oor (3D)' : 'Ear (3D)'}</button>",
    "            <button onClick={() => setSheet('mrcs')}>{nl ? 'MRCS-notities' : 'MRCS notes'}</button>") },
  { file: CHROME, marker: "sheet === 'mrcs' && <MrcsTab", find: "      {sheet === 'ear' && <EarTab onClose={() => setSheet(null)} />}", replace: L(
    "      {sheet === 'ear' && <EarTab onClose={() => setSheet(null)} />}",
    "      {sheet === 'mrcs' && <MrcsTab boot={p.boot} engine={engine} onClose={() => setSheet(null)} />}") },
];

let applied = 0, skipped = 0;
for (const p of PATCHES) {
  if (!fs.existsSync(p.file)) { console.log('::warning title=Patch 10::file missing: ' + p.file); continue; }
  const text = fs.readFileSync(p.file, 'utf8');
  if (text.includes(p.marker)) { skipped++; continue; }
  if (!text.includes(p.find)) { console.log('::warning title=Patch 10::cannot find in ' + p.file + ': ' + p.find.slice(0, 90)); continue; }
  fs.writeFileSync(p.file, text.replace(p.find, () => p.replace));
  applied++;
}
console.log('Patch 10: ' + applied + ' applied, ' + skipped + ' already there.');
