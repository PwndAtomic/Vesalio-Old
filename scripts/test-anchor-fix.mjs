// Tests for the landmark fix (scripts/lib/anchor-fix-core.mjs). Run with: npm test
import assert from 'node:assert/strict';
import { ownPositionBox, planConversion, convertPoint } from './lib/anchor-fix-core.mjs';

let passed = 0;
const test = (name, fn) => { try { fn(); passed++; console.log('ok   ' + name); } catch (e) { console.error('FAIL ' + name + '\n' + e.stack); process.exitCode = 1; } };
const orig = { asset: {}, nodes: [{ name: 'Bone', mesh: 0 }], meshes: [{ primitives: [{ attributes: { POSITION: 0 } }] }], accessors: [{ componentType: 5126, count: 3, type: 'VEC3', min: [-0.05, -0.15, -0.02], max: [0.05, 0.15, 0.03] }] };
// the same mesh as the quantiser writes it: centre c = (0, 0, 0.005), largest half size q = 0.15, positions normalised to [-1, 1]
const q = 0.15, c = [0, 0, 0.005];
const norm = (v, i) => Math.round(((v - c[i]) / q) * 32767);
const now = { asset: {}, extensionsUsed: ['KHR_mesh_quantization'], nodes: [{ name: 'Bone', mesh: 0, scale: [q, q, q], translation: c }], meshes: orig.meshes, accessors: [{ componentType: 5122, normalized: true, count: 3, type: 'VEC3', min: orig.accessors[0].min.map((v, i) => norm(v, i)), max: orig.accessors[0].max.map((v, i) => norm(v, i)) }] };

test('the box of the mesh on a node is read, normalised integers become -1..1', () => {
  assert.deepEqual(ownPositionBox(orig, 0), { min: [-0.05, -0.15, -0.02], max: [0.05, 0.15, 0.03], normalized: false });
  const b = ownPositionBox(now, 0); assert.equal(b.normalized, true); assert.ok(Math.abs(b.min[1] + 1) < 1e-4 && Math.abs(b.max[1] - 1) < 1e-4);
});
test('a point of the original file is moved to the space of the compressed file', () => {
  const plan = planConversion(ownPositionBox(orig, 0), ownPositionBox(now, 0));
  assert.equal(plan.ok, true); assert.ok(Math.abs(plan.q - 0.15) < 1e-9);
  const p = convertPoint([0.01, -0.1, 0.02], plan);
  assert.deepEqual(p.map((v) => Math.round(v * 1000) / 1000), [0.067, -0.667, 0.1]);
  // and back: c + q * n is the original point
  const back = p.map((v, i) => c[i] + q * v); [0.01, -0.1, 0.02].forEach((v, i) => assert.ok(Math.abs(back[i] - v) < 1e-4));
});
test('a structure whose compressed box does not follow the rule is left alone, with the reason', () => {
  const bad = JSON.parse(JSON.stringify(now)); bad.accessors[0].max = [32767, 20000, 32767];
  const plan = planConversion(ownPositionBox(orig, 0), ownPositionBox(bad, 0));
  assert.equal(plan.ok, false); assert.match(plan.reason, /does not match/);
});
test('an unquantised file needs nothing; an earlier file that is itself quantised cannot be used; missing boxes are reported', () => {
  assert.equal(planConversion(ownPositionBox(orig, 0), ownPositionBox(orig, 0)).skip, true);
  assert.equal(planConversion(ownPositionBox(now, 0), ownPositionBox(now, 0)).ok, false);
  assert.equal(planConversion(null, ownPositionBox(now, 0)).ok, false);
  assert.equal(ownPositionBox({ nodes: [{ name: 'x' }] }, 0), null);
});
console.log(passed + ' landmark fix tests passed');
