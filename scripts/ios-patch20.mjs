// Twentieth set of patches: the page may talk to the anonymous statistics service (osteoatlas-stats) and, for the update check of the apps, to the site's version.json,
// and only to those addresses besides cdn.jsdelivr.net. Runs after patch 18, which opens the content policy for cdn.jsdelivr.net.
import fs from 'node:fs';

const HTML = 'src/renderer/index.html';
const MARKER = 'https://pwndatomic.github.io';
const FIND = "connect-src 'self' https://cdn.jsdelivr.net;";
const REPLACE = "connect-src 'self' https://cdn.jsdelivr.net https://osteoatlas-stats.pwndatomic.workers.dev https://pwndatomic.github.io;";

if (!fs.existsSync(HTML)) console.log('::warning title=Patch 20::file missing: ' + HTML);
else {
  const text = fs.readFileSync(HTML, 'utf8');
  if (text.includes(MARKER)) console.log('Patch 20: already there.');
  else if (!text.includes(FIND)) console.log('::warning title=Patch 20::cannot find the connect-src rule in ' + HTML);
  else { fs.writeFileSync(HTML, text.replace(FIND, () => REPLACE)); console.log('Patch 20: 1 applied.'); }
}
