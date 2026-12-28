// Design system phase 1a, in the build: MOTION. Every transition and animation duration of the style sheets in src/renderer moves onto three tokens of theme/theme.ts:
//   --vs-dur-fast 150 ms  micro-interactions: a transition of 200 ms or less (hover colour, press, opacity)
//   --vs-dur-base 200 ms  standard: a transition of 200-300 ms, and an entrance animation of 300 ms or less
//   --vs-dur-slow 300 ms  larger panel and sheet movements: anything longer than that, up to 600 ms
// Per comma-separated item the first time is the duration (the second is a delay and is left alone).
// Not touched: durations under 100 ms (the reduce-motion rules), 600 ms and longer (the first-run hint), anything that loops (infinite: spinner, shimmer, pulse),
// values already inside var(...), and the cross-fade of the Anatomy Standard pictures (.as-b, 550 ms on purpose, it is a slow dissolve between two pictures).
// It rewrites the style sheets in place, once per build, and can safely run again (results are var(...) tokens). The original value stays as the fallback.
// Loaded from global-patch3.mjs, so in every build. Checked on a sample style sheet with Node; the whole build has not been run.
import fs from 'node:fs';
import path from 'node:path';

const DIR = process.env.ROUND_DIR || 'src/renderer';
const SKIP = ['.as-b'];
const PROP = /(^|[;\s])(transition|transition-duration|animation|animation-duration)(\s*:\s*)([^;]+)/g;
const TOK = { fast: 'var(--vs-dur-fast, 150ms)', base: 'var(--vs-dur-base, 200ms)', slow: 'var(--vs-dur-slow, 300ms)' };

function splitTop(val) {
  const parts = []; let depth = 0, cur = '';
  for (const ch of val) {
    if (ch === '(') depth++;
    if (ch === ')') depth = Math.max(0, depth - 1);
    if (ch === ',' && depth === 0) { parts.push(cur); cur = ''; } else cur += ch;
  }
  parts.push(cur);
  return parts;
}

function fixItem(item, isAnim) {
  if (/infinite/.test(item)) return item;
  let depth = 0, i = 0;
  while (i < item.length) {
    const ch = item[i];
    if (ch === '(') depth++;
    if (ch === ')') depth = Math.max(0, depth - 1);
    if (depth === 0 && (i === 0 || /\s/.test(item[i - 1]))) {
      const m = /^(\d*\.?\d+)(ms|s)(?![\w.])/.exec(item.slice(i));
      if (m) {
        const ms = m[2] === 's' ? parseFloat(m[1]) * 1000 : parseFloat(m[1]);
        if (ms < 100 || ms >= 600) return item;
        const kind = isAnim ? (ms <= 300 ? 'base' : 'slow') : (ms <= 200 ? 'fast' : ms <= 300 ? 'base' : 'slow');
        return item.slice(0, i) + TOK[kind] + item.slice(i + m[0].length);
      }
    }
    i++;
  }
  return item;
}

const fix = (prop, val) => splitTop(val).map((it) => fixItem(it, prop.startsWith('animation'))).join(',');

if (!fs.existsSync(DIR)) console.log('::warning title=Motion patch::folder missing: ' + DIR);
else {
  let files = 0, changed = 0;
  for (const f of fs.readdirSync(DIR).filter((x) => x.endsWith('.css'))) {
    const file = path.join(DIR, f);
    const text = fs.readFileSync(file, 'utf8');
    let n = 0;
    const out = text.replace(/([^{}]+)\{([^{}]*)\}/g, (all, sel, body) => {
      if (SKIP.some((s) => sel.includes(s))) return all;
      const nb = body.replace(PROP, (m, pre, prop, colon, val) => { const nv = fix(prop, val); if (nv !== val) n++; return pre + prop + colon + nv; });
      return sel + '{' + nb + '}';
    });
    files++;
    if (out !== text) { fs.writeFileSync(file, out); changed++; console.log('Motion patch: ' + f + ': ' + n + ' durations moved to the motion tokens.'); }
  }
  console.log('Motion patch: ' + changed + ' of ' + files + ' style sheets changed.');
}
