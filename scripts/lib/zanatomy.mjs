// Turns the files exported from the Z-Anatomy Blender file into this app's data. Pure functions (no file access): unit tested.
// Z-Anatomy: https://www.z-anatomy.com/ (CC BY-SA 4.0). Latin names: its "Translations" text block (TA2 based). Definitions: Wikipedia (CC BY-SA 3.0).

/** Exactly what three.js does to node names when it loads a glTF (spaces become _, the characters [ ] . : / are removed). */
export const sanitizeNodeName = (n) => String(n).replace(/\s/g, '_').replace(/[\[\]\.:\/]/g, '');
export const stripSide = (n) => String(n).replace(/\.(l|r)$/, '');
export const slug = (s) => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'x';

/** translations.csv: "English;Latin;Francais;Espanol;Portugues" -> Map(English -> Latin). */
export function parseTranslations(csv) {
  const map = new Map();
  for (const line of String(csv).split(/\r?\n/).slice(1)) {
    const p = line.split(';');
    const en = (p[0] ?? '').trim(), la = (p[1] ?? '').trim();
    if (en && la && !map.has(en)) map.set(en, la);
  }
  return map;
}

/** Latin name for an English structure name; tries small spelling variants. found=false means the English name is used instead. */
export function latinFor(english, latin) {
  const base = stripSide(english).trim();
  const tries = [base, base.replace(/\*+/g, '').trim(), base.replace(/\s+/g, ' '), base.replace(/\s*\([^)]*\)\s*$/, '').trim(), base.replace(/['’]+$/, '')];
  if (!base.startsWith('(')) tries.push(base.replace(/^\(|\)$/g, ''));
  for (const t of tries) if (t && latin.has(t)) return { latin: latin.get(t), found: true };
  return { latin: base.replace(/\*+/g, '').trim(), found: false };
}

/** One definition per text block: first paragraph(s) of the Wikipedia text, at most about 600 characters, cut at a sentence end. */
export function cleanDefinition(raw) {
  let lines = String(raw).replace(/\r/g, '').split('\n').map((s) => s.trim()).filter(Boolean);
  if (lines.length && lines[0] === lines[0].toUpperCase() && lines[0].length < 90) lines.shift();
  const out = [];
  for (const l of lines) { if (/^=+.*=+$/.test(l)) break; out.push(l); }
  let s = out.join(' ').replace(/\s+/g, ' ').trim();
  if (s.length > 600) {
    const cut = s.slice(0, 600), end = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('.)'));
    s = end > 200 ? cut.slice(0, end + 1) : cut.replace(/\s+\S*$/, '') + '...';
  }
  return s;
}

/**
 * Sides from the names of one layer: ".l" = sinister, ".r" = dexter. A name without suffix next to only one suffixed partner
 * is taken as the other side (Z-Anatomy forgot a suffix in a few places). Names with no partner at all stay midline.
 */
export function resolveSides(names) {
  const groups = new Map();
  for (const n of names) {
    const m = String(n).match(/^(.*)\.(l|r)$/);
    const base = m ? m[1] : n, k = m ? m[2] : 'bare';
    if (!groups.has(base)) groups.set(base, {});
    groups.get(base)[k] = n;
  }
  const out = new Map();
  for (const [base, v] of groups) {
    if (v.l && v.r) { out.set(v.l, 'sinister'); out.set(v.r, 'dexter'); if (v.bare) out.set(v.bare, 'midline'); }
    else if (v.r && v.bare) { out.set(v.bare, 'sinister'); out.set(v.r, 'dexter'); }
    else if (v.l && v.bare) { out.set(v.bare, 'dexter'); out.set(v.l, 'sinister'); }
    else { for (const n of Object.values(v)) out.set(n, 'midline'); }
  }
  return out;
}

const MAJOR_BONE = /^(femur|tibia|fibula|humerus|radius|ulna|clavicle|scapula|sternum|body of sternum|mandible|frontal bone|parietal bone|occipital bone|temporal bone|sphenoid bone|sacrum|coccyx|hip bone|patella|atlas|axis|vertebra [CTL]\d+|(first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|eleventh|twelfth) rib|maxilla|zygomatic bone)/i;
const MAJOR_MUSCLE = /(biceps brachii|triceps brachii|deltoid|pectoralis major|latissimus|trapezius|rectus abdominis|gluteus maximus|rectus femoris|vastus|sartorius|gracilis|semitendinosus|semimembranosus|biceps femoris|gastrocnemius|soleus|tibialis anterior|sternocleidomastoid|masseter|temporalis|diaphragm|iliopsoas|psoas major|iliacus|brachialis|brachioradialis|serratus anterior|supraspinatus|infraspinatus|subscapularis|teres (major|minor)|rhomboid|external abdominal oblique|internal abdominal oblique|transversus abdominis|orbicularis)/i;
const MINOR_SOFT = /(bursa|fascia|sheath|retinaculum|septum|aponeurosis|tendon sheath|tarsus|trochlea)/i;
const MAJOR_OTHER = /^(heart|aorta|liver|stomach|pancreas|kidney|lung|spleen|trachea|thyroid|urinary bladder|duodenum|gallbladder|brain|cerebrum|cerebellum|spinal|sciatic|femoral|radial|median|ulnar|tibial|brachial plexus|vagus|optic|common carotid|vena cava|pulmonary|left (atrium|ventricle)|right (atrium|ventricle)|anterior cruciate|posterior cruciate|medial meniscus|lateral meniscus|intervertebral disc)/i;

/** Rough teaching level: beginner = the large, well-known structures, expert = small parts, branches and soft-tissue details. */
export function difficultyOf(layer, name, hasParent) {
  const n = stripSide(name);
  if (layer === 'skeleton') return MAJOR_BONE.test(n) ? 'beginner' : /phalanx|metacarpal|metatarsal|cuneiform|ossicle|malleus|incus|stapes|cartilage|sinus|cells of ethmoid|tooth|molar|incisor|canine|premolar|turbinate|concha|lacrimal|vomer|palatine/i.test(n) ? 'expert' : 'intermediate';
  if (layer === 'muscles') return MINOR_SOFT.test(n) ? 'expert' : MAJOR_MUSCLE.test(n) ? 'beginner' : 'intermediate';
  if (hasParent) return 'expert';
  return MAJOR_OTHER.test(n) ? 'beginner' : 'intermediate';
}

/** Builds the data entries of one layer from the node names found in its GLB files. */
export function buildLayer({ layer, nodes, structInfo, latin, defs, regionOf }) {
  const sides = resolveSides(nodes.map((n) => n.name));
  const usedIds = new Set();
  const out = [];
  for (const node of nodes) {
    const name = node.name, side = sides.get(name) ?? 'midline';
    const base = stripSide(name);
    const lat = latinFor(name, latin);
    const info = structInfo.get(name) ?? {};
    const region = regionOf(info.groups ?? []);
    let id = `${layer}.${slug(base)}${side === 'midline' ? '' : '.' + side}`;
    for (let i = 2; usedIds.has(id); i++) id = `${layer}.${slug(base)}-${i}${side === 'midline' ? '' : '.' + side}`;
    usedIds.add(id);
    const def = defs[base] ?? defs[name] ?? defs[base.replace(/^\(|\)$/g, '')];
    const text = def ? cleanDefinition(def.text) : '';
    const category = region.categoryLatin;
    const desc = text ? `${text} (Wikipedia, CC BY-SA 3.0)` : `${lat.latin}; part of: ${category}.`;
    out.push({
      id, meshName: sanitizeNodeName(name), latin: lat.latin, dutch: lat.latin, dutchSynonyms: base !== lat.latin ? [base.replace(/\*+/g, '').trim()] : [],
      layer, region: region.id, category, side, articulations: [], attachments: null, innervation: null, bloodSupply: null, course: null,
      description: { nl: desc, en: desc }, descriptionSource: text ? 'wikipedia' : 'template', descriptionUrl: def?.url ?? null,
      clinicalNote: null, mnemonic: null, mnemonicLanguage: null,
      difficulty: difficultyOf(layer, name, !!node.parent), verification: 'UNVERIFIED', latinSource: lat.found ? 'z-anatomy-translations' : 'english-name-no-latin-found',
      sourceName: name,
    });
  }
  out.sort((a, b) => (a.id < b.id ? -1 : 1));
  return out;
}

// ---- small 4x4 matrix helpers (column-major, like glTF) for landmark positions
const mul = (a, b) => { const o = new Array(16).fill(0); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; };
const compose = (t = [0, 0, 0], q = [0, 0, 0, 1], s = [1, 1, 1]) => {
  const [x, y, z, w] = q, xx = x * x, yy = y * y, zz = z * z, xy = x * y, xz = x * z, yz = y * z, wx = w * x, wy = w * y, wz = w * z;
  return [(1 - 2 * (yy + zz)) * s[0], (2 * (xy + wz)) * s[0], (2 * (xz - wy)) * s[0], 0, (2 * (xy - wz)) * s[1], (1 - 2 * (xx + zz)) * s[1], (2 * (yz + wx)) * s[1], 0,
    (2 * (xz + wy)) * s[2], (2 * (yz - wx)) * s[2], (1 - 2 * (xx + yy)) * s[2], 0, t[0], t[1], t[2], 1];
};
export function invert(m) {
  const inv = new Array(16), [a00, a01, a02, a03, a10, a11, a12, a13, a20, a21, a22, a23, a30, a31, a32, a33] = m;
  const b00 = a00 * a11 - a01 * a10, b01 = a00 * a12 - a02 * a10, b02 = a00 * a13 - a03 * a10, b03 = a01 * a12 - a02 * a11, b04 = a01 * a13 - a03 * a11, b05 = a02 * a13 - a03 * a12,
    b06 = a20 * a31 - a21 * a30, b07 = a20 * a32 - a22 * a30, b08 = a20 * a33 - a23 * a30, b09 = a21 * a32 - a22 * a31, b10 = a21 * a33 - a23 * a31, b11 = a22 * a33 - a23 * a32;
  let det = b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06;
  if (!det) return null;
  det = 1 / det;
  inv[0] = (a11 * b11 - a12 * b10 + a13 * b09) * det; inv[1] = (a02 * b10 - a01 * b11 - a03 * b09) * det; inv[2] = (a31 * b05 - a32 * b04 + a33 * b03) * det; inv[3] = (a22 * b04 - a21 * b05 - a23 * b03) * det;
  inv[4] = (a12 * b08 - a10 * b11 - a13 * b07) * det; inv[5] = (a00 * b11 - a02 * b08 + a03 * b07) * det; inv[6] = (a32 * b02 - a30 * b05 - a33 * b01) * det; inv[7] = (a20 * b05 - a22 * b02 + a23 * b01) * det;
  inv[8] = (a10 * b10 - a11 * b08 + a13 * b06) * det; inv[9] = (a01 * b08 - a00 * b10 - a03 * b06) * det; inv[10] = (a30 * b04 - a31 * b02 + a33 * b00) * det; inv[11] = (a21 * b02 - a20 * b04 - a23 * b00) * det;
  inv[12] = (a11 * b07 - a10 * b09 - a12 * b06) * det; inv[13] = (a00 * b09 - a01 * b07 + a02 * b06) * det; inv[14] = (a31 * b01 - a30 * b03 - a32 * b00) * det; inv[15] = (a20 * b03 - a21 * b01 + a22 * b00) * det;
  return inv;
}
export const applyPoint = (m, p) => [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]];

/** World matrix of every glTF node (by index), following the parent chain. */
export function nodeWorldMatrices(json) {
  const nodes = json.nodes ?? [], parent = new Map();
  nodes.forEach((n, i) => (n.children ?? []).forEach((c) => parent.set(c, i)));
  const cache = new Map();
  const world = (i) => {
    if (cache.has(i)) return cache.get(i);
    const n = nodes[i], local = n.matrix ?? compose(n.translation, n.rotation, n.scale);
    const m = parent.has(i) ? mul(world(parent.get(i)), local) : local;
    cache.set(i, m);
    return m;
  };
  return { world, parent };
}

/**
 * Landmarks: labels (.t) with a pin line. Which end of the pin touches the feature is not known in advance, so both ends are
 * moved to the nearest vertex of the structure and the end that lies closer to the surface wins. The marker sits on that vertex.
 * `snap(entry, localPoint)` returns { point, dist } or null (then the plain pin point is used).
 */
export function buildLandmarks({ landmarks, entriesBySource, worldInverse, snap, latin }) {
  const defs = new Map(), anchors = {}, stats = { noParent: 0, noMatrix: 0, noPin: 0, sameAsStructure: 0, duplicate: 0, snapped: 0, unsnapped: 0, far: 0 };
  for (const l of landmarks) {
    const entry = entriesBySource.get(l.parent);
    if (!entry) { stats.noParent++; continue; }
    const inv = worldInverse(entry.sourceName, entry);
    if (!inv) { stats.noMatrix++; continue; }
    const pts = (l.pin?.length ? l.pin : l.text ? [l.text] : []).map((p) => applyPoint(inv, p));
    if (!pts.length) { stats.noPin++; continue; }
    const lat = latinFor(l.name, latin);
    const structureLatin = entry.latin;
    if (stripSide(l.name).trim() === stripSide(l.parent).trim() || lat.latin === structureLatin) { stats.sameAsStructure++; continue; }
    const id = slug(`${lat.latin}-${structureLatin}`);
    const key = `${id}@${entry.id}`;
    if (anchors[key]) { stats.duplicate++; continue; }
    let best = null;
    for (const p of pts) {
      const s = snap ? snap(entry, p) : null;
      const cand = s ? { point: s.point, dist: s.dist, snapped: true } : { point: p, dist: Infinity, snapped: false };
      if (!best || cand.dist < best.dist) best = cand;
    }
    if (best.snapped) { stats.snapped++; if (best.dist > 0.03) stats.far++; } else stats.unsnapped++;
    if (!defs.has(id)) defs.set(id, { id, latin: lat.latin, dutch: lat.latin, structureLatin, difficulty: l.name.startsWith('(') || l.name.startsWith('[') ? 'expert' : 'intermediate', verification: 'UNVERIFIED' });
    anchors[key] = { local: best.point.map((n) => Math.round(n * 1e5) / 1e5) };
  }
  return { defs: [...defs.values()].sort((a, b) => (a.id < b.id ? -1 : 1)), anchors, skipped: stats };
}

/** Ligaments (and similar fibrous bands and membranes) form their own layer; capsules, discs and menisci stay with the joints. */
export const isLigament = (name) => /ligament|membrane|retinaculum|raphe|syndesmosis|tendinous arch/i.test(stripSide(name));

/** Region choice: the nearest group that holds at least `min` structures of the layer (small groups are merged into their parent group). */
export function pickRegion(chain, counts, layer, min = 6) {
  for (let i = 0; i < chain.length; i++) if ((counts.get(`${layer}|${chain[i]}`) ?? 0) >= min) return { name: chain[i], system: chain[chain.length - 1] };
  const last = chain[chain.length - 1];
  return { name: last, system: last };
}

/** Nearest vertex (in the local space of the node) of the node's mesh to a local point; reads the float POSITION data of the GLB. */
export function nearestVertex(json, bin, nodeIndex, local) {
  const node = json.nodes?.[nodeIndex];
  if (!node || node.mesh === undefined || !bin) return null;
  let best = null;
  for (const prim of json.meshes?.[node.mesh]?.primitives ?? []) {
    const acc = json.accessors?.[prim.attributes?.POSITION];
    if (!acc || acc.componentType !== 5126 || acc.type !== 'VEC3' || acc.bufferView === undefined || acc.sparse) continue;
    const bv = json.bufferViews[acc.bufferView], stride = bv.byteStride ?? 12, base = (bv.byteOffset ?? 0) + (acc.byteOffset ?? 0);
    for (let i = 0; i < acc.count; i++) {
      const o = base + i * stride;
      if (o + 12 > bin.length) break;
      const x = bin.readFloatLE(o), y = bin.readFloatLE(o + 4), zz = bin.readFloatLE(o + 8);
      const d = (x - local[0]) ** 2 + (y - local[1]) ** 2 + (zz - local[2]) ** 2;
      if (!best || d < best.d) best = { d, p: [x, y, zz] };
    }
  }
  return best ? { point: best.p, dist: Math.sqrt(best.d) } : null;
}

// ---- joints: virtual structures made of the parts that form them

const JOINT_NAME = /(joint|symphysis|syndesmos|suture|synchondros|articulation)/i;
const GENERIC_JOINT = /^(arthrology|joints|synovial joint|diarthrosis|cylindrical joints|articular cavity|articular capsule|synovial membrane of articular capsule|articular fibrocartilage|accessory ligaments)$/i;
const MAJOR_JOINT = /^(temporomandibular|atlanto-occipital|median atlanto-axial|glenohumeral|elbow|radiocarpal|hip|knee|ankle|sacro-iliac|pubic symphysis|acromioclavicular|sternoclavicular|subtalar)/i;
const MINOR_JOINT = /(interphalangeal|intermetacarpal|intermetatarsal|intercuneiform|cuneo|cuboido|interchondral|sutures?|synchondros|dento-alveolar|auditory|crico|costotransverse|head of rib|pisiform)/i;

/** A bone pattern is an exact name or "/regular expression/". Returns the skeleton entries whose base name matches. */
export function matchBones(patterns, bones) {
  const out = [];
  for (const p of patterns ?? []) {
    const re = p.startsWith('/') && p.endsWith('/') && p.length > 2 ? new RegExp(p.slice(1, -1)) : null;
    for (const b of bones) {
      const base = stripSide(b.sourceName);
      if (re ? re.test(base) : base === p) out.push(b);
    }
  }
  return [...new Map(out.map((b) => [b.id, b])).values()];
}

/**
 * tree: [{ name, path: [ancestor names], meshes: [object names with faces directly in this collection] }] (the Arthrology collection of the Z-Anatomy file).
 * Every collection that is a joint (by name) and has parts becomes a virtual structure; the parts are the meshes of the collection and its
 * sub-collections plus the bones from `curated`. Left and right joints are separated when the parts have sides.
 */
export function buildJoints({ tree, entriesBySource, bones, curated, latin, defs, regionFor, maxParts = 80 }) {
  const out = [], skipped = [], used = new Set();
  const keyOf = (c) => [...c.path, c.name].join('>');
  for (const c of tree) {
    if (!JOINT_NAME.test(c.name) || GENERIC_JOINT.test(c.name)) continue;
    const key = keyOf(c);
    const own = tree.filter((d) => keyOf(d) === key || keyOf(d).startsWith(key + '>'));
    const parts = new Map();
    for (const d of own) for (const m of d.meshes ?? []) { const e = entriesBySource.get(m); if (e) parts.set(e.id, e); }
    const cur = curated[c.name];
    const boneParts = cur ? matchBones(cur.bones, bones) : [];
    for (const b of boneParts) parts.set(b.id, b);
    if (parts.size === 0) { skipped.push(`${c.name}: no parts (no meshes in the collection and no bones in joint-bones.json)`); continue; }
    if (parts.size > maxParts && !cur) { skipped.push(`${c.name}: ${parts.size} parts, too many for one joint`); continue; }
    const all = [...parts.values()];
    const sided = all.some((e) => e.side === 'sinister' || e.side === 'dexter');
    const paired = sided && (cur ? cur.paired !== false : all.some((e) => e.side === 'sinister') && all.some((e) => e.side === 'dexter'));
    const variants = paired ? [['sinister', all.filter((e) => e.side !== 'dexter')], ['dexter', all.filter((e) => e.side !== 'sinister')]] : [['midline', all]];
    const lat = latinFor(c.name, latin);
    const region = regionFor(c);
    const def = defs[c.name] ?? defs[c.name.replace(/ joints?$/i, '')];
    const text = def ? cleanDefinition(def.text) : '';
    for (const [side, members] of variants) {
      if (members.length === 0) continue;
      const suffix = side === 'midline' ? '' : '.' + side;
      let id = `joints.art-${slug(c.name)}${suffix}`;
      for (let i = 2; used.has(id); i++) id = `joints.art-${slug(c.name)}-${i}${suffix}`;
      used.add(id);
      const names = [...new Set(members.map((m) => m.latin))];
      const desc = text ? `${text} (Wikipedia, CC BY-SA 3.0)` : `${lat.latin}. Formed by: ${names.slice(0, 8).join(', ')}${names.length > 8 ? ', ...' : ''}.`;
      out.push({
        id, meshName: `virtual:${slug(c.name)}${suffix}`, members: members.map((m) => m.id).sort(), latin: lat.latin, dutch: lat.latin, dutchSynonyms: [c.name],
        layer: 'joints', region: region.id, category: region.categoryLatin, side, articulations: names.slice(0, 16), attachments: null, innervation: null, bloodSupply: null, course: null,
        description: { nl: desc, en: desc }, descriptionSource: text ? 'wikipedia' : 'template', descriptionUrl: def?.url ?? null, clinicalNote: null, mnemonic: null, mnemonicLanguage: null,
        difficulty: MAJOR_JOINT.test(c.name) ? 'beginner' : MINOR_JOINT.test(c.name) ? 'expert' : 'intermediate', verification: 'UNVERIFIED',
        latinSource: lat.found ? 'z-anatomy-translations' : 'english-name-no-latin-found', sourceName: c.name,
      });
    }
  }
  out.sort((a, b) => (a.id < b.id ? -1 : 1));
  return { joints: out, skipped };
}

/** The region of a joint: the highest "Joints of ..." group above it (upper limb, lower limb, vertebral column, ...). */
export function jointGroupName(c) {
  for (const p of c.path) if (/^(joints of|thoracic joints|laryngeal joints)/i.test(p)) return p;
  return /^(joints of|thoracic joints|laryngeal joints)/i.test(c.name) ? c.name : 'Joints';
}

// ---- body parts (regions of the body: head, neck, thorax, abdomen, pelvis, upper limb, lower limb)

export const BODY_PART_IDS = ['caput', 'collum', 'thorax', 'abdomen', 'pelvis', 'membrum-superius', 'membrum-inferius'];

// Checked in this order against the structure's own name and then every group above it (nearest first); the first group that matches decides.
const PART_RULES = [
  ['membrum-superius', /upper limb|pectoral girdle|shoulder|axilla|\bbrachial\b|\bbrachii\b|radial|ulnar|\bulna\b|\bradius\b|humer|clavic|scapul|forearm|\barm\b|\bhand\b|carpal|metacarpal|finger of hand|digits? of hand|median nerve|musculocutaneous|deltoid|cephalic vein|basilic|pronator|supinator|thenar|pollic/i],
  ['membrum-inferius', /lower limb|femur|femoral|\bthigh\b|patella|\btibia|tibial|fibula|fibular|\bleg\b|\bfoot\b|\btoes?\b|digits? of foot|finger of foot|metatars|tarsal|talus|calcane|plantar|sciatic|popliteal|saphenous|gluteal|gluteus|adductor|hamstring|quadriceps|sartorius|gracilis|gastrocnem|soleus|hip joint|knee|ankle/i],
  ['caput', /cranium|cranial|skull|facial|\bface\b|mandib|maxill|tooth|teeth|molar|incisor|canine|premolar|brain|cerebr|cerebell|meninges|\bdura\b|pituitary|hypophysis|\beye|ocular|orbit|lacrimal|\bear\b|auric|tympan|cochle|vestibul|labyrinth|\bnose\b|nasal|oral\b|tongue|palat|gingiv|\blips?\b|parotid|submandibular|sublingual|salivary|trigeminal|optic|oculomotor|trochlear|abducens|olfactory|temporal|masseter|masticat|pterygoid|occipital|frontal|parietal|sphenoid|ethmoid|scalp|epicran|zygomatic|malleus|incus|stapes|ossicle|sinus of (frontal|sphenoid)/i],
  ['collum', /\bneck\b|cervical|larynx|laryngeal|pharyn|thyroid|parathyroid|hyoid|sternocleidomastoid|platysma|scalen|suprahyoid|infrahyoid|omohyoid|digastric|carotid|jugular|vagus|accessory nerve|hypoglossal|epiglott|cricoid|arytenoid|vertebral artery/i],
  ['abdomen', /abdom|lumbar|stomach|gastric|intestin|duoden|jejun|ileum|ileal|colon|colic|caecum|cecum|appendix|liver|hepat|biliary|gallbladder|cystic|pancrea|spleen|splenic|kidney|renal|suprarenal|adrenal|mesenter|coeliac|celiac|omentum|peritone|portal|ureter|psoas|quadratus lumborum|oblique|linea alba|inguinal/i],
  ['pelvis', /pelvi|sacr|coccy|bladder|urethra|rectum|rectal|\banal\b|\banus\b|uterus|uterine|ovar|vagin|prostat|perine|genital|testis|testicular|penis|scrotum|clitoris|vulva|seminal|ductus deferens|levator ani|obturator internus|\biliac\b|pubic|pubis|ischi|ilium|hip bone/i],
  ['thorax', /thora|\bribs?\b|costal|sternum|sternal|heart|cardiac|atri|ventric|aort|pulmon|lung|bronch|pleura|mediastin|diaphragm|intercostal|trachea|oesophag|esophag|thymus|azygos|vena cava|pericard/i],
];

/** Derives the dividing planes from the bones: { atlasBottom, t1Top, t12Bottom, sacrumTop, pelvisBottom, ribHalf }. `boxes` maps a bone's name without side to its world box { minX, maxX, minY, maxY }. */
export function bodyPlanes(boxes) {
  const get = (n) => boxes.get(n);
  const atlas = get('Atlas (C1)'), t1 = get('Vertebra T1'), t12 = get('Vertebra T12'), sacrum = get('Sacrum'), hip = get('Hip bone');
  if (!atlas || !t1 || !t12 || !sacrum || !hip) return null;
  let ribHalf = 0;
  for (const [n, b] of boxes) if (/ rib$/.test(n)) ribHalf = Math.max(ribHalf, Math.abs(b.minX), Math.abs(b.maxX));
  return { atlasBottom: atlas.minY, t1Top: t1.maxY, t12Bottom: t12.minY, sacrumTop: sacrum.maxY, pelvisBottom: hip.minY, ribHalf: ribHalf || 0.17 };
}

/** One structure -> body part id (or null when nothing decides). chain: group names nearest first. center: { x, y }. */
export function classifyBodyPart({ name, chain = [], center = null, planes = null, overrides = [] }) {
  const base = stripSide(name);
  for (const [re, part] of overrides) if (re.test(base)) return part;
  if (/^(Hip bone|Sacrum|Coccyx)$/.test(base)) return 'pelvis';
  if (/^(Hyoid bone)$/.test(base)) return 'collum';
  for (const item of [base, ...chain]) {
    for (const [part, re] of PART_RULES) if (re.test(item)) return part;
  }
  if (!center || !planes) return null;
  const { x, y } = center;
  if (Math.abs(x) > planes.ribHalf * 1.1 && y > planes.pelvisBottom - 0.25) return 'membrum-superius';
  if (y >= planes.atlasBottom) return 'caput';
  if (y >= planes.t1Top) return 'collum';
  if (y >= planes.t12Bottom) return 'thorax';
  if (y >= planes.sacrumTop) return 'abdomen';
  if (y >= planes.pelvisBottom) return 'pelvis';
  return 'membrum-inferius';
}

/** World box of a node from the min/max of its POSITION accessors (no vertex data needed). */
export function worldBoxOfNode(json, nodeIndex, worldMatrix) {
  const node = json.nodes?.[nodeIndex];
  if (!node || node.mesh === undefined) return null;
  const box = { minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity, minZ: Infinity, maxZ: -Infinity };
  let any = false;
  for (const prim of json.meshes?.[node.mesh]?.primitives ?? []) {
    const acc = json.accessors?.[prim.attributes?.POSITION];
    if (!acc?.min || !acc?.max) continue;
    for (let i = 0; i < 8; i++) {
      const p = applyPoint(worldMatrix, [i & 1 ? acc.max[0] : acc.min[0], i & 2 ? acc.max[1] : acc.min[1], i & 4 ? acc.max[2] : acc.min[2]]);
      box.minX = Math.min(box.minX, p[0]); box.maxX = Math.max(box.maxX, p[0]);
      box.minY = Math.min(box.minY, p[1]); box.maxY = Math.max(box.maxY, p[1]);
      box.minZ = Math.min(box.minZ, p[2]); box.maxZ = Math.max(box.maxZ, p[2]);
      any = true;
    }
  }
  return any ? box : null;
}
