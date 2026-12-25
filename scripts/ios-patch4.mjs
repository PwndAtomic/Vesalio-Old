// Fourth set of iPhone patches: the Anatomy Standard pages come from the public data repository (see ui/asData.ts).
import fs from 'node:fs';

const NL = String.fromCharCode(10);
const AS = 'src/renderer/ui/AnatomyStandard.tsx';

const PATCHES = [
  { file: AS, marker: "from './asData'", find: "import { Icon } from './States';", replace: "import { Icon } from './States';" + NL + "import { loadAS } from './asData';" },
  { file: AS, marker: 'loadAS() as', find: "fetch('data-as/pages.json').then((r) => (r.ok ? (r.json() as Promise<ASData>) : null)).catch(() => null)", replace: '(loadAS() as Promise<ASData | null>)' },
];

let applied = 0, skipped = 0;
for (const p of PATCHES) {
  if (!fs.existsSync(p.file)) { console.log('::warning title=AS source::file missing: ' + p.file); continue; }
  const text = fs.readFileSync(p.file, 'utf8');
  if (text.includes(p.marker)) { skipped++; continue; }
  if (!text.includes(p.find)) { console.log('::warning title=AS source::cannot find in ' + p.file + ': ' + p.find.slice(0, 80)); continue; }
  fs.writeFileSync(p.file, text.replace(p.find, () => p.replace));
  applied++;
}
console.log('AS source patch: ' + applied + ' applied, ' + skipped + ' already there.');
