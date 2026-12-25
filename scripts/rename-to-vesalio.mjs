// One-time clean-up: changes the old name OsteoAtlas into Vesalio in every text file of the repository (documents, data, scripts, configuration).
// Run by .github/workflows/rename-to-vesalio.yml when this file is pushed. Safe to run again: it only changes what still has the old name.
// Not touched: .github (a workflow may not change workflow files), and the names of other repositories and services: osteoatlas-anatomystandard, osteoatlas-stats, osteoatlas-ios.
import fs from 'node:fs';
import path from 'node:path';

const SKIP_DIRS = new Set(['.git', '.github', 'node_modules', 'models', 'data-as', 'www', 'www-web', 'dist', 'dist-electron', 'release', 'LICENSES', 'ios', 'android']);
const SKIP_FILES = new Set(['package-lock.json', 'rename-to-vesalio.mjs']);
const EXT = /\.(md|txt|json|ts|tsx|mjs|cjs|js|css|html|yml|yaml|bat|py|csv|xml|nsh)$/i;
const KEEP = ['osteoatlas-anatomystandard', 'osteoatlas-stats', 'osteoatlas-ios'];
const REPO = 'Vesalio-Old';

function convert(text) {
  KEEP.forEach((k, i) => { text = text.split(k).join('\u0001K' + i + '\u0001'); });
  text = text
    .replace(/pwndatomic\.github\.io\/osteoatlas(?:-full)?(?![-\w])/g, 'pwndatomic.github.io/' + REPO)
    .replace(/PwndAtomic\/osteoatlas-full/g, 'PwndAtomic/' + REPO)
    .replace(/PwndAtomic\/osteoatlas(?![-\w])/g, 'PwndAtomic/' + REPO)
    .replace(/OsteoAtlas/g, 'Vesalio')
    .replace(/OSTEOATLAS/g, 'VESALIO')
    .replace(/osteoatlas/g, 'vesalio');
  KEEP.forEach((k, i) => { text = text.split('\u0001K' + i + '\u0001').join(k); });
  return text;
}

let changed = 0;
function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { if (!SKIP_DIRS.has(e.name)) walk(p); continue; }
    if (SKIP_FILES.has(e.name) || !EXT.test(e.name)) continue;
    if (fs.statSync(p).size > 3 * 1024 * 1024) continue;
    const text = fs.readFileSync(p, 'utf8');
    if (!/osteoatlas/i.test(text)) continue;
    const next = convert(text);
    if (next !== text) { fs.writeFileSync(p, next); changed++; console.log('changed ' + p); }
  }
}
walk('.');
console.log('Rename: ' + changed + ' file(s) changed.');
