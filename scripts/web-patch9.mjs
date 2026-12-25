// Ninth browser patch: two zoom sliders in Settings (computer only), under Quality: zoom speed of the mouse wheel and of the touchpad pinch.
// They are saved as settings.zoomSpeed and settings.pinchSpeed (extras/zoomSettings.ts applies them). Skipped when already applied.
import fs from 'node:fs';

const NL = String.fromCharCode(10);
const L = (...lines) => lines.join(NL);
const jobs = [
  {
    file: 'src/shared/types.ts',
    marker: 'pinchSpeed',
    find: '  showFps: boolean;',
    replace: L('  showFps: boolean;', '  zoomSpeed?: number;   // computer: zoom speed of the mouse wheel (web-patch9)', '  pinchSpeed?: number;  // computer: zoom speed of the touchpad pinch (web-patch9)'),
  },
  {
    file: 'src/renderer/ui/Dialogs.tsx',
    marker: 'pinchSpeed',
    find: "        <p className=\"muted small\">{t(lang, 'qEcoHint')}</p>",
    replace: L(
      "        <p className=\"muted small\">{t(lang, 'qEcoHint')}</p>",
      "        {window.matchMedia('(pointer: fine)').matches && (<>",
      `          <label className="form-row"><span>{nl ? 'Zoomsnelheid (muiswiel)' : 'Zoom speed (mouse wheel)'}: {(settings.zoomSpeed ?? 3.6).toFixed(1)}\u00d7</span><input type="range" min={0.5} max={10} step={0.1} value={settings.zoomSpeed ?? 3.6} onChange={(e) => update({ zoomSpeed: Number(e.target.value) })} /></label>`,
      `          <label className="form-row"><span>{nl ? 'Zoomsnelheid (touchpad knijpen)' : 'Zoom speed (touchpad pinch)'}: {(settings.pinchSpeed ?? 3.6).toFixed(1)}\u00d7</span><input type="range" min={0.5} max={10} step={0.1} value={settings.pinchSpeed ?? 3.6} onChange={(e) => update({ pinchSpeed: Number(e.target.value) })} /></label>`,
      '        </>)}'),
  },
];

let applied = 0, skipped = 0;
for (const j of jobs) {
  if (!fs.existsSync(j.file)) { console.log('::warning title=Web patch 9::file missing: ' + j.file); continue; }
  let text = fs.readFileSync(j.file, 'utf8');
  if (text.includes(j.marker)) { skipped++; continue; }
  if (!text.includes(j.find)) { console.log('::warning title=Web patch 9::cannot find: ' + j.find.slice(0, 90)); continue; }
  text = text.replace(j.find, () => j.replace);
  fs.writeFileSync(j.file, text);
  applied++;
}
console.log('Web patch 9: ' + applied + ' applied, ' + skipped + ' already there.');
