// Tests for the region report (scripts/lib/region-report-core.mjs). Run with: npm test
import assert from 'node:assert/strict';
import { sanitizeNodeName, accessorBytes, meshBytes, measure, groupByBodyPart } from './lib/region-report-core.mjs';

let passed = 0;
const test = (name, fn) => { try { fn(); passed++; console.log('ok   ' + name); } catch (e) { console.error('FAIL ' + name + '\n' + e.stack); process.exitCode = 1; } };

// one mesh: 3 positions (VEC3 float = 36 bytes) and 3 indices (ushort = 6 bytes)
const plainMesh = (view) => ({ primitives: [{ attributes: { POSITION: view }, indices: view + 1 }] });
const plainFile = (nodes, meshes) => ({
  accessors: [{ bufferView: 0, count: 3, type: 'VEC3', componentType: 5126 }, { bufferView: 1, count: 3, type: 'SCALAR', componentType: 5123 }, { bufferView: 2, count: 6, type: 'VEC3', componentType: 5126 }, { bufferView: 3, count: 6, type: 'SCALAR', componentType: 5123 }],
  bufferViews: [{ byteLength: 36 }, { byteLength: 6 }, { byteLength: 72 }, { byteLength: 12 }],
  meshes, nodes, scenes: [{ nodes: [0] }], scene: 0,
});
const S = { caput: { id: 'a', bodyPart: 'caput' }, arm: { id: 'b', bodyPart: 'membrum-superius' } };
const lookup = (name) => ({ Skull: S.caput, 'Arm_bone': S.arm }[name]);

test('names are sanitised the way three.js does it', () => {
  assert.equal(sanitizeNodeName('Anterior cells of ethmoid bone.r'), 'Anterior_cells_of_ethmoid_boner');
  assert.equal(sanitizeNodeName('Atlas (C1)'), 'Atlas_(C1)');
});
test('plain geometry: bytes follow the accessor sizes', () => {
  const j = plainFile([], [plainMesh(0), plainMesh(2)]);
  assert.equal(accessorBytes(j, 0), 36); assert.equal(meshBytes(j, 0), 42); assert.equal(meshBytes(j, 1), 84);
});
test('meshopt: the stored (compressed) size counts, shared views are split by decoded size', () => {
  const j = { accessors: [{ bufferView: 0, count: 4, type: 'VEC3', componentType: 5126 }, { bufferView: 1, count: 2, type: 'VEC2', componentType: 5126 }, { bufferView: 1, count: 2, type: 'VEC2', componentType: 5126 }],
    bufferViews: [{ byteLength: 48, extensions: { EXT_meshopt_compression: { count: 4, byteStride: 12, byteLength: 10 } } }, { byteLength: 32, extensions: { EXT_meshopt_compression: { count: 4, byteStride: 8, byteLength: 12 } } }] };
  assert.equal(accessorBytes(j, 0), 10); assert.equal(accessorBytes(j, 1), 6); assert.equal(accessorBytes(j, 1) + accessorBytes(j, 2), 12);
});
test('draco: the one compressed view of the primitive counts', () => {
  const j = { bufferViews: [{ byteLength: 20 }], meshes: [{ primitives: [{ attributes: { POSITION: 0 }, extensions: { KHR_draco_mesh_compression: { bufferView: 0, attributes: { POSITION: 0 } } } }] }] };
  assert.equal(meshBytes(j, 0), 20);
});
test('geometry goes to the structure that owns the node; children that are no structure belong to the parent; nested structures own their own', () => {
  const nodes = [{ name: 'Root', children: [1, 2] }, { name: 'Skull', mesh: 0, children: [3] }, { name: 'Arm bone', mesh: 1 }, { name: 'detail of skull', mesh: 0 }];
  const j = plainFile(nodes, [plainMesh(0), plainMesh(2)]);
  const r = measure(j, lookup);
  assert.equal(r.byStructure.get('a'), 84); assert.equal(r.byStructure.get('b'), 84); assert.equal(r.unmatched, 0); assert.equal(r.total, 168);
  const nested = plainFile([{ name: 'Skull', mesh: 0, children: [1] }, { name: 'Arm_bone', mesh: 1 }], [plainMesh(0), plainMesh(2)]);
  const n = measure(nested, lookup);
  assert.equal(n.byStructure.get('a'), 42); assert.equal(n.byStructure.get('b'), 84);
});
test('geometry outside every structure is counted as unmatched; a structure name seen twice is owned once', () => {
  const j = plainFile([{ name: 'Root', mesh: 0, children: [1, 2] }, { name: 'Skull', mesh: 1 }, { name: 'Skull', mesh: 1 }], [plainMesh(0), plainMesh(2)]);
  const r = measure(j, lookup);
  assert.equal(r.unmatched, 42 + 84); assert.equal(r.byStructure.get('a'), 84); assert.equal(r.total, 42 + 84 + 84);
});
test('bytes are added up per body part, structures without a part are listed apart', () => {
  const g = groupByBodyPart(new Map([['a', 10], ['b', 5], ['c', 7], ['d', 1]]), new Map([['a', { bodyPart: 'caput' }], ['b', { bodyPart: 'caput' }], ['c', { bodyPart: 'thorax' }], ['d', {}]]));
  assert.deepEqual(g.get('caput'), { structures: 2, bytes: 15 }); assert.deepEqual(g.get('thorax'), { structures: 1, bytes: 7 }); assert.deepEqual(g.get('(none)'), { structures: 1, bytes: 1 });
});
console.log(passed + ' region report tests passed');
