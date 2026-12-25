// Seventeenth set of patches: the views of the 3D-model atlas use anatomical directions (ventral, dorsal, dexter, sinister, cranial, caudal) instead of front, back, left and right,
// the source line of the info panel says what is true (Latin names from Z-Anatomy, descriptions partly from Wikipedia, Dutch text not reviewed),
// the About window carries the credit line (made by PwndAtomic, linking to the repository; made with a heart in Poonch) instead of the old "built by" line,
// and its Credits tab shows the Credits and licences page (ui/CreditsPage.tsx).
import fs from 'node:fs';

const ATLAS = 'src/renderer/ui/Atlas.tsx';
const I18N = 'src/renderer/i18n.ts';
const ABOUT = 'src/renderer/ui/About.tsx';
const OLD_BUILT = "<p className=\"muted\">{t(lang, 'version')} {boot.config.version} \u00b7 {t(lang, 'builtBy')} {boot.config.modelName}</p>";
const NEW_BUILT = [
  "<p className=\"muted\">{t(lang, 'version')} {boot.config.version}</p>",
  "            <p className=\"made-by\">{lang === 'nl' ? 'Gemaakt door' : 'Made by'} <a href=\"https://github.com/PwndAtomic/Vesalio-Old\" target=\"_blank\" rel=\"noreferrer\">PwndAtomic</a> \u00b7 {lang === 'nl' ? 'Met' : 'Made with'} <span className=\"heart\" role=\"img\" aria-label={lang === 'nl' ? 'hart' : 'heart'}>\u2665</span> {lang === 'nl' ? 'gemaakt in Poonch' : 'in Poonch'}</p>",
].join(String.fromCharCode(10));
const IMPORT_OLD = "import { Icon, Skeleton } from './States';";
const IMPORT_NEW = IMPORT_OLD + String.fromCharCode(10) + "import { CreditsPage } from './CreditsPage';";
const TAB_OLD = "        {tab === 'credits' && (";
const TAB_NEW = "        {tab === 'credits' && <CreditsPage lang={lang} />}" + String.fromCharCode(10) + "        {false && (";
const SWAPS = [
  [ATLAS, "nl: 'Voor', en: 'Front' }", "nl: 'Ventraal', en: 'Anterior' }"],
  [ATLAS, "nl: 'Achter', en: 'Back' }", "nl: 'Dorsaal', en: 'Posterior' }"],
  [ATLAS, "nl: 'Rechts', en: 'Right' }", "nl: 'Dexter', en: 'Dexter' }"],
  [ATLAS, "nl: 'Links', en: 'Left' }", "nl: 'Sinister', en: 'Sinister' }"],
  [ATLAS, "nl: 'Boven', en: 'Top' }", "nl: 'Craniaal', en: 'Superior' }"],
  [ATLAS, "nl: 'Onder', en: 'Bottom' }", "nl: 'Caudaal', en: 'Inferior' }"],
  [ATLAS, "nl: 'Schuin rechts voor', en: 'Front right' }", "nl: 'Ventraal-dexter', en: 'Anterior-dexter' }"],
  [ATLAS, "nl: 'Schuin links voor', en: 'Front left' }", "nl: 'Ventraal-sinister', en: 'Anterior-sinister' }"],
  [ATLAS, "nl: 'Schuin rechts achter', en: 'Back right' }", "nl: 'Dorsaal-dexter', en: 'Posterior-dexter' }"],
  [ATLAS, "nl: 'Schuin links achter', en: 'Back left' }", "nl: 'Dorsaal-sinister', en: 'Posterior-sinister' }"],
  [I18N, "sourceTextValue: 'Terminologia Anatomica 2 en Nederlandse leerboeken, nog niet geverifieerd',", "sourceTextValue: 'Latijnse namen uit Z-Anatomy, beschrijvingen deels uit Wikipedia (CC BY-SA), Nederlandse namen en teksten niet door een docent nagekeken',"],
  [I18N, "sourceTextValue: 'Terminologia Anatomica 2 and Dutch textbooks, not yet verified',", "sourceTextValue: 'Latin names from Z-Anatomy, descriptions partly from Wikipedia (CC BY-SA), Dutch names and texts not reviewed by a teacher',"],
  [ABOUT, OLD_BUILT, NEW_BUILT],
  [ABOUT, IMPORT_OLD, IMPORT_NEW],
  [ABOUT, TAB_OLD, TAB_NEW],
];

const cache = new Map();
let applied = 0, skipped = 0;
for (const [file, find, replace] of SWAPS) {
  if (!fs.existsSync(file)) { console.log('::warning title=Patch 17::file missing: ' + file); continue; }
  if (!cache.has(file)) cache.set(file, fs.readFileSync(file, 'utf8'));
  const text = cache.get(file);
  if (text.includes(replace)) { skipped++; continue; }
  if (!text.includes(find)) { console.log('::warning title=Patch 17::cannot find in ' + file + ': ' + find.slice(0, 80)); continue; }
  cache.set(file, text.split(find).join(replace));
  applied++;
}
for (const [file, text] of cache) fs.writeFileSync(file, text);
console.log('Patch 17: ' + applied + ' applied, ' + skipped + ' already there.');
