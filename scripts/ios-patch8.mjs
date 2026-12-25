// Eighth set of iPhone patches: the lightbox keeps names and picture together, the 3D view does not zoom out too far, the Cursus lives under Leren, everyday names in search.
import fs from 'node:fs';

const NL = String.fromCharCode(10);
const ENGINE = 'src/renderer/viewer/engine.ts';
const CHROME = 'src/renderer/ui/PhoneChrome.tsx';
const L = (...lines) => lines.join(NL);

const PATCHES = [
  // 3D view: never further away than a body needs, closer framing of single parts
  { file: ENGINE, marker: 'maxDistance = 5;', find: 'this.controls.maxDistance = 15;', replace: 'this.controls.maxDistance = 5;' },
  { file: ENGINE, marker: 'sphereDist * 0.22', find: 'Math.max(extentDist, sphereDist * 0.4)', replace: 'Math.max(extentDist, sphereDist * 0.22)' },
  // Anatomy Standard lightbox: the names layer is exactly as big as the picture (it was stretched to the height of the screen)
  { file: 'src/renderer/atlas2.css', marker: '.as-lightbox .as-lightbox-inner', find: '.atlas-empty { padding: 28px 22px;', replace: L(
    '.as-lightbox-scroll { display: flex; }',
    '.as-lightbox .as-lightbox-inner { position: relative; min-height: 0; flex: none; margin: auto; }',
    '.as-lightbox .as-lightbox-inner img { display: block; width: 100%; height: auto; }',
    '.as-lightbox .as-lightbox-inner .as-b { position: absolute; left: 0; top: 0; width: 100%; height: 100%; }',
    '.atlas-empty { padding: 28px 22px;') },
  // Cursus under Leren (not a tab of its own)
  { file: CHROME, optional: true, marker: '\u0000never', find: "    { id: 'course', label: 'Cursus', icon: 'check', active: sheet === 'course', run: () => open('course') }," + NL, replace: '' },
  { file: CHROME, marker: "sheet === 'learn' || sheet === 'course'", find: "active: mode !== 'explore' || sheet === 'learn'", replace: "active: mode !== 'explore' || sheet === 'learn' || sheet === 'course'" },
  { file: CHROME, marker: 'Cursus (labs)', find: "<button onClick={() => { setSheet(null); p.onFlash(); }}>Flashcards</button>", replace: L(
    "<button onClick={() => { setSheet(null); p.onFlash(); }}>Flashcards</button>",
    "            <button onClick={() => setSheet('course')}>{nl ? 'Cursus (labs)' : 'Course (labs)'}</button>") },
  // everyday names in search
  { file: 'src/renderer/search/searchIndex.ts', marker: 'aliasesFor', find: "import type { Landmark, LayerInfo } from '../../shared/types';", replace: L("import type { Landmark, LayerInfo } from '../../shared/types';", "import { aliasesFor } from './everyday';") },
  { file: 'src/renderer/search/searchIndex.ts', marker: '...aliasesFor(s)', find: 'dutch: s.dutch, synonyms: s.dutchSynonyms,', replace: 'dutch: s.dutch, synonyms: [...s.dutchSynonyms, ...aliasesFor(s)],' },
  { file: 'src/renderer/ui/Atlas.tsx', marker: "from '../search/everyday'", find: "import { ASTerms } from './ASTerms';", replace: L("import { ASTerms } from './ASTerms';", "import { aliasesFor } from '../search/everyday';") },
  { file: 'src/renderer/ui/Atlas.tsx', marker: '...aliasesFor(s)]', find: 's.dutchSynonyms.some((x) => x.toLowerCase().includes(q))', replace: '[...s.dutchSynonyms, ...aliasesFor(s)].some((x) => x.toLowerCase().includes(q))' },
];

let applied = 0, skipped = 0;
for (const p of PATCHES) {
  if (!fs.existsSync(p.file)) { console.log('::warning title=Patch 8::file missing: ' + p.file); continue; }
  const text = fs.readFileSync(p.file, 'utf8');
  if (text.includes(p.marker)) { skipped++; continue; }
  if (!text.includes(p.find)) { if (!p.optional) console.log('::warning title=Patch 8::cannot find in ' + p.file + ': ' + p.find.slice(0, 90)); continue; }
  fs.writeFileSync(p.file, text.replace(p.find, () => p.replace));
  applied++;
}
console.log('Patch 8: ' + applied + ' applied, ' + skipped + ' already there.');
