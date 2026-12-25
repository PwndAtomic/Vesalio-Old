// Downloads the licence texts that fetch-licenses.mjs does not cover (Anatomy Standard: CC BY-NC 4.0; Live Anatomy Atlas code option: GPL-3.0) into LICENSES/.
// Failures are not fatal: a "<name>.URL.txt" file with the official link is written instead.
import fs from 'node:fs';
import https from 'node:https';
import path from 'node:path';

const dir = path.join(process.cwd(), 'LICENSES');
fs.mkdirSync(dir, { recursive: true });
const LIST = [
  ['CC-BY-NC-4.0.txt', ['https://creativecommons.org/licenses/by-nc/4.0/legalcode.txt'], 'https://creativecommons.org/licenses/by-nc/4.0/legalcode'],
  ['GPL-3.0.txt', ['https://www.gnu.org/licenses/gpl-3.0.txt'], 'https://www.gnu.org/licenses/gpl-3.0.html'],
];

function get(url, hops = 0) {
  return new Promise((resolve, reject) => {
    const req = https.get(url, { headers: { 'user-agent': 'OsteoAtlas-build' }, timeout: 20000 }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location && hops < 5) { res.resume(); resolve(get(new URL(res.headers.location, url).toString(), hops + 1)); return; }
      if (res.statusCode !== 200) { res.resume(); reject(new Error('HTTP ' + res.statusCode)); return; }
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    });
    req.on('timeout', () => req.destroy(new Error('timeout')));
    req.on('error', reject);
  });
}

let ok = 0, failed = 0;
for (const [file, urls, official] of LIST) {
  let done = false;
  for (const url of urls) {
    try {
      const text = (await get(url)).trim();
      if (text.length < 1500) throw new Error('answer too short');
      fs.writeFileSync(path.join(dir, file), `Source: ${url}\nDownloaded by scripts/fetch-extra-licenses.mjs\n\n${text}\n`);
      fs.rmSync(path.join(dir, file.replace(/\.txt$/, '.URL.txt')), { force: true });
      done = true; ok++; console.log('downloaded ' + file);
      break;
    } catch (e) { console.warn(`WARNING: ${file} from ${url}: ${e.message}`); }
  }
  if (!done) { failed++; fs.writeFileSync(path.join(dir, file.replace(/\.txt$/, '.URL.txt')), `The license text could not be downloaded.\nRead it here: ${official}\n`); }
}
console.log(`Extra licences: ${ok} downloaded, ${failed} replaced by a link file`);
