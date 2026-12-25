// Twenty-seventh set of patches: the project is called Vesalio (it was OsteoAtlas). Goes over the source and the HTML pages and changes the old brand name and the old repository and site addresses,
// so no text that this repository does not show directly can keep the old name. Storage keys (osteo.*), the osteo:// protocol and the data repositories are not touched on purpose:
// they are internal names, and changing them would wipe the saved progress of existing users.
import fs from 'node:fs';
import path from 'node:path';

const RULES = [
  [/OsteoAtlas/g, 'Vesalio'],
  [/pwndatomic\.github\.io\/osteoatlas-full/g, 'pwndatomic.github.io/Vesalio'],
  [/pwndatomic\.github\.io\/osteoatlas(?![-\w])/g, 'pwndatomic.github.io/Vesalio'],
  [/PwndAtomic\/osteoatlas-full/g, 'PwndAtomic/Vesalio'],
  [/PwndAtomic\/osteoatlas(?![-\w])/g, 'PwndAtomic/Vesalio'],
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
console.log('Patch 27: the name Vesalio applied in ' + changed + ' file(s).');
