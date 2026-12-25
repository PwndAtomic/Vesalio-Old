// Verifies the APP NAME RULE: the full name comes from app.config.json and appears everywhere it must.
// Optional: node scripts/check-name.mjs --zip <file.zip> also checks the ZIP file name.
import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);

const cfg = JSON.parse(fs.readFileSync('app.config.json', 'utf8'));
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
const builder = require('../electron-builder.config.cjs');
const read = (f) => (fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : '');
const errors = [];
const need = (cond, msg) => { if (!cond) errors.push(msg); };

const expected = cfg.shortName + ' - built by ' + cfg.modelName;
need(cfg.fullName === expected, 'app.config.json fullName must be "' + expected + '"');
need(!/[<>:"/\\|?*]/.test(cfg.fileSafeName), 'fileSafeName contains characters invalid on Windows');
need(cfg.fileSafeName.includes(cfg.shortName) && cfg.fileSafeName.includes(cfg.modelName), 'fileSafeName must contain the short name and the model name');

need(pkg.productName === cfg.fullName, 'package.json productName differs');
need(pkg.version === cfg.version, 'package.json version differs from app.config.json');
need(builder.productName === cfg.fullName, 'electron-builder productName differs');
need(builder.nsis.shortcutName === cfg.fullName, 'NSIS shortcutName (Start menu and desktop shortcut) differs');
need(builder.nsis.uninstallDisplayName === cfg.fullName, 'NSIS uninstallDisplayName (Add/Remove Programs) differs');
for (const [where, pattern] of [['win', builder.win.artifactName], ['nsis (installer)', builder.nsis.artifactName], ['portable', builder.portable.artifactName]]) {
  need(pattern.startsWith(cfg.fileSafeName), `${where} artifactName must start with ${cfg.fileSafeName}`);
}
need(builder.win.executableName === cfg.fileSafeName, 'executableName differs from fileSafeName');
need(builder.nsis.license === 'build/license.txt', 'the installer must show build/license.txt (credits and licenses)');
need(read('build/license.txt').includes(cfg.fullName), 'build/license.txt lacks the full name (run npm run generate-legal)');
need(builder.publish === null, 'electron-builder must have publish: null (no auto-update)');

const MUST_CONTAIN = ['README.md', 'MODEL_SOURCES.md', 'CREDITS.md', 'UNVERIFIED.md', 'ADDING_MODELS.md', 'TEST_CHECKLIST.md', 'ARCHITECTURE.md', 'BUILD_INSTALLER.bat', 'public/splash.html', 'src/renderer/index.html', 'THIRD_PARTY_LICENSES.txt'];
for (const f of MUST_CONTAIN) need(read(f).includes(cfg.fullName), `${f} does not contain the full name`);
need(/appConfig\.fullName/.test(read('src/main/main.ts')), 'main.ts must take the window title from app.config.json');
need(/productName|fullName/.test(read('src/main/paths.ts') + read('src/main/main.ts')), 'main process must use the configured name');
need(read('src/renderer/ui/About.tsx').includes('boot.config.fullName'), 'About page must show boot.config.fullName');
need(/shortName/.test(read('src/renderer/ui/TopBar.tsx')), 'title bar must show the short name');

const zipArg = process.argv.indexOf('--zip');
if (zipArg > 0) {
  const name = process.argv[zipArg + 1].split(/[\\/]/).pop();
  need(name.startsWith(cfg.fileSafeName) && name.endsWith('.zip'), `ZIP name "${name}" must start with ${cfg.fileSafeName}`);
}

if (errors.length) { console.error('APP NAME RULE check FAILED:\n - ' + errors.join('\n - ')); process.exit(1); }
console.log('APP NAME RULE check passed: "' + cfg.fullName + '"');
