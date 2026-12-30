// Unit tests for the pure viewer logic (springs, history, label layout, anatomy index).
// The TypeScript is bundled with esbuild into a temp folder, then imported and tested. Exit code 1 on failure.
import { extractPage, parseTermLine, discoverLinks, assignBodyParts } from './lib/anatomystandard.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';

const out = fs.mkdtempSync(path.join(os.tmpdir(), 'osteo-logic-'));
await build({
  entryPoints: {
    spring: 'src/renderer/viewer/spring.ts',
    history: 'src/renderer/viewer/history.ts',
    labelLayout: 'src/renderer/viewer/labelLayout.ts',
    regionIndex: 'src/renderer/viewer/regionIndex.ts',
    progressModel: 'src/shared/progressModel.ts',
    sessionModel: 'src/shared/sessionModel.ts',
    safeStore: 'src/main/safeStore.ts',
    searchIndex: 'src/renderer/search/searchIndex.ts',
    commands: 'src/renderer/search/commands.ts',
    contrast: 'src/renderer/theme/contrast.ts',
    theme: 'src/renderer/theme/theme.ts',
    quizModel: 'src/shared/quizModel.ts',
    answerCheck: 'src/renderer/quiz/answerCheck.ts',
    generate: 'src/renderer/quiz/generate.ts',
    session: 'src/renderer/quiz/session.ts',
    report: 'src/renderer/quiz/report.ts',
    srs: 'src/renderer/lab/srs.ts',
    tour: 'src/renderer/lab/tour.ts',
    dayPick: 'src/renderer/lab/dayPick.ts',
    protocolPath: 'src/main/protocolPath.ts',
    asQuiz: 'src/shared/asQuiz.ts',
  },
  bundle: true, format: 'esm', platform: 'node', outdir: out, outExtension: { '.js': '.mjs' }, logLevel: 'silent',
});
const load = (n) => import(pathToFileURL(path.join(out, n + '.mjs')).href);
const { Spring, Spring3 } = await load('spring');
const { NavHistory } = await load('history');
const L = await load('labelLayout');
const { AnatomyIndex, difficultyAllowed } = await load('regionIndex');

const PM = await load('progressModel');
const SM = await load('sessionModel');
const { SafeJsonStore } = await load('safeStore');
const SI = await load('searchIndex');
const { filterCommands } = await load('commands');
const C = await load('contrast');
const TH = await load('theme');
const QM = await load('quizModel');
const AC = await load('answerCheck');
const GEN = await load('generate');
const SES = await load('session');
const REP = await load('report');
const SRS = await load('srs');
const TOUR = await load('tour');
const DAYP = await load('dayPick');
const PP = await load('protocolPath');
const ASQ = await load('asQuiz');

import { execFileSync } from 'node:child_process';
import { readGlb, writeGlb, meshNodes, sanitizeNodeName } from './lib/glb.mjs';
import { sanitizeNodeName as zSanitize, parseTranslations, latinFor, cleanDefinition, resolveSides, buildLayer, buildLandmarks, invert, applyPoint, nodeWorldMatrices, slug as zSlug, isLigament, pickRegion, nearestVertex, buildJoints, matchBones, jointGroupName, classifyBodyPart, bodyPlanes, worldBoxOfNode } from './lib/zanatomy.mjs';
let passed = 0;
const test = (name, fn) => { try { fn(); passed++; console.log('ok   ' + name); } catch (e) { console.error('FAIL ' + name + '\n' + e.stack); process.exitCode = 1; } };

test('spring converges without overshoot at 60 fps', () => {
  const s = new Spring(0, 0.3); s.target = 1; let max = 0;
  for (let i = 0; i < 120; i++) { s.update(1 / 60); max = Math.max(max, s.value); }
  assert.ok(Math.abs(s.value - 1) < 0.001); assert.ok(max <= 1.0005);
});
test('spring is stable for huge time steps and at 144 Hz', () => {
  const a = new Spring(0, 0.25); a.target = 5; a.update(2); assert.ok(Number.isFinite(a.value) && a.value <= 5.001);
  const b = new Spring(0, 0.25); b.target = 1; for (let i = 0; i < 144; i++) b.update(1 / 144); assert.ok(Math.abs(b.value - 1) < 0.01);
});
test('spring3 reaches rest', () => {
  const s = new Spring3([0, 0, 0], 0.3); s.setTarget([1, 2, 3]); for (let i = 0; i < 200; i++) s.update(1 / 60);
  assert.ok(s.atRest()); assert.deepEqual(s.update(0.016), [1, 2, 3]);
});
test('history back/forward like a browser', () => {
  const h = new NavHistory(); h.push('a', 1); h.push('b', 2); h.push('c', 3); h.push('c', 33);
  assert.equal(h.current, 33); assert.equal(h.back(), 2); assert.equal(h.back(), 1); assert.equal(h.back(), null);
  assert.equal(h.forward(), 2); h.push('d', 4); assert.equal(h.canForward, false); assert.equal(h.back(), 2);
});
test('history limit', () => {
  const h = new NavHistory(3); for (let i = 0; i < 10; i++) h.push('k' + i, i); let n = 0; while (h.back() !== null) n++; assert.equal(n, 2);
});
test('depth unpack and linearize', () => {
  const pack = (v) => { const f = [v * 16777216 % 1, v * 65536 % 1, v * 256 % 1]; const x = f[0], y = f[1] - f[0] / 256, z = f[2] - f[1] / 256, w = v;
    return [x, y, z, w].map((c) => Math.round(Math.min(1, Math.max(0, c * 256 / 255)) * 255)); };
  for (const v of [0.1, 0.5, 0.97, 0.99]) { const [r, g, b, a] = pack(v); assert.ok(Math.abs(L.unpackDepth(r, g, b, a) - v) < 0.01, 'depth ' + v); }
  assert.ok(Math.abs(L.linearizeDepth(0, 0.1, 100) - 0.1) < 1e-6); assert.ok(Math.abs(L.linearizeDepth(1, 0.1, 100) - 100) < 1e-3);
});
test('mask coverage', () => {
  const cov = new Uint8Array(10 * 10); for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) cov[y * 10 + x] = 1;
  const m = L.buildMask(cov, 10, 10, 100, 100);
  assert.equal(L.maskCoverage(m, 0, 0, 50, 50), 1); assert.equal(L.maskCoverage(m, 50, 50, 50, 50), 0);
  assert.ok(Math.abs(L.maskCoverage(m, 25, 0, 50, 50) - 0.5) < 1e-9);
});
test('segment/box intersection', () => {
  const b = { x: 10, y: 10, w: 10, h: 10 };
  assert.equal(L.segmentHitsBox(0, 15, 30, 15, b), true); assert.equal(L.segmentHitsBox(0, 0, 5, 5, b), false); assert.equal(L.segmentHitsBox(0, 30, 30, 30, b), false);
});
const opt = { ...L.DEFAULT_LAYOUT, viewW: 800, viewH: 600, maxLabels: 50 };
const overlapsAny = (outs, pad = 0) => { for (let i = 0; i < outs.length; i++) for (let j = i + 1; j < outs.length; j++) { const a = outs[i], b = outs[j];
  if (a.x < b.x + b.w + pad && a.x + a.w + pad > b.x && a.y < b.y + b.h + pad && a.y + a.h + pad > b.y) return true; } return false; };
test('labels never overlap each other and stay inside the view', () => {
  const inputs = Array.from({ length: 30 }, (_, i) => ({ id: 'l' + i, text: 'Os x ' + i, ax: 400 + (i % 5) * 6, ay: 300 + Math.floor(i / 5) * 6, w: 90, h: 20, importance: 30 - i, fade: 1 }));
  const outs = L.placeLabels(inputs, null, opt);
  assert.ok(outs.length > 5); assert.equal(overlapsAny(outs), false);
  for (const o of outs) assert.ok(o.x >= 0 && o.y >= 0 && o.x + o.w <= 800 && o.y + o.h <= 600);
});
test('labels avoid the model silhouette', () => {
  const cov = new Uint8Array(80 * 60); for (let y = 10; y < 50; y++) for (let x = 25; x < 55; x++) cov[y * 80 + x] = 1;
  const m = L.buildMask(cov, 80, 60, 800, 600);
  const outs = L.placeLabels([{ id: 'a', text: 'Os frontale', ax: 400, ay: 300, w: 90, h: 20, importance: 1, fade: 1 }], m, opt);
  assert.equal(outs.length, 1); assert.ok(L.maskCoverage(m, outs[0].x, outs[0].y, outs[0].w, outs[0].h) <= opt.maxCoverage);
});
test('maxLabels and importance order', () => {
  const inputs = Array.from({ length: 10 }, (_, i) => ({ id: 'l' + i, text: 't', ax: 100 + i * 60, ay: 300, w: 40, h: 16, importance: i, fade: 1 }));
  const outs = L.placeLabels(inputs, null, { ...opt, maxLabels: 3 });
  assert.deepEqual(outs.map((o) => o.id), ['l9', 'l8', 'l7']);
});
test('hysteresis keeps the previous offset', () => {
  const first = L.placeLabels([{ id: 'a', text: 't', ax: 300, ay: 300, w: 60, h: 18, importance: 1, fade: 1 }], null, opt)[0];
  const dx = first.x + first.w / 2 - 300, dy = first.y + first.h / 2 - 300;
  const second = L.placeLabels([{ id: 'a', text: 't', ax: 310, ay: 305, w: 60, h: 18, importance: 1, fade: 1, prevDx: dx, prevDy: dy }], null, opt)[0];
  assert.ok(Math.abs(second.x - (first.x + 10)) < 1e-9 && Math.abs(second.y - (first.y + 5)) < 1e-9);
});
test('fade and level of detail', () => {
  assert.equal(L.distanceFade(1, 2, 4), 1); assert.equal(L.distanceFade(5, 2, 4), 0); const mid = L.distanceFade(3, 2, 4); assert.ok(mid > 0 && mid < 1);
  assert.ok(L.labelBudget('detail').maxLabels > L.labelBudget('body').maxLabels && L.labelBudget('detail').minPixels < L.labelBudget('body').minPixels);
});
test('anatomy index: regions, breadcrumbs, difficulty', () => {
  const boot = {
    regions: [{ id: 'cranium', latin: 'Cranium', dutch: 'Schedel', english: 'Skull', division: 'Skeleton axiale' }],
    layers: [{ structures: [{ id: 's.frontale', region: 'cranium', latin: 'Os frontale', side: 'midline' }, { id: 's.p.dexter', region: 'cranium', latin: 'Os parietale', side: 'dexter' }] }],
  };
  const idx = new AnatomyIndex(boot);
  assert.equal(idx.structuresOfRegion('cranium').length, 2);
  assert.deepEqual(idx.crumbs({ kind: 'structure', id: 's.p.dexter' }).map((c) => c.label), ['Skeleton humanum', 'Skeleton axiale', 'Cranium', 'Os parietale (dexter)']);
  assert.equal(idx.crumbs({ kind: 'body' }).length, 1);
  assert.equal(difficultyAllowed('beginner', 'intermediate'), true); assert.equal(difficultyAllowed('expert', 'beginner'), false);
});

test('progress: sanitize rejects other versions and filters bad ids', () => {
  assert.equal(PM.sanitizeProgress({ version: 2 }), null); assert.equal(PM.sanitizeProgress('x'), null); assert.equal(PM.sanitizeProgress(null), null);
  const p = PM.sanitizeProgress({ version: 1, favorites: ['a.b', 'bad id!', 'a.b', 5], learned: { 'x.y': 1700000000000, bad: -1, 'z z': 5 }, searchHistory: [' femur ', 'Femur', '', 7], recent: ['q'] });
  assert.deepEqual(p.favorites, ['a.b']); assert.deepEqual(Object.keys(p.learned), ['x.y']); assert.deepEqual(p.searchHistory, ['femur']);
});
test('progress: operations', () => {
  let p = PM.defaultProgress();
  p = PM.applyOp(p, { type: 'toggleFavorite', id: 'a' }); p = PM.applyOp(p, { type: 'toggleFavorite', id: 'b' }); assert.deepEqual(p.favorites, ['a', 'b']);
  p = PM.applyOp(p, { type: 'toggleFavorite', id: 'a' }); assert.deepEqual(p.favorites, ['b']);
  p = PM.applyOp(p, { type: 'setLearned', id: 'b', learned: true }, 123); assert.equal(p.learned.b, 123);
  p = PM.applyOp(p, { type: 'setLearned', id: 'b', learned: false }); assert.deepEqual(p.learned, {});
  for (let i = 0; i < 40; i++) p = PM.applyOp(p, { type: 'addRecent', id: 'r' + i });
  assert.equal(p.recent.length, 20); assert.equal(p.recent[0], 'r39');
  for (let i = 0; i < 40; i++) p = PM.applyOp(p, { type: 'addSearch', query: 'q' + i });
  p = PM.applyOp(p, { type: 'addSearch', query: 'Q39' }); assert.equal(p.searchHistory.length, 30); assert.equal(p.searchHistory[0], 'Q39'); assert.equal(p.searchHistory.filter((x) => x.toLowerCase() === 'q39').length, 1);
  p = PM.applyOp(p, { type: 'clearHistory' }); assert.deepEqual([p.recent, p.searchHistory], [[], []]);
});
test('progress: IPC op validation, merge, export/import', () => {
  assert.equal(PM.sanitizeOp({ type: 'toggleFavorite', id: '../etc' }), null); assert.equal(PM.sanitizeOp({ type: 'nope' }), null); assert.equal(PM.sanitizeOp({ type: 'replace', progress: { version: 3 } }), null);
  assert.deepEqual(PM.sanitizeOp({ type: 'addSearch', query: '  femur ' }), { type: 'addSearch', query: 'femur' });
  const a = { ...PM.defaultProgress(), favorites: ['a'], learned: { x: 5 } }, b = { ...PM.defaultProgress(), favorites: ['b', 'a'], learned: { x: 9, y: 1 } };
  const m = PM.mergeProgress(a, b); assert.deepEqual(m.favorites, ['a', 'b']); assert.equal(m.learned.x, 9); assert.equal(m.learned.y, 1);
  const exp = PM.makeExport('Vesalio', m); assert.deepEqual(PM.parseImport(JSON.parse(JSON.stringify(exp))), m); assert.equal(PM.parseImport({ format: 'vesalio-progress', progress: { version: 9 } }), null);
});
test('session: sanitize clamps and rejects bad data', () => {
  assert.equal(SM.sanitizeSession({ version: 5 }), null);
  const s = SM.sanitizeSession({ version: 1, layers: { skeleton: { visible: true, opacity: 7 }, evil: { visible: true, opacity: 1 } }, focus: { kind: 'structure', id: 'bad id' }, camera: { pos: [1, 2, NaN], target: [0, 0, 0] }, panels: { left: 9999, info: 1, leftTab: 'x' }, tools: { difficulty: 'hard' } });
  assert.equal(s.layers.skeleton.opacity, 1); assert.equal(s.layers.evil, undefined); assert.deepEqual(s.focus, { kind: 'body' }); assert.equal(s.camera, null);
  assert.equal(s.panels.left, 480); assert.equal(s.panels.info, 300); assert.equal(s.panels.leftTab, 'layers'); assert.equal(s.tools.difficulty, 'expert');
});
test('safe store: backups, atomic write, recovery from corruption', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'osteo-store-')); const file = path.join(dir, 'progress.json');
  const store = new SafeJsonStore(file, () => ({ version: 1, n: 0 }), (r) => (r && r.version === 1 && typeof r.n === 'number' ? r : null));
  assert.deepEqual(store.read(), { value: { version: 1, n: 0 }, recovered: 'none' });
  store.write({ version: 1, n: 1 }); store.write({ version: 1, n: 2 }); store.write({ version: 1, n: 3 });
  assert.equal(store.read().value.n, 3); assert.equal(fs.existsSync(file + '.tmp'), false);
  fs.writeFileSync(file, '{ this is not json');
  let r = store.read(); assert.equal(r.value.n, 2); assert.equal(r.recovered, 'backup');
  assert.ok(fs.readdirSync(dir).some((n) => n.includes('.corrupt-')));
  fs.writeFileSync(file, JSON.stringify({ version: 1, n: 'wrong type' }));
  r = store.read(); assert.equal(r.recovered, 'backup'); assert.ok(r.value.n >= 1);
  for (const n of fs.readdirSync(dir)) if (!n.includes('.corrupt-')) fs.writeFileSync(path.join(dir, n), 'garbage');
  r = store.read(); assert.deepEqual(r, { value: { version: 1, n: 0 }, recovered: 'defaults' });
  store.destroy(); fs.rmSync(dir, { recursive: true, force: true });
});
const docs = [
  { id: 's.parietale.dexter', kind: 'structure', structureId: 's.parietale.dexter', latin: 'Os parietale (dext.)', dutch: 'Wandbeen', synonyms: ['Pariëtaalbeen'], layer: 'skeleton', category: 'Ossa cranii', region: 'cranium', unverified: true },
  { id: 's.humerus.dexter', kind: 'structure', structureId: 's.humerus.dexter', latin: 'Humerus (dext.)', dutch: 'Opperarmbeen', synonyms: ['Humerus'], layer: 'skeleton', category: 'Ossa', region: 'm', unverified: true },
  { id: 'tuberculum-majus@s.humerus.dexter', kind: 'landmark', structureId: 's.humerus.dexter', latin: 'Tuberculum majus (dext.)', dutch: 'Grote knobbel', synonyms: [], layer: 'skeleton', category: 'Landmark', region: 'm', unverified: true },
  { id: 's.femur.dexter', kind: 'structure', structureId: 's.femur.dexter', latin: 'Femur (dext.)', dutch: 'Dijbeen', synonyms: ['Os femoris'], layer: 'skeleton', category: 'Ossa', region: 'n', unverified: false },
];
test('search: Latin, Dutch, synonyms, accents, typos, landmarks', () => {
  const idx = new SI.SearchIndex(docs);
  assert.equal(idx.search('parietale')[0].doc.id, 's.parietale.dexter'); assert.equal(idx.search('wand')[0].matched, 'dutch');
  assert.equal(idx.search('parietaal')[0].matched, 'synonym'); assert.equal(idx.search('PARIËTAAL')[0].doc.id, 's.parietale.dexter');
  assert.equal(idx.search('humerrs')[0].doc.id, 's.humerus.dexter'); assert.equal(idx.search('grote knob')[0].doc.kind, 'landmark');
  assert.equal(idx.search('os femoris')[0].doc.id, 's.femur.dexter'); assert.deepEqual(idx.search('   '), []); assert.deepEqual(idx.search('zzzzqq'), []);
  assert.equal(idx.search('humerus')[0].doc.kind, 'structure'); assert.equal(SI.editDistance('kitten', 'sitting', 5), 3);
});
test('command palette filter', () => {
  const cmds = [{ id: 'a', title: 'Toggle labels', keywords: ['label'], run() {} }, { id: 'b', title: 'Back to full body', keywords: ['home'], run() {} }];
  assert.equal(filterCommands(cmds, 'lab')[0].id, 'a'); assert.equal(filterCommands(cmds, 'home')[0].id, 'b'); assert.equal(filterCommands(cmds, 'zzz').length, 0); assert.equal(filterCommands(cmds, '').length, 2);
});
test('WCAG AA: text, muted text, accents and filled buttons in every theme', () => {
  const backgrounds = ['#1a1d22', '#e2d8bf', '#0d0f12', '#c9bfa6', '#e8eaed'].map(C.hexToRgb);
  for (const mode of ['dark', 'light']) {
    const t = TH.THEMES[mode]; const panels = backgrounds.map((bg) => C.blend([t.glass[0], t.glass[1], t.glass[2]], t.glass[3], bg));
    for (const p of panels) { assert.ok(C.contrastRatio(C.hexToRgb(t.good), p) >= 4.5, mode + ' good'); assert.ok(C.contrastRatio(C.hexToRgb(t.bad), p) >= 4.5, mode + ' bad'); assert.ok(C.contrastRatio(C.hexToRgb(t.text), p) >= 4.5, mode + ' text'); assert.ok(C.contrastRatio(C.hexToRgb(t.muted), p) >= 4.5, mode + ' muted'); }
    for (const id of TH.ACCENT_IDS) {
      const acc = C.hexToRgb(TH.ACCENTS[id][mode]);
      for (const p of panels) assert.ok(C.contrastRatio(acc, p) >= 4.5, `${mode} accent ${id} on panel`);
      assert.ok(C.contrastRatio(C.hexToRgb(t.onAccent), acc) >= 4.5, `${mode} text on ${id} button`);
    }
  }
});

// ------------------------------------------------------------------ quiz (Part 5)
const mk = (id, latin, dutch, o = {}) => ({ id, meshName: id, latin, dutch, dutchSynonyms: [], layer: 'skeleton', region: 'r1', category: 'c', side: 'midline', articulations: [], attachments: null, innervation: null, bloodSupply: null,
  description: { nl: '', en: '' }, clinicalNote: null, mnemonic: null, mnemonicLanguage: null, difficulty: 'beginner', verification: 'UNVERIFIED', ...o });
const bones = [
  mk('b.frontale', 'Os frontale', 'Voorhoofdsbeen', { dutchSynonyms: ['Frontaalbeen'] }),
  mk('b.parietale.d', 'Os parietale', 'Wandbeen', { side: 'dexter', dutchSynonyms: ['Pariëtaalbeen'] }),
  mk('b.parietale.s', 'Os parietale', 'Wandbeen', { side: 'sinister', dutchSynonyms: ['Pariëtaalbeen'] }),
  mk('b.t2', 'Vertebra thoracica II', 'Tweede borstwervel'), mk('b.t3', 'Vertebra thoracica III', 'Derde borstwervel'),
  mk('b.c1', 'Vertebra cervicalis I (Atlas)', 'Atlas (eerste halswervel)', { dutchSynonyms: ['Atlas'] }),
  mk('b.c7', 'Vertebra cervicalis VII (Vertebra prominens)', 'Zevende halswervel (vertebra prominens)'),
  mk('b.humerus', 'Humerus', 'Opperarmbeen', { region: 'r2', difficulty: 'intermediate' }), mk('b.ulna', 'Ulna', 'Ellepijp', { region: 'r2' }),
  mk('b.mc1', 'Os metacarpale I', 'Middenhandsbeen I (duim)', { region: 'r2', difficulty: 'expert' }),
];
const nidx = new AC.NameIndex(bones); const nsOf = (id) => nidx.nameSetFor(bones.find((b) => b.id === id));
const ok = (input, id, lang = 'both') => AC.checkAnswer(input, nsOf(id), lang);
test('answers: case, diacritics, synonyms, side words, brackets', () => {
  assert.equal(ok('OS FRONTALE', 'b.frontale').correct, true); assert.equal(ok('voorhoofdsbeen', 'b.frontale').matched, 'dutch');
  assert.equal(ok('frontaalbeen', 'b.frontale').matched, 'synonym'); assert.equal(ok('Os pariëtale dexter', 'b.parietale.d').correct, true);
  assert.equal(ok('WANDBEEN (rechts)', 'b.parietale.s').correct, true); assert.equal(ok('atlas', 'b.c1').correct, true); assert.equal(ok('vertebra cervicalis I', 'b.c1').correct, true);
  assert.equal(ok('Vertebra prominens', 'b.c7').correct, true); assert.equal(ok('eerste halswervel', 'b.c1').correct, true); assert.equal(ok('duim', 'b.mc1').correct, false);
  assert.equal(ok('', 'b.frontale').correct, false); assert.equal(ok('   ', 'b.frontale').correct, false);
});
test('answers: answer language is respected', () => {
  assert.equal(ok('voorhoofdsbeen', 'b.frontale', 'latin').correct, false); assert.equal(ok('os frontale', 'b.frontale', 'dutch').correct, false);
  assert.equal(ok('os frontale', 'b.frontale', 'latin').correct, true); assert.equal(ok('frontaalbeen', 'b.frontale', 'dutch').correct, true);
});
test('answers: small typos are tolerated, big ones are not', () => {
  assert.deepEqual([ok('os frontal', 'b.frontale').correct, ok('os frontal', 'b.frontale').typo], [true, true]);
  assert.equal(ok('os forntale', 'b.frontale').correct, true); assert.equal(ok('voorhoofdbeen', 'b.frontale').correct, true);
  assert.equal(ok('os fronte', 'b.frontale').correct, true); assert.equal(ok('os parietaal xx', 'b.parietale.d').correct, false);
  assert.equal(ok('Ulan', 'b.ulna').correct, false); assert.equal(ok('Humerus', 'b.humerus').correct, true); assert.equal(ok('Humerux', 'b.humerus').correct, true);
  assert.equal(ok('opperarm', 'b.humerus').correct, false);
});
test('answers: a typo never turns into a different structure', () => {
  assert.equal(ok('Vertebra thoracica III', 'b.t2').correct, false); assert.equal(ok('Vertebra thoracica III', 'b.t3').correct, true);
  assert.equal(ok('Vertebra thoracica', 'b.t2').correct, false); assert.equal(ok('Vertebra thoracica IIx', 'b.t2').correct, false);
  assert.equal(ok('Vertebra thoracica l', 'b.t2').correct, false); assert.equal(ok('Vertebra thoracica II', 'b.t2').correct, true);
  assert.equal(ok('Vertebra thoracic II', 'b.t2').correct, true); assert.equal(ok('Derde borstwervel', 'b.t2').correct, false);
});
test('hints are progressive', () => {
  assert.equal(AC.buildHint('Os frontale', 1).text, 'O…'); assert.equal(AC.buildHint('Os frontale', 2).text, '__ ________  (2 + 8)');
  assert.equal(AC.buildHint('Os frontale', 3).text, 'O_ f_______'); assert.equal(AC.buildHint('Os frontale', 4).text, 'O_ f_o_t_l_');
  assert.equal(AC.buildHint('Vertebra cervicalis I (Atlas)', 1).text, 'V…'); assert.equal(AC.buildHint('x', 9).level, 4);
  assert.equal(AC.preferredAnswer(bones[0], 'dutch'), 'Voorhoofdsbeen'); assert.equal(AC.preferredAnswer(bones[0], 'both'), 'Os frontale');
});
const baseSettings = (o = {}) => ({ ...QM.defaultQuizSettings(), ...o });
const allIds = new Set(bones.map((b) => b.id));
test('generation: filters, counts, determinism', () => {
  const rng = () => GEN.mulberry32(42);
  const q1 = GEN.generateQuiz(baseSettings({ count: 'all' }), bones, allIds, new Map(), rng()), q2 = GEN.generateQuiz(baseSettings({ count: 'all' }), bones, allIds, new Map(), rng());
  assert.equal(q1.length, bones.length); assert.deepEqual(q1, q2); assert.equal(new Set(q1.map((q) => q.structureId)).size, bones.length);
  assert.equal(GEN.generateQuiz(baseSettings({ count: 5 }), bones, allIds, new Map(), rng()).length, 5);
  assert.equal(GEN.generateQuiz(baseSettings({ count: 50 }), bones, allIds, new Map(), rng()).length, bones.length);
  const r2 = GEN.generateQuiz(baseSettings({ region: 'r2', count: 'all' }), bones, allIds, new Map(), rng()); assert.deepEqual(r2.map((q) => q.structureId).sort(), ['b.humerus', 'b.mc1', 'b.ulna']);
  const beg = GEN.generateQuiz(baseSettings({ difficulty: 'beginner', count: 'all' }), bones, allIds, new Map(), rng()); assert.ok(beg.every((q) => !['b.humerus', 'b.mc1'].includes(q.structureId)));
  assert.equal(GEN.generateQuiz(baseSettings({ layers: ['muscles'] }), bones, allIds, new Map(), rng()).length, 0);
  assert.equal(GEN.generateQuiz(baseSettings({ count: 'all' }), bones, new Set(['b.ulna']), new Map(), rng()).length, 1);
  assert.ok(GEN.generateQuiz(baseSettings({ types: { type: true, click: false, attributes: false }, count: 'all' }), bones, allIds, new Map(), rng()).every((q) => q.kind === 'type'));
});
test('generation: weak spots are favoured', () => {
  const weak = new Map([['b.ulna', { asked: 10, correct: 0 }], ['b.frontale', { asked: 10, correct: 10 }]]); let ulna = 0, frontale = 0;
  for (let seed = 1; seed <= 300; seed++) { const q = GEN.generateQuiz(baseSettings({ count: 1, weakSpots: true }), bones, allIds, weak, GEN.mulberry32(seed))[0]; if (q.structureId === 'b.ulna') ulna++; if (q.structureId === 'b.frontale') frontale++; }
  assert.ok(ulna > frontale * 2, `ulna ${ulna} vs frontale ${frontale}`);
});
const muscle = (i, o) => mk('m.' + i, 'Musculus ' + i, 'Spier ' + i, { layer: 'muscles', attachments: { origin: 'origin ' + i, insertion: 'insertion ' + i, action: 'action ' + i }, innervation: 'nerve ' + i, ...o });
const muscles = Array.from({ length: 6 }, (_, i) => muscle(i));
test('generation: muscle attribute questions (origin, insertion, action, innervation)', () => {
  const s = baseSettings({ layers: ['muscles'], count: 'all', types: { type: false, click: false, attributes: true } });
  const qs = GEN.generateQuiz(s, muscles, new Set(), new Map(), GEN.mulberry32(3)); assert.equal(qs.length, 6);
  for (const q of qs) { assert.equal(q.kind, 'choice'); assert.equal(q.options.length, 4); assert.equal(new Set(q.options).size, 4); const m = muscles.find((x) => x.id === q.structureId); assert.equal(q.options[q.correctIndex], GEN.attrValue(m, q.attr)); }
  assert.equal(GEN.generateQuiz(s, muscles.slice(0, 3), new Set(), new Map(), GEN.mulberry32(3)).length, 0);
  assert.equal(GEN.attrValue(muscles[0], 'innervation'), 'nerve 0'); assert.equal(GEN.attrValue(mk('x', 'a', 'b'), 'origin'), null);
});
const lookup = (list) => ({ structure: (id) => list.find((b) => b.id === id), names: (s) => new AC.NameIndex(list).nameSetFor(s) });
const q = (id, kind = 'type') => ({ n: 0, kind, structureId: id });
test('session: type answers, retries, hints, points, streak', () => {
  const s = new SES.QuizSession(baseSettings({ lang: 'both' }), [q('b.frontale'), q('b.ulna'), q('b.humerus')], lookup(bones), 0);
  assert.equal(s.hint().text, 'O…'); assert.equal(s.hint().level, 2);
  let f = s.submitType('nope', 1000); assert.deepEqual([f.status, f.attemptsLeft], ['retry', 2]);
  f = s.submitType('os frontale', 2000); assert.equal(f.status, 'correct'); assert.equal(f.points, 100 - 40 - 25);
  assert.equal(s.records[0].hints, 2); assert.equal(s.records[0].attempts, 2); assert.equal(s.streak, 1);
  assert.equal(s.next(3000), true);
  s.submitType('a', 3100); s.submitType('b', 3200); f = s.submitType('c', 3300); assert.equal(f.status, 'wrong'); assert.equal(f.correctAnswer, 'Ulna'); assert.equal(s.streak, 0); assert.equal(s.bestStreak, 1);
  assert.throws(() => s.submitType('x', 4000)); s.next(4000);
  f = s.skip(5000); assert.equal(f.status, 'wrong'); assert.equal(s.records[2].outcome, 'skipped'); assert.equal(s.next(6000), false); assert.equal(s.finished, true);
  const r = s.result(7000, 'S1'); assert.deepEqual([r.asked, r.correct, r.points, r.bestStreak, r.endStreak], [3, 1, 35, 1, 0]); assert.equal(r.bucket, 'skeleton|all|both');
});
test('session: click, choice, timeout, timed bonus and snapshot/resume', () => {
  const s = new SES.QuizSession(baseSettings({ timed: true, seconds: 10, lang: 'dutch' }), [q('b.ulna', 'click'), q('b.humerus', 'click'), q('b.frontale', 'click')], lookup(bones), 0);
  assert.equal(s.hint(), null); let f = s.submitClick('b.ulna', 2000); assert.equal(f.status, 'correct'); assert.equal(f.points, 100 + Math.round(50 * 0.8));
  s.next(2000); f = s.submitClick('b.ulna', 3000); assert.equal(f.status, 'wrong'); assert.equal(f.correctAnswer, 'Opperarmbeen'); s.next(3000);
  const snap = s.snapshot(); assert.equal(snap.index, 2); assert.equal(snap.records.length, 2);
  const s2 = new SES.QuizSession(snap.settings, snap.questions, lookup(bones), 9000, snap); assert.equal(s2.index, 2); f = s2.timeout(20000); assert.equal(f.status, 'wrong'); assert.equal(s2.records[2].outcome, 'timeout');
  assert.equal(s2.result(21000, 'S2').asked, 3);
  const cq = { n: 0, kind: 'choice', structureId: 'm.1', attr: 'origin', options: ['a', 'b', 'c', 'd'], correctIndex: 2 };
  const c = new SES.QuizSession(baseSettings({ layers: ['muscles'] }), [cq], lookup(muscles), 0); assert.equal(c.submitChoice(0, 10).status, 'wrong'); assert.equal(c.records[0].given, 'a');
  const c2 = new SES.QuizSession(baseSettings({ layers: ['muscles'] }), [cq], lookup(muscles), 0); assert.equal(c2.submitChoice(2, 10).status, 'correct'); assert.equal(c2.correctAnswer(), 'c');
});
const mkSession = (id, bucketLayers, region, lang, outcomes, o = {}) => {
  const records = outcomes.map(([sid, out]) => ({ structureId: sid, kind: 'type', outcome: out, given: null, hints: 0, attempts: 1, ms: 1000, points: out === 'correct' ? 100 : 0 }));
  let streak = 0, best = 0; for (const r of records) { streak = r.outcome === 'correct' ? streak + 1 : 0; best = Math.max(best, streak); }
  return { id, startedAt: 1, endedAt: 2, bucket: QM.bucketKey(bucketLayers, region, lang), layers: bucketLayers, region, lang, difficulty: 'expert', timed: false, asked: records.length, correct: records.filter((r) => r.outcome === 'correct').length, points: records.reduce((a, r) => a + r.points, 0), bestStreak: best, endStreak: streak, records, ...o };
};
test('statistics: accuracy, streaks, weak spots, groups, trend', () => {
  const s1 = mkSession('s1', ['skeleton'], 'all', 'latin', [['b.ulna', 'correct'], ['b.ulna', 'correct'], ['b.humerus', 'wrong'], ['b.humerus', 'skipped']]);
  const s2 = mkSession('s2', ['skeleton'], 'all', 'dutch', [['b.ulna', 'correct'], ['b.humerus', 'timeout'], ['b.frontale', 'correct'], ['b.frontale', 'correct']]);
  const o = QM.overall([s1, s2]); assert.deepEqual([o.sessions, o.asked, o.correct, o.accuracy, o.bestStreak, o.currentStreak], [2, 8, 5, 5 / 8, 2, 2]);
  const weak = QM.weakSpots([s1, s2]); assert.deepEqual(weak.map((w) => w.structureId), ['b.humerus']); assert.equal(weak[0].accuracy, 0); assert.equal(QM.weakSpots([s1, s2], 'latin')[0].asked, 2);
  const lk = (id) => { const b = bones.find((x) => x.id === id); return b && { layer: b.layer, region: b.region }; };
  const byRegion = QM.groupStats([s1, s2], 'region', lk); assert.deepEqual(byRegion.map((r) => [r.key, r.asked, r.correct]), [['r2', 6, 3], ['r1', 2, 2]]);
  assert.deepEqual(QM.groupStats([s1, s2], 'lang', lk).map((r) => r.key), ['dutch', 'latin']); assert.deepEqual(QM.trend([s1, s2]), [0.5, 0.75]);
  assert.equal(QM.overall([]).accuracy, 0); assert.equal(QM.overall([]).currentStreak, 0);
});
test('persistence: sanitize, resume snapshot validation, reset scopes', () => {
  assert.equal(QM.sanitizeQuizData({ version: 2 }), null); assert.equal(QM.sanitizeQuizData('x'), null);
  const s1 = mkSession('s1', ['skeleton'], 'all', 'latin', [['b.ulna', 'correct']]), s2 = mkSession('s2', ['muscles'], 'r1', 'dutch', [['m.1', 'wrong']]);
  const settings = baseSettings(); const active = { settings, questions: [q('b.ulna'), q('b.humerus')], records: [s1.records[0]], index: 1, startedAt: 5, streak: 1, bestStreak: 1 };
  const d = QM.sanitizeQuizData(JSON.parse(JSON.stringify({ version: 1, sessions: [s1, s2, { id: 'bad id!' }, 7], active, lastSettings: { ...settings, layers: ['evil'], count: 7, seconds: 9999 } })));
  assert.equal(d.sessions.length, 2); assert.deepEqual(d.active.index, 1); assert.deepEqual(d.lastSettings.layers, ['skeleton']); assert.equal(d.lastSettings.count, 10); assert.equal(d.lastSettings.seconds, 120);
  assert.equal(QM.sanitizeQuizData({ version: 1, active: { ...active, index: 0 } }).active, null);
  const r1 = QM.resetScope(d, { kind: 'bucket', key: s1.bucket }); assert.deepEqual(r1.sessions.map((s) => s.id), ['s2']); assert.equal(r1.active, null);
  assert.deepEqual(QM.resetScope(d, { kind: 'all' }), QM.defaultQuizData()); assert.equal(QM.addSession(d, s1).active, null);
  let many = QM.defaultQuizData(); for (let i = 0; i < 230; i++) many = QM.addSession(many, mkSession('x' + i, ['skeleton'], 'all', 'latin', [['b.ulna', 'correct']])); assert.equal(many.sessions.length, 200);
});
test('report: HTML is escaped and complete', () => {
  const html = REP.buildReportHtml({ appName: 'Vesalio', title: 'Quiz <b>', date: '2026-12-23', summary: [['Accuracy', '50%']], mistakesTitle: 'Mistakes',
    lines: [{ question: 'Q1', latin: '<script>alert(1)</script>', dutch: 'A & B', synonyms: ['x"y'], outcome: 'wrong', given: "o'k" }],
    labels: { yourAnswer: 'You', correctAnswer: 'Correct', synonyms: 'Synonyms', outcome: { correct: 'ok', wrong: 'wrong', skipped: 'skipped', timeout: 'time' }, noMistakes: 'none' }, disclaimer: 'Education only' });
  assert.ok(!html.includes('<script>')); assert.ok(html.includes('&lt;script&gt;')); assert.ok(html.includes('A &amp; B')); assert.ok(html.includes('x&quot;y')); assert.ok(html.includes('o&#39;k')); assert.ok(html.includes('Vesalio'));
  assert.ok(REP.buildReportHtml({ appName: 'a', title: 't', date: 'd', summary: [], mistakesTitle: 'm', lines: [], labels: { yourAnswer: '', correctAnswer: '', synonyms: '', outcome: { correct: '', wrong: '', skipped: '', timeout: '' }, noMistakes: 'No mistakes' }, disclaimer: '' }).includes('No mistakes'));
});

// ------------------------------------------------------------------ Lab and polish (Part 6)
test('flashcards: spaced repetition intervals and ease', () => {
  const t0 = 1_000_000; let c = SRS.review(undefined, 'good', t0); assert.deepEqual([c.reps, c.interval, c.due], [1, 1, t0 + SRS.DAY]);
  c = SRS.review(c, 'good', t0); assert.equal(c.interval, 3); c = SRS.review(c, 'good', t0); assert.equal(c.interval, Math.round(3 * 2.5));
  const lapsed = SRS.review(c, 'again', t0); assert.deepEqual([lapsed.reps, lapsed.interval, lapsed.lapses, lapsed.due], [0, 0, 1, t0 + 600000]); assert.ok(lapsed.ease < c.ease);
  let hard = SRS.review(undefined, 'again', t0); for (let i = 0; i < 20; i++) hard = SRS.review(hard, 'again', t0); assert.equal(hard.ease, 1.3);
  const easy = SRS.review(SRS.review(undefined, 'easy', t0), 'easy', t0); assert.equal(easy.interval, 6); assert.ok(easy.ease > 2.5 && easy.ease <= 3.5);
  const h = SRS.review({ ease: 2.5, interval: 10, reps: 4, lapses: 0, due: 0 }, 'hard', t0); assert.equal(h.interval, 12); assert.equal(h.reps, 4);
});
test('flashcards: session picks due cards first, then limited new cards', () => {
  const now = 10 * SRS.DAY; const cards = { a: { ease: 2.5, interval: 1, reps: 1, lapses: 0, due: now - 2 * SRS.DAY }, b: { ease: 2.5, interval: 1, reps: 1, lapses: 0, due: now - SRS.DAY }, c: { ease: 2.5, interval: 9, reps: 3, lapses: 0, due: now + SRS.DAY } };
  const ids = ['a', 'b', 'c', 'n1', 'n2', 'n3', 'n4']; const pick = SRS.pickSession(cards, ids, now, { newLimit: 2, maxTotal: 10 }, GEN.mulberry32(1));
  assert.deepEqual(pick.slice(0, 2), ['a', 'b']); assert.equal(pick.length, 4); assert.ok(!pick.includes('c')); assert.ok(pick.slice(2).every((x) => x.startsWith('n')));
  assert.equal(SRS.pickSession(cards, ids, now, { newLimit: 9, maxTotal: 3 }, GEN.mulberry32(1)).length, 3);
  assert.deepEqual(SRS.summary(cards, ids, now), { due: 2, fresh: 4, learned: 3 });
});
test('flashcards: SRS state survives validation and drops bad entries', () => {
  const d = QM.sanitizeQuizData({ version: 1, srs: { ok: { ease: 9, interval: 5, reps: 2, lapses: 0, due: 123 }, 'bad id': { ease: 2, due: 1 }, nodue: { ease: 2 }, nan: { due: NaN } } });
  assert.deepEqual(Object.keys(d.srs), ['ok']); assert.equal(d.srs.ok.ease, 3.5); assert.deepEqual(QM.defaultQuizData().srs, {});
});
test('guided tour: body, then each division and each non-empty region', () => {
  const index = { divisions: new Map([['d1', { id: 'd1', regionIds: ['r1', 'r2', 'rX'] }], ['d2', { id: 'd2', regionIds: ['r3'] }]]), regions: new Map([['r1', { id: 'r1' }], ['r2', { id: 'r2' }], ['r3', { id: 'r3' }]]), structuresOfRegion: (id) => (id === 'r2' ? [] : [1]) };
  const steps = TOUR.buildTour(index); assert.deepEqual(steps.map((s) => (s.target.kind === 'body' ? 'body' : s.target.id)), ['body', 'd1', 'r1', 'd2', 'r3']); assert.ok(steps.every((s) => s.ms >= 3000));
});
test('structure of the day: stable within a day, changes between days', () => {
  const list = Array.from({ length: 40 }, (_, i) => ({ id: 's' + String(i).padStart(2, '0'), difficulty: i % 2 ? 'beginner' : 'expert' }));
  const a = DAYP.structureOfTheDay(list, new Date(2026, 11, 23, 8)), b = DAYP.structureOfTheDay(list, new Date(2026, 11, 23, 22)); assert.equal(a.id, b.id); assert.equal(a.difficulty, 'beginner');
  const days = new Set(); for (let d = 1; d <= 28; d++) days.add(DAYP.structureOfTheDay(list, new Date(2026, 0, d)).id); assert.ok(days.size > 8);
  assert.equal(DAYP.structureOfTheDay([], new Date()), null); assert.equal(DAYP.dayKey(new Date(2026, 0, 5)), '2026-01-05');
});

// ------------------------------------------------------------------ legal and secrets (Part 6)
const sandbox = (files) => { const d = fs.mkdtempSync(path.join(os.tmpdir(), 'osteo-legal-')); for (const [f, c] of Object.entries(files)) { fs.mkdirSync(path.dirname(path.join(d, f)), { recursive: true }); fs.writeFileSync(path.join(d, f), c); } return d; };
const run = (script, args, cwd) => { try { return { code: 0, out: execFileSync('node', [path.resolve('scripts', script), ...args], { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }) }; } catch (e) { return { code: e.status, out: String(e.stderr) + String(e.stdout) }; } };
test('legal: credits are valid, transitive npm packages are collected, attribution texts are exact', () => {
  const credits = JSON.parse(fs.readFileSync('CREDITS.json', 'utf8'));
  for (const a of ['Z-Anatomy - The libre 3D atlas of anatomy, CC BY-SA 4.0', 'BodyParts3D, (c) The Database Center for Life Science licensed under CC Attribution-Share Alike 2.1 Japan', 'Wikipedia - CC-BY-SA 3.0']) assert.ok(credits.entries.some((e) => e.attribution === a), a);
  const cfg = JSON.parse(fs.readFileSync('app.config.json', 'utf8'));
  const d = sandbox({ 'CREDITS.json': JSON.stringify(credits), 'app.config.json': JSON.stringify(cfg), 'package.json': JSON.stringify({ name: 'x', dependencies: { a: '1' } }),
    'node_modules/a/package.json': JSON.stringify({ name: 'a', version: '1.0.0', license: 'MIT', dependencies: { b: '1' } }), 'node_modules/a/LICENSE': 'Copyright A',
    'node_modules/a/node_modules/b/package.json': JSON.stringify({ name: 'b', version: '2.0.0', license: 'ISC' }), 'node_modules/a/node_modules/b/LICENSE.md': 'Copyright B', 'LICENSES/MIT.txt': 'mit', 'LICENSES/Anatomy-Studio-MIT.txt': 'fixture studio notice', 'LICENSES/3D-Slicer-Part-B.txt': 'fixture slicer notice' });
  const r = run('generate-legal.mjs', ['--root', d], d); assert.equal(r.code, 0, r.out);
  const third = fs.readFileSync(path.join(d, 'build/legal/THIRD_PARTY_LICENSES.txt'), 'utf8'); assert.ok(third.includes('--- a 1.0.0 - MIT') && third.includes('--- b 2.0.0 - ISC') && third.includes('Copyright B'));
  assert.ok(fs.existsSync(path.join(d, 'build/legal/CREDITS.json')) && fs.existsSync(path.join(d, 'build/legal/LICENSES/MIT.txt')) && fs.readFileSync(path.join(d, 'build/license.txt'), 'utf8').includes(cfg.fullName));
  const bad = JSON.parse(JSON.stringify(credits)); bad.entries = bad.entries.filter((e) => e.id !== 'z-anatomy');
  const d2 = sandbox({ 'CREDITS.json': JSON.stringify(bad), 'app.config.json': JSON.stringify(cfg), 'package.json': JSON.stringify({ name: 'x' }) }); assert.equal(run('generate-legal.mjs', ['--root', d2], d2).code, 1);
});
test('secrets: token value anywhere else fails the check; clean tree passes', () => {
  const base = { '.gitignore': 'sketchfab_token.txt\n', 'electron-builder.config.cjs': "module.exports = { files: ['dist/**/*'] };", 'src/a.ts': 'export const x = 1;', 'README.md': 'The token lives only in sketchfab_token.txt.' };
  const ok = sandbox({ ...base, 'sketchfab_token.txt': 'abcDEF1234567890abcdef1234567890' }); assert.equal(run('check-secrets.mjs', [], ok).code, 0);
  const leak = sandbox({ ...base, 'sketchfab_token.txt': 'abcDEF1234567890abcdef1234567890', 'build.log': 'GET with abcDEF1234567890abcdef1234567890' }); const r = run('check-secrets.mjs', [], leak); assert.equal(r.code, 1); assert.ok(r.out.includes('build.log'));
  const key = sandbox({ ...base, 'src/b.ts': 'const apiKey = "' + 'AbCdEfGhIjKlMnOpQrStUvWxYz' + '123456";' }); assert.equal(run('check-secrets.mjs', [], key).code, 1);
  const broad = sandbox({ ...base, 'electron-builder.config.cjs': "module.exports = { files: ['**/*'] };" }); assert.equal(run('check-secrets.mjs', [], broad).code, 1);
  const noIgnore = sandbox({ ...base, '.gitignore': 'node_modules\n' }); assert.equal(run('check-secrets.mjs', [], noIgnore).code, 1);
});
test('import check finds broken imports', () => {
  const pkg = JSON.stringify({ dependencies: {} });
  const good = sandbox({ 'package.json': pkg, 'src/a.ts': "import { x } from './b';\nexport const y = x;", 'src/b.ts': 'export const x = 1;' }); assert.equal(run('check-imports.mjs', [], good).code, 0);
  assert.equal(run('check-imports.mjs', [], sandbox({ 'package.json': pkg, 'src/a.ts': "import { z } from './b';", 'src/b.ts': 'export const x = 1;' })).code, 1);
  assert.equal(run('check-imports.mjs', [], sandbox({ 'package.json': pkg, 'src/a.ts': "import { x } from './missing';" })).code, 1);
  assert.equal(run('check-imports.mjs', [], sandbox({ 'package.json': pkg, 'src/a.ts': "import q from 'not-declared';" })).code, 1);
  const dupI18n = sandbox({ 'package.json': pkg, 'src/renderer/i18n.ts': "export const D = {\n  nl: {\n    a: 'x', b: 'y',\n    a: 'z',\n  },\n  en: {\n    a: 'x',\n  },\n};" }); const rd = run('check-imports.mjs', [], dupI18n); assert.equal(rd.code, 1); assert.ok(rd.out.includes('key "a" appears 2 times'));
});

test('protocol: models and UI share one origin (cross-origin fetches are blocked by the CSP), paths are whitelisted', () => {
  const m = new URL(PP.modelUrlFor('skeleton', 'skeleton.glb')), ui = new URL('osteo://app/index.html');
  assert.equal(`${m.protocol}//${m.host}`, `${ui.protocol}//${ui.host}`);
  assert.deepEqual(PP.parseOsteoUrl('osteo://app/models/skeleton/skeleton.glb'), { kind: 'model', folder: 'skeleton', file: 'skeleton.glb' });
  assert.deepEqual(PP.parseOsteoUrl('osteo://app/models/muscles/mapping.json'), { kind: 'model', folder: 'muscles', file: 'mapping.json' });
  assert.deepEqual(PP.parseOsteoUrl('osteo://app/'), { kind: 'ui', rel: '/index.html' }); assert.deepEqual(PP.parseOsteoUrl('osteo://app/assets/a.js'), { kind: 'ui', rel: '/assets/a.js' });
  for (const bad of ['osteo://app/models/evil/x.glb', 'osteo://app/models/skeleton/..%2F..%2Fsecret.json', 'osteo://app/models/skeleton/a.exe', 'osteo://app/models/skeleton/a/b.glb', 'osteo://model/skeleton/skeleton.glb', 'https://app/index.html', 'osteo://app/%E0%A4%A', 'not a url']) assert.equal(PP.parseOsteoUrl(bad), null, bad);
  const csp = fs.readFileSync('src/renderer/index.html', 'utf8'); assert.ok(/connect-src 'self'/.test(csp) && !/osteo:\/\/model/.test(csp));
});


test('z-anatomy: names are spelled like three.js spells them, sides and Latin names are resolved', () => {
  assert.equal(zSanitize('Femur.l'), 'Femurl'); assert.equal(zSanitize('Atlas (C1)'), 'Atlas_(C1)'); assert.equal(zSanitize('Vertebra L1'), 'Vertebra_L1'); assert.equal(zSanitize('A[b]:c/d.e'), 'Abcde');
  const latin = parseTranslations('English;Latin;Francais\r\nFemur;Os femoris;Femur\r\nAtlas (C1);Atlas (C1);Atlas\r\nSpinous process;Processus spinosus;x\r\nPrecentral sulcus (inferior part);Sulcus praecentralis (pars inferior);y\r\n(Canal for vertebral artery);(Canalis arteriae vertebralis);z\r\n');
  assert.equal(latin.size, 5); assert.deepEqual(latinFor('Femur.l', latin), { latin: 'Os femoris', found: true }); assert.equal(latinFor('Precentral sulcus (inferior part)*.r', latin).latin, 'Sulcus praecentralis (pars inferior)');
  assert.equal(latinFor('(Canal for vertebral artery)', latin).found, true); assert.deepEqual(latinFor('Mystery thing*.l', latin), { latin: 'Mystery thing', found: false });
  const s = resolveSides(['Femur.l', 'Femur.r', 'Sacrum', 'Iliocostalis colli muscle', 'Iliocostalis colli muscle.r', 'Ulnopisiform ligament', 'Ulnopisiform ligament.l', 'Lonely.l']);
  assert.deepEqual([...s.entries()], [['Femur.l', 'sinister'], ['Femur.r', 'dexter'], ['Sacrum', 'midline'], ['Iliocostalis colli muscle', 'sinister'], ['Iliocostalis colli muscle.r', 'dexter'], ['Ulnopisiform ligament', 'dexter'], ['Ulnopisiform ligament.l', 'sinister'], ['Lonely.l', 'midline']]);
  assert.equal(cleanDefinition('\n\nATLAS (C1)\n\n\nIn anatomy, the atlas is the first vertebra.\n\nIt supports the head.\n\n== Structure ==\nMore text'), 'In anatomy, the atlas is the first vertebra. It supports the head.');
  assert.ok(cleanDefinition('First sentence. ' + 'word '.repeat(300)).length <= 620);
});
test('z-anatomy: layer data entries are complete and valid for the data validator', () => {
  const latin = parseTranslations('English;Latin\nFemur;Os femoris\nSciatic nerve;Nervus ischiadicus\nTibial nerve;Nervus tibialis\nFrenula;Frenula');
  const nodes = [{ name: 'Femur.l', parent: null }, { name: 'Femur.r', parent: null }, { name: 'Tibial nerve.l', parent: 'Sciatic nerve.l' }, { name: 'Tibial nerve.r', parent: 'Sciatic nerve.r' }, { name: 'Unknown part', parent: null }];
  const info = new Map([['Femur.l', { groups: ['Bones of free part of lower limb', 'Skeleton of lower limbs'] }], ['Femur.r', { groups: ['Bones of free part of lower limb', 'Skeleton of lower limbs'] }]]);
  const defs = { Femur: { text: '\nFEMUR\n\nThe femur is the thigh bone. It is the longest bone.\n', url: 'https://en.wikipedia.org/wiki/Femur' } };
  const regionOf = (groups) => ({ id: zSlug(groups[0] ?? 'x'), categoryLatin: groups[0] ?? 'Skeletal system' });
  const list = buildLayer({ layer: 'skeleton', nodes, structInfo: info, latin, defs, regionOf });
  const fl = list.find((e) => e.id === 'skeleton.femur.sinister');
  assert.ok(fl && fl.meshName === 'Femurl' && fl.latin === 'Os femoris' && fl.dutch === 'Os femoris' && fl.side === 'sinister' && fl.descriptionSource === 'wikipedia' && fl.description.en.includes('thigh bone') && fl.description.en.includes('CC BY-SA 3.0'));
  assert.equal(fl.dutchSynonyms[0], 'Femur'); assert.equal(fl.difficulty, 'beginner'); assert.equal(fl.sourceName, 'Femur.l');
  const nerves = buildLayer({ layer: 'nerves', nodes: nodes.slice(2, 4), structInfo: new Map(), latin, defs: {}, regionOf });
  const nv = nerves.find((e) => e.id === 'nerves.tibial-nerve.dexter'); assert.equal(nv.difficulty, 'expert'); assert.equal(nv.latin, 'Nervus tibialis');
  const un = list.find((e) => e.id === 'skeleton.unknown-part'); assert.equal(un.latinSource, 'english-name-no-latin-found'); assert.equal(un.descriptionSource, 'template');
  assert.equal(new Set(list.map((e) => e.id)).size, list.length);
});
test('z-anatomy: matrices and landmark positions (world to the local space of the structure)', () => {
  const json = { nodes: [{ name: 'a', translation: [1, 2, 3], children: [1] }, { name: 'b', translation: [0, 0, 5], scale: [2, 2, 2], mesh: 0 }] };
  const { world, parent } = nodeWorldMatrices(json);
  assert.deepEqual(applyPoint(world(1), [1, 1, 1]), [3, 4, 10]); assert.equal(parent.get(1), 0);
  const inv = invert(world(1)); const back = applyPoint(inv, [3, 4, 10]); assert.ok(back.every((v, i) => Math.abs(v - 1) < 1e-9), String(back));
  const q = Math.SQRT1_2; const rot = nodeWorldMatrices({ nodes: [{ rotation: [0, 0, q, q], translation: [1, 0, 0] }] }).world(0); const pr = applyPoint(rot, [1, 0, 0]); assert.ok(Math.abs(pr[0] - 1) < 1e-9 && Math.abs(pr[1] - 1) < 1e-9);
  const latin = parseTranslations('English;Latin\nForamen magnum;Foramen magnum\nSpinous process;Processus spinosus\nOccipital bone;Os occipitale');
  const entry = { id: 'skeleton.occipital-bone', latin: 'Os occipitale', sourceName: 'Occipital bone', layer: 'skeleton' };
  const lm = buildLandmarks({ landmarks: [{ name: 'Foramen magnum', parent: 'Occipital bone', text: [0, 1.5, 0.03], pin: [[0, 1.6, 0.03], [0, 1.55, 0.03]] }, { name: 'Spinous process', parent: 'Nobody', text: [0, 0, 0], pin: [] }, { name: 'Foramen magnum', parent: 'Occipital bone', text: [0, 0, 0], pin: [[0.5, 0.5, 0.5]] }],
    entriesBySource: new Map([['Occipital bone', entry]]), worldInverse: () => invert([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 1, 0, 1]), latin });
  assert.equal(lm.defs.length, 1); assert.equal(lm.defs[0].id, 'foramen-magnum-os-occipitale'); assert.equal(lm.defs[0].structureLatin, 'Os occipitale'); assert.equal(lm.skipped.noParent, 1);
  assert.deepEqual(lm.anchors['foramen-magnum-os-occipitale@skeleton.occipital-bone'].local, [0, 0.6, 0.03]); assert.equal(lm.skipped.duplicate, 1);
});
test('z-anatomy: the pin end that touches the surface wins, landmarks named like their structure are dropped, ligaments and regions', () => {
  const latin = parseTranslations('English;Latin\nDens axis;Dens axis\nAxis (C2);Axis (C2)\nApex dentis axis;Apex dentis axis');
  const entry = { id: 'skeleton.axis-c2', latin: 'Axis (C2)', sourceName: 'Axis (C2)', layer: 'skeleton' };
  const surface = [0, 1, 0];
  const lm = buildLandmarks({ landmarks: [
    { name: 'Dens axis', parent: 'Axis (C2)', text: [0, 1.04, 0], pin: [[0, 1.04, 0], [0, 1, 0]] },
    { name: 'Axis (C2)', parent: 'Axis (C2)', text: [0, 0, 0], pin: [[0, 0, 0]] },
    { name: 'Apex dentis axis', parent: 'Axis (C2)', pin: [] }], entriesBySource: new Map([['Axis (C2)', entry]]),
    worldInverse: () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], latin,
    snap: (_e, p) => ({ point: surface, dist: Math.hypot(p[0] - surface[0], p[1] - surface[1], p[2] - surface[2]) }) });
  assert.deepEqual(lm.anchors['dens-axis-axis-c2@skeleton.axis-c2'].local, [0, 1, 0]); assert.equal(lm.skipped.sameAsStructure, 1); assert.equal(lm.skipped.noPin, 1); assert.equal(lm.skipped.snapped, 1); assert.equal(lm.defs.length, 1);
  assert.ok(isLigament('Anterior cruciate ligament.l') && isLigament('Interosseous membrane of forearm.r') && !isLigament('Articular capsule of knee joint.l') && !isLigament('Medial meniscus.l'));
  const counts = new Map([['skeleton|Cervical vertebrae', 7], ['skeleton|Vertebral column', 40], ['skeleton|Skeletal system', 277], ['skeleton|Tiny group', 2]]);
  assert.deepEqual(pickRegion(['Tiny group', 'Cervical vertebrae', 'Vertebral column', 'Skeletal system'], counts, 'skeleton', 6), { name: 'Cervical vertebrae', system: 'Skeletal system' });
  assert.deepEqual(pickRegion(['Tiny group', 'Skeletal system'], new Map([['skeleton|Tiny group', 1]]), 'skeleton', 6), { name: 'Skeletal system', system: 'Skeletal system' });
  const bin = Buffer.alloc(36); [[0, 0, 0], [1, 0, 0], [5, 5, 5]].forEach((v, i) => v.forEach((c, k) => bin.writeFloatLE(c, i * 12 + k * 4)));
  const json = { nodes: [{ mesh: 0 }], meshes: [{ primitives: [{ attributes: { POSITION: 0 } }] }], accessors: [{ bufferView: 0, componentType: 5126, type: 'VEC3', count: 3 }], bufferViews: [{ byteOffset: 0 }] };
  const nv = nearestVertex(json, bin, 0, [0.9, 0.1, 0]); assert.deepEqual(nv.point, [1, 0, 0]); assert.ok(Math.abs(nv.dist - Math.hypot(0.1, 0.1)) < 1e-6); assert.equal(nearestVertex(json, null, 0, [0, 0, 0]), null);
});
test('z-anatomy: joints are virtual structures made of meshes and bones, split into left and right', () => {
  const latin = parseTranslations('English;Latin\nKnee joint;Articulatio genus\nFemur;Os femoris\nTibia;Tibia\nMedial meniscus;Meniscus medialis\nAtlanto-occipital joint;Articulatio atlantooccipitalis\nOccipital bone;Os occipitale\nAtlas (C1);Atlas (C1)\nJoints of lower limb;Juncturae membri inferioris');
  const rO = () => ({ id: 'r', categoryLatin: 'c' });
  const bones = buildLayer({ layer: 'skeleton', nodes: ['Femur.l', 'Femur.r', 'Tibia.l', 'Tibia.r', 'Occipital bone', 'Atlas (C1)'].map((name) => ({ name, parent: null })), structInfo: new Map(), latin, defs: {}, regionOf: rO });
  const jl = buildLayer({ layer: 'joints', nodes: ['Medial meniscus.l', 'Medial meniscus.r'].map((name) => ({ name, parent: null })), structInfo: new Map(), latin, defs: {}, regionOf: rO });
  const by = new Map([...bones, ...jl].map((e) => [e.sourceName, e]));
  const tree = [{ name: 'Arthrology', path: [], meshes: [] }, { name: 'Joints of lower limb', path: ['Arthrology'], meshes: [] }, { name: 'Knee joint', path: ['Arthrology', 'Joints of lower limb'], meshes: ['Medial meniscus.l', 'Medial meniscus.r'] },
    { name: 'Atlanto-occipital joint', path: ['Arthrology'], meshes: [] }, { name: 'Empty joint', path: ['Arthrology'], meshes: [] }, { name: 'Medial meniscus', path: ['Arthrology', 'Joints of lower limb', 'Knee joint'], meshes: [] }];
  const curated = { 'Knee joint': { paired: true, bones: ['Femur', 'Tibia', 'Patella'] }, 'Atlanto-occipital joint': { paired: true, bones: ['Occipital bone', 'Atlas (C1)'] } };
  const res = buildJoints({ tree, entriesBySource: by, bones, curated, latin, defs: {}, regionFor: rO });
  const ids = res.joints.map((j) => j.id);
  assert.deepEqual(ids, ['joints.art-atlanto-occipital-joint', 'joints.art-joints-of-lower-limb.dexter', 'joints.art-joints-of-lower-limb.sinister', 'joints.art-knee-joint.dexter', 'joints.art-knee-joint.sinister']);
  const kl = res.joints.find((j) => j.id === 'joints.art-knee-joint.sinister');
  assert.equal(kl.latin, 'Articulatio genus'); assert.equal(kl.meshName, 'virtual:knee-joint.sinister'); assert.equal(kl.layer, 'joints'); assert.equal(kl.side, 'sinister');
  assert.deepEqual(kl.members, ['joints.medial-meniscus.sinister', 'skeleton.femur.sinister', 'skeleton.tibia.sinister']); assert.equal(kl.difficulty, 'beginner'); assert.deepEqual(kl.articulations, ['Meniscus medialis', 'Os femoris', 'Tibia']);
  const ao = res.joints.find((j) => j.id === 'joints.art-atlanto-occipital-joint'); assert.equal(ao.side, 'midline'); assert.deepEqual(ao.members, ['skeleton.atlas-c1', 'skeleton.occipital-bone']);
  assert.equal(res.skipped.length, 1); assert.ok(res.skipped[0].startsWith('Empty joint'));
  assert.deepEqual(matchBones(['/^Tibia$/', 'Nothing'], bones).map((b) => b.id), ['skeleton.tibia.dexter', 'skeleton.tibia.sinister']);
  assert.equal(jointGroupName({ name: 'Hip joint', path: ['Arthrology', 'Joints of lower limb', 'Joints of free lower limb'] }), 'Joints of lower limb'); assert.equal(jointGroupName({ name: 'Joints of skull', path: ['Arthrology'] }), 'Joints of skull'); assert.equal(jointGroupName({ name: 'X', path: ['Arthrology'] }), 'Joints');
});
test('anatomy standard quiz: questions per body part with distractors from the same list', () => {
  const mk = (l, e, bp, page) => ({ latin: l, english: e, bodyPart: bp, page, caption: 'c' });
  const data = { source: {}, pages: [
    { title: 'Orbit', bodyPart: 'caput', url: 'u', sections: [{ caption: 'x', bodyPart: 'caput', terms: [{ latin: 'Os lacrimale', english: 'Lacrimal bone' }, { latin: 'Canalis opticus', english: 'Optic canal' }, { latin: 'Os lacrimale (dup)', english: 'dup' }, { latin: 'Fissura orbitalis superior', english: 'Superior orbital fissure' }, { latin: 'Foramen ethmoidale', english: 'Ethmoidal foramen' }, { latin: 'Os nasale', english: 'Nasal bone' }] }] },
    { title: 'Knee', bodyPart: 'membrum-inferius', url: 'v', sections: [{ caption: 'k', bodyPart: 'membrum-inferius', terms: [{ latin: 'Patella', english: 'Kneecap' }, { latin: 'Os lacrimale', english: 'again' }] }] }] };
  const all = ASQ.flattenTerms(data);
  assert.equal(all.length, 6); assert.equal(all.filter((e) => e.latin === 'Os lacrimale').length, 1);
  assert.deepEqual(ASQ.countsPerPart(all), { caput: 5, 'membrum-inferius': 1 });
  const qs = ASQ.buildAsQuestions(all, { bodyPart: 'caput', mode: 'mixed', count: 'all' }, () => 0.37);
  assert.equal(qs.length, 5);
  for (const q of qs) { assert.equal(q.options.length, 4); assert.equal(new Set(q.options).size, 4); assert.equal(q.options[q.correctIndex], q.promptIsLatin ? q.entry.english : q.entry.latin); assert.ok(!q.options.includes('Kneecap')); }
  assert.ok(qs.some((q) => q.promptIsLatin) && qs.some((q) => !q.promptIsLatin));
  assert.equal(ASQ.buildAsQuestions(all, { bodyPart: 'caput', mode: 'latin-english', count: 3 }, () => 0.5).length, 3);
  assert.equal(ASQ.buildAsQuestions(all, { bodyPart: 'thorax', mode: 'mixed', count: 5 }, () => 0.5).length, 0);
  assert.equal(ASQ.normalizeTerm('Margo supraorbitalis (aditus)'), 'margo supraorbitalis');
});
test('anatomy standard: term lists are read from a page, links are found, body parts are assigned', () => {
  const html = `<html><head><title>Orbit - Anatomy Standard</title></head><body><h1>Orbit</h1><p>Orbit is the skull's compartment containing the eyeball.</p>
    <p>Anterior opening to the right orbit. Frontal view.</p><p>The list of terms:</p><p><i>Aditus orbitalis</i> &ndash; Orbital aditus (opening to the orbit)<br><i>Margo supraorbitalis (aditus orbitalis)</i> &ndash; Supraorbital margin<br><i>Fissura orbitalis superior</i> – Superior orbital fissure</p>
    <p>This is a sentence about the skull – and it must not count as a term of the list.</p><p>Medial wall of the orbit.</p><p><i>Os lacrimale</i> – Lacrimal bone</p>
    <a href="/ossa-et-juncturae/cranium/calvaria.html#top">a</a><a href="https://example.com/x.html">b</a><a href="/docs/about.html">c</a><a href="/img/a.png">d</a><a href="/biomechanics/">e</a></body></html>`;
  const page = extractPage(html, 'https://www.anatomystandard.com/ossa-et-juncturae/cranium/orbita.html');
  assert.equal(page.title, 'Orbit'); assert.equal(page.sections.length, 2);
  assert.deepEqual(page.sections[0].terms.map((x) => x.latin), ['Aditus orbitalis', 'Margo supraorbitalis (aditus orbitalis)', 'Fissura orbitalis superior']);
  assert.equal(page.sections[0].terms[0].english, 'Orbital aditus (opening to the orbit)'); assert.match(page.sections[0].caption, /Anterior opening/); assert.equal(page.sections[1].terms[0].english, 'Lacrimal bone');
  assert.equal(parseTermLine('The skull is large – and heavy'), null); assert.equal(parseTermLine('Note – nothing'), null);
  assert.deepEqual(discoverLinks(html, 'https://www.anatomystandard.com/x/y.html').sort(), ['https://www.anatomystandard.com/biomechanics/', 'https://www.anatomystandard.com/ossa-et-juncturae/cranium/calvaria.html']);
  assignBodyParts(page); assert.equal(page.bodyPart, 'caput'); assert.equal(page.sections[1].bodyPart, 'caput');
});
test('z-anatomy: body parts from groups, names and the planes taken from the bones', () => {
  const planes = bodyPlanes(new Map([['Atlas (C1)', { minX: -0.02, maxX: 0.02, minY: 1.52, maxY: 1.56 }], ['Vertebra T1', { minX: -0.02, maxX: 0.02, minY: 1.41, maxY: 1.44 }], ['Vertebra T12', { minX: -0.03, maxX: 0.03, minY: 1.13, maxY: 1.16 }],
    ['Sacrum', { minX: -0.05, maxX: 0.05, minY: 0.85, maxY: 0.98 }], ['Hip bone', { minX: -0.2, maxX: 0.2, minY: 0.8, maxY: 1.05 }], ['Second rib', { minX: -0.15, maxX: 0.15, minY: 1.3, maxY: 1.4 }]]));
  assert.deepEqual(planes, { atlasBottom: 1.52, t1Top: 1.44, t12Bottom: 1.13, sacrumTop: 0.98, pelvisBottom: 0.8, ribHalf: 0.15 });
  assert.equal(bodyPlanes(new Map()), null);
  const c = (name, chain, x, y) => classifyBodyPart({ name, chain, center: { x, y }, planes });
  assert.equal(c('Femur.l', ['Bones of free lower limb'], 0.09, 0.65), 'membrum-inferius');
  assert.equal(c('Radial artery.l', ['Brachial artery', 'Axillary artery'], 0.3, 1.1), 'membrum-superius');
  assert.equal(c('Abdominal aorta', ['Aorta'], 0, 1), 'abdomen'); assert.equal(c('Thoracic aorta', ['Aorta'], 0, 1.2), 'thorax');
  assert.equal(c('Renal pelvis.l', ['Kidney'], 0, 1), 'abdomen'); assert.equal(c('Hip bone.r', [], 0.1, 0.9), 'pelvis'); assert.equal(c('Hyoid bone', [], 0, 1.48), 'collum');
  assert.equal(c('Mystery', [], 0, 1.6), 'caput'); assert.equal(c('Mystery', [], 0, 1.47), 'collum'); assert.equal(c('Mystery', [], 0, 1.3), 'thorax'); assert.equal(c('Mystery', [], 0, 1.05), 'abdomen');
  assert.equal(c('Mystery', [], 0, 0.9), 'pelvis'); assert.equal(c('Mystery', [], 0.05, 0.4), 'membrum-inferius'); assert.equal(c('Mystery', [], 0.35, 1.0), 'membrum-superius');
  assert.equal(classifyBodyPart({ name: 'Mystery', chain: [], center: null, planes: null }), null);
  assert.equal(classifyBodyPart({ name: 'Bone X', chain: [], overrides: [[/^Bone X$/i, 'thorax']] }), 'thorax');
  const json = { nodes: [{ mesh: 0, translation: [1, 2, 3] }], meshes: [{ primitives: [{ attributes: { POSITION: 0 } }] }], accessors: [{ min: [-1, -1, -1], max: [1, 1, 1] }] };
  assert.deepEqual(worldBoxOfNode(json, 0, nodeWorldMatrices(json).world(0)), { minX: 0, maxX: 2, minY: 1, maxY: 3, minZ: 2, maxZ: 4 });
  assert.equal(worldBoxOfNode({ nodes: [{}] }, 0, null), null);
});
test('z-anatomy data script: writes the layer files, regions, landmarks, and the data validator accepts the result', () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'osteo-za-')); fs.cpSync('data', path.join(d, 'data'), { recursive: true });
  const za = path.join(d, 'models', 'z-anatomy'); fs.mkdirSync(za, { recursive: true });
  const mk = (names, extra = {}) => { const nodes = names.map((n) => ({ name: n, mesh: 0, ...(extra[n] ?? {}) })); return { asset: { version: '2.0' }, scene: 0, scenes: [{ nodes: nodes.map((_, i) => i) }], nodes, meshes: [{ primitives: [] }], buffers: [{ byteLength: 4 }] }; };
  const files = { skeleton: ['Femur.l', 'Femur.r', 'Sacrum', 'Skeletal system.g'], joints: ['Medial meniscus.l', 'Medial meniscus.r'], muscles: ['Rectus femoris muscle.l', 'Rectus femoris muscle.r'], vessels: ['Aorta'], nerves: ['Sciatic nerve.l', 'Sciatic nerve.r'], organs: ['Liver'], lymphoid: ['Spleen'] };
  for (const [f, names] of Object.entries(files)) writeGlb(path.join(za, f + '.glb'), mk(names, f === 'skeleton' ? { 'Femur.l': { translation: [0.1, 0, 0] } } : {}), Buffer.alloc(4));
  fs.writeFileSync(path.join(za, 'translations.csv'), 'English;Latin\nFemur;Os femoris\nSacrum;Os sacrum\nMedial meniscus;Meniscus medialis\nRectus femoris muscle;Musculus rectus femoris\nAorta;Aorta\nSciatic nerve;Nervus ischiadicus\nLiver;Hepar\nSpleen;Splen\nSkeletal system;Systema skeletale\nFoot;Pes\nForamen;Foramen\n');
  fs.writeFileSync(path.join(za, 'definitions.json'), JSON.stringify({ Femur: { text: '\nFEMUR\n\nThe femur is the thigh bone.\n', url: 'https://en.wikipedia.org/wiki/Femur' } }));
  const grp = (g) => ({ groups: g });
  fs.writeFileSync(path.join(za, 'structures.json'), JSON.stringify([{ name: 'Femur.l', layer: 'skeleton', ...grp(['Bones of free part of lower limb', 'Skeleton of lower limbs', 'Appendicular skeleton', 'Skeletal system']) }, { name: 'Femur.r', layer: 'skeleton', ...grp(['Bones of free part of lower limb', 'Skeleton of lower limbs', 'Appendicular skeleton', 'Skeletal system']) }, { name: 'Liver', layer: 'organs', ...grp(['Liver and biliary system']) }]));
  fs.writeFileSync(path.join(za, 'landmarks.json'), JSON.stringify([{ name: 'Foramen', parent: 'Femur.l', text: [0.1, 0.2, 0.3], pin: [[0.1, 0.2, 0.3], [0.1, 0.1, 0.3]] }]));
  fs.writeFileSync(path.join(za, 'joints-tree.json'), JSON.stringify([{ name: 'Arthrology', path: [], meshes: [] }, { name: 'Medial meniscus joint', path: ['Arthrology'], meshes: ['Medial meniscus.l', 'Medial meniscus.r'] }]));
  const r = run('build-z-anatomy-data.mjs', [], d); assert.equal(r.code, 0, r.out); assert.ok(r.out.includes('structures') && r.out.includes('landmark'), r.out);
  const sk = JSON.parse(fs.readFileSync(path.join(d, 'data/skeleton.json'), 'utf8')); assert.equal(sk.meshNaming, 'sanitized'); assert.equal(sk.structures.length, 3); assert.ok(sk.structures.some((s) => s.meshName === 'Femurl'));
  const jj = JSON.parse(fs.readFileSync(path.join(d, 'data/joints.json'), 'utf8')); const vj = jj.structures.filter((x) => x.members); assert.equal(vj.length, 2); assert.ok(vj.every((x) => x.meshName.startsWith('virtual:') && x.members.length === 1));
  const organs = JSON.parse(fs.readFileSync(path.join(d, 'data/organs.json'), 'utf8')); assert.deepEqual(organs.structures.map((s) => s.sourceName), ['Liver', 'Spleen']);
  const anchors = JSON.parse(fs.readFileSync(path.join(d, 'data/landmark-anchors.default.json'), 'utf8')); assert.deepEqual(anchors['foramen-os-femoris@skeleton.femur.sinister'].local, [0, 0.2, 0.3]);
  const v = run('validate-data.mjs', [], d); assert.equal(v.code, 0, v.out); assert.ok(!/ERROR/.test(v.out), v.out);
  const missing = fs.mkdtempSync(path.join(os.tmpdir(), 'osteo-za2-')); fs.cpSync('data', path.join(missing, 'data'), { recursive: true }); fs.mkdirSync(path.join(missing, 'models/z-anatomy'), { recursive: true });
  assert.equal(run('build-z-anatomy-data.mjs', [], missing).code, 1);
});


console.log(`\n${passed} tests passed`);
