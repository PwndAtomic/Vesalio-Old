// Builds .public-staging/ with exactly the files that belong in the public repository PwndAtomic/Vesalio-Old: an allowlist of folders and files,
// minus anything private. Fails (instead of publishing) when a file looks like it holds a secret or is too big for GitHub.
// Run by .github/workflows/sync-public.yml, which then pushes the folder to the public repository.
import fs from 'node:fs';
import path from 'node:path';

const OUT = '.public-staging';
const INCLUDE = [
  'src', 'scripts', 'public', 'data', 'data-as', 'models', 'LICENSES', 'build',
  'LICENSE', 'NOTICE.md', 'CREDITS.md', 'THIRD_PARTY_LICENSES.txt', 'MODEL_SOURCES.md', 'UNVERIFIED.md',
  'package.json', 'package-lock.json', 'tsconfig.json', 'vite.config.ts', 'vite.ios.config.ts', 'vite.web.config.ts',
  'capacitor.config.json', 'app.config.json', 'electron-builder.config.cjs', '.gitignore',
  '.github/workflows/web-pages.yml', '.github/workflows/licences.yml',
];
const EXCLUDE = [
  /(^|\/)node_modules(\/|$)/, /(^|\/)\.git(\/|$)/, /^www(-web)?(\/|$)/, /^ios(\/|$)/, /^dist/, /^release(\/|$)/, /^build\/legal(\/|$)/, /^build\/Build(\/|$)/,
  /(^|\/)\.env/, /sketchfab_token/i, /\.(pfx|p12|pem|key|mobileprovision)$/i, /build\.log$/,
  /^scripts\/(course|mrcs)-import\.mjs$/,
  // the lesson PDFs and their text stay private; only the made lessons.json (public/data-lessons) goes along, so the website has the Lescursus too
  /^course-source(\/|$)/,
];
// The Anatomy Standard scripts are included on purpose (non-commercial study use, see NOTICE.md). The pages and pictures also live in the separate data repository osteoatlas-anatomystandard; data-as/ is the copy the website falls back on.
const SECRET = /ghp_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----|AKIA[0-9A-Z]{16}|xox[baprs]-[A-Za-z0-9-]{10,}|sk-[A-Za-z0-9]{32,}/;
// Pictures (SVG, with long path data and ids) are not scanned: the pattern for API keys matches inside them by accident.
const TEXT = /\.(mjs|cjs|js|ts|tsx|json|md|txt|css|html|yml|yaml|csv|nsh|xml)$/i;
const SCAN_SKIP = /^data-as\//;

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
let files = 0, bytes = 0;
const skipped = [], problems = [], perTop = {};

function copyEntry(rel) {
  if (EXCLUDE.some((re) => re.test(rel))) { skipped.push(rel); return; }
  const from = rel, to = path.join(OUT, rel);
  const st = fs.statSync(from);
  if (st.isDirectory()) { for (const e of fs.readdirSync(from)) copyEntry(path.posix.join(rel, e)); return; }
  if (st.size > 95 * 1048576) { problems.push(`${rel}: ${(st.size / 1048576).toFixed(0)} MB is too big for GitHub (limit 100 MB per file)`); return; }
  if (TEXT.test(rel) && !SCAN_SKIP.test(rel) && st.size < 5 * 1048576) {
    const text = fs.readFileSync(from, 'utf8');
    if (SECRET.test(text)) { problems.push(`${rel}: looks like it holds a secret`); return; }
  }
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.copyFileSync(from, to);
  files++; bytes += st.size;
  const top = rel.split('/')[0];
  perTop[top] = (perTop[top] ?? 0) + st.size;
}

for (const rel of INCLUDE) { if (fs.existsSync(rel)) copyEntry(rel); else console.log('not in the private repository (skipped): ' + rel); }
if (fs.existsSync('public-repo/README.md')) { fs.copyFileSync('public-repo/README.md', path.join(OUT, 'README.md')); files++; } else problems.push('public-repo/README.md is missing');

const lines = [
  `Public repository content: ${files} files, ${(bytes / 1048576).toFixed(1)} MB.`,
  'Per top-level item (MB): ' + Object.entries(perTop).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${(v / 1048576).toFixed(1)}`).join(', '),
  `Left out: ${skipped.length} paths` + (skipped.length ? ' (' + skipped.slice(0, 12).join(', ') + (skipped.length > 12 ? ', ...' : '') + ')' : ''),
];
for (const l of lines) console.log(l);
if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, '## Sync to the public repository\n' + lines.join('\n\n') + '\n' + (problems.length ? '\n### Problems\n' + problems.map((p) => '- ' + p).join('\n') + '\n' : ''));
if (problems.length) {
  for (const p of problems) console.log(`::error title=Sync stopped::${p}`);
  process.exit(1);
}
