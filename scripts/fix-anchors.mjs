// Fix the default landmark points of layers whose files were compressed with the node space changed (quantisation merged into the node). See scripts/anchor-check.mjs and scripts/lib/anchor-fix-core.mjs.
// The points are always made again from the ORIGINAL points (the first version of data/landmark-anchors.default.json in the history), so running this twice gives the same result.
// For every layer the ORIGINAL model file is found in the history (the newest version without quantisation or Meshopt); only structures whose box passes the check of the rule are converted.
// Needs the full history (checkout with fetch-depth 0). Writes data/landmark-anchors.default.json and reports/fix-anchors.md.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { ownPositionBox, planConversion, convertPoint } from './lib/anchor-fix-core.mjs';

const MODELS = 'models/z-anatomy', DATA = 'data';
const FILE_OF_LAYER = { bodyregions: 'regions' };
const sanitize = (s) => String(s ?? '').replace(/\s/g, '_').replace(/[\[\].:/]/g, '');
const git = (...a) => execFileSync('git', a, { maxBuffer: 256 * 1024 * 1024 });

function headerOf(buf) {
  if (buf.length < 20 || buf.readUInt32LE(0) !== 0x46546c67) throw new Error('not a GLB file');
  return JSON.parse(buf.toString('utf8', 20, 20 + buf.readUInt32LE(12)));
}
const quantised = (j) => (j.extensionsUsed ?? []).some((e) => e === 'KHR_mesh_quantization' || e === 'EXT_meshopt_compression');
const nameIndex = (json) => { const m = new Map(); (json.nodes ?? []).forEach((n, i) => { for (const k of [n.name, sanitize(n.name)]) if (k && !m.has(k)) m.set(k, i); }); return m; };

function originalHeader(file) {
  const shas = git('log', '--format=%H', '--', file).toString().split('\n').filter(Boolean);
  for (const sha of shas) {
    try { const j = headerOf(git('show', `${sha}:${file}`)); if (!quantised(j)) return { json: j, sha }; } catch { /* a version that cannot be read */ }
  }
  return null;
}

const anchorFile = path.join(DATA, 'landmark-anchors.default.json');
let first = '';
try { first = git('log', '--diff-filter=A', '--format=%H', '--', anchorFile).toString().split('\n').filter(Boolean).pop() ?? ''; } catch { /* no history */ }
const source = first ? JSON.parse(git('show', `${first}:${anchorFile}`).toString()) : JSON.parse(fs.readFileSync(anchorFile, 'utf8'));

const structs = new Map();
for (const f of fs.readdirSync(DATA).filter((x) => x.endsWith('.json'))) {
  let j; try { j = JSON.parse(fs.readFileSync(path.join(DATA, f), 'utf8')); } catch { continue; }
  if (!j || !Array.isArray(j.structures)) continue;
  for (const s of j.structures) if (s?.id && s.meshName) structs.set(s.id, { meshName: s.meshName, layer: s.layer || j.layer || f.replace(/\.json$/, '') });
}

const files = new Map();
const fileFor = (layer) => {
  if (files.has(layer)) return files.get(layer);
  const file = `${MODELS}/${FILE_OF_LAYER[layer] ?? layer}.glb`;
  let r = null;
  try {
    const now = headerOf(fs.readFileSync(file));
    r = { file, now, nowNames: nameIndex(now), orig: quantised(now) ? originalHeader(file) : null };
    if (r.orig) r.origNames = nameIndex(r.orig.json);
  } catch (e) { r = { file, error: String(e) }; }
  files.set(layer, r);
  return r;
};

const out = {};
const stats = new Map();
const why = new Map();
for (const [key, a] of Object.entries(source)) {
  const id = key.slice(key.lastIndexOf('@') + 1);
  const s = structs.get(id);
  const layer = s?.layer ?? id.split('.')[0];
  const st = stats.get(layer) ?? { total: 0, converted: 0, unchanged: 0, skipped: 0 };
  stats.set(layer, st); st.total++;
  out[key] = a;
  const f = fileFor(layer);
  if (!s || !f || f.error) { st.skipped++; continue; }
  if (!f.orig) { st.unchanged++; continue; }
  const ni = f.nowNames.get(s.meshName), oi = f.origNames.get(s.meshName);
  const plan = ni === undefined || oi === undefined ? { ok: false, reason: 'node not found' } : planConversion(ownPositionBox(f.orig.json, oi), ownPositionBox(f.now, ni));
  if (plan.skip) { st.unchanged++; continue; }
  if (!plan.ok) { st.skipped++; const k = layer + ': ' + plan.reason.replace(/axis \d.*/, 'axis ...'); why.set(k, (why.get(k) ?? 0) + 1); if (!why.has('e:' + k)) why.set('e:' + k, `${key.slice(0, 50)} -> ${plan.reason}`); continue; }
  out[key] = { ...a, local: convertPoint(a.local, plan) };
  st.converted++;
}
fs.writeFileSync(anchorFile, JSON.stringify(out));
const rows = ['| Layer | Points | Converted | Already right | Left alone | Original file taken from commit |', '|---|---:|---:|---:|---:|---|'];
for (const [layer, st] of [...stats].sort()) rows.push(`| ${layer} | ${st.total} | ${st.converted} | ${st.unchanged} | ${st.skipped} | ${files.get(layer)?.orig?.sha?.slice(0, 7) ?? '-'} |`);
const reasons = [...why].filter(([k]) => !k.startsWith('e:')).map(([k, n]) => `- ${k} (${n}); for example ${why.get('e:' + k)}`);
const md = ['# Fix of the landmark points', '', `Original points from commit ${first.slice(0, 7) || '(file in the working tree)'}.`, '', ...rows, '', reasons.length ? '## Left alone, and why' : '', ...reasons].join('\n');
fs.mkdirSync('reports', { recursive: true });
fs.writeFileSync('reports/fix-anchors.md', md);
if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, md + '\n');
console.log(md);
