// Twenty-seventh set of patches: the project is called Vesalio (it was OsteoAtlas), and it lives in the repository PwndAtomic/Vesalio-Old.
// 1. Goes over the source and the HTML pages and changes the old brand name and every older repository and site address to the current ones.
//    Storage keys (osteo.*), the osteo:// protocol and the data repositories are not touched on purpose: changing them would wipe the saved progress of existing users.
// 2. About is loaded with the app and wrapped in AboutGuard (src/renderer/ui/AboutGuard.tsx), so a missing file or an error in it can no longer give a black screen.
import fs from 'node:fs';
import path from 'node:path';

const REPO = 'Vesalio-Old';
const RULES = [
  [/OsteoAtlas/g, 'Vesalio'],
  [/pwndatomic\.github\.io\/osteoatlas-full/g, 'pwndatomic.github.io/' + REPO],
  [/pwndatomic\.github\.io\/osteoatlas(?![-\w])/g, 'pwndatomic.github.io/' + REPO],
  [/pwndatomic\.github\.io\/Vesalio(?![-\w])/g, 'pwndatomic.github.io/' + REPO],
  [/PwndAtomic\/osteoatlas-full/g, 'PwndAtomic/' + REPO],
  [/PwndAtomic\/osteoatlas(?![-\w])/g, 'PwndAtomic/' + REPO],
  [/PwndAtomic\/Vesalio(?![-\w])/g, 'PwndAtomic/' + REPO],
];

function walk(dir, out, deep) {
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { if (deep) walk(p, out, deep); }
    else if (/\.(tsx?|html|css)$/.test(e.name)) out.push(p);
  }
  return out;
}

const files = [...walk('src', [], true), ...walk('public', [], false)];
let changed = 0;
for (const file of files) {
  const text = fs.readFileSync(file, 'utf8');
  let next = text;
  for (const [re, to] of RULES) next = next.replace(re, to);
  if (next !== text) { fs.writeFileSync(file, next); changed++; }
}

const APP = 'src/renderer/App.tsx';
const LAZY = "const About = lazy(() => import('./ui/About'));";
if (fs.existsSync(APP)) {
  const text = fs.readFileSync(APP, 'utf8');
  if (text.includes(LAZY)) { fs.writeFileSync(APP, text.replace(LAZY, () => "import About from './ui/AboutGuard';")); changed++; }
}
console.log('Patch 27: the name Vesalio and the repository ' + REPO + ' applied in ' + changed + ' file(s).');
