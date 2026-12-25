// Third set of iPhone patches: atlas pictures from more directions with direction labels, a persistent picture cache, a working "clear cache" in the settings
// and the new Anatomy Standard quiz.
import fs from 'node:fs';

const NL = String.fromCharCode(10);
const ATLAS = 'src/renderer/ui/Atlas.tsx';
const SHIM = 'src/renderer/ios/osteoShim.ts';

const DIRS = [
  'const DIRS: Record<string, [string, string, string, string]> = {',
  "  ventral: ['Superior', 'Inferior', 'Dexter', 'Sinister'], dorsal: ['Superior', 'Inferior', 'Sinister', 'Dexter'],",
  "  right: ['Superior', 'Inferior', 'Posterior', 'Anterior'], left: ['Superior', 'Inferior', 'Anterior', 'Posterior'],",
  '};',
  'function Dirs({ view }: { view: string }) {',
  '  const d = DIRS[view];',
  '  if (!d) return null;',
  '  return (<div className="atlas-dirs" aria-hidden="true"><span className="t">{d[0]} \u2191</span><span className="b">\u2193 {d[1]}</span><span className="l">\u2190 {d[2]}</span><span className="r">{d[3]} \u2192</span></div>);',
  '}',
  '',
  'interface PageProps {',
].join(NL);

const PATCHES = [
  // more directions (the four oblique ones show what the straight views hide)
  { file: ATLAS, marker: "id: 'obl1'", find: "{ id: 'bottom', dir: [0, -1, 0.001], nl: 'Onder', en: 'Bottom' },",
    replace: "{ id: 'bottom', dir: [0, -1, 0.001], nl: 'Onder', en: 'Bottom' }," + NL + "  { id: 'obl1', dir: [-0.7, 0.25, 0.7], nl: 'Schuin rechts voor', en: 'Front right' }, { id: 'obl2', dir: [0.7, 0.25, 0.7], nl: 'Schuin links voor', en: 'Front left' }," + NL + "  { id: 'obl3', dir: [-0.7, 0.25, -0.7], nl: 'Schuin rechts achter', en: 'Back right' }, { id: 'obl4', dir: [0.7, 0.25, -0.7], nl: 'Schuin links achter', en: 'Back left' }," },
  // direction labels around the picture
  { file: ATLAS, marker: 'function Dirs(', find: 'interface PageProps {', replace: DIRS },
  { file: ATLAS, marker: '<Dirs view={view} />', find: '{img && <img src={img.url} alt={s.latin} draggable={false} />}', replace: '{img && <img src={img.url} alt={s.latin} draggable={false} />}' + NL + '          {img && <Dirs view={view} />}' },
  { file: 'src/renderer/atlas2.css', marker: '.atlas-dirs', find: '/* Atlas, second part', replace: '.atlas-dirs { position: absolute; inset: 0; pointer-events: none; font: 700 10.5px var(--font); letter-spacing: .04em; text-transform: uppercase; color: rgba(30,30,30,.62); }' + NL + '.atlas-dirs span { position: absolute; } .atlas-dirs .t { top: 8px; left: 50%; transform: translateX(-50%); } .atlas-dirs .b { bottom: 30px; left: 50%; transform: translateX(-50%); } .atlas-dirs .l { left: 8px; top: 50%; transform: translateY(-50%); } .atlas-dirs .r { right: 8px; top: 50%; transform: translateY(-50%); }' + NL + NL + '/* Atlas, second part' },
  // pictures are kept between sessions
  { file: ATLAS, marker: "from '../ios/diskCache'", find: "import '../atlas.css';", replace: "import { getCached, putCached } from '../ios/diskCache';" + NL + "import '../atlas.css';" },
  { file: ATLAS, marker: 'const hit = await getCached', find: "    void (async () => {" + NL + "      try { await ae.ensureLayer(s.layer); }", replace: "    void (async () => {" + NL + "      const hit = await getCached<View>(k);" + NL + "      if (!alive) return;" + NL + "      if (hit) { cache.set(k, hit); setData(hit); return; }" + NL + "      try { await ae.ensureLayer(s.layer); }" },
  { file: ATLAS, marker: 'void putCached(k, v)', find: "        cache.set(k, v);" + NL + "        setData(v);", replace: "        cache.set(k, v);" + NL + "        if (v) void putCached(k, v);" + NL + "        setData(v);" },
  // settings: cache size and clear cache
  { file: SHIM, marker: 'cacheBytes()', find: '    cacheSize: async () => 0,', replace: "    cacheSize: async () => (await import('./diskCache')).cacheBytes()," },
  { file: SHIM, marker: 'clearAll()', find: '    clearCache: async () => undefined,', replace: "    clearCache: async () => { await (await import('./diskCache')).clearAll(); }," },
  // Anatomy Standard: the new quiz (numbers on the picture) and no empty translations
  { file: 'src/renderer/ui/AnatomyStandard.tsx', marker: "from './ASQuiz'", find: "import { Icon } from './States';", replace: "import { Icon } from './States';" + NL + "import { ASQuiz2 } from './ASQuiz';" },
  { file: 'src/renderer/ui/AnatomyStandard.tsx', marker: '<ASQuiz2 key', find: '<ASQuiz key={p.id} lang={lang} p={p} allTerms={allTerms} markupFigs={markupFigs} />', replace: '<ASQuiz2 key={p.id} lang={lang} p={p} allTerms={allTerms} markupFigs={markupFigs} />' },
  { file: 'src/renderer/ui/AnatomyStandard.tsx', marker: '{t.en && (!hideEn', find: '{(!hideEn || shown[t.la]) && <span>{t.en}</span>}', replace: '{t.en && (!hideEn || shown[t.la]) && <span>{t.en}</span>}' },
];

let applied = 0, skipped = 0;
for (const p of PATCHES) {
  if (!fs.existsSync(p.file)) { console.log('::warning title=Atlas patch::file missing: ' + p.file); continue; }
  const text = fs.readFileSync(p.file, 'utf8');
  if (text.includes(p.marker)) { skipped++; continue; }
  if (!text.includes(p.find)) { console.log('::warning title=Atlas patch::cannot find in ' + p.file + ': ' + p.find.slice(0, 80)); continue; }
  fs.writeFileSync(p.file, text.replace(p.find, () => p.replace));
  applied++;
}
console.log('Atlas patch: ' + applied + ' applied, ' + skipped + ' already there.');
