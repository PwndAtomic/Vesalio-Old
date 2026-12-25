// Reads the curated structure notes and nerve maps of Live Anatomy Atlas (https://github.com/PwndAtomic/live-anatomy-atlas, a fork of musi27/live-anatomy-atlas) and writes public/data-mrcs/:
// structures.json (all notes of src/data/structures/*.json in one list), nervemaps.json (lesion nodes per region), and the model documents as they are.
// Run from the workflow "MRCS import" in the private repository; the licence of the notes is the licence of that project: add it to your own list.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const DIR = '.tmp-live-anatomy-atlas';
const out = [];
const say = (s = '') => { out.push(s); console.log(s); };
fs.rmSync(DIR, { recursive: true, force: true });
execFileSync('git', ['clone', '--depth', '1', 'https://github.com/PwndAtomic/live-anatomy-atlas.git', DIR], { stdio: 'inherit' });
const sha = execFileSync('git', ['-C', DIR, 'rev-parse', 'HEAD']).toString().trim();
fs.mkdirSync('public/data-mrcs', { recursive: true });

const folder = path.join(DIR, 'src/data/structures');
const notes = [];
for (const f of fs.readdirSync(folder).filter((x) => x.endsWith('.json')).sort()) {
  const part = JSON.parse(fs.readFileSync(path.join(folder, f), 'utf8'));
  const list = Array.isArray(part) ? part : Object.values(part).flat();
  say(`${f}: ${list.length} notes`);
  notes.push(...list);
}
const seen = new Set();
const unique = notes.filter((n) => n && n.id && !seen.has(n.id) && seen.add(n.id));
const types = {};
for (const n of unique) types[n.type] = (types[n.type] ?? 0) + 1;
fs.writeFileSync('public/data-mrcs/structures.json', JSON.stringify({ source: 'Live Anatomy Atlas', repo: 'https://github.com/musi27/live-anatomy-atlas', sha, date: new Date().toISOString().slice(0, 10), notes: unique }));
say(`Live Anatomy Atlas ${sha.slice(0, 7)}: ${unique.length} notes. Types: ` + Object.entries(types).map(([k, v]) => `${k} ${v}`).join(', '));
const facts = unique.reduce((n, x) => n + (x.facts?.length ?? 0), 0), details = unique.reduce((n, x) => n + (x.details?.length ?? 0), 0);
say(`${facts} links between structures, ${details} detail texts.`);

// Nerve maps (lesion nodes): the TypeScript data files are turned into plain JavaScript without their imports (the graph helpers are not needed for the data).
try {
  const { transform } = await import('esbuild');
  const strip = (s) => s.replace(/^import[\s\S]*?from\s+['"][^'"]+['"];?[ \t]*$/gm, '').replace(/^import\s+['"][^'"]+['"];?[ \t]*$/gm, '');
  const read = (f) => fs.readFileSync(path.join(DIR, 'src/data', f), 'utf8');
  const bp = await transform(strip(read('brachialPlexus.ts')), { loader: 'ts', format: 'esm' });
  const rg = await transform(strip(read('regionalNerveMaps.ts')), { loader: 'ts', format: 'esm' });
  let code = 'const getReverseRelations = () => []; const getStructureById = () => undefined;\n' + bp.code.replace(/^export /gm, '') + '\n' + rg.code.replace(/^export /gm, '');
  const names = [...code.matchAll(/^const\s+([A-Za-z_][A-Za-z0-9_]*)\s*=\s*\[/gm)].map((m) => m[1]);
  code += '\nexport const __cands = { ' + names.join(', ') + ' };\nexport const __regions = typeof NERVE_MAP_REGIONS === "undefined" ? [] : NERVE_MAP_REGIONS;\n';
  const mod = await import('data:text/javascript;base64,' + Buffer.from(code).toString('base64'));
  const nodes = [];
  const seen2 = new Set();
  for (const arr of Object.values(mod.__cands)) for (const n of arr) if (n && typeof n === 'object' && n.activeSegments && n.id && n.region && !seen2.has(n.id)) { seen2.add(n.id); nodes.push(n); }
  fs.writeFileSync('public/data-mrcs/nervemaps.json', JSON.stringify({ regions: mod.__regions, nodes }));
  const perRegion = {};
  for (const n of nodes) perRegion[n.region] = (perRegion[n.region] ?? 0) + 1;
  say(`Nerve maps: ${mod.__regions.length} regions, ${nodes.length} lesion nodes (` + Object.entries(perRegion).map(([k, v]) => `${k} ${v}`).join(', ') + ').');
} catch (e) {
  say('Nerve maps failed: ' + (e instanceof Error ? e.message : String(e)));
}

for (const [from, to] of [['MODEL_CHANGES.md', 'MODEL_CHANGES.md'], ['KNOWN_MODEL_ISSUES.md', 'KNOWN_MODEL_ISSUES.md'], ['LICENSES/CREDITS.md', 'CREDITS.md']]) {
  const src = path.join(DIR, from);
  if (fs.existsSync(src)) { fs.copyFileSync(src, path.join('public/data-mrcs', to)); say('Copied ' + from); } else say('Missing in the fork: ' + from);
}
fs.rmSync(DIR, { recursive: true, force: true });
if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, '## MRCS import\n' + out.join('\n') + '\n');
