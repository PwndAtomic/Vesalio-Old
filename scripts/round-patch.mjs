// Design system step 4a, in the build: ROUNDING ROUND 1, the corners.
// Every plain pixel value in a border-radius that sits between two steps of the shared scale (theme/theme.ts: 8, 12, 16, 22) moves to the nearest step.
// Kept on purpose: 26 px (the big phone sheets), 50% and 999px (round shapes), everything under 6 px (bars, dots, cube faces), 19 px and 21 px (full pills of the top bars),
// values inside var(...) (already on the scale), and the small count badge .atlas-list em (squaring it would stop it being a pill).
// The old scale variable --r-lg (24 px, glass panels and the 3D window) becomes 22 px, the same step.
// It rewrites the style sheets in src/renderer in place, once per build, and can safely run again (no result is itself a key of the table). Loaded from global-patch3.mjs, so in every build.
// Next rounds (font sizes, spacing) get their own script.
import fs from 'node:fs';
import path from 'node:path';

const DIR = 'src/renderer';
const MAP = { 6: 8, 7: 8, 9: 8, 10: 8, 11: 12, 13: 12, 14: 12, 17: 16, 18: 16, 20: 22, 23: 22, 24: 22 };
const SKIP_SELECTOR = ['.atlas-list em'];

const roundValue = (v) => v.replace(/(^|[\s,])(\d+)px(?![\w.])/g, (m, pre, n) => (MAP[n] ? pre + MAP[n] + 'px' : m));

if (!fs.existsSync(DIR)) console.log('::warning title=Round patch::folder missing: ' + DIR);
else {
  let files = 0, changed = 0;
  for (const f of fs.readdirSync(DIR).filter((x) => x.endsWith('.css'))) {
    const file = path.join(DIR, f);
    const text = fs.readFileSync(file, 'utf8');
    let n = 0;
    let out = text.replace(/([^{}]+)\{([^{}]*)\}/g, (all, sel, body) => {
      if (SKIP_SELECTOR.some((s) => sel.includes(s))) return all;
      const nb = body.replace(/(border-radius:\s*)([^;]+)/g, (m, head, val) => {
        if (val.includes('var(')) { const nv = val.replace(/(^|[\s,])(\d+)px(?![\w.])(?=[^)]*(?:\s|$))/g, (mm, pre, num, off, str) => (str.slice(0, off).split('(').length - 1 > str.slice(0, off).split(')').length - 1 ? mm : (MAP[num] ? pre + MAP[num] + 'px' : mm))); if (nv !== val) n++; return head + nv; }
        const nv = roundValue(val); if (nv !== val) n++; return head + nv;
      });
      return sel + '{' + nb + '}';
    });
    out = out.replace(/(--r-(?:sm|md|lg):\s*)24px/g, (m, head) => { n++; return head + '22px'; });
    files++;
    if (out !== text) { fs.writeFileSync(file, out); changed++; console.log('Round patch: ' + f + ': ' + n + ' corner values moved to the scale.'); }
  }
  console.log('Round patch: ' + changed + ' of ' + files + ' style sheets changed.');
}
