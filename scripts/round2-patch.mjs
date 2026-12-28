// Design system step 4b, in the build: ROUNDING ROUND 2, the font sizes (font-size and the size inside the font shorthand).
// Below 12 px everything becomes 12 px (readable minimum). Between the steps of the scale (12, 13, 14, 16, 20, 26):
//   12.5 -> 13, 13.5 -> 14, 14.5 -> 14, 15 -> 16, 15.5 -> 16, 17 -> 16. Rounding up on a tie, so text never gets smaller than it has to.
// Not touched: 18 px and above (titles and scores), values inside var(...), clamp(...), calc(...), em/rem/% sizes.
// Kept on purpose, because a larger size would not fit or would change the layout: the letters on the faces of the view cube (.web-cube i),
// the short text buttons of the left rail (.web-rail button.text), the tab bar labels of the phone (.tab) and the labels on the Atlas pictures (.atlas-label).
// It rewrites the style sheets in src/renderer in place, once per build, and can safely run again (no result is itself a key of the table).
// Loaded from global-patch3.mjs, so in every build. Checked on a sample style sheet with Node; the whole build has not been run.
import fs from 'node:fs';
import path from 'node:path';

const DIR = process.env.ROUND_DIR || 'src/renderer';
const MAP = { '12.5': 13, '13.5': 14, '14.5': 14, '15': 16, '15.5': 16, '17': 16 };
const SKIP = ['.web-cube i', '.web-rail button.text', '.atlas-label'];
const TAB = /(^|[\s,>])\.tab(?![\w-])/;

const px = (s) => { const n = parseFloat(s); if (n >= 18) return null; if (n < 12) return '12'; return MAP[s] !== undefined ? String(MAP[s]) : null; };
const fix = (val) => {
  if (/var\([^)]*px|clamp\(|calc\(|min\(|max\(/.test(val)) return val;
  return val.replace(/(^|[\s/])(\d+(?:\.\d+)?)px(?![\w.])/, (m, pre, num) => { const r = px(num); return r ? pre + r + 'px' : m; });
};

if (!fs.existsSync(DIR)) console.log('::warning title=Round patch 2::folder missing: ' + DIR);
else {
  let files = 0, changed = 0;
  for (const f of fs.readdirSync(DIR).filter((x) => x.endsWith('.css'))) {
    const file = path.join(DIR, f);
    const text = fs.readFileSync(file, 'utf8');
    let n = 0;
    const out = text.replace(/([^{}]+)\{([^{}]*)\}/g, (all, sel, body) => {
      if (SKIP.some((s) => sel.includes(s)) || TAB.test(sel)) return all;
      const nb = body.replace(/(font-size:\s*)([^;]+)/g, (m, head, val) => { const nv = fix(val); if (nv !== val) n++; return head + nv; })
        .replace(/((?:^|[;\s])font:\s*)([^;]+)/g, (m, head, val) => { const nv = fix(val); if (nv !== val) n++; return head + nv; });
      return sel + '{' + nb + '}';
    });
    files++;
    if (out !== text) { fs.writeFileSync(file, out); changed++; console.log('Round patch 2: ' + f + ': ' + n + ' font sizes moved to the scale.'); }
  }
  console.log('Round patch 2: ' + changed + ' of ' + files + ' style sheets changed.');
}
