// Test of extras/modelSet.ts: which model files "Save everything for offline use" fetches. Run with: node scripts/test-model-set.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import ts from 'typescript';

const src = fs.readFileSync(new URL('../src/renderer/extras/modelSet.ts', import.meta.url), 'utf8');
const out = ts.transpileModule(src, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2020 } }).outputText;
const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'ms-')), 'modelSet.mjs');
fs.writeFileSync(file, out);
const { activeModelSet, filesForSet } = await import(pathToFileURL(file).href);

let passed = 0;
const test = (name, fn) => { try { fn(); passed++; console.log('ok   ' + name); } catch (e) { console.error('FAIL ' + name + '\n' + e.stack); process.exitCode = 1; } };
const files = ['models/bodyparts3d-set/muscles.glb', 'models/bodyparts3d-set/skeleton.glb', 'models/z-anatomy/skeleton.glb', 'models/z-anatomy/vessels.glb', 'models/extra/other.glb'];

test('the active set comes from osteo.modelSet; anything else means Z-Anatomy', () => {
  assert.equal(activeModelSet({ getItem: () => 'bodyparts3d' }), 'bodyparts3d');
  assert.equal(activeModelSet({ getItem: () => 'z-anatomy' }), 'z-anatomy');
  assert.equal(activeModelSet({ getItem: () => null }), 'z-anatomy');
  assert.equal(activeModelSet(null), 'z-anatomy');
  assert.equal(activeModelSet({ getItem: () => { throw new Error('blocked'); } }), 'z-anatomy');
});
test('Z-Anatomy in use: the BodyParts3D files are left out, files of neither set stay', () => {
  assert.deepEqual(filesForSet(files, 'z-anatomy'), ['models/z-anatomy/skeleton.glb', 'models/z-anatomy/vessels.glb', 'models/extra/other.glb']);
});
test('BodyParts3D in use: the Z-Anatomy files are left out', () => {
  assert.deepEqual(filesForSet(files, 'bodyparts3d'), ['models/bodyparts3d-set/muscles.glb', 'models/bodyparts3d-set/skeleton.glb', 'models/extra/other.glb']);
});
test('only whole folder names count, an empty list stays empty', () => {
  assert.deepEqual(filesForSet(['models/my-z-anatomy-copy/a.glb'], 'bodyparts3d'), ['models/my-z-anatomy-copy/a.glb']);
  assert.deepEqual(filesForSet([], 'z-anatomy'), []);
});
console.log(passed + ' model set tests passed');
