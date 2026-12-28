// Less clutter, in the build: the advanced display tools of the right-hand dock go behind one "More tools" button (ui/WebExtras.tsx).
// Always visible: x-ray, names, show all, previous and next view. Behind the button: section, opacity, spread and 3D print. The group also stays open while one of its pop-ups is open, and closes them together.
// Needs all six places in the file; nothing is written unless every one is found (a text that cannot be found is a warning). Skipped when already applied.
import fs from 'node:fs';

const FILE = 'src/renderer/ui/WebExtras.tsx';
const CUT = "{D('cut', nl ? 'Doorsnede' : 'Section', pop === 'cut', () => setPop(pop === 'cut' ? null : 'cut'))}";
const OPA = "{D('opacity', nl ? 'Doorzichtigheid' : 'Opacity', pop === 'opacity', () => setPop(pop === 'opacity' ? null : 'opacity'))}";
const SPR = "{D('spread', nl ? 'Uit elkaar' : 'Spread', pop === 'spread', () => setPop(pop === 'spread' ? null : 'spread'))}";
const PRI = "{D('print', nl ? '3D-print (STL)' : '3D print (STL)', undefined, print)}";
const JOBS = [
  ["  spread: 'M15 3h6v6|M9 21H3v-6|M21 3l-7 7|M3 21l7-7',", "  spread: 'M15 3h6v6|M9 21H3v-6|M21 3l-7 7|M3 21l7-7',\n  more: 'M5 12h.01|M12 12h.01|M19 12h.01',"],
  ['const [pop, setPop] = useState<Pop>(null);', 'const [pop, setPop] = useState<Pop>(null);\n  const [adv, setAdv] = useState(false);'],
  [CUT, ''],
  [OPA, ''],
  [SPR, ''],
  [PRI, [
    "{D('more', nl ? 'Meer gereedschap' : 'More tools', adv || pop !== null, () => { if (adv || pop !== null) { setAdv(false); setPop(null); } else setAdv(true); })}",
    '            {(adv || pop !== null) && (',
    '              <>',
    '                ' + CUT,
    '                ' + OPA,
    '                ' + SPR,
    '                ' + PRI,
    '              </>',
    '            )}',
  ].join('\n')],
];

if (!fs.existsSync(FILE)) console.log('::warning title=Calm patch::file missing: ' + FILE);
else {
  let text = fs.readFileSync(FILE, 'utf8');
  if (text.includes("D('more'")) console.log('Calm patch: already applied.');
  else {
    const missing = JOBS.filter(([find]) => !text.includes(find));
    if (missing.length) console.log('::warning title=Calm patch::not applied, cannot find in ' + FILE + ': ' + missing.map(([f]) => f.slice(0, 50)).join(' | '));
    else {
      for (const [find, replace] of JOBS) text = text.replace(find, () => replace);
      fs.writeFileSync(FILE, text);
      console.log('Calm patch: ' + JOBS.length + ' changes applied.');
    }
  }
}
