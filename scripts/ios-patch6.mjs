// Sixth set of iPhone patches: thumbnails and short names in the lists of both atlas sources, search by the original (English) page title as well.
import fs from 'node:fs';

const NL = String.fromCharCode(10);
const AS = 'src/renderer/ui/AnatomyStandard.tsx';
const ATLAS = 'src/renderer/ui/Atlas.tsx';

const PATCHES = [
  { file: AS, marker: 'loadAS, shortName', find: "import { loadAS } from './asData';", replace: "import { loadAS, shortName } from './asData';" },
  { file: AS, marker: 'className="atlas-thumb"', find: '<span className="atlas-li-text"><strong>{p.title}</strong>',
    replace: "{(p as { thumb?: string }).thumb ? <img className=\"atlas-thumb\" src={(p as { thumb?: string }).thumb} alt=\"\" loading=\"lazy\" draggable={false} /> : <i className=\"atlas-thumb dot\" />}<span className=\"atlas-li-text\"><strong>{shortName(p.title)}</strong>" },
  { file: AS, marker: 'orig?: string', find: 'p.title.toLowerCase().includes(q)', replace: "(p.title + ' ' + ((p as { orig?: string }).orig ?? '')).toLowerCase().includes(q)" },
  { file: ATLAS, marker: "from './Thumb3D'", find: "import { ASTerms } from './ASTerms';", replace: "import { ASTerms } from './ASTerms';" + NL + "import { shortName } from './asData';" + NL + "import { Thumb3D } from './Thumb3D';" },
  { file: ATLAS, marker: '<Thumb3D', find: '<i style={{ background: hex(tissueColor(s.layer, s)) }} />', replace: '<Thumb3D engine={engine} s={s} />' },
  { file: ATLAS, marker: 'shortName(s.latin)', find: '<span className="atlas-li-text"><strong lang="la">{s.latin}</strong>', replace: '<span className="atlas-li-text"><strong lang="la">{shortName(s.latin)}</strong>' },
  { file: 'src/renderer/atlas2.css', marker: '.atlas-thumb', find: '/* Atlas, second part', replace: [
    '.atlas-list li button .atlas-thumb, .atlas-thumb { width: 46px; height: 46px; border-radius: 11px; flex: none; display: block; object-fit: contain; background: #f3efe6; box-shadow: inset 0 0 0 .5px rgba(0,0,0,.14); }',
    '.atlas-list li button i.atlas-thumb.dot { opacity: .4; }',
    '.atlas-li-text strong { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; display: block; }',
    '',
    '/* Atlas, second part'].join(NL) },
];

let applied = 0, skipped = 0;
for (const p of PATCHES) {
  if (!fs.existsSync(p.file)) { console.log('::warning title=List patch::file missing: ' + p.file); continue; }
  const text = fs.readFileSync(p.file, 'utf8');
  if (text.includes(p.marker)) { skipped++; continue; }
  if (!text.includes(p.find)) { console.log('::warning title=List patch::cannot find in ' + p.file + ': ' + p.find.slice(0, 90)); continue; }
  fs.writeFileSync(p.file, text.replace(p.find, () => p.replace));
  applied++;
}
console.log('List patch: ' + applied + ' applied, ' + skipped + ' already there.');
