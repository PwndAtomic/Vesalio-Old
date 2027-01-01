// Browser version: the 3D window looks like Anatomy Studio (light paper stage with a soft gradient). The default theme of the website is light; a saved dark theme is switched to light once, you can pick dark again in Settings.
// Anatomy Standard: the content policy of the page (index.html) only allowed files from the site itself, so the pages and pictures of the data repository on cdn.jsdelivr.net were blocked; that is allowed now.
import fs from 'node:fs';

const NL = String.fromCharCode(10);
const SHIM = 'src/renderer/ios/osteoShim.ts';
const L = (...lines) => lines.join(NL);
const KEYLINE = "const KEY = { settings: 'osteo.settings', progress: 'osteo.progress', session: 'osteo.session', quiz: 'osteo.quiz', anchors: 'osteo.anchors', dutch: 'osteo.dutch' };";

const PATCHES = [
  { file: SHIM, marker: "theme: 'light', nameDisplay", find: "theme: 'dark', nameDisplay", replace: "theme: 'light', nameDisplay" },
  { file: SHIM, marker: 'osteo.webLight', find: KEYLINE, replace: L(KEYLINE,
    "try { if (!studyEmbed() && localStorage.getItem('osteo.webLight') !== '1') { const s = JSON.parse(localStorage.getItem(KEY.settings) ?? '{}') as { theme?: string }; if (s && s.theme === 'dark') { s.theme = 'light'; localStorage.setItem(KEY.settings, JSON.stringify(s)); } localStorage.setItem('osteo.webLight', '1'); } } catch { /* storage not available */ }") },
  { file: 'src/renderer/viewer/engine.ts', marker: 'light: 0xfbfbfa', find: 'light: 0xeeede9', replace: 'light: 0xfbfbfa' },
  { file: 'src/renderer/index.html', marker: 'connect-src \'self\' https://cdn.jsdelivr.net', find: "img-src 'self' data: blob:; connect-src 'self';", replace: "img-src 'self' data: blob: https://cdn.jsdelivr.net; connect-src 'self' https://cdn.jsdelivr.net;" },
];

let applied = 0, skipped = 0;
for (const p of PATCHES) {
  if (!fs.existsSync(p.file)) { console.log('::warning title=Web patch 4::file missing: ' + p.file); continue; }
  const text = fs.readFileSync(p.file, 'utf8');
  if (text.includes(p.marker)) { skipped++; continue; }
  if (!text.includes(p.find)) { console.log('::warning title=Web patch 4::cannot find in ' + p.file + ': ' + p.find.slice(0, 90)); continue; }
  fs.writeFileSync(p.file, text.replace(p.find, () => p.replace));
  applied++;
}
console.log('Web patch 4: ' + applied + ' applied, ' + skipped + ' already there.');
