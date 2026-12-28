// Prepares the web folder for the iPhone app: builds the renderer for Safari into www/ and copies the data, models and legal files next to it.
// Run by the GitHub workflow (.github/workflows/build-ipa.yml) before `cap sync`. Needs the generated data/*.json and the GLB models in the repository.
// Every failure is also written as a GitHub annotation (::error::), so the reason shows on the summary page of the run.
// The BodyParts3D models are made by the renderer build as plain meshes; right after it they are compressed with Meshopt (scripts/compress-bp3d.mjs, switch off with BP3D_COMPRESS=0).
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const clean = (s) => String(s ?? '').replace(/\x1b\[[0-9;]*m/g, '');
const annotate = (title, text) => console.log(`::error title=${title}::${clean(text).replace(/%/g, '%25').replace(/\r/g, '%0D').replace(/\n/g, '%0A')}`);
const fail = (title, text) => { console.error(title + ': ' + text); annotate(title, text); process.exit(1); };

function run(cmd, args, title) {
  const r = spawnSync(cmd, args, { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024, env: { ...process.env, FORCE_COLOR: '0', NO_COLOR: '1' } });
  process.stdout.write(r.stdout ?? '');
  process.stderr.write(r.stderr ?? '');
  if (r.status !== 0) {
    const tail = clean((r.stdout ?? '') + '\n' + (r.stderr ?? '')).trim().split('\n').slice(-25).join('\n');
    fail(title, tail || String(r.error ?? 'no output'));
  }
}

try {
  console.log('node ' + process.version + ', cwd ' + process.cwd());
  for (const f of ['vite.ios.config.ts', 'src/renderer/index.html', 'package.json', 'app.config.json']) if (!fs.existsSync(f)) fail('file missing in the repository', f);
  run('npx', ['vite', 'build', '--config', 'vite.ios.config.ts'], 'vite build failed');

  // the BodyParts3D models were just made as plain meshes: compress them before they are copied (a failure keeps the plain file)
  spawnSync(process.execPath, ['scripts/compress-bp3d.mjs', 'models/bodyparts3d-set'], { stdio: 'inherit' });

  const copyDir = (from, to, keep) => {
    if (!fs.existsSync(from)) return 0;
    let n = 0;
    for (const e of fs.readdirSync(from, { withFileTypes: true })) {
      const a = path.join(from, e.name), b = path.join(to, e.name);
      if (e.isDirectory()) n += copyDir(a, b, keep);
      else if (keep(e.name)) { fs.mkdirSync(to, { recursive: true }); fs.copyFileSync(a, b); n++; }
    }
    return n;
  };
  const dataFiles = copyDir('data', 'www/data', (f) => f.endsWith('.json'));
  const bpFiles = copyDir('data-bp', 'www/data-bp', (f) => f.endsWith('.json'));
  const asFiles = copyDir('data-as', 'www/data-as', () => true);
  // the models, and the source.json of each model folder (the Source line of the info panel reads it)
  const modelFiles = copyDir('models', 'www/models', (f) => f.endsWith('.glb') || f === 'source.json');
  copyDir('build/legal', 'www/legal', () => true);
  fs.copyFileSync('app.config.json', 'www/app.config.json');

  const files = [];
  const walk = (dir) => { for (const e of fs.readdirSync(dir, { withFileTypes: true })) { const p = path.join(dir, e.name); if (e.isDirectory()) walk(p); else if (p.endsWith('.glb')) files.push(path.relative('www', p).split(path.sep).join('/')); } };
  if (fs.existsSync('www/models')) walk('www/models');
  fs.mkdirSync('www/models', { recursive: true });
  fs.writeFileSync('www/models/manifest.json', JSON.stringify({ files }));

  console.log(`iOS web folder ready: ${dataFiles} data files, ${bpFiles} BodyParts3D data files, ${asFiles} Anatomy Standard files, ${files.length} models (${modelFiles - files.length} source files).`);
  if (files.length === 0) fail('no models', 'No .glb models found in models/ (copy models/z-anatomy/*.glb into the repository). The app would be empty.');
  const structures = fs.existsSync('www/data/skeleton.json') ? JSON.parse(fs.readFileSync('www/data/skeleton.json', 'utf8')).structures?.length ?? 0 : 0;
  if (structures === 0) fail('no structures', 'data/skeleton.json has no structures: copy the generated data/*.json from the PC build (BUILD_INSTALLER.bat step 5) into the repository.');
} catch (e) {
  fail('ios-prepare crashed', e instanceof Error ? (e.stack ?? e.message) : String(e));
}
