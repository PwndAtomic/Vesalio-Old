// Tests for the skeleton import logic (scripts/wikidata-skeleton.mjs): name keys, name fields, joints in muscle actions, following "part of" up to a bone, bone parts by name, side pairing. Run with: npm test
import assert from 'node:assert/strict';
import { anatKey, cleanName, jointTokens, actionMatchesJoint, resolveBone, bonePartFallback, collectNamed, pairUp, sameSide } from './wikidata-skeleton.mjs';

let passed = 0;
const test = (name, fn) => { try { fn(); passed++; console.log('ok   ' + name); } catch (e) { console.error('FAIL ' + name + '\n' + e.stack); process.exitCode = 1; } };

test('names: TA98 abbreviations are written out, order and side do not matter', () => {
  assert.equal(anatKey('Ligamentum cruciatum anterius.l'), anatKey('lig. cruciatum anterius'));
  assert.equal(anatKey('Articulatio genus'), anatKey('art. genus'));
  assert.equal(anatKey('Processus styloideus'), anatKey('proc. styloideus'));
  assert.notEqual(anatKey('Ligamentum cruciatum anterius'), anatKey('Ligamentum cruciatum posterius'));
  assert.equal(anatKey('Femur'), anatKey('femur bone'));
});
test('bone names: Z-Anatomy style names fit Wikidata labels, (C1) is ignored', () => {
  assert.equal(anatKey('Atlas (C1)'), anatKey('atlas')); assert.equal(anatKey('Vertebra C5'), anatKey('C5 vertebra'));
  assert.equal(anatKey('Fifth metatarsal bone.r'), anatKey('fifth metatarsal bone'));
});
test('name fields: Latin first, then the name fields only, never quiz fields, categories or descriptions', () => {
  const n = collectNamed({ a: [{ id: '1', latin: 'Nervus x.r', side: 'dexter', meshName: 'Median_nerver', dutch: 'Nervus medianus', description: 'long text '.repeat(20), category: 'Nerve', bodyPart: 'pelvis', difficulty: 'easy', region: 'Arm', dutchSynonyms: ['Median nerve'], origin: 'Somewhere' }] })[0];
  assert.deepEqual(n.names, ['Nervus x.r', 'Median nerve', 'Nervus medianus', 'Median nerve']); assert.deepEqual(n.keys, ['meshName', 'dutch', 'dutchSynonyms']); assert.equal(n.side, 'dexter');
  assert.deepEqual(collectNamed({ id: 1, latin: 'x' }), []);
});
test('model names: the glued side letter and the virtual: id form become plain words', () => {
  assert.equal(cleanName('Anterior_cells_of_ethmoid_boner', 'dexter'), 'Anterior cells of ethmoid bone'); assert.equal(cleanName('Acetabular_labruml', 'sinister'), 'Acetabular labrum');
  assert.equal(cleanName('Hip bone', 'dexter'), 'Hip bone'); assert.equal(cleanName('Femur_x', 'midline'), 'Femur x');
  assert.equal(anatKey(cleanName('virtual:acromioclavicular-joint.dexter', 'dexter')), anatKey('Acromioclavicular joint'));
});
test('joints in a muscle action: every word of the joint name must be there', () => {
  assert.deepEqual(jointTokens('Elbow joint'), ['elbow']); assert.deepEqual(jointTokens('Interphalangeal joints of hand'), ['interphalangeal', 'hand']);
  assert.equal(actionMatchesJoint('extension of the elbow joint', 'Elbow joint'), true);
  assert.equal(actionMatchesJoint('flexion of the wrist', 'Elbow joint'), false);
  assert.equal(actionMatchesJoint('flexion of interphalangeal joint of finger', 'Interphalangeal joints of hand'), false);
  assert.equal(actionMatchesJoint('anything', 'Joint'), false);
});
test('a bone part is followed upwards through "part of" to one of our bones, at most three steps', () => {
  const partOf = new Map([['Qcondyle', ['Qfemur']], ['Qfacet', ['Qcondyle']], ['Q1', ['Q2']], ['Q2', ['Q3']], ['Q3', ['Q4']], ['Q4', ['Qfemur']]]);
  const boneByQ = new Map([['Qfemur', ['b.femur.r', 'b.femur.l']], ['Qdirect', ['b.x']]]);
  assert.deepEqual(resolveBone('Qdirect', partOf, boneByQ), ['b.x']); assert.deepEqual(resolveBone('Qcondyle', partOf, boneByQ), ['b.femur.r', 'b.femur.l']);
  assert.deepEqual(resolveBone('Qfacet', partOf, boneByQ), ['b.femur.r', 'b.femur.l']); assert.deepEqual(resolveBone('Q1', partOf, boneByQ), []); assert.deepEqual(resolveBone('Qnone', partOf, boneByQ), []);
});
test('a bone part without a "part of" is found from its name, but a ligament or disc is not', () => {
  const idx = new Map([[anatKey('talus'), new Set(['b.talus'])], [anatKey('femur'), new Set(['b.femur'])]]);
  assert.deepEqual(bonePartFallback('lateral process of talus', idx), ['b.talus']); assert.deepEqual(bonePartFallback('medial condyle of the femur', idx), ['b.femur']);
  assert.deepEqual(bonePartFallback('ligament of head of femur', idx), []); assert.deepEqual(bonePartFallback('intervertebral disc', idx), []); assert.deepEqual(bonePartFallback('rib', idx), []); assert.deepEqual(bonePartFallback('', idx), []);
  assert.deepEqual(resolveBone('Qx', new Map(), new Map(), 3, () => ['b.talus']), ['b.talus']); assert.deepEqual(resolveBone('Qx', new Map(), new Map()), []);
});
test('sides: left with left, right with right, a midline structure fits both', () => {
  assert.equal(sameSide('dexter', 'sinister'), false); assert.equal(sameSide('midline', 'sinister'), true); assert.equal(sameSide('dexter', 'dexter'), true);
  const side = new Map([['l.r', 'dexter'], ['l.l', 'sinister'], ['b.r', 'dexter'], ['b.l', 'sinister'], ['b.mid', 'midline']]);
  assert.deepEqual(pairUp(['l.r', 'l.l'], ['b.r', 'b.l'], side), [['l.r', 'b.r'], ['l.l', 'b.l']]);
  assert.deepEqual(pairUp(['l.r'], ['b.mid', 'b.l'], side), [['l.r', 'b.mid']]);
});
console.log(passed + ' skeleton tests passed');
