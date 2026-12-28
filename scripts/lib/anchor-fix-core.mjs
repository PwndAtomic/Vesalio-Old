// Landmark points for files whose node space was changed by quantisation (see scripts/anchor-check.mjs).
// A stored point p is in the vertex space of the ORIGINAL file (metres, relative to the node). In the compressed file the vertices are normalised integers n in [-1, 1] and the node carries
// the scale and offset that undo it: p = c + q * n, with c the centre of the original box of the mesh and q its largest half size. So the same point in the compressed file is n = (p - c) / q.
// The rule is checked on every structure before it is used: the box of the compressed mesh must be the original box divided by q and centred on zero; otherwise the structure is left alone and reported.
const NORM = { 5120: 127, 5121: 255, 5122: 32767, 5123: 65535 };

/** Box of the positions of the mesh that sits on this node itself (not on its children), as stored: { min, max, normalized }. */
export function ownPositionBox(json, nodeIndex) {
  const n = json.nodes?.[nodeIndex];
  if (!n || n.mesh === undefined) return null;
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  let normalized = false, any = false;
  for (const p of json.meshes?.[n.mesh]?.primitives ?? []) {
    const a = p.attributes?.POSITION !== undefined ? json.accessors?.[p.attributes.POSITION] : null;
    if (!a?.min || !a?.max) continue;
    const d = a.normalized ? NORM[a.componentType] ?? 1 : 1;
    const signed = a.componentType === 5120 || a.componentType === 5122;
    const f = (v) => (a.normalized && signed ? Math.max(v / d, -1) : v / d);
    for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], f(a.min[i])); hi[i] = Math.max(hi[i], f(a.max[i])); }
    if (a.normalized) normalized = true;
    any = true;
  }
  return any ? { min: lo, max: hi, normalized } : null;
}

/** How to turn a point of the original file into a point of the compressed file, or why that cannot be done. */
export function planConversion(orig, now) {
  if (!orig || !now) return { ok: false, reason: 'no mesh box' };
  if (orig.normalized) return { ok: false, reason: 'the earlier file is itself quantised' };
  if (!now.normalized) return { ok: false, reason: 'the file is not quantised (nothing to do)', skip: true };
  const half = orig.max.map((v, i) => (v - orig.min[i]) / 2);
  const c = orig.max.map((v, i) => (v + orig.min[i]) / 2);
  const q = Math.max(...half);
  if (!(q > 1e-9)) return { ok: false, reason: 'empty box' };
  const tol = 0.03;
  for (let i = 0; i < 3; i++) {
    const h = (now.max[i] - now.min[i]) / 2, m = (now.max[i] + now.min[i]) / 2;
    if (Math.abs(h - half[i] / q) > tol || Math.abs(m) > tol) return { ok: false, reason: `box does not match the rule (axis ${i}: half ${h.toFixed(3)} vs ${(half[i] / q).toFixed(3)}, centre ${m.toFixed(3)})` };
  }
  return { ok: true, c, q };
}

export const convertPoint = (p, plan) => p.map((v, i) => Math.round(((v - plan.c[i]) / plan.q) * 1e5) / 1e5);
