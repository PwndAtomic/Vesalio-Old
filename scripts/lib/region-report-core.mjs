// Region report, the measuring part (no files, no dependencies): how many bytes of a GLB belong to which structure, read from the glTF header alone.
// Works on files with plain, meshopt or draco geometry. The byte counts are what the file really carries (the compressed size for compressed geometry), so they show what a download would cost.
const COMPONENT_BYTES = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 };
const TYPE_COUNT = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT2: 4, MAT3: 9, MAT4: 16 };

/** The name the viewer sees: three.js turns spaces into _ and drops . : / [ ] from node names. */
export function sanitizeNodeName(name) { return String(name ?? '').replace(/\s/g, '_').replace(/[\[\].:/]/g, ''); }

/** Bytes of one accessor as stored in the file. For meshopt the compressed size of its buffer view (shared between accessors by their decoded size). */
export function accessorBytes(json, index) {
  const a = json.accessors?.[index];
  if (!a || a.bufferView === undefined) return 0;
  const bv = json.bufferViews?.[a.bufferView];
  if (!bv) return 0;
  const decoded = a.count * (TYPE_COUNT[a.type] ?? 1) * (COMPONENT_BYTES[a.componentType] ?? 4);
  const ext = bv.extensions?.EXT_meshopt_compression;
  const viewDecoded = ext ? ext.count * ext.byteStride : bv.byteLength;
  const viewStored = ext ? ext.byteLength : bv.byteLength;
  const share = viewDecoded > 0 ? Math.min(1, decoded / viewDecoded) : 1;
  return Math.round(viewStored * share);
}

/** Bytes of the geometry of one mesh. */
export function meshBytes(json, meshIndex) {
  let total = 0;
  for (const p of json.meshes?.[meshIndex]?.primitives ?? []) {
    const draco = p.extensions?.KHR_draco_mesh_compression;
    if (draco) { total += json.bufferViews?.[draco.bufferView]?.byteLength ?? 0; continue; }
    const accessors = new Set(Object.values(p.attributes ?? {}));
    if (p.indices !== undefined) accessors.add(p.indices);
    for (const i of accessors) total += accessorBytes(json, i);
  }
  return total;
}

/**
 * Walks the scene. A node whose name is a structure owns its own geometry and that of everything below it that is not a structure itself (the viewer does the same: it moves nested structures out first).
 * Geometry that belongs to no structure is counted as unmatched. `lookup(name)` returns the structure ({ id, bodyPart }) or undefined; the raw and the sanitised name are both tried.
 */
export function measure(json, lookup) {
  const byStructure = new Map(); // id -> bytes
  const seen = new Set();
  let unmatched = 0, total = 0;
  const nodes = json.nodes ?? [];
  const roots = json.scenes?.[json.scene ?? 0]?.nodes ?? nodes.map((_, i) => i).filter((i) => !nodes.some((n) => (n.children ?? []).includes(i)));
  const add = (owner, bytes) => {
    total += bytes;
    if (owner) byStructure.set(owner.id, (byStructure.get(owner.id) ?? 0) + bytes); else unmatched += bytes;
  };
  const visit = (i, owner) => {
    const n = nodes[i];
    if (!n) return;
    let here = owner;
    const s = lookup(n.name) ?? lookup(sanitizeNodeName(n.name));
    if (s && !seen.has(s.id)) { seen.add(s.id); here = s; }
    if (n.mesh !== undefined) add(here, meshBytes(json, n.mesh));
    for (const c of n.children ?? []) visit(c, here);
  };
  for (const r of roots) visit(r, null);
  return { byStructure, unmatched, total };
}

/** Adds the bytes up per body part. `structures` is a Map id -> { bodyPart }. Structures without a body part are counted under "(none)". */
export function groupByBodyPart(byStructure, structures) {
  const out = new Map();
  for (const [id, bytes] of byStructure) {
    const part = structures.get(id)?.bodyPart || '(none)';
    const g = out.get(part) ?? { structures: 0, bytes: 0 };
    g.structures++; g.bytes += bytes;
    out.set(part, g);
  }
  return out;
}
