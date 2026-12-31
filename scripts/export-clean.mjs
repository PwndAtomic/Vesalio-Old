// Makes the CLEAN source tree for the public repository PwndAtomic/anatavio, in the folder export/.
// Vesalio-Old is the workshop: its source is changed at build time by a long series of patch scripts (see vite.web.config.ts). This script runs exactly those patches (the same list, in the same order,
// plus the phone patch and the global patches) and then copies the RESULT: ordinary, final source files, without patch scripts, workflows or build notes.
// The exported tree builds on its own: `npm install`, then `npm run build` (website, in www-web/) or `npm run dist` (Windows app).
// The BodyParts3D models are compressed here, before they are copied (the clean tree has no compression tools); a failure is reported as a warning.
// The iPhone and Android apps and the website are published from Vesalio-Old (see .github/workflows); the finished apps go to the Releases of Vesalio.
// Run by .github/workflows/sync-to-vesalio.yml. Run it yourself with `node scripts/export-clean.mjs` (it changes src/ in place, like a build does: use a fresh checkout).
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import './ios-patch.mjs';
import './ios-patch2.mjs';
import './ios-patch3.mjs';
import './ios-patch4.mjs';
import './ios-patch5.mjs';
import './ios-patch6.mjs';
import './ios-patch7.mjs';
import './ios-patch8.mjs';
import './ios-patch9.mjs';
import './ios-patch10.mjs';
import './ios-patch11.mjs';
import './ios-patch12.mjs';
import './ios-patch13.mjs';
import './ios-patch14.mjs';
import './ios-patch15.mjs';
import './ios-patch16.mjs';
import './ios-patch17.mjs';
import './ios-patch18.mjs';
import './ios-patch20.mjs';
import './ios-patch21.mjs';
import './web-patch.mjs';
import './web-patch2.mjs';
import './web-patch3.mjs';
import './web-patch4.mjs';
import './web-patch5.mjs';
import './web-patch6.mjs';
import './ios-patch22.mjs';
import './ios-patch23.mjs';
import './ios-patch25.mjs';
import './ios-patch26.mjs';
import './web-patch7.mjs';
import './web-patch8.mjs';
import './web-patch9.mjs';
import './web-patch10.mjs';
import './web-patch11.mjs';
import './web-patch12.mjs';
import './phone-patch1.mjs';
import './global-patch1.mjs';
import './global-patch2.mjs';
import './phone-patch2.mjs';
import './web-patch13.mjs';
import './web-patch14.mjs';
import './mobile-patch1.mjs';

const OUT = 'export';
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

// the BodyParts3D models were made as plain meshes by the patches above: compress them here, before they are copied
if (fs.existsSync('scripts/compress-bp3d.mjs') && fs.existsSync('models/bodyparts3d-set')) {
  const c = spawnSync(process.execPath, ['scripts/compress-bp3d.mjs', 'models/bodyparts3d-set'], { stdio: 'inherit' });
  if (c.status !== 0) console.log('::warning title=BodyParts3D compression::compress-bp3d.mjs ended with code ' + String(c.status) + '; the BodyParts3D models are exported as they are');
} else {
  console.log('::warning title=BodyParts3D compression::scripts/compress-bp3d.mjs or models/bodyparts3d-set not found: no BodyParts3D models are compressed for the export');
}

const skip = (src) => /(^|[\\/])(node_modules|\.git|www-web|www|export|legal)([\\/]|$)/.test(src) && !/^src[\\/]/.test(src) || src.endsWith('.tmp');
const copy = (p) => {
  if (!fs.existsSync(p)) { console.log('not there, skipped: ' + p); return; }
  fs.cpSync(p, path.join(OUT, p), { recursive: true, filter: (s) => !skip(s) });
};

for (const d of ['src', 'public', 'data', 'data-bp', 'data-as', 'models', 'desktop', 'build', 'LICENSES']) copy(d);
for (const f of ['LICENSE', 'NOTICE.md', 'CREDITS.md', 'CREDITS.json', 'MODEL_SOURCES.md', 'THIRD_PARTY_LICENSES.txt', 'app.config.json', 'electron-builder.config.cjs', 'tsconfig.json', '.npmrc']) copy(f);
for (const s of ['web-prepare.mjs', 'make-icons.mjs', 'generate-icon.mjs', 'generate-legal.mjs', 'fetch-licenses.mjs', 'copy-decoders.mjs']) copy(path.join('scripts', s));

// package.json: only what the clean tree needs
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
pkg.scripts = {
  build: 'node scripts/web-prepare.mjs',
  start: 'node scripts/web-prepare.mjs && electron .',
  dist: 'node scripts/generate-icon.mjs && node scripts/generate-legal.mjs && node scripts/web-prepare.mjs && electron-builder --win nsis portable --x64 --config electron-builder.config.cjs --publish never',
  'generate-icon': 'node scripts/generate-icon.mjs',
  'generate-legal': 'node scripts/generate-legal.mjs',
  'fetch-licenses': 'node scripts/fetch-licenses.mjs',
  'copy-decoders': 'node scripts/copy-decoders.mjs',
  typecheck: 'tsc --noEmit',
};
for (const k of ['@gltf-transform/core', '@gltf-transform/extensions', '@gltf-transform/functions', 'draco3dgltf', 'meshoptimizer']) if (pkg.devDependencies) delete pkg.devDependencies[k];
fs.writeFileSync(path.join(OUT, 'package.json'), JSON.stringify(pkg, null, 2) + '\n');

// the build configuration of the clean tree: the same as the website build, without the patch imports
fs.writeFileSync(path.join(OUT, 'vite.web.config.ts'), [
  "import { defineConfig } from 'vite';",
  "import react from '@vitejs/plugin-react';",
  "import path from 'node:path';",
  "import fs from 'node:fs';",
  '',
  "const appVersion = ((): string => { try { return String(JSON.parse(fs.readFileSync('app.config.json', 'utf8')).version || ''); } catch { return ''; } })();",
  '',
  '// Website build: the renderer for all screens, written to www-web/ (scripts/web-prepare.mjs runs this and copies the data and models next to it).',
  '// three.js and React are separate files: they hardly change between versions, so the browser keeps them in its cache after an update.',
  'export default defineConfig({',
  "  root: path.resolve(__dirname, 'src/renderer'),",
  "  publicDir: path.resolve(__dirname, 'public'),",
  "  base: './',",
  '  plugins: [react()],',
  "  define: { __OSTEO_BUILD__: JSON.stringify(process.env.OSTEO_BUILD || 'dev'), __OSTEO_APP__: JSON.stringify(appVersion) },",
  '  build: {',
  "    outDir: path.resolve(__dirname, 'www-web'), emptyOutDir: true, target: 'es2022', sourcemap: false, chunkSizeWarningLimit: 2500,",
  '    rollupOptions: {',
  '      output: {',
  '        manualChunks(id: string) {',
  "          if (id.includes('node_modules/three/')) return 'three';",
  "          if (id.includes('node_modules/react-dom/') || id.includes('node_modules/react/') || id.includes('node_modules/scheduler/')) return 'react';",
  '          return undefined;',
  '        },',
  '      },',
  '    },',
  '  },',
  '});',
  '',
].join('\n'));

fs.writeFileSync(path.join(OUT, '.gitignore'), ['node_modules/', 'www-web/', 'release/', 'build/legal/', '*.tmp', '.DS_Store', ''].join('\n'));

let files = 0, bytes = 0;
const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else { files++; bytes += fs.statSync(p).size; } } };
walk(OUT);
console.log(`Clean tree ready in ${OUT}/: ${files} files, ${(bytes / 1048576).toFixed(0)} MB.`);
