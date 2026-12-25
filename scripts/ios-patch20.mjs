// Twentieth set of patches: the page may talk to the anonymous statistics service (osteoatlas-stats), and only to that address besides cdn.jsdelivr.net.
// Runs after patch 18, which opens the content policy for cdn.jsdelivr.net.
import fs from 'node:fs';

const HTML = 'src/renderer/index.html';
const MARKER = 'osteoatlas-stats.pwndatomic.workers.dev';
const FIND = "connect-src 'self' https://cdn.jsdelivr.net;";
const REPLACE = "connect-src 'self' https://cdn.jsdelivr.net https://osteoatlas-stats.pwndatomic.workers.dev;";

if (!fs.existsSync(HTML)) console.log('::warning title=Patch 20::file missing: ' + HTML);
else {
  const text = fs.readFileSync(HTML, 'utf8');
  if (text.includes(MARKER)) console.log('Patch 20: already there.');
  else if (!text.includes(FIND)) console.log('::warning title=Patch 20::cannot find the connect-src rule in ' + HTML);
  else { fs.writeFileSync(HTML, text.replace(FIND, () => REPLACE)); console.log('Patch 20: 1 applied.'); }
}
