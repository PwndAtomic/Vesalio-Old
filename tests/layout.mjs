// Layout tests for several screen sizes (run in GitHub Actions: .github/workflows/layout-tests.yml, or locally: build with node scripts/web-prepare.mjs, serve www-web, then BASE_URL=http://localhost:4173/ node tests/layout.mjs).
// Needs Playwright (npm i --no-save playwright && npx playwright install chromium). For every screen size it checks:
//   1. the page starts and throws no script error;
//   2. nothing sticks out sideways (no horizontal page scroll);
//   3. touch screens: the main buttons are at least 44 px high;
//   4. phones: Settings (More tab) opens, has its rows, and fits the width of the screen;
//   5. computers: the side panel handle exists, a drag changes the width, the width is saved and kept after a reload;
//   6. computers: a right-click on a structure in the list opens the context menu.
// The welcome dialog (and the tour that follows it) is closed first, as a person would: otherwise the backdrop catches every click ("modal-backdrop intercepts pointer events").
// A check that cannot run (an element is not there) is reported as skipped, not as passed. Screenshots go to test-results/. The exit code is 1 when a check fails.
import { chromium } from 'playwright';
import fs from 'node:fs';

const BASE = process.env.BASE_URL || 'http://localhost:4173/';
const PHONE_UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';
const SIZES = [
  { name: 'phone-small', w: 320, h: 568, touch: true, phone: true },
  { name: 'phone', w: 390, h: 844, touch: true, phone: true },
  { name: 'phone-landscape', w: 844, h: 390, touch: true, phone: true },
  { name: 'tablet', w: 768, h: 1024, touch: true, phone: false },
  { name: 'laptop', w: 1280, h: 800, touch: false, phone: false },
  { name: 'desktop', w: 1920, h: 1080, touch: false, phone: false },
];
const results = [];
const rec = (size, check, status, detail = '') => { results.push({ size, check, status, detail }); };
fs.mkdirSync('test-results', { recursive: true });

const SKIP_WORDS = /^(Overslaan|Skip|Sluiten|Close|Later|Niet nu|Not now|Begin|Start|Begrepen|Got it|OK|Klaar|Done|Doorgaan|Continue|Verder)\b/i;

/** Closes the welcome dialog, the keyboard overview and the tour, like a person would. */
async function dismissIntro(page) {
  for (let round = 0; round < 6; round++) {
    const open = (await page.locator('.modal-backdrop').count()) + (await page.locator('.tr3-dim').count()) + (await page.locator('.ex18-back').count());
    if (!open) return;
    await page.keyboard.press('Escape');
    await page.waitForTimeout(250);
    const still = (await page.locator('.modal-backdrop').count()) + (await page.locator('.ex18-back').count());
    if (!still) continue;
    const buttons = page.locator('.modal-backdrop button');
    const n = await buttons.count();
    let clicked = false;
    for (let i = 0; i < n && !clicked; i++) {
      const b = buttons.nth(i);
      const label = ((await b.innerText().catch(() => '')) || (await b.getAttribute('aria-label').catch(() => '')) || '').trim();
      if (SKIP_WORDS.test(label) && (await b.isVisible().catch(() => false))) { await b.click({ timeout: 3000 }).catch(() => undefined); clicked = true; }
    }
    if (!clicked && n) await buttons.last().click({ timeout: 3000 }).catch(() => undefined);
    await page.waitForTimeout(300);
  }
}

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });

for (const s of SIZES) {
  const ctx = await browser.newContext({ viewport: { width: s.w, height: s.h }, hasTouch: s.touch, isMobile: s.touch, deviceScaleFactor: 2, ...(s.phone ? { userAgent: PHONE_UA } : {}) });
  const page = await ctx.newPage();
  // Delayed release/help notices may open after the initial welcome or after reload.
  await page.addLocatorHandler(page.locator('.ex18-back:visible').last(), async () => {
    // Use the dialog's Escape handler without moving the pointer during a drag.
    await page.keyboard.press('Escape');
  });
  await page.addLocatorHandler(page.getByRole('button',{name:/^(Skip tour|Rondleiding overslaan)$/i}), async skip=>{
    await skip.click({timeout:5000});
  });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e.message || e)));
  try {
    await page.goto(BASE, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForSelector('.app', { timeout: 60000 });
    await page.waitForTimeout(2500);
  } catch (e) {
    rec(s.name, 'starts', 'fail', 'the app did not start: ' + String(e.message).split('\n')[0]);
    await ctx.close();
    continue;
  }
  rec(s.name, 'starts', errors.length ? 'fail' : 'pass', errors.slice(0, 2).join(' | '));

  const over = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth }));
  rec(s.name, 'no sideways scroll', over.sw <= over.iw + 1 ? 'pass' : 'fail', `scrollWidth ${over.sw} > width ${over.iw}`);

  await dismissIntro(page);

  if (s.touch) {
    const small = await page.evaluate(() => {
      const out = [];
      for (const el of document.querySelectorAll('.tab, .tabs button, .primary, .chip, .segmented button, select, input[type="text"]')) {
        if (el.closest('.ptop-crumbs')) continue;
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) continue;
        if (r.height < 43.5) out.push((el.className || el.tagName) + ' ' + Math.round(r.height) + 'px');
      }
      return out;
    });
    rec(s.name, 'touch targets >= 44 px', small.length ? 'fail' : 'pass', small.slice(0, 5).join(', '));
  }

  if (s.phone) {
    const more = page.locator('.m2-tabs button:visible, .tabbar .tab:visible').filter({hasText:/Meer|More/i}).first();
    await more.waitFor({timeout:10000}).catch(()=>{});
    if (await more.count()) {
      await more.click();
      const settings = page.getByRole('button',{name:/^(Instellingen|Settings)(\s*›)?$/i}).first();
      await settings.waitFor({timeout:5000}).catch(()=>{});
      if (await settings.count()) {
        await settings.click();
        try {
          await page.waitForSelector('.modal:has(#settings-title)', { timeout: 5000 });
          const m = await page.evaluate(() => {
            const modal = document.querySelector('.modal:has(#settings-title)');
            const r = modal.getBoundingClientRect();
            return { rows: modal.querySelectorAll('.form-row').length, right: r.right, iw: window.innerWidth, inner: modal.scrollWidth - modal.clientWidth };
          });
          const ok = m.rows >= 5 && m.right <= m.iw + 1 && m.inner <= 1;
          rec(s.name, 'Settings opens and fits', ok ? 'pass' : 'fail', `rows ${m.rows}, right edge ${Math.round(m.right)} of ${m.iw}, sideways overflow ${m.inner}`);
        } catch { rec(s.name, 'Settings opens and fits', 'fail', 'no dialog appeared'); }
        await page.screenshot({ path: `test-results/${s.name}-settings.png` });
      } else rec(s.name, 'Settings opens and fits', 'fail', 'no Settings entry found in the More tab');
    } else rec(s.name, 'Settings opens and fits', 'fail', 'no More tab found');
  }

  if (!s.touch && s.w >= 900) {
    const openRegions = async () => {
      const rail = page.locator('.web-rail').getByRole('button',{name:/^Regio/i}).first();
      await rail.waitFor({timeout:10000});
      if (await rail.getAttribute('aria-pressed')!=='true') await rail.click();
      await page.locator('.sidebar').waitFor();
    };
    await openRegions();
    const handle = page.locator('.vs-resize[aria-label*="linkerpaneel"],.vs-resize[aria-label*="left panel"]').first();
    await handle.waitFor({timeout:6000}).catch(()=>{});
    if (await handle.count()) {
      const before = await page.evaluate(() => document.querySelector('.sidebar')?.getBoundingClientRect().width ?? 0);
      await handle.hover();
      const box = await handle.boundingBox();
      if (box && before) {
        await handle.hover();
        await page.mouse.down();
        await page.mouse.move(box.x + box.width / 2 + 60, box.y + box.height / 2, { steps: 6 });
        await page.mouse.up();
        await page.waitForFunction(()=>localStorage.getItem('osteo.ui.panels')?.includes('sidebarW'),null,{timeout:3000}).catch(()=>{});
        const after = await page.evaluate(() => document.querySelector('.sidebar')?.getBoundingClientRect().width ?? 0);
        const saved = await page.evaluate(() => localStorage.getItem('osteo.ui.panels'));
        rec(s.name, 'panel drag changes the width', after > before + 20 ? 'pass' : 'fail', `${Math.round(before)} -> ${Math.round(after)} px`);
        rec(s.name, 'panel width is saved', saved && saved.includes('sidebarW') ? 'pass' : 'fail', String(saved));
        await page.reload({ waitUntil: 'domcontentloaded' });
        await page.waitForSelector('.web-rail'); await dismissIntro(page); await openRegions();
        await handle.waitFor({timeout:8000});
        await page.waitForFunction(width=>Math.abs(document.querySelector('.sidebar').getBoundingClientRect().width-width)<3,after,{timeout:5000}).catch(()=>{});
        const again = await page.evaluate(() => document.querySelector('.sidebar')?.getBoundingClientRect().width ?? 0);
        rec(s.name, 'panel width kept after reload', Math.abs(again - after) < 3 ? 'pass' : 'fail', `${Math.round(after)} -> ${Math.round(again)} px`);
      } else rec(s.name, 'panel drag changes the width', 'fail', 'handle has no box');
    } else rec(s.name, 'panel drag changes the width', 'fail', 'no side panel handle (no left panel on the start screen)');

    await dismissIntro(page);
    await openRegions();
    const row = page.locator('.sidebar .tree-btn.leaf').first();
    const toggles = page.locator('.sidebar .region-row .twisty');
    await toggles.first().waitFor({timeout:10000});
    for(let i=0;i<await toggles.count() && !await row.count();i++) await toggles.nth(i).click();
    if (await row.count()) {
      await row.click({ button: 'right' });
      const shown = await page.locator('.vs-menu').waitFor({timeout:4000}).then(()=>true,()=>false);
      rec(s.name, 'context menu on a structure', shown ? 'pass' : 'fail', shown ? '' : 'no menu after a right-click');
      await page.keyboard.press('Escape');
    } else rec(s.name, 'context menu on a structure', 'fail', 'no structure list on screen');
  }

  await page.screenshot({ path: `test-results/${s.name}.png` });
  await ctx.close();
  console.log(s.name,results.filter(r=>r.size===s.name).map(r=>r.status+' '+r.check+' '+r.detail).join('; '));
}
await browser.close();

const mark = { pass: 'PASS', fail: 'FAIL', skip: 'skip' };
for (const r of results) console.log(`${mark[r.status]}  ${r.size.padEnd(16)} ${r.check}${r.detail ? '  (' + r.detail + ')' : ''}`);
const failed = results.filter((r) => r.status === 'fail');
console.log(`\n${results.filter((r) => r.status === 'pass').length} passed, ${failed.length} failed, ${results.filter((r) => r.status === 'skip').length} skipped.`);
fs.writeFileSync('test-results/summary.json', JSON.stringify(results, null, 2));
process.exit(failed.length ? 1 : 0);
