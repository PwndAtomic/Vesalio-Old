// Global patch 3 (all builds): the Lescursus (Cursus / Course, labs of Anatomy Studio) is removed from the Learn menus.
// Website and Windows app: the entry is taken out of the Learn menu of the left rail (WebExtras.tsx). Phone apps: the button under Leren (PhoneChrome.tsx).
// The code of the course screen (CourseTab) and its data stay in the repository but can no longer be opened.
// Runs last, after the patches that put the entry there.
import fs from 'node:fs';

const PATCHES = [
  { file: 'src/renderer/ui/WebExtras.tsx', find: "['course', nl ? 'Cursus' : 'Course'], ", replace: '' },
  { file: 'src/renderer/ui/PhoneChrome.tsx', find: "<button onClick={() => setSheet('course')}>{nl ? 'Cursus (labs)' : 'Course (labs)'}</button>", replace: '' },
];

let applied = 0, skipped = 0;
for (const p of PATCHES) {
  if (!fs.existsSync(p.file)) { console.log('::warning title=Global patch 3::file missing: ' + p.file); continue; }
  const text = fs.readFileSync(p.file, 'utf8');
  if (!text.includes(p.find)) { skipped++; continue; }
  fs.writeFileSync(p.file, text.replace(p.find, () => p.replace));
  applied++;
}
console.log('Global patch 3: ' + applied + ' removed, ' + skipped + ' not present.');
