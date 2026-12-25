// Twenty-seventh set of patches: the project is called Vesalio (it was OsteoAtlas), and it lives in the repository PwndAtomic/Vesalio-Old.
// Goes over the source and the HTML pages and changes the old brand name and every older repository and site address to the current ones,
// so no text that this repository does not show directly can keep the old name or a dead link. Storage keys (osteo.*), the osteo:// protocol and the data repositories are not touched on purpose:
// they are internal names, and changing them would wipe the saved progress of existing users.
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
console.log('Patch 27: the name Vesalio and the repository ' + REPO + ' applied in ' + changed + ' file(s).');
