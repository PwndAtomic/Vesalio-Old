// Design system step 4c, in the build: ROUNDING ROUND 3, the spacing (padding, margin, gap, row-gap, column-gap, also the longhand forms such as padding-inline).
// Every plain px value of 4 px or more goes to the nearest multiple of 4 (a tie goes up): 5 -> 4, 6 -> 8, 7 -> 8, 9 -> 8, 10 -> 12, 14 -> 16, 18 -> 20, 22 -> 24 ...
// Not touched: values under 4 px (hairlines and optical corrections), values inside var(...), calc(...) and env(...), and negative margins (they often centre something).
// The one exception for negatives: the scrolling rows .hscroll and .atlas-views, whose negative margin must stay equal to the side padding of the sheet they sit in (14 -> 16, as the sheet body).
// Kept on purpose, because they are tight clusters of fixed-size icon buttons or centred by their own size: .web-rail, .web-bar, .web-dock, .web-pad, .web-tools, .web-cube,
// .ptop (top bar of the phone), .tabbar, .grabber and .atlas-dot.
// It rewrites the style sheets in src/renderer in place, once per build, and can safely run again (every result is a multiple of 4 or under 4 px).
// Loaded from global-patch3.mjs, so in every build. Checked on a sample style sheet with Node; the whole build has not been run.
import fs from 'node:fs';
import path from 'node:path';

const DIR = process.env.ROUND_DIR || 'src/renderer';
const SKIP = ['.web-rail', '.web-bar', '.web-dock', '.web-pad', '.web-tools', '.web-cube', '.ptop', '.tabbar', '.grabber', '.atlas-dot'];
const NEG_OK = /hscroll|atlas-views/;
const PROP = /(^|[;\s])((?:padding|margin)(?:-(?:top|right|bottom|left|block|inline|block-start|block-end|inline-start|inline-end))?|gap|row-gap|column-gap|grid-gap)(\s*:\s*)([^;]+)/g;

const snap = (n) => Math.floor(n / 4 + 0.5) * 4;

function fix(val, allowNeg) {
  let depth = 0, out = '', i = 0;
  while (i < val.length) {
    const ch = val[i];
    if (ch === '(') depth++;
    if (ch === ')') depth = Math.max(0, depth - 1);
    const m = depth === 0 ? /^(-?)(\d+(?:\.\d+)?)px(?![\w.])/.exec(val.slice(i)) : null;
    const prev = i === 0 ? ' ' : val[i - 1];
    if (m && /[\s,]|^$/.test(prev)) {
      const n = parseFloat(m[2]);
      if (m[1] === '-' && !allowNeg) out += m[0];
      else if (n < 4) out += m[0];
      else out += m[1] + snap(n) + 'px';
      i += m[0].length;
    } else { out += ch; i++; }
  }
  return out;
}

if (!fs.existsSync(DIR)) console.log('::warning title=Round patch 3::folder missing: ' + DIR);
else {
  let files = 0, changed = 0;
  for (const f of fs.readdirSync(DIR).filter((x) => x.endsWith('.css'))) {
    const file = path.join(DIR, f);
    const text = fs.readFileSync(file, 'utf8');
    let n = 0;
    const out = text.replace(/([^{}]+)\{([^{}]*)\}/g, (all, sel, body) => {
      if (SKIP.some((s) => sel.includes(s))) return all;
      const allowNeg = NEG_OK.test(sel);
      const nb = body.replace(PROP, (m, pre, prop, colon, val) => { const nv = fix(val, allowNeg); if (nv !== val) n++; return pre + prop + colon + nv; });
      return sel + '{' + nb + '}';
    });
    files++;
    if (out !== text) { fs.writeFileSync(file, out); changed++; console.log('Round patch 3: ' + f + ': ' + n + ' spacing values moved to the 4 px grid.'); }
  }
  console.log('Round patch 3: ' + changed + ' of ' + files + ' style sheets changed.');
}
