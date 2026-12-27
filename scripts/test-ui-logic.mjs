// Tests for the text size of the side panels (src/renderer/textSize.ts). Run with: npm test
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';

const out = fs.mkdtempSync(path.join(os.tmpdir(), 'osteo-ts-'));
await build({ entryPoints: { size: 'src/renderer/textSize.ts' }, bundle: true, format: 'esm', platform: 'node', outdir: out, outExtension: { '.js': '.mjs' }, logLevel: 'silent' });
const S = await import(pathToFileURL(path.join(out, 'size.mjs')).href);

let passed = 0;
const test = (name, fn) => { try { fn(); passed++; console.log('ok   ' + name); } catch (e) { console.error('FAIL ' + name + '\n' + e.stack); process.exitCode = 1; } };

test('steps: five sizes, normal size is 100 %, never outside the range', () => {
  assert.deepEqual([...S.TEXT_STEPS], [0.85, 1, 1.15, 1.3, 1.5]); assert.equal(S.zoomFor(S.DEFAULT_STEP), 1);
  assert.equal(S.stepUp(4), 4); assert.equal(S.stepDown(0), 0); assert.equal(S.stepUp(1), 2); assert.equal(S.stepDown(1), 0);
  for (const bad of [-3, 9, 1.5, NaN, Infinity]) { const v = S.clampStep(bad); assert.ok(Number.isInteger(v) && v >= 0 && v <= 4, String(bad)); }
});
test('storage: default when empty or damaged, saved value comes back, errors do not break it', () => {
  const mem = (v) => ({ getItem: () => v });
  assert.equal(S.readTextStep(mem(null)), 1); assert.equal(S.readTextStep(mem('3')), 3); assert.equal(S.readTextStep(mem('abc')), 1); assert.equal(S.readTextStep(mem('99')), 4);
  assert.equal(S.readTextStep({ getItem() { throw new Error('blocked'); } }), 1);
  let saved = ''; S.writeTextStep(3, { setItem: (_k, v) => { saved = v; } }); assert.equal(saved, '3'); S.writeTextStep(40, { setItem: (_k, v) => { saved = v; } }); assert.equal(saved, '4');
  assert.doesNotThrow(() => S.writeTextStep(2, { setItem() { throw new Error('full'); } }));
});
fs.rmSync(out, { recursive: true, force: true });
console.log(passed + ' text size tests passed');
