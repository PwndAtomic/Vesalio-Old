// Fails if a secret could end up in the app, the installer, the ZIP or a log.
// The only place for a Sketchfab token is sketchfab_token.txt (git-ignored, never packaged).
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const errors = [];
const SKIP_DIRS = new Set(['node_modules', 'dist', 'dist-electron', 'release', '.git']);
const TEXT = /\.(ts|tsx|js|mjs|cjs|json|md|txt|bat|nsh|html|css|csv|yml|yaml|log)$/i;

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP_DIRS.has(e.name)) continue;
    const f = path.join(dir, e.name);
    if (e.isDirectory()) walk(f, out); else out.push(f);
  }
  return out;
}

const files = walk(root);
const tokenFile = path.join(root, 'sketchfab_token.txt');
let token = '';
if (fs.existsSync(tokenFile)) token = fs.readFileSync(tokenFile, 'utf8').trim();

// 1. The token file must be git-ignored and must not be packaged.
const ignore = fs.existsSync(path.join(root, '.gitignore')) ? fs.readFileSync(path.join(root, '.gitignore'), 'utf8') : '';
if (!/^sketchfab_token\.txt$/m.test(ignore)) errors.push('.gitignore must list sketchfab_token.txt');
const builderCfg = fs.readFileSync(path.join(root, 'electron-builder.config.cjs'), 'utf8');
const filesLine = builderCfg.match(/files:\s*\[([^\]]*)\]/);
if (!filesLine) errors.push('electron-builder config has no files whitelist');
else if (/'(\*|\*\*\/\*|\*\.txt|\*\*\/\*\.txt|\.)'/.test(filesLine[1])) errors.push('electron-builder files whitelist is too broad: it could package sketchfab_token.txt');

for (const f of files) {
  const rel = path.relative(root, f);
  if (path.basename(f) === 'sketchfab_token.txt') continue;
  if (!TEXT.test(f) || fs.statSync(f).size > 5_000_000) continue;
  const text = fs.readFileSync(f, 'utf8');
  // 2. The token value must appear nowhere else (files, logs).
  if (token.length >= 8 && text.includes(token)) errors.push(`${rel}: contains the Sketchfab token`);
  // 3. Generic secret patterns.
  if (/-----BEGIN (RSA |EC |OPENSSH |)PRIVATE KEY-----/.test(text)) errors.push(`${rel}: contains a private key`);
  for (const m of text.matchAll(/(api[_-]?key|secret|passw(or)?d|authorization|bearer|token)["']?\s*[:=]\s*["']?([A-Za-z0-9_\-./+]{24,})/gi)) {
    if (!/^(https?|process|import|require|[A-Z_]{20,})/.test(m[3])) errors.push(`${rel}: looks like a hard-coded secret ("${m[1]}" followed by a long value)`);
  }
  if (/Authorization:\s*Token\s+\S{8,}/i.test(text)) errors.push(`${rel}: contains an Authorization header with a token`);
}
// 4. No leftover env files.
for (const f of files) if (/(^|[\\/])\.env(\.|$)/.test(f)) errors.push(`${path.relative(root, f)}: .env file`);

if (errors.length) { console.error('SECRET check FAILED:\n - ' + errors.join('\n - ')); process.exit(1); }
console.log(`SECRET check passed (${files.length} files scanned, token file ${token ? 'present and not leaked' : 'absent'})`);
