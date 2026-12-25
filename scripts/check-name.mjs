// Checks that the app name comes from app.config.json everywhere it must: package.json, electron-builder and the window title of the Windows shell.
import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);

const cfg = JSON.parse(fs.readFileSync('app.config.json', 'utf8'));
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
const builder = require('../electron-builder.config.cjs');
const read = (f) => (fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : '');
const errors = [];
const need = (cond, msg) => { if (!cond) errors.push(msg); };

need(!/[<>:"/\\|?*]/.test(cfg.fileSafeName), 'fileSafeName contains characters invalid on Windows');
need(pkg.productName === cfg.fullName, 'package.json productName differs from app.config.json');
need(pkg.version === cfg.version, 'package.json version differs from app.config.json');
need(pkg.main === 'desktop/main.cjs', 'package.json main must be desktop/main.cjs');
need(builder.productName === cfg.fullName, 'electron-builder productName differs');
need(builder.nsis.shortcutName === cfg.fullName && builder.nsis.uninstallDisplayName === cfg.fullName, 'NSIS shortcut or uninstall name differs');
need(builder.win.executableName === cfg.fileSafeName, 'executableName differs from fileSafeName');
need(/cfg\.fullName/.test(read('desktop/main.cjs')), 'desktop/main.cjs must take the window title from app.config.json');
need(read('src/renderer/index.html').includes(cfg.fullName), 'index.html does not contain the app name');
need(read('README.md').includes(cfg.fullName), 'README.md does not contain the app name');

if (errors.length) { console.error('Name check FAILED:\n - ' + errors.join('\n - ')); process.exit(1); }
console.log('Name check passed: "' + cfg.fullName + '"');
