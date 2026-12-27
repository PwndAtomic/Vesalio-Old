// Wikidata import for the SKELETON (step 3): which muscles and ligaments belong to which bone, and which bones, ligaments and muscles belong to which joint.
// Sources, all from Wikidata (CC0), each property checked on wikidata.org:
//   ligament -> bones: "connects with" (P2789) of ligament items (Q39888); the targets are often bone parts ("medial condyle of femur"), so a target is followed up through "part of" (P361) until it is one of our bones.
//   ligament -> joint: "part of" (P361) of the ligament item.
//   muscle -> bones: the origin (P3490) and insertion (P3491) found by the muscle import (public/data-wikidata/muscles.json), resolved to bones in the same way.
//   muscle -> joint: only when Wikidata's own muscle action names the joint ("extension of the elbow joint", P3310). Nothing is guessed from where a muscle attaches.
//   joint -> bones: not imported; the model already knows the bones of each joint (data/joint-bones.json, Structure.members).
// Names are matched like the other imports (order-free key, TA98 Latin term P3982 with lig./art. abbreviations), on our Latin name AND the name fields of the record (English model name, Dutch name, synonyms, which hold the English names); the report says which fields exist.
// Left stays with left, right with right; a midline structure fits both.
// Runs in GitHub Actions after the muscle and nerve import. Writes public/data-wikidata/skeleton.json and report-skeleton.md.
import fs from 'node:fs';
import path from 'node:path';
import { norm } from './wikidata-import.mjs';

const OUT = 'public/data-wikidata';
const UA = 'Vesalio-import/1.0 (https://github.com/PwndAtomic/Vesalio; education only)';
const ENDPOINT = 'https://query.wikidata.org/sparql';
const META = { source: 'Wikidata', license: 'CC0-1.0', licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/', commercialUse: true, modificationAllowed: true, attributionRequired: false, verified: false };

const ABBR = { n: 'nervus', nn: 'nervi', r: 'ramus', rr: 'rami', lig: 'ligamentum', ligg: 'ligamenta', art: 'articulatio', artt: 'articulationes', proc: 'processus' };
const DROP = new Set(['bone', 'bones']);
/** Order-free name key: abbreviations of the TA98 terms are written out, tags like (VI) or (C1) and side words and .l/.r are removed. */
export const anatKey = (x) => norm(String(x || '').replace(/\s*\(\s*[ivx]+\s*\)\s*/gi, ' ').replace(/\s*\(\s*[a-z]\d+\s*\)\s*/gi, ' ')).split(' ').filter(Boolean).map((w) => ABBR[w] ?? w).filter((w) => !DROP.has(w)).sort().join(' ');

// Only fields that hold a name. (Quiz fields such as difficulty or bodyPart must never count as names: "pelvis" would then link every pelvic bone.)
const NAME_FIELDS = /^(meshName|english\w*|name|dutch|dutchSynonyms|synonyms|aliases)$/i;
/** Model names come with the side glued on ("Anterior_cells_of_ethmoid_boner") or as an id ("virtual:acromioclavicular-joint.dexter"); this turns them into plain words. */
export function cleanName(t, side) {
  const glued = String(t).includes('_');
  let x = String(t).replace(/^virtual:/i, '').replace(/[_-]+/g, ' ').trim();
  if (glued && side === 'dexter' && /[a-z]r$/.test(x)) x = x.slice(0, -1);
  else if (glued && side === 'sinister' && /[a-z]l$/.test(x)) x = x.slice(0, -1);
  return x;
}
/** Every {id, latin, names, keys, side} in a data file. `names` is the Latin name plus the name fields of the record (cleaned English model name, Dutch name, synonyms, which include the English names), so that Wikidata's English labels have something to match; `keys` says which fields they came from. */
export function collectNamed(node, out = []) {
  if (Array.isArray(node)) { for (const n of node) collectNamed(n, out); return out; }
  if (node && typeof node === 'object') {
    if (typeof node.id === 'string' && typeof node.latin === 'string') {
      const side = node.side === 'dexter' || node.side === 'sinister' || node.side === 'midline' ? node.side : /\.r$/i.test(node.latin) ? 'dexter' : /\.l$/i.test(node.latin) ? 'sinister' : 'midline';
      const names = [node.latin], keys = [];
      for (const [k, v] of Object.entries(node)) {
        if (k === 'latin' || !NAME_FIELDS.test(k)) continue;
        const list = typeof v === 'string' ? [v] : Array.isArray(v) && v.every((x) => typeof x === 'string') ? v : [];
        for (const raw of list) {
          const t = k === 'meshName' ? cleanName(raw, side) : raw;
          if (t.length >= 2 && t.length <= 80 && !/\n/.test(t)) { names.push(t); if (!keys.includes(k)) keys.push(k); }
        }
      }
      out.push({ id: node.id, latin: node.latin, names, keys, side });
    }
    for (const v of Object.values(node)) if (v && typeof v === 'object') collectNamed(v, out);
  }
  return out;
}
const namesOf = (s) => s.names;
export const sameSide = (a, b) => a === 'midline' || b === 'midline' || a === b;

const JOINT_WORDS = new Set(['joint', 'joints', 'articulatio', 'articulationes', 'the', 'of']);
const tokens = (x) => norm(x).split(' ').filter(Boolean);
export const jointTokens = (x) => tokens(x).filter((w) => !JOINT_WORDS.has(w));
/** True when every word of the joint name (without "joint") is in the action text: "Elbow joint" fits "extension of the elbow joint", not "flexion of the wrist". */
export function actionMatchesJoint(actionLabel, jointName) {
  const jt = jointTokens(jointName);
  if (jt.length === 0) return false;
  const at = new Set(tokens(actionLabel));
  return jt.every((w) => at.has(w));
}

/** Follows "part of" upwards (at most `depth` steps) until an item is one of our bones; returns the ids of our bones, or [] when none is found.
 *  `fallback(q)` is asked last, for items without a useful "part of" ("lateral process of talus" -> talus). */
export function resolveBone(q, partOf, boneByQ, depth = 3, fallback = null) {
  const direct = boneByQ.get(q);
  if (direct && direct.length) return direct;
  if (depth > 0) for (const p of partOf.get(q) ?? []) { const r = resolveBone(p, partOf, boneByQ, depth - 1, null); if (r.length) return r; }
  return fallback ? fallback(q) : [];
}
const NOT_A_BONE_PART = /ligament|membrane|retinaculum|fascia|septum|disc\b|meniscus|tendon|capsule|bursa|cartilage/i;
/** "<part> of <bone>": the text after the last "of" is looked up among our bones; never for ligaments, membranes, discs and the like. */
export function bonePartFallback(label, boneIdx) {
  if (!label || NOT_A_BONE_PART.test(label)) return [];
  const m = /^.*\bof\s+(?:the\s+)?(.+)$/i.exec(label.trim());
  return m ? [...(boneIdx.get(anatKey(m[1])) ?? [])] : [];
}

/** All pairs [a, b] whose sides fit; `side` maps every id to dexter, sinister or midline. */
export function pairUp(aIds, bIds, side) {
  const out = [];
  for (const a of aIds) for (const b of bIds) if (sameSide(side.get(a), side.get(b))) out.push([a, b]);
  return out;
}

const roleOf = (set) => (set.has('origin') && set.has('insertion') ? 'both' : set.has('origin') ? 'origin' : 'insertion');

/** Asks Wikidata. An answer that is cut off (invalid JSON, seen at 128 KB) is asked again; small queries are far less likely to be cut off than one huge one. */
async function sparql(query) {
  for (let n = 1; n <= 4; n++) {
    try {
      const res = await fetch(ENDPOINT + '?format=json&query=' + encodeURIComponent(query), { headers: { 'User-Agent': UA, Accept: 'application/sparql-results+json' } });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const text = await res.text();
      let json;
      try { json = JSON.parse(text); } catch { throw new Error('the answer was cut off after ' + text.length + ' characters'); }
      await new Promise((r) => setTimeout(r, 250));
      return json.results.bindings;
    } catch (e) { console.log('query failed (' + e.message + '), try ' + n + ' of 4'); await new Promise((r) => setTimeout(r, 8000 * n)); }
  }
  throw new Error('Wikidata does not answer');
}
const qid = (u) => (u && u.value ? u.value.split('/').pop() : '');
const val = (b) => (b && b.value) || '';
const IS_LIGAMENT = '?item (wdt:P31|wdt:P279)/wdt:P279* wd:Q39888 .';
const chunks = (a, n) => { const out = []; for (let i = 0; i < a.length; i += n) out.push(a.slice(i, i + n)); return out; };

async function main() {
  const readJson = (f) => (fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : null);
  const bones = collectNamed(readJson('data/skeleton.json') ?? []);
  const ligaments = collectNamed(readJson('data/ligaments.json') ?? []);
  const joints = collectNamed(readJson('data/joints.json') ?? []);
  const mpack = readJson(path.join(OUT, 'muscles.json'));
  const muscleSide = new Map(collectNamed(readJson('data/muscles.json') ?? []).map((m) => [m.id, m.side]));
  console.log(`our bones: ${bones.length}, ligaments: ${ligaments.length}, joints: ${joints.length}, muscles with Wikidata data: ${mpack ? Object.keys(mpack.entries).length : 0}`);
  if (!bones.length || !ligaments.length) throw new Error('no bones or ligaments with "id" and "latin" found in data/skeleton.json or data/ligaments.json');
  const side = new Map([...bones, ...ligaments, ...joints].map((s) => [s.id, s.side]));
  for (const [id, s] of muscleSide) side.set(id, s);

  // 1. ligament items of Wikidata: names, what they connect with, what they are part of
  const items = new Map(); // Q -> { la, en, ta[], connects[], partOf[] }
  const get = (id) => { let it = items.get(id); if (!it) items.set(id, (it = { la: '', en: '', ta: [], connects: [], partOf: [] })); return it; };
  const lq = (prop) => `SELECT ?item ?ila ?ien ?t WHERE { ${IS_LIGAMENT} ?item wdt:${prop} ?t . OPTIONAL { ?item rdfs:label ?ila FILTER(lang(?ila) = "la") } OPTIONAL { ?item rdfs:label ?ien FILTER(lang(?ien) = "en") } }`;
  for (const [field, prop] of [['connects', 'P2789'], ['partOf', 'P361']]) {
    const rows = await sparql(lq(prop));
    console.log(`ligaments ${field} (${prop}): ${rows.length} statements`);
    for (const b of rows) { const it = get(qid(b.item)); if (val(b.ila) && !it.la) it.la = val(b.ila); if (val(b.ien) && !it.en) it.en = val(b.ien); it[field].push(qid(b.t)); }
  }
  // TA98 Latin terms of those ligament items, asked 100 items at a time
  for (const chunk of chunks([...items.keys()], 100)) {
    for (const b of await sparql(`SELECT ?item ?ta WHERE { VALUES ?item { ${chunk.map((x) => 'wd:' + x).join(' ')} } ?item wdt:P3982 ?ta }`)) { const it = items.get(qid(b.item)); if (it) it.ta.push(val(b.ta)); }
  }
  console.log('ligament items with connects/part-of statements: ' + items.size);

  // 2. match our ligaments to those items (on every name we have)
  const ligIndex = new Map();
  for (const [q, it] of items) for (const n of [it.la, it.en, ...it.ta]) { const k = anatKey(n); if (!k) continue; if (!ligIndex.has(k)) ligIndex.set(k, new Set()); ligIndex.get(k).add(q); }
  const ligQ = new Map(), missLig = new Set(); let ambLig = 0;
  for (const l of ligaments) {
    const hit = new Set(namesOf(l).flatMap((n) => [...(ligIndex.get(anatKey(n)) ?? [])]));
    if (hit.size === 1) ligQ.set(l.id, [...hit][0]); else if (hit.size > 1) ambLig++; else missLig.add(l.latin);
  }

  // 3. every item that is a target (ligament connection, muscle origin/insertion, joint) is described, and followed upwards through "part of"
  const labels = new Map(); // Q -> { la, en, ta[] }
  const partOf = new Map(); // Q -> [Q]
  const need = new Set();
  for (const it of items.values()) { for (const t of it.connects) need.add(t); for (const p of it.partOf) need.add(p); }
  if (mpack) for (const e of Object.values(mpack.entries)) for (const f of ['origin', 'insertion']) for (const r of e[f] ?? []) need.add(r.q);
  let frontier = [...need];
  for (let level = 0; level < 3 && frontier.length; level++) {
    const next = new Set();
    for (const chunk of chunks(frontier.filter((q) => !labels.has(q)), 100)) {
      const values = chunk.map((q) => 'wd:' + q).join(' ');
      for (const q of chunk) labels.set(q, { la: '', en: '', ta: [] });
      for (const b of await sparql(`SELECT ?x ?la ?en WHERE { VALUES ?x { ${values} } OPTIONAL { ?x rdfs:label ?la FILTER(lang(?la) = "la") } OPTIONAL { ?x rdfs:label ?en FILTER(lang(?en) = "en") } }`)) { const l = labels.get(qid(b.x)); if (l) { if (val(b.la)) l.la = val(b.la); if (val(b.en)) l.en = val(b.en); } }
      for (const b of await sparql(`SELECT ?x ?ta WHERE { VALUES ?x { ${values} } ?x wdt:P3982 ?ta }`)) labels.get(qid(b.x))?.ta.push(val(b.ta));
      for (const b of await sparql(`SELECT ?x ?p WHERE { VALUES ?x { ${values} } ?x wdt:P361 ?p }`)) { const x = qid(b.x), p = qid(b.p); if (!partOf.has(x)) partOf.set(x, []); partOf.get(x).push(p); next.add(p); }
    }
    frontier = [...next].filter((q) => !labels.has(q));
    console.log(`described level ${level + 1}: ${labels.size} items so far`);
  }

  // 4. which described items are our bones / our joints
  const index = (list) => { const m = new Map(); for (const s of list) for (const n of namesOf(s)) { const k = anatKey(n); if (!k) continue; if (!m.has(k)) m.set(k, new Set()); m.get(k).add(s.id); } return m; };
  const boneIdx = index(bones), jointIdx = index(joints);
  const boneByQ = new Map(), jointByQ = new Map();
  let fallbackUsed = 0;
  const fallback = (q) => { const l = labels.get(q); const r = l ? bonePartFallback(l.en || l.la, boneIdx) : []; if (r.length) fallbackUsed++; return r; };
  for (const [q, l] of labels) {
    for (const n of [l.la, l.en, ...l.ta]) {
      const k = anatKey(n); if (!k) continue;
      for (const id of boneIdx.get(k) ?? []) { if (!boneByQ.has(q)) boneByQ.set(q, []); if (!boneByQ.get(q).includes(id)) boneByQ.get(q).push(id); }
      for (const id of jointIdx.get(k) ?? []) { if (!jointByQ.has(q)) jointByQ.set(q, []); if (!jointByQ.get(q).includes(id)) jointByQ.get(q).push(id); }
    }
  }
  // a Wikidata item that fits more than 6 of our structures is a general term ("pelvis", "hand"), not one bone or joint
  let genericSkipped = 0;
  for (const m of [boneByQ, jointByQ]) for (const [q, ids] of [...m]) if (ids.length > 6) { m.delete(q); genericSkipped++; }

  // 5. the links
  const ligBones = new Map(), ligJoints = new Map(), muscleBones = new Map(), muscleJoints = new Map();
  const add = (map, a, b, role) => { if (!map.has(a)) map.set(a, new Map()); const m = map.get(a); if (!m.has(b)) m.set(b, new Set()); if (role) m.get(b).add(role); };
  const unresolved = new Map();
  for (const [lid, lq2] of ligQ) {
    const it = items.get(lq2);
    for (const t of it.connects) {
      const ids = resolveBone(t, partOf, boneByQ, 3, fallback);
      if (!ids.length) { const l = labels.get(t); const name = (l && (l.en || l.la)) || t; unresolved.set(name, (unresolved.get(name) ?? 0) + 1); }
      for (const [a, b] of pairUp([lid], ids, side)) add(ligBones, a, b);
    }
    for (const p of it.partOf) for (const [a, b] of pairUp([lid], jointByQ.get(p) ?? [], side)) add(ligJoints, a, b);
  }
  const actionTexts = new Set();
  if (mpack) for (const [mid, e] of Object.entries(mpack.entries)) {
    for (const role of ['origin', 'insertion']) for (const r of e[role] ?? []) {
      const ids = resolveBone(r.q, partOf, boneByQ, 3, fallback);
      if (!ids.length) { const name = r.en || r.la || r.q; unresolved.set(name, (unresolved.get(name) ?? 0) + 1); }
      for (const [a, b] of pairUp([mid], ids, side)) add(muscleBones, a, b, role);
    }
    for (const r of e.action ?? []) {
      const text = r.en || r.la;
      if (/joint|articul/i.test(text)) actionTexts.add(text);
      for (const j of joints) if (namesOf(j).some((n) => actionMatchesJoint(text, n)) && sameSide(side.get(mid), side.get(j.id))) add(muscleJoints, mid, j.id);
    }
  }

  // 6. both directions, as plain sorted lists
  const toLists = (map) => Object.fromEntries([...map].map(([a, m]) => [a, [...m.keys()].sort()]));
  const invert = (lists) => { const out = {}; for (const [a, list] of Object.entries(lists)) for (const b of list) (out[b] ??= []).push(a); for (const k of Object.keys(out)) out[k].sort(); return out; };
  const muscleBonesObj = Object.fromEntries([...muscleBones].map(([m, mm]) => [m, [...mm].map(([b, roles]) => ({ id: b, role: roleOf(roles) })).sort((x, y) => (x.id < y.id ? -1 : 1))]));
  const boneMusclesObj = {};
  for (const [m, list] of Object.entries(muscleBonesObj)) for (const { id, role } of list) (boneMusclesObj[id] ??= []).push({ id: m, role });
  for (const k of Object.keys(boneMusclesObj)) boneMusclesObj[k].sort((x, y) => (x.id < y.id ? -1 : 1));
  const ligamentBones = toLists(ligBones), ligamentJoints = toLists(ligJoints), muscleJointsL = toLists(muscleJoints);
  const doc = {
    schema: 1, retrieved: new Date().toISOString().slice(0, 10), ...META,
    note: 'Matched by name only; verified:false means nobody has checked it. Joint-bone links come from the model itself (data/joint-bones.json), not from here.',
    ligamentBones, boneLigaments: invert(ligamentBones), ligamentJoints, jointLigaments: invert(ligamentJoints),
    muscleBones: muscleBonesObj, boneMuscles: boneMusclesObj, muscleJoints: muscleJointsL, jointMuscles: invert(muscleJointsL),
  };
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, 'skeleton.json'), JSON.stringify(doc));

  const n = (o) => Object.keys(o).length;
  const sum = (o) => Object.values(o).reduce((s, a) => s + a.length, 0);
  const keyCounts = (list) => { const m = new Map(); for (const x of list) for (const k of x.keys) m.set(k, (m.get(k) ?? 0) + 1); return [...m].map(([k, c]) => `${k} ${c}`).join(', ') || 'none'; };
  const sample = (list) => list.slice(0, 4).map((x) => '- ' + x.names.slice(0, 4).join(' | '));
  const withMuscle = new Set(Object.keys(doc.jointMuscles));
  const report = [
    '# Wikidata import: skeleton', '', `Retrieved: ${doc.retrieved}. Source: Wikidata, CC0 1.0. Properties: P2789 connects with, P361 part of, P3490 origin, P3491 insertion, P3310 muscle action, P3982 TA98 Latin term.`, '',
    `- Our bones: ${bones.length}, ligaments: ${ligaments.length}, joints: ${joints.length} (left and right count separately)`,
    `- Ligaments matched to a Wikidata ligament item: ${ligQ.size} of ${ligaments.length} (name fits several items, not used: ${ambLig}; no match, each name once: ${missLig.size})`,
    `- Bones that Wikidata items resolve to: ${new Set([...boneByQ.values()].flat()).size} of ${bones.length}; bone parts resolved from their name ("... of talus"): ${fallbackUsed}; general terms skipped (fit more than 6 of our structures): ${genericSkipped}`,
    `- Ligament-bone links: ${sum(ligamentBones)} (ligaments with a bone: ${n(ligamentBones)}; bones with a ligament: ${n(doc.boneLigaments)})`,
    `- Ligament-joint links: ${sum(ligamentJoints)} (ligaments with a joint: ${n(ligamentJoints)}; joints with a ligament: ${n(doc.jointLigaments)})`,
    `- Muscle-bone links: ${Object.values(muscleBonesObj).reduce((s, a) => s + a.length, 0)} (muscles with a bone: ${n(muscleBonesObj)}; bones with a muscle: ${n(boneMusclesObj)})`,
    `- Muscle-joint links, from the muscle action: ${sum(muscleJointsL)} (muscles with a joint: ${n(muscleJointsL)}; joints with a muscle: ${n(doc.jointMuscles)})`, '',
    '## Name fields in our data (field and how many records have it)', `- bones: ${keyCounts(bones)}`, `- ligaments: ${keyCounts(ligaments)}`, `- joints: ${keyCounts(joints)}`, '',
    '### Sample names (Latin first, then the other fields)', ...sample(bones), ...sample(joints), ...sample(ligaments), '',
    `## Muscle actions that mention a joint (${actionTexts.size} different, first 25)`, ...[...actionTexts].slice(0, 25).map((x) => '- ' + x), '',
    '## Joints without a muscle (first 40, each name once)', ...[...new Set(joints.filter((j) => !withMuscle.has(j.id)).map((j) => j.names.slice(0, 3).join(' | ')))].slice(0, 40).map((x) => '- ' + x), '',
    '## Targets that did not resolve to one of our bones (name: how often, top 60)', ...[...unresolved].sort((a, b) => b[1] - a[1]).slice(0, 60).map(([k, c]) => `- ${k}: ${c}`), '',
    '## Ligaments without a match (first 80)', ...[...missLig].slice(0, 80).map((x) => '- ' + x), '',
  ].join('\n');
  fs.writeFileSync(path.join(OUT, 'report-skeleton.md'), report);
  console.log(report);
}

if (process.argv[1] && path.basename(process.argv[1]) === 'wikidata-skeleton.mjs') main().catch((e) => { console.error(e); process.exit(1); });
