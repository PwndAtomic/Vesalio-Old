// Design system phase 5, in the build: three view modes (compact, normal, roomy) instead of one compact switch.
// Settings gets one row "Weergave / Density" with three buttons; it is saved as settings.density ('compact' | 'normal' | 'roomy') and settings.compact is kept in sync, so old saved settings keep working
// (compact: true and no density = compact). extras/appearance.ts puts the class compact or roomy on <html>; the sizes are in polish2.css.
// Works with web-patch10.mjs in either order: when patch 10 already added the compact switch, that row is replaced; when not, the OLED row and the density row are inserted
// (the text settings.oled is then there, so patch 10 skips itself and does not add a second compact switch). Skipped when already applied; a text that cannot be found is a warning.
import fs from 'node:fs';

const NL = String.fromCharCode(10);
const TYPES = 'src/shared/types.ts';
const DLG = 'src/renderer/ui/Dialogs.tsx';

const COMPACT_ROW = `        <label className="form-row"><span>{nl ? 'Compacte weergave' : 'Compact layout'}</span><input type="checkbox" checked={!!settings.compact} onChange={(e) => update({ compact: e.target.checked })} /></label>`;
const OLED_ROW = `        <label className="form-row"><span>{nl ? 'Zwart (OLED, donker thema)' : 'Black (OLED, dark theme)'}</span><input type="checkbox" checked={settings.oled !== false} onChange={(e) => update({ oled: e.target.checked })} /></label>`;
const PRELOAD = `        <label className="form-row"><span>{t(lang, 'preloadOpt')}</span>`;
const DENSITY_ROW = [
  `        <div className="form-row"><span>{nl ? 'Weergave' : 'Density'}</span>`,
  `          <div className="segmented" role="radiogroup" aria-label={nl ? 'Weergave' : 'Density'}>`,
  `            {(['compact', 'normal', 'roomy'] as const).map((v) => { const on = (settings.density ?? (settings.compact ? 'compact' : 'normal')) === v; return (`,
  `              <button key={v} type="button" role="radio" aria-checked={on} className={on ? 'selected' : ''} onClick={() => update({ density: v, compact: v === 'compact' })}>{v === 'compact' ? (nl ? 'Compact' : 'Compact') : v === 'roomy' ? (nl ? 'Ruim' : 'Roomy') : (nl ? 'Normaal' : 'Normal')}</button>`,
  `            ); })}`,
  `          </div>`,
  `        </div>`,
].join(NL);

let applied = 0, skipped = 0;

if (!fs.existsSync(TYPES)) console.log('::warning title=Density patch::file missing: ' + TYPES);
else {
  let t = fs.readFileSync(TYPES, 'utf8');
  if (t.includes('density?:')) skipped++;
  else if (!t.includes('  showFps: boolean;')) console.log('::warning title=Density patch::cannot find in ' + TYPES + ': showFps');
  else { t = t.replace('  showFps: boolean;', () => '  showFps: boolean;' + NL + "  density?: 'compact' | 'normal' | 'roomy'; // view mode (phase 5)"); fs.writeFileSync(TYPES, t); applied++; }
}

if (!fs.existsSync(DLG)) console.log('::warning title=Density patch::file missing: ' + DLG);
else {
  let t = fs.readFileSync(DLG, 'utf8');
  if (t.includes('settings.density')) skipped++;
  else if (t.includes(COMPACT_ROW)) { t = t.replace(COMPACT_ROW, () => DENSITY_ROW); fs.writeFileSync(DLG, t); applied++; }
  else if (t.includes(PRELOAD)) { t = t.replace(PRELOAD, () => OLED_ROW + NL + DENSITY_ROW + NL + PRELOAD); fs.writeFileSync(DLG, t); applied++; }
  else console.log('::warning title=Density patch::cannot find the place for the density row in ' + DLG);
}
console.log('Density patch: ' + applied + ' applied, ' + skipped + ' already there.');
