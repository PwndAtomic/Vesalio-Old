// Twentieth set of patches: the page may talk to the anonymous statistics service (osteoatlas-stats), to the site's version.json (update check of the apps),
// and load the Anatomy Standard data and pictures from jsDelivr and from GitHub itself (raw.githubusercontent.com). Nothing else besides the site itself.
// Runs after patch 18, which opens the content policy for cdn.jsdelivr.net.
import fs from 'node:fs';

const HTML = 'src/renderer/index.html';
const PATCHES = [
  { marker: 'connect-src \'self\' https://cdn.jsdelivr.net https://raw.githubusercontent.com', find: "connect-src 'self' https://cdn.jsdelivr.net;", replace: "connect-src 'self' https://cdn.jsdelivr.net https://raw.githubusercontent.com https://osteoatlas-stats.pwndatomic.workers.dev https://pwndatomic.github.io;" },
  { marker: 'img-src \'self\' data: blob: https://cdn.jsdelivr.net https://raw.githubusercontent.com', find: "img-src 'self' data: blob: https://cdn.jsdelivr.net;", replace: "img-src 'self' data: blob: https://cdn.jsdelivr.net https://raw.githubusercontent.com;" },
];

if (!fs.existsSync(HTML)) console.log('::warning title=Patch 20::file missing: ' + HTML);
else {
  let text = fs.readFileSync(HTML, 'utf8');
  let applied = 0, skipped = 0;
  for (const p of PATCHES) {
    if (text.includes(p.marker)) { skipped++; continue; }
    if (!text.includes(p.find)) { console.log('::warning title=Patch 20::cannot find in ' + HTML + ': ' + p.find.slice(0, 80)); continue; }
    text = text.replace(p.find, () => p.replace);
    applied++;
  }
  fs.writeFileSync(HTML, text);
  console.log('Patch 20: ' + applied + ' applied, ' + skipped + ' already there.');
}
