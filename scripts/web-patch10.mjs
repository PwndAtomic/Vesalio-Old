// Tenth patch (website, Windows and phone builds): two switches in Settings, under the quality options: OLED black (on by default in the dark theme) and compact layout.
// Saved as settings.oled and settings.compact (extras/appearance.ts applies them). Skipped when already applied.
import fs from 'node:fs';

const NL = String.fromCharCode(10);
const L = (...lines) => lines.join(NL);
const jobs = [
  {
    file: 'src/shared/types.ts',
    marker: 'compact?:',
    find: '  showFps: boolean;',
    replace: L('  showFps: boolean;', '  oled?: boolean;       // black background in the dark theme, on unless switched off (patch 10)', '  compact?: boolean;    // tighter layout (patch 10)'),
  },
  {
    file: 'src/renderer/ui/Dialogs.tsx',
    marker: 'settings.oled',
    find: "        <label className=\"form-row\"><span>{t(lang, 'preloadOpt')}</span>",
    replace: L(
      `        <label className="form-row"><span>{nl ? 'Zwart (OLED, donker thema)' : 'Black (OLED, dark theme)'}</span><input type="checkbox" checked={settings.oled !== false} onChange={(e) => update({ oled: e.target.checked })} /></label>`,
      `        <label className="form-row"><span>{nl ? 'Compacte weergave' : 'Compact layout'}</span><input type="checkbox" checked={!!settings.compact} onChange={(e) => update({ compact: e.target.checked })} /></label>`,
      "        <label className=\"form-row\"><span>{t(lang, 'preloadOpt')}</span>"),
  },
];

let applied = 0, skipped = 0;
for (const j of jobs) {
  if (!fs.existsSync(j.file)) { console.log('::warning title=Patch 10::file missing: ' + j.file); continue; }
  let text = fs.readFileSync(j.file, 'utf8');
  if (text.includes(j.marker)) { skipped++; continue; }
  if (!text.includes(j.find)) { console.log('::warning title=Patch 10::cannot find: ' + j.find.slice(0, 90)); continue; }
  text = text.replace(j.find, () => j.replace);
  fs.writeFileSync(j.file, text);
  applied++;
}
console.log('Patch 10: ' + applied + ' applied, ' + skipped + ' already there.');
