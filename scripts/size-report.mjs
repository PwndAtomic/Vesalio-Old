// Size report of what the site ships (default: the folder www-web made by scripts/web-prepare.mjs).
// Usage: node scripts/size-report.mjs [--dir www-web] [--baseline reports/size-baseline.json] [--config size-budget.json] [--out reports/size-report.md] [--write-baseline] [--release v1.8.3] [--no-fail]
// - totals per kind of file, the biggest files, what changed since the baseline (the previous release), identical files, and the size budget (size-budget.json).
// - exit code 1 when the budget is broken (an ERROR), unless --no-fail.
// - --write-baseline makes the current state the new baseline (the workflow does that when a release has been made).
import fs from 'node:fs';
import path from 'node:path';
import { walk, findDuplicates, checkBudget, renderReport, toBaseline } from './lib/size-core.mjs';

const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf(n); return i >= 0 && args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : d; };
const dirs = args.flatMap((a, i) => (a === '--dir' ? [args[i + 1]] : []));
const DIRS = dirs.length ? dirs : ['www-web'];
const BASELINE = opt('--baseline', 'reports/size-baseline.json');
const CONFIG = opt('--config', 'size-budget.json');
const OUT = opt('--out', 'reports/size-report.md');

const files = DIRS.flatMap((d) => walk(d));
if (!files.length) { console.error('::error title=Size report::no files found in ' + DIRS.join(', ')); process.exit(1); }
const read = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
const baseline = read(BASELINE);
const budget = read(CONFIG) ?? {};
const duplicates = findDuplicates(files);
const violations = checkBudget({ files, baselineFiles: baseline?.files, duplicates, budget });
const md = renderReport({ files, baseline, duplicates, violations, label: opt('--release', '') });

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, md + '\n');
if (args.includes('--write-baseline') || !baseline) {
  fs.mkdirSync(path.dirname(BASELINE), { recursive: true });
  fs.writeFileSync(BASELINE, JSON.stringify(toBaseline(files, { release: opt('--release', '') }), null, 1) + '\n');
  console.log('Baseline written: ' + BASELINE);
}
if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, md + '\n');
console.log(md);
for (const v of violations) console.log(`::${v.level === 'error' ? 'error' : 'warning'} title=Size budget::${v.msg}`);
if (violations.some((v) => v.level === 'error') && !args.includes('--no-fail')) process.exit(1);
