// New phone layer (src/renderer/mobile/), behind the switch ?m2=1 (mobile/mobileFlag.ts). The existing PhoneChrome is kept as PhoneChromeLegacy and a small PhoneChrome decides which one to show,
// so nothing changes for visitors until the switch is on. Must be loaded LAST of all patches that touch ui/PhoneChrome.tsx. Skips itself when already applied.
// Also: guards.ts starts the touch guard (mobile/touchGuard.ts) for every touch screen.
import fs from 'node:fs';

const FILE = 'src/renderer/ui/PhoneChrome.tsx';
const IMPORT_AFTER = "import '../phone3.css';";
const FIND = 'export function PhoneChrome(p: Props) {';

if (!fs.existsSync(FILE)) console.log('::warning title=Mobile patch 1::file missing: ' + FILE);
else {
  let text = fs.readFileSync(FILE, 'utf8');
  if (text.includes('PhoneChromeLegacy')) console.log('Mobile patch 1: already there.');
  else if (!text.includes(FIND) || !text.includes(IMPORT_AFTER)) console.log('::warning title=Mobile patch 1::cannot find the PhoneChrome function or the css imports in ' + FILE);
  else {
    text = text.replace(IMPORT_AFTER, () => IMPORT_AFTER + "\nimport { MobileShell } from '../mobile/MobileShell';\nimport { mobileOn } from '../mobile/mobileFlag';");
    text = text.replace(FIND, () => 'function PhoneChromeLegacy(p: Props) {');
    text += '\n/** The new phone layer (mobile/, only with ?m2=1) or the existing one. */\nexport function PhoneChrome(p: Props) {\n  return mobileOn() ? <MobileShell {...p} /> : <PhoneChromeLegacy {...p} />;\n}\n';
    fs.writeFileSync(FILE, text);
    console.log('Mobile patch 1: applied.');
  }
}

const GUARDS = 'src/renderer/guards.ts';
const GUARD_FIND = 'export function installGuards(): void {';
if (!fs.existsSync(GUARDS)) console.log('::warning title=Mobile patch 1::file missing: ' + GUARDS);
else {
  const g = fs.readFileSync(GUARDS, 'utf8');
  if (g.includes('installTouchGuard')) console.log('Mobile patch 1: touch guard already there.');
  else if (!g.includes(GUARD_FIND)) console.log('::warning title=Mobile patch 1::cannot find installGuards in ' + GUARDS);
  else {
    fs.writeFileSync(GUARDS, "import { installTouchGuard } from './mobile/touchGuard';\n" + g.replace(GUARD_FIND, () => GUARD_FIND + '\n  installTouchGuard();'));
    console.log('Mobile patch 1: touch guard applied.');
  }
}
