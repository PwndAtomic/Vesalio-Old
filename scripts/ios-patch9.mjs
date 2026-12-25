// Ninth set of iPhone patches: CT slices and the ear viewer (under Leren), Dutch plain-language sentence in the info panel.
import fs from 'node:fs';

const NL = String.fromCharCode(10);
const CHROME = 'src/renderer/ui/PhoneChrome.tsx';
const INFO = 'src/renderer/ui/InfoPanel.tsx';
const L = (...lines) => lines.join(NL);

const PATCHES = [
  { file: INFO, marker: "from '../data/plainNl'", find: "import { useModelSource } from './modelSource';", replace: L("import { useModelSource } from './modelSource';", "import { plainNl } from '../data/plainNl';") },
  { file: INFO, marker: 'In gewone taal', find: '<DutchNameEditor lang={lang} s={s} key={s.id} />', replace: L(
    '<DutchNameEditor lang={lang} s={s} key={s.id} />',
    '',
    "          {plainNl(s) && <Field label=\"In gewone taal\">{plainNl(s)}</Field>}") },
  { file: CHROME, marker: "from './CtTab'", find: "import { CourseTab } from './CourseTab';", replace: L("import { CourseTab } from './CourseTab';", "import { CtTab } from './CtTab';", "import { EarTab } from './EarTab';") },
  { file: CHROME, marker: "| 'ct' | 'ear'", find: "'study' | 'atlas' | 'course';", replace: "'study' | 'atlas' | 'course' | 'ct' | 'ear';" },
  { file: CHROME, marker: "sheet === 'ear'", find: "sheet === 'learn' || sheet === 'course'", replace: "sheet === 'learn' || sheet === 'course' || sheet === 'ct' || sheet === 'ear'" },
  { file: CHROME, marker: 'CT-doorsneden', find: "<button onClick={() => setSheet('course')}>{nl ? 'Cursus (labs)' : 'Course (labs)'}</button>", replace: L(
    "<button onClick={() => setSheet('course')}>{nl ? 'Cursus (labs)' : 'Course (labs)'}</button>",
    "            <button onClick={() => setSheet('ct')}>{nl ? 'CT-doorsneden' : 'CT slices'}</button>",
    "            <button onClick={() => setSheet('ear')}>{nl ? 'Oor (3D)' : 'Ear (3D)'}</button>") },
  { file: CHROME, marker: "sheet === 'ct' && <CtTab", find: "      {sheet === 'course' && <CourseTab lang={lang} boot={p.boot} engine={engine} onClose={() => setSheet(null)} />}", replace: L(
    "      {sheet === 'course' && <CourseTab lang={lang} boot={p.boot} engine={engine} onClose={() => setSheet(null)} />}",
    "      {sheet === 'ct' && <CtTab onClose={() => setSheet(null)} />}",
    "      {sheet === 'ear' && <EarTab onClose={() => setSheet(null)} />}") },
];

let applied = 0, skipped = 0;
for (const p of PATCHES) {
  if (!fs.existsSync(p.file)) { console.log('::warning title=Patch 9::file missing: ' + p.file); continue; }
  const text = fs.readFileSync(p.file, 'utf8');
  if (text.includes(p.marker)) { skipped++; continue; }
  if (!text.includes(p.find)) { console.log('::warning title=Patch 9::cannot find in ' + p.file + ': ' + p.find.slice(0, 90)); continue; }
  fs.writeFileSync(p.file, text.replace(p.find, () => p.replace));
  applied++;
}
console.log('Patch 9: ' + applied + ' applied, ' + skipped + ' already there.');
