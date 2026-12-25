// Twenty-first set of patches: Settings gets a Profile section (name, statistics switch, daily goal, your overview) at the top.
import fs from 'node:fs';

const NL = String.fromCharCode(10);
const L = (...lines) => lines.join(NL);
const FILE = 'src/renderer/ui/Dialogs.tsx';

const PATCHES = [
  { marker: "from './ProfileSection'", find: "import { useDialog } from './useDialog';", replace: L("import { useDialog } from './useDialog';", "import { ProfileSection } from './ProfileSection';") },
  { marker: '<ProfileSection', find: "        <h4>{t(lang, 'appearance')}</h4>", replace: L('        <ProfileSection lang={lang} />', "        <h4>{t(lang, 'appearance')}</h4>") },
];

let applied = 0, skipped = 0;
if (!fs.existsSync(FILE)) console.log('::warning title=Patch 21::file missing: ' + FILE);
else {
  let text = fs.readFileSync(FILE, 'utf8');
  for (const p of PATCHES) {
    if (text.includes(p.marker)) { skipped++; continue; }
    if (!text.includes(p.find)) { console.log('::warning title=Patch 21::cannot find: ' + p.find.slice(0, 90)); continue; }
    text = text.replace(p.find, () => p.replace);
    applied++;
  }
  fs.writeFileSync(FILE, text);
}
console.log('Patch 21: ' + applied + ' applied, ' + skipped + ' already there.');
