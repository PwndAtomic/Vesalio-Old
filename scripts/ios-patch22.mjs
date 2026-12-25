// Twenty-second set of patches: the credit line in About said "made" twice ("Gemaakt door ... · Met ♥ gemaakt in Poonch" / "Made by ... · Made with ♥ in Poonch").
// Runs last and goes over every source file, so it does not matter which patch or file puts the line there.
import fs from 'node:fs';
import path from 'node:path';

const H = '(?:\u2665|\\\\u2665|&hearts;|&#9829;|&#x2665;)\uFE0F?';
const NL_RE = new RegExp('Met\\s*' + H + '\\s*gemaakt in Poonch', 'g');
const EN_RE = new RegExp('Made with\\s*' + H + '\\s*in Poonch', 'g');

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (/\.(tsx?|jsx?|html)$/.test(e.name)) out.push(p);
  }
  return out;
}

let changed = 0;
for (const file of walk('src')) {
  const text = fs.readFileSync(file, 'utf8');
  if (!text.includes('Poonch')) continue;
  const next = text.replace(NL_RE, (m) => m.replace(/gemaakt in Poonch$/, 'in Poonch')).replace(EN_RE, (m) => m.replace(/^Made with/, 'With'));
  if (next !== text) { fs.writeFileSync(file, next); changed++; }
}
console.log('Patch 22: credit line fixed in ' + changed + ' file(s).');
