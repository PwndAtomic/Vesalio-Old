// Tests for phone patch 2 (scripts/lib/phone-patch2-core.mjs): the patches find their place, are applied once, give valid TypeScript, and the folding behaviour works. Run with: npm test
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { PATCHES, applyPatches, ENGINE, CHROME } from './lib/phone-patch2-core.mjs';

const require = createRequire(import.meta.url);
let babel, ts;
try { babel = require('@babel/core'); ts = require.resolve('@babel/preset-typescript'); } catch { babel = null; }
let passed = 0;
const test = async (name, fn) => { try { await fn(); passed++; console.log('ok   ' + name); } catch (e) { console.error('FAIL ' + name + '\n' + e.stack); process.exitCode = 1; } };

const engineText = `import * as THREE from 'three';
export class ViewerEngine {
  private isolatedIds: Set<string> | null = null;
  private insetFree = 1;
  private insetShift = 0;
  private viewH = 800;
  private studyOn = false;
  private disposed = false;
  calls: string[] = [];
  private recompute(): void { this.calls.push('recompute'); }
  private invalidate(): void {}
  private emit(): void {}
  private studyView(): void {}
  private fitCameraToBox(box: THREE.Box3, snap: boolean, keep: boolean, factor: number): void { this.calls.push('fit'); }

  atlasFit(box: THREE.Box3): void {
    this.fitCameraToBox(box, true, true, 1.25);
  }

  courseShow(only: string[], highlight: string[], focus: string[], angle: number | null): void {
    const box = new THREE.Box3();
    if (!box.isEmpty()) {
      this.setFocus({ kind: 'body' }, { record: false, keepCamera: true });
      this.fitCameraToBox(box, true, true, 1.25);
    }
    this.shadowDirty = true; this.invalidate(); this.emit();
  }

  courseClear(): void {
    this.isolatedIds = null;
    this.recompute(); this.invalidate(); this.emit();
  }

  setViewInsets(top: number, bottom: number): void {
    const shift = Math.round((bottom - top) / 2);
    const free = Math.max(0.3, Math.min(1, (this.viewH - top - bottom) / Math.max(1, this.viewH)));
    const freeChanged = Math.abs(free - this.insetFree) > 0.02;
    this.insetFree = free;
    if (freeChanged && this.studyOn) this.studyView();
    if (shift === this.insetShift) return;
    this.insetShift = shift;
  }
}
`;
const chromeText = "      const low = document.querySelector('.sheet, .peek') as HTMLElement | null;\n";
const files = new Map([[ENGINE, engineText], [CHROME, chromeText]]);
const run = () => { const warns = []; const r = applyPatches(PATCHES, (f) => files.get(f) ?? null, (f, t) => files.set(f, t), (w) => warns.push(w)); return { ...r, warns }; };

await test('every patch finds its place, nothing is reported missing', () => {
  const r = run();
  assert.equal(r.applied, PATCHES.length); assert.deepEqual(r.warns, []);
  assert.ok(files.get(CHROME).includes(".sheet, .peek, .crs-sheet'"));
  const e = files.get(ENGINE);
  assert.ok(e.indexOf('this.fitIntoFree(box);') > e.indexOf('courseShow(') && e.indexOf('this.fitIntoFree(box);') < e.indexOf('private courseClearNow'));
  assert.equal(e.split('this.fitIntoFree(box);').length - 1, 1);
  assert.ok(!/atlasFit\(box: THREE.Box3\): void \{\s*this\.fitCameraToBox\(box, true, true, 1\.25\);\s*this\.fitIntoFree/.test(e));
});
await test('applying twice changes nothing', () => {
  const before = files.get(ENGINE); const r = run();
  assert.equal(r.applied, 0); assert.equal(r.skipped, PATCHES.length); assert.equal(files.get(ENGINE), before);
});
await test('a file or place that is missing is reported, not fatal', () => {
  const r = applyPatches(PATCHES, () => 'nothing here', () => {}, () => {}); assert.equal(r.applied, 0);
  const none = []; applyPatches(PATCHES, () => null, () => {}, (w) => none.push(w)); assert.ok(none.length >= 1);
});
await test('the patched engine is valid TypeScript', () => {
  if (!babel) { console.log('     (babel not available here: syntax check skipped)'); return; }
  babel.transformSync(files.get(ENGINE), { filename: 'engine.ts', babelrc: false, configFile: false, presets: [[ts, {}]], sourceType: 'module' });
});
await test('folding the panel keeps the course (clear is cancelled by the new panel size); closing the tab clears it after a moment', async () => {
  if (!babel) { console.log('     (babel not available here: behaviour test skipped)'); return; }
  const js = babel.transformSync(files.get(ENGINE).replace("import * as THREE from 'three';", ''), { filename: 'engine.ts', babelrc: false, configFile: false, presets: [[ts, {}]], plugins: [], sourceType: 'module' }).code
    .replace('export class ViewerEngine', 'class ViewerEngine') + '\nreturn ViewerEngine;';
  globalThis.window = { setTimeout, clearTimeout, innerWidth: 1200 };
  const Engine = new Function('THREE', js)({});
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const e = new Engine(); e.isolatedIds = new Set(['a']);
  e.setViewInsets(70, 300); e.courseClear(); e.setViewInsets(0, 0);
  e.courseClear(); e.setViewInsets(70, 450);
  return wait(160).then(() => {
    assert.ok(e.isolatedIds, 'the course must still be shown after a fold');
    e.setViewInsets(0, 0); e.courseClear();
    return wait(160);
  }).then(() => {
    assert.equal(e.isolatedIds, null, 'closing the tab clears the course');
    e.isolatedIds = new Set(['b']); e.courseBox = { isEmpty: () => false, clone() { return this; } }; e.calls.length = 0;
    e.setViewInsets(70, 300); e.setViewInsets(70, 150);
    assert.ok(e.calls.includes('fit'), 'the shown parts are fitted again when the free part changes');
    delete globalThis.window;
  });
});
console.log(passed + ' phone patch tests passed');
