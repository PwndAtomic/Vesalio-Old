import fs from 'node:fs';
import path from 'node:path';

const output = 'anatavio-redirect';
const source = 'www-web';
const base = 'https://pwndatomic.github.io/anatavio/';
const page = `<!doctype html>
<html lang="nl"><meta charset="utf-8"><title>Anatavio</title>
<meta name="robots" content="noindex,follow">
<p><a id="destination" href="${base}">Open Anatavio</a></p>
<script>
const relative = location.pathname.replace(/^\\/Vesalio(?:-Old)?\\/?/i, '').replace(/^\\/+/, '');
const target = new URL('${base}');
target.pathname += relative;
target.search = location.search;
target.hash = location.hash;
document.getElementById('destination').href = target.href;
location.replace(target.href);
</script></html>`;

for (const entry of fs.readdirSync(source, { recursive: true, withFileTypes: true })) {
  if (!entry.isFile() || !entry.name.endsWith('.html')) continue;
  const relative = path.relative(source, path.join(entry.parentPath, entry.name));
  const destination = path.join(output, relative);
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.writeFileSync(destination, page);
}
fs.writeFileSync(path.join(output, '404.html'), page);
fs.writeFileSync(path.join(output, '.nojekyll'), '');
fs.copyFileSync(path.join(source, 'version.json'), path.join(output, 'version.json'));
fs.writeFileSync(path.join(output, 'sw.js'), `self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',event=>event.waitUntil(self.registration.unregister()));\n`);
