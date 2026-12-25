// Global patch 1 (all builds: site, Windows app, phone app).
// 1. English texts must not contain Dutch: the "In gewone taal" block of the info panel (a plain-language sentence made in Dutch) is only shown when the app language is Dutch;
//    two Dutch messages of the 3D-print (STL) export get an English version.
// 2. Landmark dots (and with them their names): only on the selected object (and the parts a selected joint is made of). Before, at the closest zoom ('detail') the dots of every visible part
//    were drawn, so the surroundings were covered in dots and names as soon as the other parts stayed visible.
// Runs after the other patches (it searches for the text they leave behind).
import fs from 'node:fs';

const INFO = 'src/renderer/ui/InfoPanel.tsx';
const ENGINE = 'src/renderer/viewer/engine.ts';

const PATCHES = [
  { file: INFO, marker: "lang === 'nl' && plainNl(s)", find: '{plainNl(s) && <Field label="In gewone taal">{plainNl(s)}</Field>}', replace: "{lang === 'nl' && plainNl(s) && <Field label=\"In gewone taal\">{plainNl(s)}</Field>}" },
  { file: ENGINE, marker: 'Select a part first.', find: "return 'Selecteer eerst een onderdeel.';", replace: "return document.documentElement.lang === 'nl' ? 'Selecteer eerst een onderdeel.' : 'Select a part first.';" },
  { file: ENGINE, marker: 'Sharing cancelled.', find: "return 'Delen geannuleerd.';", replace: "return document.documentElement.lang === 'nl' ? 'Delen geannuleerd.' : 'Sharing cancelled.';" },
  { file: ENGINE, marker: '(m.entryId === this.selectionId || this.selectionMembers.has(m.entryId))', find: "(m.entryId === this.selectionId || this.zoom === 'detail')", replace: '(m.entryId === this.selectionId || this.selectionMembers.has(m.entryId))' },
];

let applied = 0, skipped = 0;
for (const p of PATCHES) {
  if (!fs.existsSync(p.file)) { console.log('::warning title=Global patch 1::file missing: ' + p.file); continue; }
  const text = fs.readFileSync(p.file, 'utf8');
  if (text.includes(p.marker)) { skipped++; continue; }
  if (!text.includes(p.find)) { console.log('::warning title=Global patch 1::cannot find in ' + p.file + ': ' + p.find.slice(0, 90)); continue; }
  fs.writeFileSync(p.file, text.replace(p.find, () => p.replace));
  applied++;
}
console.log('Global patch 1: ' + applied + ' applied, ' + skipped + ' already there.');
