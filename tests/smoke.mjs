// Smoke test: serves www-web/, opens it in Chromium at desktop and phone size, and checks the things that went wrong before.
// Writes screenshots and summary.json to test-results/. Exit code 1 when something is wrong.
import { chromium, devices } from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve('www-web');
const OUT = path.resolve('test-results');
fs.mkdirSync(OUT, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.glb': 'model/gltf-binary', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2' };

const server = http.createServer((req, res) => {
  const u = decodeURIComponent((req.url || '/').split('?')[0]);
  const f = path.normalize(path.join(ROOT, u === '/' ? 'index.html' : u));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
});
await new Promise((r) => server.listen(4173, r));

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'] });

async function run(name, options) {
  const ctx = await browser.newContext(options);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  const checks = {};
  await page.goto('http://localhost:4173/', { waitUntil: 'load' });
  try { await page.waitForSelector('canvas', { timeout: 60000 }); checks.canvas = true; } catch { checks.canvas = false; }
  try { await page.waitForFunction(() => !!window.__vesalioEngine, null, { timeout: 90000 }); checks.engineExposed = true; } catch { checks.engineExposed = false; }
  await page.waitForTimeout(4000);
  await page.screenshot({ path: `${OUT}/${name}-1-start.png` });

  // the Extra menu must open, fit inside the window and scroll when it is taller
  const launch = page.locator('.ex-launch').first();
  checks.launcher = (await launch.count()) > 0;
  if (checks.launcher) {
    await launch.click({ force: true }).catch(() => undefined);
    await page.waitForTimeout(800);
    const menu = page.locator('.ex-menu').first();
    checks.menuOpens = await menu.isVisible().catch(() => false);
    if (checks.menuOpens) {
      const box = await menu.boundingBox();
      const vp = page.viewportSize();
      checks.menuFits = !!box && !!vp && box.y >= -1 && box.x >= -1 && box.y + box.height <= vp.height + 1 && box.x + box.width <= vp.width + 1;
    }
    await page.screenshot({ path: `${OUT}/${name}-2-extra-menu.png` });
    await page.keyboard.press('Escape');
  }

  // Settings (best effort: the way to it differs between desktop and phone)
  try {
    if (name === 'phone') await page.getByText(/^Meer$|^More$/).first().click({ timeout: 4000 });
    await page.getByText(/^Instellingen$|^Settings$/).first().click({ timeout: 6000 });
    await page.waitForSelector('.modal', { timeout: 6000 });
    await page.waitForTimeout(800);
    await page.screenshot({ path: `${OUT}/${name}-3-settings.png` });
    // every row with a switch: the switch is on the same line as its text, and the text is not against the edge of its card
    checks.settingsRows = await page.evaluate(() => {
      const bad = [];
      let n = 0;
      for (const row of document.querySelectorAll('.modal label.form-row')) {
        const box = row.querySelector('input[type="checkbox"]');
        const text = row.querySelector('span');
        if (!box || !text) continue;
        n++;
        const r = row.getBoundingClientRect(), b = box.getBoundingClientRect(), t = text.getBoundingClientRect();
        const sameLine = b.bottom <= r.bottom + 1 && b.top >= r.top - 1 && Math.abs((b.top + b.bottom) / 2 - (t.top + t.bottom) / 2) < Math.max(t.height, b.height);
        const padded = t.left - r.left >= 8;
        if (!sameLine || !padded) bad.push({ text: (text.textContent || '').slice(0, 40), sameLine, padded });
      }
      return { rows: n, bad };
    });
  } catch { checks.settingsOpened = false; }

  await ctx.close();
  const ok = checks.canvas && checks.engineExposed !== false && errors.filter((e) => e.startsWith('pageerror')).length === 0 && checks.menuFits !== false && !(checks.settingsRows && checks.settingsRows.bad.length > 0);
  return { name, ok: !!ok, checks, errors: errors.slice(0, 20) };
}

const results = [];
results.push(await run('desktop', { viewport: { width: 1440, height: 900 } }));
results.push(await run('phone', { ...devices['iPhone 14'] }));
await browser.close();
server.close();

fs.writeFileSync(`${OUT}/summary.json`, JSON.stringify(results, null, 2));
console.log(JSON.stringify(results, null, 2));
for (const r of results) if (!r.ok) console.log(`::error title=Smoke test ${r.name}::${JSON.stringify(r.checks)} ${r.errors.slice(0, 3).join(' | ')}`);
process.exit(results.every((r) => r.ok) ? 0 : 1);
