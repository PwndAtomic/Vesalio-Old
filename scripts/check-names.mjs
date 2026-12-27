// Checks a list of Latin terms (one per line, default data-check/terms.txt) against every name in data/*.json (Latin names, synonyms, English names, landmarks)
// and against the Anatomy Standard term lists (data-as/pages.json). Prints a table (also on the summary page of the workflow run): found exactly / found as a close variant / not found.
import fs from 'node:fs';

const termsFile = process.argv[2] ?? 'data-check/terms.txt';
if (!fs.existsSync(termsFile)) {
  // no list yet: say what to do instead of stopping with a stack trace
  const msg = `The list of terms was not found (${termsFile}). Add a text file with one Latin term per line at that path, then run "Check Latin names" again.`;
  console.log(msg);
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, '## Name check\n' + msg + '\n');
  process.exit(0);
}
const norm = (s) => String(s).toLowerCase().replace(/\.(l|r)$/i, '').replace(/[()\[\]]/g, '').replace(/[.,;:]/g, ' ').replace(/\s+/g, ' ').trim();
const KEYS = new Set(['latin', 'synonyms', 'english', 'name', 'names', 'label', 'term', 'text']);

const index = new Map(); // normalised name -> Set(where)
const add = (name, where) => { const k = norm(name); if (k.length < 3) return; if (!index.has(k)) index.set(k, new Set()); index.get(k).add(where); };
function walk(v, where, key) {
  if (typeof v === 'string') { if (KEYS.has(key)) add(v, where); return; }
  if (Array.isArray(v)) { for (const x of v) walk(x, where, key); return; }
  if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) walk(x, where, k);
}
for (const f of fs.readdirSync('data').filter((n) => n.endsWith('.json'))) {
  try { walk(JSON.parse(fs.readFileSync('data/' + f, 'utf8')), f.replace('.json', ''), ''); } catch { /* not a data file */ }
}
if (fs.existsSync('data-as/pages.json')) {
  try {
    const d = JSON.parse(fs.readFileSync('data-as/pages.json', 'utf8'));
    for (const p of d.pages ?? []) for (const t of p.terms ?? []) add(typeof t === 'string' ? t : (t.latin ?? t.la ?? t.name ?? t.term ?? ''), 'Anatomy Standard');
  } catch { /* ignore */ }
}

const lev = (a, b) => { const m = a.length, n = b.length; if (!m) return n; if (!n) return m; let p = Array.from({ length: n + 1 }, (_, j) => j); for (let i = 1; i <= m; i++) { const c = [i]; for (let j = 1; j <= n; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c; } return p[n]; };
const stem = (w) => w.replace(/(arum|orum|ibus|ae|am|um|us|is|os|a|e|i)$/,'');
const toks = (s) => new Set(s.split(' ').map(stem).filter((w) => w.length > 1));
const jacc = (a, b) => { const A = toks(a), B = toks(b); let i = 0; for (const x of A) if (B.has(x)) i++; return i / (A.size + B.size - i || 1); };

const terms = fs.readFileSync(termsFile, 'utf8').split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
const names = [...index.keys()];
const rows = [];
let exact = 0, close = 0, none = 0;
for (const term of terms) {
  const k = norm(term);
  if (index.has(k)) { exact++; rows.push([term, 'yes', k, [...index.get(k)].join(', ')]); continue; }
  const cand = names.map((n) => ({ n, s: Math.max(jacc(k, n), 1 - lev(k, n) / Math.max(k.length, n.length)) })).filter((c) => c.s >= 0.6).sort((a, b) => b.s - a.s).slice(0, 2);
  if (cand.length && cand[0].s >= 0.8) { close++; rows.push([term, 'variant', cand.map((c) => c.n).join(' | '), [...index.get(cand[0].n)].join(', ')]); }
  else { none++; rows.push([term, 'NO', cand.map((c) => c.n).join(' | '), cand.length ? [...index.get(cand[0].n)].join(', ') : '']); }
}
const out = [`${terms.length} terms: ${exact} exact, ${close} close variant, ${none} not found (${index.size} names in the data).`, '', '| Term | Result | Name in the data | Where |', '|---|---|---|---|', ...rows.map((r) => `| ${r.join(' | ')} |`)];
console.log(out.join('\n'));
if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, '## Name check\n' + out.join('\n') + '\n');
