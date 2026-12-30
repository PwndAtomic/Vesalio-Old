// Makes a separate BodyParts3D model: models/bodyparts3d-set/<layer>.glb (standalone, feet on the floor, Y up, metres) with Latin node names,
// the data files for it in data-bp/ (layers, structures, regions: the app switches between data/ and data-bp/), names-latin.csv and a coverage report.
// Latin comes from models/z-anatomy/translations.csv (English;Latin) and data/bodyparts3d-latin-overrides.csv (English;Latin, your own corrections win).
// Names with no Latin keep their English name and are listed as "untranslated" in the report.
// Source: BodyParts3D release 4.0, IS-A tree, polygon reduction 99% (isa_BP3D_4.0_obj_99). Parts that the course (public/data-course/en.json) uses but that have no concept in the IS-A table
// are added anyway when their OBJ file exists (named "Part FJ...", layer organs); course parts without any OBJ file in this set are listed in the report.
import fs from 'node:fs';
import path from 'node:path';
import { difficultyOf, sanitizeNodeName, slug } from './lib/zanatomy.mjs';

const DIR = 'models/bodyparts3D';
const OBJ = path.join(DIR, 'isa_BP3D_4.0_obj_99');
const OUT = 'models/bodyparts3d-set';
const S = 0.001;
const out = [];
const say = (s = '') => { out.push(s); console.log(s); };
fs.mkdirSync(OUT, { recursive: true });

const element = JSON.parse(fs.readFileSync(path.join(DIR, 'bodyparts3d_isa_element_parts.json'), 'utf8'));
const rows = Array.isArray(element) ? element : Object.values(element).flat();
const cSize = new Map(), cName = new Map(), fjC = new Map();
for (const r of rows) {
  if (!r.concept_id || !r.element_file_id) continue;
  cName.set(r.concept_id, r.name);
  cSize.set(r.concept_id, (cSize.get(r.concept_id) ?? 0) + 1);
  (fjC.get(r.element_file_id) ?? fjC.set(r.element_file_id, new Set()).get(r.element_file_id)).add(r.concept_id);
}

// the parts that the course uses (FJ numbers)
const courseIds = new Set();
try {
  const cj = JSON.parse(fs.readFileSync('public/data-course/en.json', 'utf8'));
  const walk = (x) => {
    if (typeof x === 'string') { if (/^FJ\d+M?$/.test(x)) courseIds.add(x); }
    else if (Array.isArray(x)) x.forEach(walk);
    else if (x && typeof x === 'object') Object.values(x).forEach(walk);
  };
  walk(cj.labs);
} catch { /* no course data: nothing extra is added */ }

const has = (f, re) => [...(fjC.get(f) ?? [])].some((c) => re.test(cName.get(c) ?? ''));
const layerOf = (f) => {
  if (f === 'FJ2810' && has(f, /^skin$/i)) return 'skin';
  if (has(f, /^bone organ$/)) return 'skeleton';
  if (has(f, /cartilage organ|ligament|joint|intervertebral|disk$/)) return 'joints';
  if (has(f, /\bmuscle\b/)) return 'muscles';
  if (has(f, /nerve|neuraxis|\bbrain\b|spinal|ganglion|plexus/)) return 'nerves';
  if (has(f, /artery|\bvein\b|vascular|lymphatic|vessel/)) return 'vessels';
  return 'organs';
};
const nameOf = (f) => (fjC.has(f) ? (cName.get([...fjC.get(f)].sort((a, b) => cSize.get(a) - cSize.get(b))[0]) ?? f) : 'Part ' + f);

// ---- Latin
const trPath = 'models/z-anatomy/translations.csv';
const tr = new Map();
if (fs.existsSync(trPath)) for (const line of fs.readFileSync(trPath, 'utf8').split(/\r?\n/).slice(1)) { const p = line.split(';'); const en = (p[0] ?? '').trim().toLowerCase(), la = (p[1] ?? '').trim(); if (en && la && !tr.has(en)) tr.set(en, la); }
say(`Translation list: ${tr.size} English-Latin pairs (${trPath}${tr.size ? '' : ' not found'})`);
const ovPath = 'data/bodyparts3d-latin-overrides.csv';
if (fs.existsSync(ovPath)) for (const line of fs.readFileSync(ovPath, 'utf8').split(/\r?\n/).slice(1)) { const p = line.split(';'); const en = (p[0] ?? '').trim().toLowerCase(), la = (p[1] ?? '').trim(); if (en && la) tr.set(en, la); }
const SPELL = [[/\bdisk\b/g, 'disc'], [/\besophag/g, 'oesophag'], [/\bhaemo/g, 'hemo'], [/\bfoetal/g, 'fetal'], [/\bcaecum\b/g, 'cecum'], [/\bgrey\b/g, 'gray']];
const SUFFIX = ['muscle', 'artery', 'vein', 'nerve', 'bone', 'ligament', 'gland', 'tendon', 'cartilage', 'duct', 'vessel', 'joint', 'tooth', 'gyrus', 'sulcus'];
const NUM = { first: ['primus', 'primi'], second: ['secundus', 'secundi'], third: ['tertius', 'tertii'], central: ['medialis', ''], lateral: ['lateralis', ''] };
function tooth(base) {
  const m = base.match(/^(upper|lower)\s+(?:(first|second|third|central|lateral)\s+)?(?:secondary\s+|primary\s+|deciduous\s+)?(incisor|canine|premolar|molar)(?:\s+tooth)?$/);
  if (!m) return null;
  const jaw = m[1] === 'upper' ? 'superior' : 'inferior', n = m[2], kind = m[3];
  if (kind === 'canine') return `Dens caninus ${jaw}`;
  if (kind === 'incisor') return n === 'lateral' ? `Dens incisivus lateralis ${jaw}` : `Dens incisivus medialis ${jaw}`;
  const ord = n && NUM[n] ? NUM[n][0] : '';
  return `Dens ${kind === 'premolar' ? 'premolaris' : 'molaris'}${ord ? ' ' + ord : ''} ${jaw}`;
}
const ORD = { first: 1, second: 2, third: 3, fourth: 4, fifth: 5, sixth: 6, seventh: 7, eighth: 8, ninth: 9, tenth: 10, eleventh: 11, twelfth: 12 };
const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
const ADJ = { anterior: 'anterior', posterior: 'posterior', superior: 'superior', inferior: 'inferior', medial: 'medialis', lateral: 'lateralis', apical: 'apicalis', basal: 'basalis', lingular: 'lingularis', anteromedial: 'anteromedialis' };
const DIGIT = { thumb: 'pollicis', 'index finger': 'digiti II manus', 'middle finger': 'digiti III manus', 'ring finger': 'digiti IV manus', 'little finger': 'digiti V manus', 'great toe': 'hallucis', 'second toe': 'digiti II pedis', 'third toe': 'digiti III pedis', 'fourth toe': 'digiti IV pedis', 'little toe': 'digiti V pedis' };
function rules(base) {
  let m = base.match(/^(first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|eleventh|twelfth) (cervical|thoracic|lumbar) vertebra$/);
  if (m) return `Vertebra ${{ cervical: 'cervicalis', thoracic: 'thoracica', lumbar: 'lumbalis' }[m[2]]} ${ROMAN[ORD[m[1]]]}`;
  m = base.match(/^(first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|eleventh|twelfth) rib$/);
  if (m) return `Costa ${ROMAN[ORD[m[1]]]}`;
  m = base.match(/^(proximal|middle|distal) phalanx of (thumb|index finger|middle finger|ring finger|little finger|great toe|second toe|third toe|fourth toe|little toe)$/);
  if (m) return `Phalanx ${{ proximal: 'proximalis', middle: 'media', distal: 'distalis' }[m[1]]} ${DIGIT[m[2]]}`;
  m = base.match(/^((?:(?:anterior|posterior|superior|inferior|medial|lateral|apical|basal|lingular|anteromedial)\s+)+)segmental (artery|vein|bronchial tree)$/);
  if (m) return `${{ artery: 'Arteria', vein: 'Vena', 'bronchial tree': 'Bronchus' }[m[2]]} segmentalis ${m[1].trim().split(' ').reverse().map((a) => ADJ[a]).join(' ')}`;
  m = base.match(/^(superior|inferior) lingular (artery|vein)$/);
  if (m) return `${m[2] === 'artery' ? 'Arteria' : 'Vena'} lingularis ${m[1]}`;
  return null;
}
function latin(name) {
  const n = name.trim().toLowerCase();
  let side = '';
  const sm = n.match(/\b(left|right)\b/);
  if (sm) side = sm[1] === 'left' ? '.l' : '.r';
  const base = n.replace(/\b(left|right)\s+/g, '').replace(/\s+/g, ' ').trim();
  const t = tooth(base) ?? rules(base);
  if (t) return { latin: t + side, found: true, bare: t };
  const tries = [base, base.replace(/\bof (left|right) /, 'of '), base.replace(/ of the /, ' of '), base.replace(/^(proximal|distal|middle|superior|inferior) part of /, '')];
  for (const [re, to] of SPELL) tries.push(base.replace(re, to));
  for (const s of SUFFIX) { tries.push(`${base} ${s}`); if ((s === 'muscle' || s === 'bone') && base.endsWith(' ' + s)) tries.push(base.slice(0, -s.length - 1)); }
  for (const x of tries) if (tr.has(x)) { const la = tr.get(x); return { latin: la + side, found: true, bare: la }; }
  const eng = base.charAt(0).toUpperCase() + base.slice(1);
  return { latin: eng + side, found: false, bare: eng };
}

// ---- OBJ and GLB
function readObj(file) {
  const pos = [], idx = [];
  for (const l of fs.readFileSync(file, 'utf8').split('\n')) {
    const c0 = l.charCodeAt(0);
    if (c0 === 118 && l.charCodeAt(1) === 32) { const p = l.trim().split(/\s+/); pos.push(+p[1], +p[2], +p[3]); }
    else if (c0 === 102 && l.charCodeAt(1) === 32) {
      const p = l.trim().split(/\s+/).slice(1).map((t) => parseInt(t, 10) - 1);
      for (let i = 1; i + 1 < p.length; i++) idx.push(p[0], p[i], p[i + 1]);
    }
  }
  return { pos, idx };
}
const allObj = fs.readdirSync(OBJ).filter((n) => n.endsWith('.obj')).map((n) => n.slice(0, -4));
const files = allObj.filter((f) => fjC.has(f) || courseIds.has(f));
const extra = files.filter((f) => !fjC.has(f));
const noObj = [...courseIds].filter((f) => !allObj.includes(f)).sort();
say(`Course parts: ${courseIds.size} different FJ numbers; ${extra.length} have no concept in the IS-A table and are added as "Part FJ..."; ${noObj.length} have no OBJ file in this set${noObj.length ? ': ' + noObj.join(', ') : ''}`);
const parts = [];
let minZ = Infinity;
for (const f of files) {
  const o = readObj(path.join(OBJ, f + '.obj'));
  for (let i = 2; i < o.pos.length; i += 3) if (o.pos[i] < minZ) minZ = o.pos[i];
  const en = nameOf(f); const la = latin(en);
  const side = /\bleft\b/i.test(en) ? 'sinister' : /\bright\b/i.test(en) ? 'dexter' : 'midline';
  parts.push({ f, layer: layerOf(f), en, la: la.latin, bare: la.bare, side, found: la.found, o });
}
say(`BodyParts3D parts: ${parts.length}; lowest point ${minZ.toFixed(1)} mm (the feet are put on the floor)`);

function writeGlb(file, list) {
  const chunks = []; let off = 0;
  const views = [], accs = [], meshes = [], nodes = [], used = new Map();
  const add = (arr, target) => { const buf = Buffer.from(arr.buffer, arr.byteOffset, arr.byteLength); views.push({ buffer: 0, byteOffset: off, byteLength: buf.length, target }); chunks.push(buf); off += buf.length; return views.length - 1; };
  for (const p of list) {
    const n = p.o.pos.length / 3;
    if (!n || !p.o.idx.length) continue;
    const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { pos[i * 3] = p.o.pos[i * 3] * S; pos[i * 3 + 1] = (p.o.pos[i * 3 + 2] - minZ) * S; pos[i * 3 + 2] = -p.o.pos[i * 3 + 1] * S; }
    const idx = new Uint32Array(p.o.idx);
    const nrm = new Float32Array(n * 3);
    for (let i = 0; i < idx.length; i += 3) {
      const a = idx[i] * 3, b = idx[i + 1] * 3, c = idx[i + 2] * 3;
      const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      for (const k of [a, b, c]) { nrm[k] += nx; nrm[k + 1] += ny; nrm[k + 2] += nz; }
    }
    for (let i = 0; i < n; i++) { const l = Math.hypot(nrm[i * 3], nrm[i * 3 + 1], nrm[i * 3 + 2]) || 1; nrm[i * 3] /= l; nrm[i * 3 + 1] /= l; nrm[i * 3 + 2] /= l; }
    const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { const v = pos[i * 3 + k]; if (v < mn[k]) mn[k] = v; if (v > mx[k]) mx[k] = v; }
    const vp = add(pos, 34962), vn = add(nrm, 34962), vi = add(idx, 34963);
    accs.push({ bufferView: vp, componentType: 5126, count: n, type: 'VEC3', min: mn, max: mx }, { bufferView: vn, componentType: 5126, count: n, type: 'VEC3' }, { bufferView: vi, componentType: 5125, count: idx.length, type: 'SCALAR' });
    const a0 = accs.length - 3;
    meshes.push({ primitives: [{ attributes: { POSITION: a0, NORMAL: a0 + 1 }, indices: a0 + 2, material: 0 }] });
    let nm = p.la; if (used.has(nm)) nm = p.la.replace(/(\.[lr])?$/, (m) => ` ${p.f}${m}`); used.set(nm, 1); p.node = nm;
    nodes.push({ name: nm, mesh: meshes.length - 1, extras: { bodyparts3d: p.f, english: p.en } });
  }
  if (!nodes.length) return 0;
  const bin = Buffer.concat(chunks); const binPad = Buffer.concat([bin, Buffer.alloc((4 - (bin.length % 4)) % 4)]);
  let json = JSON.stringify({ asset: { version: '2.0', generator: 'Vesalio BodyParts3D model' }, scene: 0, scenes: [{ nodes: nodes.map((_, i) => i) }], nodes, meshes, accessors: accs, bufferViews: views, buffers: [{ byteLength: binPad.length }], materials: [{ name: 'bp3d', pbrMetallicRoughness: { baseColorFactor: [0.8, 0.8, 0.8, 1], metallicFactor: 0, roughnessFactor: 0.6 } }] });
  json += ' '.repeat((4 - (json.length % 4)) % 4);
  const jb = Buffer.from(json, 'utf8');
  const head = Buffer.alloc(12); head.write('glTF', 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(12 + 8 + jb.length + 8 + binPad.length, 8);
  const jh = Buffer.alloc(8); jh.writeUInt32LE(jb.length, 0); jh.write('JSON', 4);
  const bh = Buffer.alloc(8); bh.writeUInt32LE(binPad.length, 0); bh.write('BIN\0', 4);
  fs.writeFileSync(file, Buffer.concat([head, jh, jb, bh, binPad]));
  return nodes.length;
}
const layers = ['skeleton', 'joints', 'muscles', 'vessels', 'nerves', 'organs', 'skin'];
for (const l of layers) say(`${l}.glb: ${writeGlb(path.join(OUT, `${l}.glb`), parts.filter((p) => p.layer === l))} parts`);

// ---- data for the app (data-bp/): the app reads these instead of data/ when the BodyParts3D model is chosen
const DB = 'data-bp';
fs.mkdirSync(DB, { recursive: true });
const LAYER_TITLE = { skeleton: 'Systema skeletale', joints: 'Juncturae', muscles: 'Systema musculare', vessels: 'Systema cardiovasculare', nerves: 'Systema nervosum', organs: 'Systemata visceralia', skin: 'Cutis' };
const GENERIC = /^(physical|anatomical|material|cardinal|organ\b|region|segment|solid|nonparenchymatous|cavitated|zone|component|set\b|cluster|body\b|subdivision|cell|head of|systemic|organ with|irregular|long bone)/i;
const regionName = (f, layer) => { let bn = null, bs = 0; for (const c of (fjC.get(f) ?? [])) { const sz = cSize.get(c), nm = cName.get(c) ?? ''; if (sz >= 6 && sz <= 170 && !GENERIC.test(nm) && sz > bs) { bs = sz; bn = nm; } } return bn ?? LAYER_TITLE[layer]; };
const regions = new Map();
const usedIds = new Set();
const byLayer = {};
for (const p of parts) {
  if (!p.node) continue;
  const legacyLayer = p.layer === 'skin' ? 'organs' : p.layer;
  const rn = regionName(p.f, legacyLayer);
  const rl = rn === LAYER_TITLE[legacyLayer] ? rn : latin(rn).bare;
  const rid = slug(rn);
  if (!regions.has(rid)) regions.set(rid, { id: rid, latin: rl, dutch: rl, english: rn, division: LAYER_TITLE[legacyLayer] });
  const idLayer = legacyLayer;
  let id = `${idLayer}.${slug(p.bare)}${p.side === 'midline' ? '' : '.' + p.side}`;
  for (let i = 2; usedIds.has(id); i++) id = `${idLayer}.${slug(p.bare)}-${i}${p.side === 'midline' ? '' : '.' + p.side}`;
  usedIds.add(id);
  const desc = `${p.bare}; part of: ${rl}. English: ${p.en}.`;
  (byLayer[p.layer] ??= []).push({
    id, meshName: sanitizeNodeName(p.node), latin: p.bare, dutch: p.layer === 'skin' ? 'Huid' : p.bare, dutchSynonyms: p.layer === 'skin' ? [p.en, 'Cutis'] : [p.en], layer: p.layer, region: rid, category: rl, side: p.side,
    articulations: [], attachments: null, innervation: null, bloodSupply: null, course: null, description: { nl: desc, en: desc }, descriptionSource: 'template', descriptionUrl: null,
    clinicalNote: null, mnemonic: null, mnemonicLanguage: null, difficulty: difficultyOf(p.layer, p.en.replace(/\b(left|right)\s+/g, ''), false), verification: 'UNVERIFIED',
    latinSource: p.found ? 'z-anatomy-translations' : 'english-name-no-latin-found', sourceName: p.node, bodyparts3dFile: p.f,
  });
}
let baseLayers = [];
try { baseLayers = JSON.parse(fs.readFileSync('data/layers.json', 'utf8')).layers ?? []; } catch { /* use the plain list below */ }
const layerDefs = layers.filter((l) => byLayer[l]?.length).map((l, i) => {
  const b = baseLayers.find((x) => x.id === l) ?? { id: l, latin: LAYER_TITLE[l], dutch: LAYER_TITLE[l], english: l, order: i + 1, availability: 'sourced-export', unavailableReason: null };
  const { extraModelFiles, ...rest } = b;
  return { ...rest, ...(l === 'skin' ? {dutch:'Huid',english:'Skin'} : {}), order: i + 1, dataFile: `${l}.json`, modelFile: `${l}.glb`, modelFolder: 'bodyparts3d-set' };
});
fs.writeFileSync(path.join(DB, 'layers.json'), JSON.stringify({ layers: layerDefs }, null, 1) + '\n');
for (const l of layers) fs.writeFileSync(path.join(DB, `${l}.json`), JSON.stringify({ structures: (byLayer[l] ?? []).sort((a, b) => (a.id < b.id ? -1 : 1)) }) + '\n');
fs.writeFileSync(path.join(DB, 'regions.json'), JSON.stringify({ regions: [...regions.values()] }) + '\n');
fs.writeFileSync(path.join(DB, 'landmarks.json'), JSON.stringify({ landmarks: [] }) + '\n');
fs.writeFileSync(path.join(DB, 'landmark-anchors.default.json'), '{}\n');
say(`data-bp: ${layerDefs.length} layers, ${usedIds.size} structures, ${regions.size} regions`);

// which course parts are in the finished model, which are not
const inModel = new Set(parts.filter((p) => p.node).map((p) => p.f));
const stillMissing = [...courseIds].filter((f) => !inModel.has(f)).sort();
say(`Course parts in the model: ${courseIds.size - stillMissing.length} of ${courseIds.size}${stillMissing.length ? '; missing: ' + stillMissing.join(', ') : ''}`);

const csv = ['file;layer;english;latin;found'].concat(parts.map((p) => [p.f, p.layer, p.en, p.la, p.found ? 'yes' : 'no'].join(';')));
fs.writeFileSync(path.join(OUT, 'names-latin.csv'), csv.join('\n') + '\n');
const per = {};
for (const p of parts) { const s = (per[p.layer] ??= { yes: 0, no: 0 }); s[p.found ? 'yes' : 'no']++; }
say('Latin found per layer (yes/no): ' + Object.entries(per).map(([k, v]) => `${k} ${v.yes}/${v.no}`).join(', '));
say('Examples without Latin: ' + parts.filter((p) => !p.found).filter((_, i) => i % 25 === 0).slice(0, 40).map((p) => p.en).join('; '));
say('Examples with Latin: ' + parts.filter((p) => p.found).filter((_, i) => i % 25 === 0).slice(0, 25).map((p) => `${p.en} = ${p.la}`).join('; '));
if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, '## BodyParts3D model\n' + out.join('\n') + '\n');
