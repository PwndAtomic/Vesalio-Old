// Design system step 1, in the build: the OLED black switch in Settings (Dialogs.tsx), next to the colour choice.
// The tokens themselves are in src/renderer/theme/theme.ts. A text that cannot be found is reported as a warning.
// Loaded from global-patch3.mjs, so in every build.
import fs from 'node:fs';

const DIALOGS = 'src/renderer/ui/Dialogs.tsx';
const IMPORT_FIND = `import { ACCENTS, ACCENT_IDS, type AccentId } from '../theme/theme';`;
const IMPORT_REPLACE = `import { ACCENTS, ACCENT_IDS, isOled, setOled, type AccentId } from '../theme/theme';`;
const ROW_FIND = `<div className="form-row"><span>{t(lang, 'accentColour')}</span><AccentPicker`;
const ROW_REPLACE = `<label className="form-row"><span>{nl ? 'OLED-zwart (in het donkere thema)' : 'OLED black (in the dark theme)'}</span><input type="checkbox" defaultChecked={isOled()} onChange={(e) => setOled(e.target.checked)} /></label>` + String.fromCharCode(10) + `        ` + ROW_FIND;

const PATCHES = [
  { marker: 'isOled, setOled', find: IMPORT_FIND, replace: IMPORT_REPLACE },
  { marker: 'setOled(e.target.checked)', find: ROW_FIND, replace: ROW_REPLACE },
];

if (!fs.existsSync(DIALOGS)) console.log('::warning title=Tokens patch::file missing: ' + DIALOGS);
else {
  let applied = 0, skipped = 0;
  for (const p of PATCHES) {
    const text = fs.readFileSync(DIALOGS, 'utf8');
    if (text.includes(p.marker)) { skipped++; continue; }
    if (!text.includes(p.find)) { console.log('::warning title=Tokens patch::cannot find in ' + DIALOGS + ': ' + p.find.slice(0, 90)); continue; }
    fs.writeFileSync(DIALOGS, text.replace(p.find, () => p.replace));
    applied++;
  }
  console.log('Tokens patch: ' + applied + ' applied, ' + skipped + ' already there.');
}
