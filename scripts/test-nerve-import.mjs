// Tests for the nerve import logic (scripts/wikidata-nerves.mjs): name keys, side detection and the nerve-muscle links. Run with: npm test
// (This file is called test-nerve-import.mjs on purpose: a file name that ends in wikidata-nerves.mjs would make the import script start itself.)
import assert from 'node:assert/strict';
import { nerveKey, collectSided, buildLinks } from './wikidata-nerves.mjs';

let passed = 0;
const test = (name, fn) => { try { fn(); passed++; console.log('ok   ' + name); } catch (e) { console.error('FAIL ' + name + '\n' + e.stack); process.exitCode = 1; } };

test('nerve names: Latin and English forms of the same nerve share a key only when the words match', () => {
  assert.equal(nerveKey('Nervus medianus.r'), nerveKey('medianus nerve'));
  assert.equal(nerveKey('Nervus ulnaris.l'), 'ulnaris');
  assert.notEqual(nerveKey('Nervus radialis'), nerveKey('Nervus ulnaris'));
  assert.equal(nerveKey('Nervus'), '');
});
test('nerve names: TA98 abbreviations and Roman numerals in brackets', () => {
  assert.equal(nerveKey('Nervus abducens (VI)'), nerveKey('n. abducens'));
  assert.equal(nerveKey('Nervus facialis (VII)'), 'facialis');
  assert.equal(nerveKey('Ramus profundus nervi ulnaris'), nerveKey('r. profundus n. ulnaris'));
  assert.equal(nerveKey('Rami digitales dorsales nervi radialis'), nerveKey('rr. digitales dorsales n. radialis'));
  assert.notEqual(nerveKey('Nervus facialis (VII)'), nerveKey('Nervus glossopharyngeus (IX)'));
});
test('structures: side comes from the data, or from the .l/.r ending', () => {
  const list = collectSided({ a: [{ id: '1', latin: 'Nervus x.r' }, { id: '2', latin: 'Nervus x.l' }, { id: '3', latin: 'Nervus y' }, { id: '4', latin: 'Nervus z.l', side: 'dexter' }, { id: 5, latin: 'bad' }] });
  assert.deepEqual(list.map((x) => x.side), ['dexter', 'sinister', 'midline', 'dexter']);
});
test('links: same side only, midline fits both, both directions count, no item numbers means no link', () => {
  const nerves = [{ id: 'n.r', side: 'dexter' }, { id: 'n.l', side: 'sinister' }, { id: 'n.mid', side: 'midline' }];
  const muscles = [{ id: 'm.r', side: 'dexter' }, { id: 'm.l', side: 'sinister' }, { id: 'm.none', side: 'dexter' }];
  const nerveQ = { 'n.r': 'Q1', 'n.l': 'Q1', 'n.mid': 'Q2' }, muscleQ = { 'm.r': 'Q9', 'm.l': 'Q9' };
  const a = buildLinks(nerves, muscles, nerveQ, muscleQ, new Map([['Q1', new Set(['Q9'])]]), new Map());
  assert.deepEqual(a.nerveMuscles, { 'n.r': ['m.r'], 'n.l': ['m.l'] }); assert.deepEqual(a.muscleNerves, { 'm.r': ['n.r'], 'm.l': ['n.l'] });
  const b = buildLinks(nerves, muscles, nerveQ, muscleQ, new Map(), new Map([['Q9', new Set(['Q2'])]]));
  assert.deepEqual(Object.keys(b.muscleNerves).sort(), ['m.l', 'm.r']); assert.deepEqual(b.muscleNerves['m.r'], ['n.mid']);
  assert.deepEqual(buildLinks(nerves, muscles, {}, muscleQ, new Map([['Q1', new Set(['Q9'])]]), new Map()), { nerveMuscles: {}, muscleNerves: {} });
});
console.log(passed + ' nerve tests passed');
