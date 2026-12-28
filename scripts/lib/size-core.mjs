// The size of what the site ships: totals per kind of file, the biggest files, what changed since the last baseline (the previous release), identical files (duplicates) and the size budget.
// Pure functions; scripts/size-report.mjs is the command and scripts/test-size-report.mjs the test.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

export const MIB = 1048576;
export const DEFAULT_BUDGET = {
  maxModelFileMiB: 16, // no single model file may be bigger than this
  maxNewModelFileMiB: 8, // a model file that is NEW since the baseline may not be bigger than this
  maxGrowthMiB: 5, // the whole payload may not grow by more than this since the baseline
  maxDuplicateWasteMiB: 1, // warning when identical files waste more than this
  legacyMiB: {}, // known big files that were there before the budget: { 'models/bodyparts3d-set/muscles.glb': 67 } = this file may stay, but may not grow beyond that
};
const SKIP = new Set(['.git', 'node_modules']);

/** Every file below dir: { path (relative to base, with /), size }. */
export function walk(dir, base = process.cwd(), out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP.has(e.name)) continue;
    const full = path.join(dir, e.name);
    if (e.isDirectory()) walk(full, base, out);
    else if (e.isFile()) out.push({ path: path.relative(base, full).split(path.sep).join('/'), size: fs.statSync(full).size, full });
  }
  return out;
}

export function category(p) {
  if (/\.(glb|gltf)$/i.test(p) || /(^|\/)models\/.*\.bin$/i.test(p)) return 'models';
  if (/\.(png|jpe?g|webp|avif|gif|svg|ico)$/i.test(p)) return 'images';
  if (/\.(js|mjs|cjs|css|html|map|wasm)$/i.test(p)) return 'code';
  if (/\.(json|csv|txt|md)$/i.test(p)) return 'data';
  return 'other';
}

export function totals(files) {
  const by = { models: 0, images: 0, code: 0, data: 0, other: 0 };
  let total = 0;
  for (const f of files) { by[category(f.path)] += f.size; total += f.size; }
  return { total, by };
}

const sha = (full) => { const h = crypto.createHash('sha256'); h.update(fs.readFileSync(full)); return h.digest('hex'); };
/** Groups of files with the same content. Only files with the same size are read. Files under 1 KB are ignored. */
export function findDuplicates(files, minSize = 1024) {
  const bySize = new Map();
  for (const f of files) if (f.size >= minSize && f.full) (bySize.get(f.size) ?? bySize.set(f.size, []).get(f.size)).push(f);
  const groups = [];
  for (const list of bySize.values()) {
    if (list.length < 2) continue;
    const byHash = new Map();
    for (const f of list) { const h = sha(f.full); (byHash.get(h) ?? byHash.set(h, []).get(h)).push(f.path); }
    for (const [hash, paths] of byHash) if (paths.length > 1) groups.push({ hash: hash.slice(0, 12), size: list[0].size, paths: paths.sort(), wasted: list[0].size * (paths.length - 1) });
  }
  return groups.sort((a, b) => b.wasted - a.wasted);
}

export function toBaseline(files, extra = {}) {
  const t = totals(files);
  return { version: 1, at: new Date().toISOString(), ...extra, total: t.total, byCategory: t.by, files: Object.fromEntries(files.map((f) => [f.path, f.size]).sort()) };
}

/** What changed since the baseline. */
export function compare(baseFiles, files) {
  const now = new Map(files.map((f) => [f.path, f.size]));
  const added = [], removed = [], grown = [], shrunk = [];
  for (const [p, s] of now) {
    if (!(p in baseFiles)) added.push({ path: p, size: s });
    else if (s > baseFiles[p]) grown.push({ path: p, size: s, delta: s - baseFiles[p] });
    else if (s < baseFiles[p]) shrunk.push({ path: p, size: s, delta: s - baseFiles[p] });
  }
  for (const p of Object.keys(baseFiles)) if (!now.has(p)) removed.push({ path: p, size: baseFiles[p] });
  const baseTotal = Object.values(baseFiles).reduce((a, b) => a + b, 0);
  const sum = (a) => a.reduce((x, f) => x + (f.delta ?? f.size), 0);
  return { added, removed, grown: grown.sort((a, b) => b.delta - a.delta), shrunk: shrunk.sort((a, b) => a.delta - b.delta), delta: sum(added) - sum(removed) + sum(grown) + sum(shrunk), baseTotal };
}

/** The budget: errors fail the check, warnings are only reported. */
export function checkBudget({ files, baselineFiles, duplicates = [], budget = {} }) {
  const b = { ...DEFAULT_BUDGET, ...budget };
  const out = [];
  const mib = (n) => (n / MIB).toFixed(1) + ' MiB';
  for (const f of files) {
    if (category(f.path) !== 'models') continue;
    const legacy = Object.entries(b.legacyMiB || {}).find(([k]) => f.path.endsWith(k));
    if (legacy) { if (f.size > legacy[1] * MIB) out.push({ level: 'error', msg: `${f.path} is ${mib(f.size)}: this is a known big file and may not grow beyond ${legacy[1]} MiB.` }); }
    else if (f.size > b.maxModelFileMiB * MIB) out.push({ level: 'error', msg: `${f.path} is ${mib(f.size)}: a model file may be at most ${b.maxModelFileMiB} MiB.` });
    else if (baselineFiles && !(f.path in baselineFiles) && f.size > b.maxNewModelFileMiB * MIB) out.push({ level: 'error', msg: `${f.path} is new and ${mib(f.size)}: a new model file may be at most ${b.maxNewModelFileMiB} MiB. Split it (for example per region) or compress it.` });
  }
  if (baselineFiles) {
    const c = compare(baselineFiles, files);
    if (c.delta > b.maxGrowthMiB * MIB) out.push({ level: 'error', msg: `The payload grew by ${mib(c.delta)} since the baseline (limit ${b.maxGrowthMiB} MiB).` });
  }
  const waste = duplicates.reduce((a, g) => a + g.wasted, 0);
  if (waste > b.maxDuplicateWasteMiB * MIB) out.push({ level: 'warn', msg: `Identical files waste ${mib(waste)} (limit ${b.maxDuplicateWasteMiB} MiB).` });
  return out;
}

const fmt = (n) => (Math.abs(n) >= MIB ? (n / MIB).toFixed(2) + ' MiB' : Math.abs(n) >= 1024 ? (n / 1024).toFixed(1) + ' KiB' : n + ' B');
const signed = (n) => (n > 0 ? '+' : n < 0 ? '-' : '') + fmt(Math.abs(n));
const cell = (s) => String(s).replace(/\|/g, '\\|');

export function renderReport({ files, baseline, duplicates, violations, label = '' }) {
  const t = totals(files);
  const L = [`# Size report${label ? ' ' + label : ''}`, ''];
  const bc = baseline?.byCategory;
  L.push('| Kind | Now | Baseline | Change |', '|---|---:|---:|---:|');
  for (const k of ['models', 'images', 'code', 'data', 'other']) L.push(`| ${k} | ${fmt(t.by[k])} | ${bc ? fmt(bc[k] ?? 0) : '-'} | ${bc ? signed(t.by[k] - (bc[k] ?? 0)) : '-'} |`);
  L.push(`| **total** (${files.length} files) | **${fmt(t.total)}** | ${baseline ? fmt(baseline.total) : '-'} | ${baseline ? signed(t.total - baseline.total) : '-'} |`, '');
  if (baseline) L.push(`Baseline: ${baseline.at}${baseline.release ? ' (' + baseline.release + ')' : ''}.`, '');
  else L.push('There is no baseline yet: this run makes it.', '');
  L.push('## Biggest files', '', '| File | Size |', '|---|---:|');
  for (const f of [...files].sort((a, b) => b.size - a.size).slice(0, 15)) L.push(`| ${cell(f.path)} | ${fmt(f.size)} |`);
  if (baseline) {
    const c = compare(baseline.files, files);
    L.push('', '## Changed since the baseline', '');
    const rows = [...c.added.map((f) => ['new', f.path, f.size]), ...c.grown.map((f) => ['bigger', f.path, f.delta]), ...c.shrunk.map((f) => ['smaller', f.path, f.delta]), ...c.removed.map((f) => ['removed', f.path, -f.size])];
    if (!rows.length) L.push('Nothing changed.');
    else { L.push('| | File | Change |', '|---|---|---:|'); for (const r of rows.sort((a, b) => Math.abs(b[2]) - Math.abs(a[2])).slice(0, 25)) L.push(`| ${r[0]} | ${cell(r[1])} | ${signed(r[2])} |`); if (rows.length > 25) L.push('', `And ${rows.length - 25} more.`); }
  }
  L.push('', '## Identical files', '');
  if (!duplicates.length) L.push('None found.');
  else { L.push('| Copies | Each | Wasted | Files |', '|---:|---:|---:|---|'); for (const g of duplicates.slice(0, 15)) L.push(`| ${g.paths.length} | ${fmt(g.size)} | ${fmt(g.wasted)} | ${cell(g.paths.join(', '))} |`); L.push('', `${duplicates.length} groups, ${fmt(duplicates.reduce((a, g) => a + g.wasted, 0))} in total.`); }
  L.push('', '## Budget', '');
  if (!violations.length) L.push('Within the budget.');
  else for (const v of violations) L.push(`- ${v.level === 'error' ? '**ERROR**' : 'warning'}: ${v.msg}`);
  return L.join('\n');
}
