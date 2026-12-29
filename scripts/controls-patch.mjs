// Controls like professional 3D software, in the build (ui/WebExtras.tsx): the move and turn pads of the right dock are hidden behind one small camera button under the orientation cube (the cube stays),
// and the tooltips of the x-ray and names buttons show their keyboard shortcut (X and L). Needs all four places; nothing is written unless every one is found. Skipped when already applied.
import fs from 'node:fs';

const FILE = 'src/renderer/ui/WebExtras.tsx';
const CUBE = '<div className="web-card web-cube-card"><ViewCube lang={lang} engine={engine} /></div>';
const JOBS = [
  ['const [pop, setPop] = useState<Pop>(null);', "const [pop, setPop] = useState<Pop>(null);\n  const [cam, setCam] = useState(false);\n  useEffect(() => { document.documentElement.classList.toggle('vs-cam-open', cam); return () => { document.documentElement.classList.remove('vs-cam-open'); }; }, [cam]);"],
  [CUBE, '<div className="web-card web-cube-card"><ViewCube lang={lang} engine={engine} /><button type="button" className="web-cam-toggle" aria-pressed={cam} aria-label={nl ? \'Camerabesturing\' : \'Camera controls\'} data-tip={nl ? \'Camerabesturing\' : \'Camera controls\'} onClick={() => setCam(!cam)}><Ico name="tools" size={16} /></button></div>'],
  ["nl ? 'R\\u00f6ntgenweergave' : 'X-ray', !!t?.xray", "nl ? 'R\\u00f6ntgenweergave (X)' : 'X-ray (X)', !!t?.xray"],
  ["nl ? 'Namen aan/uit' : 'Names on/off', !!t?.labels", "nl ? 'Namen aan/uit (L)' : 'Names on/off (L)', !!t?.labels"],
];

if (!fs.existsSync(FILE)) console.log('::warning title=Controls patch::file missing: ' + FILE);
else {
  let text = fs.readFileSync(FILE, 'utf8');
  if (text.includes('web-cam-toggle')) console.log('Controls patch: already applied.');
  else {
    const missing = JOBS.filter(([find]) => !text.includes(find));
    if (missing.length) console.log('::warning title=Controls patch::not applied, cannot find in ' + FILE + ': ' + missing.map(([f]) => f.slice(0, 50)).join(' | '));
    else {
      for (const [find, replace] of JOBS) text = text.replace(find, () => replace);
      fs.writeFileSync(FILE, text);
      console.log('Controls patch: ' + JOBS.length + ' changes applied.');
    }
  }
}
