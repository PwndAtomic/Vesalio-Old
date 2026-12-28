// Tests for the size report (scripts/lib/size-core.mjs). Run with: node scripts/test-size-report.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { MIB, walk, category, totals, findDuplicates, compare, checkBudget, toBaseline, renderReport } from './lib/size-core.mjs';

let passed = 0;
const test = (name, fn) => { try { fn(); passed++; console.log('ok   ' + name); } catch (e) { console.error('FAIL ' + name + '\n' + e.stack); process.exitCode = 1; } };
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'size-'));
const put = (p, n, fill = 'a') => { fs.mkdirSync(path.dirname(path.join(dir, p)), { recursive: true }); fs.writeFileSync(path.join(dir, p), Buffer.alloc(n, fill)); };
put('models/z-anatomy/skeleton.glb', 3000, 's'); put('models/z-anatomy/copy-of-skeleton.glb', 3000, 's'); put('models/z-anatomy/muscles.glb', 3000, 'm');
put('assets/index-abc.js', 2000, 'j'); put('data/structures.json', 1500, 'd'); put('img/a.png', 500, 'p'); put('node_modules/x/y.js', 9999);
const files = walk(dir, dir);

test('files are found with sizes, node_modules is skipped, paths use /', () => {
  assert.equal(files.length, 6); assert.ok(files.every((f) => !f.path.includes('node_modules') && !f.path.includes('\\')));
  assert.equal(files.find((f) => f.path === 'assets/index-abc.js').size, 2000);
});
test('files are sorted into kinds and totalled', () => {
  assert.equal(category('models/a/b.glb'), 'models'); assert.equal(category('x.PNG'), 'images'); assert.equal(category('assets/a.js'), 'code'); assert.equal(category('data/a.json'), 'data'); assert.equal(category('LICENSE'), 'other');
  const t = totals(files); assert.equal(t.by.models, 9000); assert.equal(t.by.code, 2000); assert.equal(t.total, 9000 + 2000 + 1500 + 500);
});
test('identical files are found by content, not by name; small files and different content are ignored', () => {
  const g = findDuplicates(files);
  assert.equal(g.length, 1); assert.deepEqual(g[0].paths, ['models/z-anatomy/copy-of-skeleton.glb', 'models/z-anatomy/skeleton.glb']); assert.equal(g[0].wasted, 3000);
});
test('what changed since the baseline: new, bigger, smaller, removed', () => {
  const base = { 'models/z-anatomy/skeleton.glb': 2000, 'models/z-anatomy/muscles.glb': 4000, 'gone.json': 700, 'assets/index-abc.js': 2000 };
  const c = compare(base, files);
  assert.deepEqual(c.added.map((f) => f.path).sort(), ['data/structures.json', 'img/a.png', 'models/z-anatomy/copy-of-skeleton.glb']);
  assert.equal(c.grown[0].delta, 1000); assert.equal(c.shrunk[0].delta, -1000); assert.equal(c.removed[0].path, 'gone.json');
  assert.equal(c.delta, (3000 + 1500 + 500) + 1000 - 1000 - 700);
});
test('budget: a model file over the limit, a NEW model file over the new limit, and growth over the limit are errors; duplicates are a warning', () => {
  const big = [{ path: 'models/a/big.glb', size: 17 * MIB }, { path: 'models/a/new.glb', size: 9 * MIB }, { path: 'models/a/old.glb', size: 12 * MIB }];
  const v = checkBudget({ files: big, baselineFiles: { 'models/a/old.glb': 12 * MIB } });
  assert.equal(v.filter((x) => x.level === 'error').length, 3); // too big, new and too big, grew by 26 MiB
  assert.ok(v.some((x) => /big\.glb is 17\.0 MiB/.test(x.msg))); assert.ok(v.some((x) => /new\.glb is new/.test(x.msg))); assert.ok(!v.some((x) => /old\.glb/.test(x.msg)));
  const grow = checkBudget({ files: [{ path: 'a.json', size: 7 * MIB }], baselineFiles: { 'a.json': 1 * MIB } });
  assert.ok(grow.some((x) => x.level === 'error' && /grew by 6\.0 MiB/.test(x.msg)));
  const dup = checkBudget({ files: [], duplicates: [{ wasted: 2 * MIB }] }); assert.equal(dup[0].level, 'warn');
  assert.equal(checkBudget({ files: [{ path: 'models/a/new.glb', size: 9 * MIB }] }).length, 0); // without a baseline nothing is new
});
test('a custom budget in size-budget.json replaces the defaults', () => {
  const v = checkBudget({ files: [{ path: 'models/a/x.glb', size: 3 * MIB }], budget: { maxModelFileMiB: 2 } });
  assert.equal(v.length, 1);
});
test('the report names the kinds, the biggest files, the changes, the duplicates and the verdict', () => {
  const base = toBaseline(files.filter((f) => f.path !== 'img/a.png'), { release: 'v1.8.2' });
  const md = renderReport({ files, baseline: base, duplicates: findDuplicates(files), violations: [{ level: 'error', msg: 'too big' }], label: 'v1.8.3' });
  for (const s of ['# Size report v1.8.3', '| models |', '## Biggest files', 'img/a.png', '## Changed since the baseline', '| new | img/a.png', '## Identical files', 'copy-of-skeleton.glb', '**ERROR**: too big', 'v1.8.2']) assert.ok(md.includes(s), s);
});
test('known big files (legacyMiB) may stay but not grow; other model files keep the normal limit', () => {
  const budget = { legacyMiB: { 'models/bodyparts3d-set/muscles.glb': 67 } };
  const ok = checkBudget({ files: [{ path: 'www-web/models/bodyparts3d-set/muscles.glb', size: 66 * MIB }], budget });
  assert.equal(ok.length, 0);
  const grown = checkBudget({ files: [{ path: 'www-web/models/bodyparts3d-set/muscles.glb', size: 68 * MIB }], budget });
  assert.equal(grown.length, 1); assert.match(grown[0].msg, /known big file and may not grow beyond 67 MiB/);
  const other = checkBudget({ files: [{ path: 'www-web/models/bodyparts3d-set/vessels.glb', size: 40 * MIB }], budget });
  assert.match(other[0].msg, /at most 16 MiB/);
});
console.log(passed + ' size report tests passed');
