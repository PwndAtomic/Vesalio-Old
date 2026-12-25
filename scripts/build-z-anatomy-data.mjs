// Build time: generates data/<layer>.json, data/regions.json, data/landmarks.json and data/landmark-anchors.default.json
// from the files exported from the Z-Anatomy Blender file (models/z-anatomy/). Usage: node scripts/build-z-anatomy-data.mjs [folder]
import fs from 'node:fs';
import path from 'node:path';
import { readGlb } from './lib/glb.mjs';
import { BODY_PART_IDS, bodyPlanes, buildJoints, buildLandmarks, buildLayer, classifyBodyPart, invert, isLigament, jointGroupName, latinFor, nearestVertex, nodeWorldMatrices, parseTranslations, pickRegion, slug, stripSide, worldBoxOfNode } from './lib/zanatomy.mjs';

const dir = process.argv[2] ?? path.join('models', 'z-anatomy');
const FILES = { skeleton: ['skeleton.glb'], joints: ['joints.glb'], muscles: ['muscles.glb'], vessels: ['vessels.glb'], nerves: ['nerves.glb'], organs: ['organs.glb', 'lymphoid.glb'], insertions: ['insertions.glb'], bodyregions: ['regions.glb'], reference: ['reference.glb'] };
const OPTIONAL = new Set(['insertions.glb', 'regions.glb', 'reference.glb']); // made by export_extra.py; without it the Muscle attachments layer stays empty
const LAYERS = ['skeleton', 'joints', 'ligaments', 'muscles', 'vessels', 'nerves', 'organs', 'insertions', 'bodyregions', 'reference'];
const LAYER_TITLE = { skeleton: 'Skeletal system', joints: 'Joints', ligaments: 'Ligaments', muscles: 'Muscular system', vessels: 'Cardiovascular system', nerves: 'Nervous system & Sense organs', organs: 'Visceral systems', insertions: 'Muscular insertions', bodyregions: 'Regions of human body', reference: 'Reference lines, reference planes, movements' };
const need = ['structures.json', 'translations.csv', 'definitions.json', 'landmarks.json', ...Object.values(FILES).flat().filter((f) => !OPTIONAL.has(f))];
const missing = need.filter((f) => !fs.existsSync(path.join(dir, f)));
if (missing.length) { console.error(`build-z-anatomy-data: missing in ${dir}: ${missing.join(', ')}`); process.exit(1); }

const latin = parseTranslations(fs.readFileSync(path.join(dir, 'translations.csv'), 'utf8'));
const defs = JSON.parse(fs.readFileSync(path.join(dir, 'definitions.json'), 'utf8'));
const structList = JSON.parse(fs.readFileSync(path.join(dir, 'structures.json'), 'utf8'));
const landmarks = JSON.parse(fs.readFileSync(path.join(dir, 'landmarks.json'), 'utf8'));
const structInfo = new Map(structList.map((s) => [s.name, s]));

const layerOfInfo = (s) => { const l = s.layer === 'lymphoid' ? 'organs' : s.layer; return l === 'joints' && isLigament(s.name) ? 'ligaments' : l; };
const counts = new Map();
for (const s of structList) for (const g of s.groups ?? []) { const k = `${layerOfInfo(s)}|${g}`; counts.set(k, (counts.get(k) ?? 0) + 1); }

const regions = new Map();
const regionOf = (layer) => (groups) => {
  const chain = groups.length ? groups : [LAYER_TITLE[layer]];
  const pick = pickRegion(chain, counts, layer, 6);
  const id = slug(pick.name);
  const lat = latinFor(pick.name, latin).latin;
  if (!regions.has(id)) regions.set(id, { id, latin: lat, dutch: lat, english: pick.name, division: latinFor(pick.system, latin).latin });
  return { id, categoryLatin: lat };
};

const report = [`# Z-Anatomy data (${new Date().toISOString().slice(0, 10)})`, ''];
const nodesByLayer = Object.fromEntries(LAYERS.map((l) => [l, []]));
const nodeRef = new Map();
for (const [fileLayer, files] of Object.entries(FILES)) {
  for (const f of files) {
    if (!fs.existsSync(path.join(dir, f))) { report.push(`NOTE: ${f} is missing; the layer ${fileLayer} stays empty.`, ''); continue; }
    const glb = readGlb(path.join(dir, f));
    glb.world = nodeWorldMatrices(glb.json);
    (glb.json.nodes ?? []).forEach((n, i) => {
      if (n.mesh === undefined || !n.name || /\.(j|g|t)$/.test(n.name)) return;
      const p = glb.world.parent.get(i);
      const layer = fileLayer === 'joints' && isLigament(n.name) ? 'ligaments' : fileLayer;
      nodesByLayer[layer].push({ name: n.name, parent: p !== undefined && glb.json.nodes[p].mesh !== undefined ? glb.json.nodes[p].name : null });
      nodeRef.set(`${layer}|${n.name}`, { glb, index: i });
    });
  }
}

const all = [];
const layerEntries = {};
for (const layer of LAYERS) {
  const uniq = [...new Map(nodesByLayer[layer].map((n) => [n.name, n])).values()];
  const info = new Map(uniq.map((n) => [n.name, structInfo.get(n.name)]));
  const entries = buildLayer({ layer, nodes: uniq, structInfo: info, latin, defs, regionOf: regionOf(layer) });
  all.push(...entries);
  layerEntries[layer] = entries;
  const noLatin = entries.filter((e) => e.latinSource !== 'z-anatomy-translations');
  const noDef = entries.filter((e) => e.descriptionSource !== 'wikipedia');
  report.push(`## ${layer}: ${entries.length} structures, ${entries.length - noLatin.length} with a Latin name, ${entries.length - noDef.length} with a definition`, `No Latin name found (English name shown): ${noLatin.map((e) => e.sourceName).join('; ') || 'none'}`, '');
}

// body parts: head, neck, thorax, abdomen, pelvis, upper limb, lower limb (planes taken from the bones, then names and groups)
{
  const boxes = new Map(), centers = new Map();
  for (const e of all) {
    const ref = nodeRef.get(`${e.layer}|${e.sourceName}`);
    const box = ref ? worldBoxOfNode(ref.glb.json, ref.index, ref.glb.world.world(ref.index)) : null;
    if (!box) continue;
    centers.set(e.id, { x: (box.minX + box.maxX) / 2, y: (box.minY + box.maxY) / 2 });
    if (e.layer === 'skeleton') {
      const n = stripSide(e.sourceName), o = boxes.get(n);
      boxes.set(n, o ? { minX: Math.min(o.minX, box.minX), maxX: Math.max(o.maxX, box.maxX), minY: Math.min(o.minY, box.minY), maxY: Math.max(o.maxY, box.maxY) } : { minX: box.minX, maxX: box.maxX, minY: box.minY, maxY: box.maxY });
    }
  }
  const planes = bodyPlanes(boxes);
  const ovFile = path.join('data', 'body-part-overrides.json');
  const overrides = fs.existsSync(ovFile) ? JSON.parse(fs.readFileSync(ovFile, 'utf8')).map(([re, part]) => [new RegExp(re, 'i'), part]) : [];
  const counts = Object.fromEntries(BODY_PART_IDS.map((p) => [p, 0]));
  let none = 0;
  for (const e of all) {
    const part = classifyBodyPart({ name: e.sourceName, chain: structInfo.get(e.sourceName)?.groups ?? [], center: centers.get(e.id) ?? null, planes, overrides });
    if (part) { e.bodyPart = part; counts[part]++; } else none++;
  }
  report.push(`## body parts: ${planes ? 'planes ' + JSON.stringify(Object.fromEntries(Object.entries(planes).map(([k, v]) => [k, Math.round(v * 1000) / 1000]))) : 'planes NOT found (bones missing): names and groups only'}`, `Counts: ${JSON.stringify(counts)}; without part: ${none}`, '');
}

// joints: virtual structures made of the parts that form them (needs joints-tree.json from export_extra.py)
const treeFile = path.join(dir, 'joints-tree.json');
const curated = JSON.parse(fs.readFileSync(path.join('data', 'joint-bones.json'), 'utf8'));
const entriesBySource0 = new Map(all.map((e) => [e.sourceName, e]));
if (fs.existsSync(treeFile)) {
  const tree = JSON.parse(fs.readFileSync(treeFile, 'utf8'));
  const jointsDivision = latinFor('Joints', latin).latin;
  const regionFor = (c) => {
    const g = jointGroupName(c), id = 'art-' + slug(g), lat = latinFor(g, latin).latin;
    if (!regions.has(id)) regions.set(id, { id, latin: lat, dutch: lat, english: g, division: jointsDivision });
    return { id, categoryLatin: lat };
  };
  const bones = all.filter((e) => e.layer === 'skeleton');
  const res = buildJoints({ tree, entriesBySource: entriesBySource0, bones, curated, latin, defs, regionFor });
  const byId = new Map(all.map((e) => [e.id, e]));
  for (const j of res.joints) {
    const tally = {};
    for (const m of j.members) { const p = byId.get(m)?.bodyPart; if (p) tally[p] = (tally[p] ?? 0) + 1; }
    const best = Object.entries(tally).sort((a, b2) => b2[1] - a[1])[0];
    if (best) j.bodyPart = best[0];
  }
  layerEntries.joints.push(...res.joints);
  layerEntries.joints.sort((a, b2) => (a.id < b2.id ? -1 : 1));
  report.push(`## joints (virtual): ${res.joints.length} entries made of existing parts; ${res.skipped.length} joint collections skipped`, ...res.skipped.map((s) => `- ${s}`), '');
} else {
  report.push('## joints (virtual): joints-tree.json is missing in the export folder, so no joint entries were made. Run export_extra.py (see README).', '');
}
for (const layer of LAYERS) {
  const entries = layerEntries[layer];
  fs.writeFileSync(path.join('data', `${layer}.json`), JSON.stringify({
    layer, schemaVersion: 1, verification: 'UNVERIFIED', meshNaming: 'sanitized',
    note: 'Generated by scripts/build-z-anatomy-data.mjs from the Z-Anatomy export. Latin names: Z-Anatomy translations table (TA2 based), not checked here. Definitions: Wikipedia (CC BY-SA 3.0). No Dutch names: the Dutch field repeats the Latin name until you type one in the app.',
    structures: entries,
  }, null, 1) + '\n');
}

const regionDoc = { version: 1, verification: 'UNVERIFIED', regions: [...regions.values()].sort((a, b) => (a.division + a.latin < b.division + b.latin ? -1 : 1)) };
fs.writeFileSync(path.join('data', 'regions.json'), JSON.stringify(regionDoc, null, 1) + '\n');
report.push(`## regions: ${regions.size} (small groups are merged into their parent group), divisions: ${new Set(regionDoc.regions.map((r) => r.division)).size}`, '');

// landmarks
const entriesBySource = new Map(all.filter((e) => e.layer !== 'ligaments' || true).map((e) => [e.sourceName, e]));
const refOf = (entry) => nodeRef.get(`${entry.layer}|${entry.sourceName}`);
const lm = buildLandmarks({
  landmarks, entriesBySource, latin,
  worldInverse: (_n, entry) => { const r = refOf(entry); return r ? invert(r.glb.world.world(r.index)) : null; },
  snap: (entry, local) => { const r = refOf(entry); return r ? nearestVertex(r.glb.json, r.glb.bin, r.index, local) : null; },
});
fs.writeFileSync(path.join('data', 'landmarks.json'), JSON.stringify({ schemaVersion: 1, verification: 'UNVERIFIED', note: 'Generated from the label objects of the Z-Anatomy file. The marker sits on the vertex of the structure that is nearest to the label pin; it can be moved in the app (Shift+click in landmark edit mode).', landmarks: lm.defs }, null, 1) + '\n');
fs.writeFileSync(path.join('data', 'landmark-anchors.default.json'), JSON.stringify(lm.anchors));
report.push(`## landmarks: ${lm.defs.length} definitions, ${Object.keys(lm.anchors).length} anchors; ${JSON.stringify(lm.skipped)} (far = nearest vertex more than 3 cm from the pin)`, '');

// parts the Z-Anatomy project (or a project built on it) reports as non-commercial: listed, not removed
const NC = /^(kidney|cochlea|vestibule|semicircular|membranous labyrinth|bony labyrinth|utricle|saccule|cochlear duct|endolymphatic|perilymphatic)/i;
const nc = all.filter((e) => NC.test(stripSide(e.sourceName)));
report.push(`## Possibly non-commercial parts (${nc.length}): reported by a third party as CC BY-NC (kidney) and CC BY-NC-SA (inner ear); not verified here. Keep this in mind before sharing the installer.`, nc.map((e) => `- ${e.sourceName} (${e.layer})`).join('\n'));
fs.writeFileSync(path.join(dir, 'data-report.md'), report.join('\n') + '\n');
console.log(`build-z-anatomy-data: ${all.length} structures, ${regions.size} regions, ${lm.defs.length} landmark definitions (${Object.keys(lm.anchors).length} anchors). Report: ${path.join(dir, 'data-report.md')}`);
