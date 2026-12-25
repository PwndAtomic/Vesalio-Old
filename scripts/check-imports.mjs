// Static consistency check (no TypeScript needed): every relative import must resolve to a file, every named import must be
// exported by that file, and every package import must be declared in package.json. Fails the build on any problem.
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const declared = new Set([...Object.keys(pkg.dependencies ?? {}), ...Object.keys(pkg.devDependencies ?? {}), 'electron']);
const errors = [];

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out); else if (/\.(ts|tsx)$/.test(e.name) && !e.name.endsWith('.d.ts')) out.push(p);
  }
  return out;
}

const EXTS = ['', '.ts', '.tsx', '/index.ts', '/index.tsx', '.json', '.css'];
const resolve = (from, spec) => { for (const x of EXTS) { const p = path.resolve(path.dirname(from), spec + x); if (fs.existsSync(p) && fs.statSync(p).isFile()) return p; } return null; };

function exportsOf(file) {
  const src = fs.readFileSync(file, 'utf8');
  const names = new Set();
  for (const m of src.matchAll(/export\s+(?:declare\s+)?(?:async\s+)?(?:const|let|var|function\*?|class|interface|type|enum|abstract class)\s+([A-Za-z0-9_$]+)/g)) names.add(m[1]);
  for (const m of src.matchAll(/export\s*\{([^}]*)\}/g)) for (const n of m[1].split(',')) { const t = n.trim().split(/\s+as\s+/).pop(); if (t) names.add(t.replace(/^type\s+/, '')); }
  if (/export\s+default\b/.test(src)) names.add('default');
  return names;
}

const cache = new Map();
for (const file of walk(path.join(root, 'src'))) {
  const src = fs.readFileSync(file, 'utf8');
  const rel = path.relative(root, file);
  for (const m of src.matchAll(/import\s+(type\s+)?([\s\S]*?)\s+from\s+'([^']+)';/g)) {
    const [, , clause, spec] = m;
    if (spec.startsWith('.')) {
      const target = resolve(file, spec);
      if (!target) { errors.push(`${rel}: cannot resolve '${spec}'`); continue; }
      if (!/\.(ts|tsx)$/.test(target)) continue;
      if (!cache.has(target)) cache.set(target, exportsOf(target));
      const ex = cache.get(target);
      const named = clause.match(/\{([^}]*)\}/);
      if (named) for (const n of named[1].split(',')) {
        const name = n.trim().replace(/^type\s+/, '').split(/\s+as\s+/)[0].trim();
        if (name && !ex.has(name)) errors.push(`${rel}: '${name}' is not exported by '${spec}'`);
      }
      if (/^[A-Za-z_$][\w$]*\s*(,|$)/.test(clause.trim()) && !ex.has('default')) errors.push(`${rel}: '${spec}' has no default export`);
    } else if (!spec.startsWith('node:')) {
      const name = spec.startsWith('@') ? spec.split('/').slice(0, 2).join('/') : spec.split('/')[0];
      if (!declared.has(name)) errors.push(`${rel}: package '${name}' is not declared in package.json`);
    }
  }
  for (const m of src.matchAll(/import\s+'([^']+)';/g)) {
    if (m[1].startsWith('.') ? !resolve(file, m[1]) : !declared.has(m[1].startsWith('@') ? m[1].split('/').slice(0, 2).join('/') : m[1].split('/')[0])) errors.push(`${rel}: side-effect import '${m[1]}' does not resolve`);
  }
}

// i18n.ts: TypeScript rejects an object literal with the same key twice (TS1117); find it here in seconds instead of at the type check.
const i18nFile = path.join(root, 'src', 'renderer', 'i18n.ts');
if (fs.existsSync(i18nFile)) {
  const text = fs.readFileSync(i18nFile, 'utf8');
  const enAt = text.indexOf('\n  en: {');
  for (const [lang, block] of [['nl', enAt > 0 ? text.slice(0, enAt) : text], ['en', enAt > 0 ? text.slice(enAt) : '']]) {
    const counts = new Map();
    for (const m of block.matchAll(/(?:^|[\s,{])([A-Za-z_]\w*): ['"]/gm)) counts.set(m[1], (counts.get(m[1]) ?? 0) + 1);
    for (const [k, n] of counts) if (n > 1) errors.push(`src/renderer/i18n.ts (${lang}): key "${k}" appears ${n} times`);
  }
}

if (errors.length) { console.error('IMPORT check FAILED:\n - ' + errors.join('\n - ')); process.exit(1); }
console.log(`IMPORT check passed (${cache.size} modules with named imports verified)`);
