// Design system phase 2, in the build: the dots of the phone's study sheet (ui/PhoneChrome.tsx, the SYSTEMS list) get the same colours as the 3D tissues (viewer/tissue.ts).
// Skeleton e8dcc0 -> d9c7a0, joints b9d0e2 -> a9c4d8, ligaments f2e6b0 -> ede0a0, muscles a8322c -> 92282a, vessels d1352c -> e5442f. Nerves and organs stay.
// A text that cannot be found is reported as a warning; a text that is already changed is skipped. Loaded from global-patch3.mjs, so in every build.
import fs from 'node:fs';

const FILE = 'src/renderer/ui/PhoneChrome.tsx';
const PATCHES = [
  ["en: 'Skeleton', color: 0xe8dcc0", "en: 'Skeleton', color: 0xd9c7a0"],
  ["en: 'Joints', color: 0xb9d0e2", "en: 'Joints', color: 0xa9c4d8"],
  ["en: 'Ligaments', color: 0xf2e6b0", "en: 'Ligaments', color: 0xede0a0"],
  ["en: 'Muscles', color: 0xa8322c", "en: 'Muscles', color: 0x92282a"],
  ["en: 'Vessels', color: 0xd1352c", "en: 'Vessels', color: 0xe5442f"],
];

if (!fs.existsSync(FILE)) console.log('::warning title=Layer colour patch::file missing: ' + FILE);
else {
  let text = fs.readFileSync(FILE, 'utf8');
  let applied = 0, skipped = 0;
  for (const [find, replace] of PATCHES) {
    if (text.includes(replace)) { skipped++; continue; }
    if (!text.includes(find)) { console.log('::warning title=Layer colour patch::cannot find in ' + FILE + ': ' + find); continue; }
    text = text.replace(find, () => replace); applied++;
  }
  fs.writeFileSync(FILE, text);
  console.log('Layer colour patch: ' + applied + ' applied, ' + skipped + ' already there.');
}
