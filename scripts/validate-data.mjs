// Data validation: npm run validate-data
// Checks every layer JSON file for schema problems, missing translations, duplicate names, unknown regions,
// the skeleton counts (206 bones, 7/12/5 vertebrae ...) and, when a model exists, unmapped mesh nodes.
import fs from 'node:fs';
import path from 'node:path';

const errors = [];
const warnings = [];
const info = [];
const err = (m) => errors.push(m);
const warn = (m) => warnings.push(m);

const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const layersDef = readJson('data/layers.json').layers;
const regions = new Set(readJson('data/regions.json').regions.map((r) => r.id));

const SIDES = new Set(['dexter', 'sinister', 'midline']);
const DIFFS = new Set(['beginner', 'intermediate', 'expert']);
const REQUIRED = ['id', 'meshName', 'latin', 'dutch', 'dutchSynonyms', 'layer', 'region', 'category', 'side',
  'articulations', 'description', 'difficulty'];

// Reads the node and mesh names from a GLB file (JSON chunk only, so it is fast even for huge models).
function glbNodeNames(file, group = null, nodesOnly = false) {
  const fd = fs.openSync(file, 'r');
  try {
    const head = Buffer.alloc(20);
    fs.readSync(fd, head, 0, 20, 0);
    if (head.toString('ascii', 0, 4) !== 'glTF') throw new Error('not a GLB file');
    const jsonLen = head.readUInt32LE(12);
    const jsonBuf = Buffer.alloc(jsonLen);
    fs.readSync(fd, jsonBuf, 0, jsonLen, 20);
    const gltf = JSON.parse(jsonBuf.toString('utf8'));
    const names = new Set();
    if (group) { // one shared model: only the meshes below the group node of this layer
      const nodes = gltf.nodes ?? [];
      const walk = (i) => { const n = nodes[i]; if (n.name && n.mesh !== undefined) names.add(n.name); (n.children ?? []).forEach(walk); };
      nodes.forEach((n, i) => { if (n.name === group && (n.children?.length ?? 0) > 0) walk(i); });
      return names;
    }
    for (const n of gltf.nodes ?? []) if (n.name && n.mesh !== undefined) names.add(n.name);
    if (!nodesOnly) for (const m of gltf.meshes ?? []) if (m.name) names.add(m.name);
    return names;
  } finally {
    fs.closeSync(fd);
  }
}

// Layers that share one model file (joints and ligaments): a mesh is "known" if any of them names it.
const sharedKnown = new Map();
const allIds = new Set();
for (const d of layersDef) {
  const f = path.join('data', d.dataFile);
  if (!fs.existsSync(f)) continue;
  try { for (const st of readJson(f).structures ?? []) allIds.add(st.id); } catch { /* reported in the main loop */ }
}
for (const d of layersDef) {
  const f = path.join('data', d.dataFile);
  if (!fs.existsSync(f)) continue;
  try {
    const j = readJson(f);
    if (!j.meshNaming) continue;
    const k = `${d.modelFolder}/${d.modelFile}`, set = sharedKnown.get(k) ?? new Set();
    for (const st of j.structures ?? []) set.add(st.meshName);
    sharedKnown.set(k, set);
  } catch { /* reported in the main loop */ }
}

for (const def of layersDef) {
  const file = path.join('data', def.dataFile);
  if (!fs.existsSync(file)) { err(`[${def.id}] data file missing: ${file}`); continue; }
  let doc;
  try { doc = readJson(file); } catch (e) { err(`[${def.id}] invalid JSON: ${e.message}`); continue; }
  const list = doc.structures;
  if (!Array.isArray(list)) { err(`[${def.id}] "structures" must be an array`); continue; }
  if (doc.layer !== def.id) err(`[${def.id}] file declares layer "${doc.layer}"`);

  const seenId = new Map(), seenMesh = new Map(), seenLatin = new Map(), seenDutch = new Map();
  for (const s of list) {
    const tag = `[${def.id}] ${s.id ?? '(no id)'}`;
    for (const k of REQUIRED) if (s[k] === undefined) err(`${tag}: missing field "${k}"`);
    if (!s.latin || !String(s.latin).trim()) err(`${tag}: missing Latin name`);
    if (!s.dutch || !String(s.dutch).trim()) err(`${tag}: missing Dutch translation`);
    if (!SIDES.has(s.side)) err(`${tag}: invalid side "${s.side}"`);
    if (s.bodyPart !== undefined && !['caput', 'collum', 'thorax', 'abdomen', 'pelvis', 'membrum-superius', 'membrum-inferius'].includes(s.bodyPart)) err(`${tag}: invalid bodyPart "${s.bodyPart}"`);
    if (s.members !== undefined) {
      if (!Array.isArray(s.members) || s.members.length === 0) err(`${tag}: members must be a non-empty array`);
      else for (const m of s.members) if (!allIds.has(m)) err(`${tag}: member "${m}" is not a structure`);
    }
    if (!DIFFS.has(s.difficulty)) err(`${tag}: invalid difficulty "${s.difficulty}"`);
    if (s.layer !== def.id) err(`${tag}: layer "${s.layer}" differs from file layer`);
    if (!regions.has(s.region)) err(`${tag}: unknown region "${s.region}"`);
    if (!Array.isArray(s.dutchSynonyms)) err(`${tag}: dutchSynonyms must be an array`);
    if (!s.description || !s.description.nl || !s.description.en) err(`${tag}: description needs nl and en`);
    if (s.depthLevel !== undefined && (!Number.isInteger(s.depthLevel) || s.depthLevel < 1)) err(`${tag}: depthLevel must be an integer >= 1`);
    if (def.id === 'muscles' && !doc.meshNaming && (!s.attachments || !s.attachments.origin || !s.attachments.insertion)) err(`${tag}: muscles need attachments.origin and attachments.insertion`);
    if ((def.id === 'nerves' || def.id === 'vessels') && !doc.meshNaming && !s.course) err(`${tag}: ${def.id} need a "course"`);
    if (s.latin && /\p{Lu}/u.test(s.dutch?.[0] ?? '') === false && s.dutch) warn(`${tag}: Dutch name does not start with a capital`);

    const dup = (map, key, what) => { if (map.has(key)) err(`${tag}: duplicate ${what} "${key}" (also ${map.get(key)})`); else map.set(key, s.id); };
    dup(seenId, s.id, 'id');
    dup(seenMesh, s.meshName, 'meshName');
    if (doc.meshNaming) { for (const [map, key, what] of [[seenLatin, `${s.latin}|${s.side}`, 'Latin name+side']]) if (map.has(key)) warn(`${tag}: duplicate ${what} "${key}" (also ${map.get(key)})`); else map.set(key, s.id); }
    else { dup(seenLatin, `${s.latin}|${s.side}`, 'Latin name+side'); dup(seenDutch, `${s.dutch}|${s.side}`, 'Dutch name+side'); }
    const sideSuffix = s.side === 'midline' ? '' : '.' + s.side;
    if (!doc.meshNaming && s.side !== 'midline' && !String(s.meshName).endsWith(sideSuffix)) err(`${tag}: meshName must end with "${sideSuffix}" (left/right check)`);
    if (!doc.meshNaming && s.side === 'midline' && /\.(dexter|sinister)$/.test(s.meshName)) err(`${tag}: midline structure has a sided meshName`);
    if (doc.verification === 'UNVERIFIED' || s.verification === 'UNVERIFIED') { /* tracked in UNVERIFIED.md */ }
  }
  info.push(`[${def.id}] ${list.length} structures${list.length === 0 ? ` (layer status: ${def.availability})` : ''}`);

  // Left/right pairs: every dexter structure must have a sinister partner and vice versa.
  const keyOf = (s) => `${s.latin}`;
  const dex = new Set(list.filter((s) => s.side === 'dexter').map(keyOf));
  const sin = new Set(list.filter((s) => s.side === 'sinister').map(keyOf));
  const pairIssue = doc.meshNaming ? warn : err;
  for (const k of dex) if (!sin.has(k)) pairIssue(`[${def.id}] "${k}" exists dexter but not sinister`);
  for (const k of sin) if (!dex.has(k)) pairIssue(`[${def.id}] "${k}" exists sinister but not dexter`);

  // Skeleton counts
  if (def.id === 'skeleton' && (doc.meta?.expectedCounts ?? doc.expectedCounts)) {
    const c = doc.meta?.expectedCounts ?? doc.expectedCounts;
    const count = (f) => list.filter(f).length;
    const check = (name, got, want) => { if (got !== want) err(`[skeleton] ${name}: found ${got}, expected ${want}`); };
    check('total bones', list.length, c.total);
    check('cervical vertebrae', count((s) => s.region === 'columna-cervicalis'), c.vertebraeCervicales);
    check('thoracic vertebrae', count((s) => s.region === 'columna-thoracica'), c.vertebraeThoracicae);
    check('lumbar vertebrae', count((s) => s.region === 'columna-lumbalis'), c.vertebraeLumbales);
    check('ribs', count((s) => s.category.startsWith('Costae')), c.costae);
    check('cranium bones', count((s) => s.region === 'cranium'), c.cranium);
    check('auditory ossicles', count((s) => s.region === 'ossicula-auditus'), c.ossiculaAuditusTotal);
    check('carpals', count((s) => s.category === 'Ossa carpi'), c.carpiPerSide * 2);
    check('metacarpals', count((s) => s.category === 'Ossa metacarpalia'), c.metacarpiPerSide * 2);
    check('hand phalanges', count((s) => s.category === 'Ossa digitorum manus'), c.phalangesManusPerSide * 2);
    check('tarsals', count((s) => s.category === 'Ossa tarsi'), c.tarsiPerSide * 2);
    check('metatarsals', count((s) => s.category === 'Ossa metatarsalia'), c.metatarsiPerSide * 2);
    check('foot phalanges', count((s) => s.category === 'Ossa digitorum pedis'), c.phalangesPedisPerSide * 2);
    info.push('[skeleton] count checks done (206 bones, 7/12/5 vertebrae, 24 ribs, hand 27+27, foot 26+26)');
  }

  // Unmapped meshes: compare model node names with the data (only when the model files exist)
  const modelFiles = [def.modelFile, ...(def.extraModelFiles ?? [])];
  const existing = modelFiles.map((f) => path.join('models', def.modelFolder, f)).filter((f) => fs.existsSync(f));
  if (existing.length) {
    try {
      const sanitized = doc.meshNaming === 'sanitized';
      const clean = (n) => n.replace(/\s/g, '_').replace(/[\[\].:/]/g, '');
      const nodes = new Set();
      for (const f of existing) for (const n of glbNodeNames(f, null, sanitized)) if (!(sanitized && /\.(j|g|t)$/.test(n))) nodes.add(n);
      const mappingFile = path.join('models', def.modelFolder, 'mapping.json');
      const mapping = fs.existsSync(mappingFile) && !sanitized ? readJson(mappingFile) : {};
      const norm = (n) => (sanitized ? clean(n) : (mapping[n] ?? n));
      const known = new Set(list.map((s) => s.meshName));
      const knownAny = sanitized ? (sharedKnown.get(`${def.modelFolder}/${def.modelFile}`) ?? known) : known;
      const seenNodes = new Set([...nodes].map(norm));
      const unmapped = [...nodes].filter((n) => !knownAny.has(norm(n)));
      const virtualNames = new Set(list.filter((x) => x.members).map((x) => x.meshName));
      const unused = [...known].filter((m) => !seenNodes.has(m) && !virtualNames.has(m));
      if (unmapped.length) warn(`[${def.id}] ${unmapped.length} model mesh(es) are not mapped to data and stay visible but unlabelled and not selectable, e.g. ${unmapped.slice(0, 5).join(', ')}`);
      if (unused.length) warn(`[${def.id}] ${unused.length} data structure(s) have no mesh in the model, e.g. ${unused.slice(0, 5).join(', ')}`);
      info.push(`[${def.id}] model ${modelFiles.join(' + ')}: ${nodes.size} mesh nodes checked`);
    } catch (e) { err(`[${def.id}] cannot read model: ${e.message}`); }
  } else {
    info.push(`[${def.id}] no model file yet (${path.join('models', def.modelFolder, def.modelFile)}); mesh mapping not checked`);
  }
}

// Landmarks: unique ids, required fields, and every landmark must belong to an existing structure.
{
  const allLatin = new Set();
  for (const def of layersDef) {
    const f = path.join('data', def.dataFile);
    if (fs.existsSync(f)) for (const s of readJson(f).structures ?? []) allLatin.add(s.latin);
  }
  const lmFile = 'data/landmarks.json';
  if (!fs.existsSync(lmFile)) err('data/landmarks.json is missing');
  else {
    const lms = readJson(lmFile).landmarks ?? [];
    const seen = new Set();
    for (const l of lms) {
      const tag = `[landmarks] ${l.id ?? '(no id)'}`;
      for (const k of ['id', 'latin', 'dutch', 'structureLatin', 'difficulty']) if (!l[k]) err(`${tag}: missing field "${k}"`);
      if (!DIFFS.has(l.difficulty)) err(`${tag}: invalid difficulty "${l.difficulty}"`);
      if (seen.has(l.id)) err(`${tag}: duplicate id`);
      seen.add(l.id);
      if (!/^[a-z0-9-]+$/.test(l.id ?? '')) err(`${tag}: id must be lowercase letters, digits and hyphens`);
      if (!allLatin.has(l.structureLatin)) err(`${tag}: structureLatin "${l.structureLatin}" does not match any structure`);
    }
    info.push(`[landmarks] ${lms.length} landmarks checked`);
  }
}

for (const m of info) console.log('INFO  ' + m);
for (const m of warnings) console.warn('WARN  ' + m);
for (const m of errors) console.error('ERROR ' + m);
console.log(`\nValidation finished: ${errors.length} error(s), ${warnings.length} warning(s).`);
process.exit(errors.length ? 1 : 0);
