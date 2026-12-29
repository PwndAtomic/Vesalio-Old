// Fourteenth browser patch.
// 1. The last step of the 3D tour points at the Layers button (the round button on a computer, the Layers tab on a phone) and not at the left panel.
// 2. A new visitor sees no open bars: the left panel and the info panel start closed.
// 3. With the left panel closed the tour card sits on the left, next to the rail.
// 4. Statistics: error details (trackError), ?owner=1 switches the statistics off for this browser, extras/insight.ts is started.
// 5. Tour on a phone: touch-only instructions, selection also read from the selection card, the pinch step needs a real change of finger distance, the same phone breakpoint as usePhone,
//    a ResizeObserver for the layout, a Back button, anonymous step counts (tour3d_s1 ...).
// 6. guards.ts and index.html: the page itself may be zoomed; pinch and gesture blocking only applies on the 3D view (.viewer).
import fs from 'node:fs';

const TOUR = 'src/renderer/extras/tour3d.ts';
const APP = 'src/renderer/App.tsx';
const PROFILE = 'src/renderer/profile.ts';
const GUARDS = 'src/renderer/guards.ts';
const HTML = 'src/renderer/index.html';
const FAB = "const f = document.querySelector('.web-layers-fab') ?? [...document.querySelectorAll('.tabbar .tab, .m2-tabs button')].find((b) => /lagen|layers/i.test(b.textContent ?? '')) ?? null; ";
const PATCHES = [
  {
    file: TOUR,
    marker: "focus: () => { const f = document.querySelector('.web-layers-fab') ??",
    find: "focus: () => { const s = document.querySelector('.sidebar'); return s ? [s] : [...document.querySelectorAll('.float-toolbar .ft-btn')].slice(0, 1); },",
    replace: "focus: () => { " + FAB + "if (f && f.getBoundingClientRect().width > 4) return [f, ...document.querySelectorAll('.web-layers-dock.is-open')]; const s = document.querySelector('.sidebar'); return s ? [s] : [...document.querySelectorAll('.float-toolbar .ft-btn')].slice(0, 1); },",
  },
  {
    file: TOUR,
    marker: "rings: () => { const f = document.querySelector('.web-layers-fab') ??",
    find: "rings: () => { const s = document.querySelector('.sidebar'); return s ? [] : [...document.querySelectorAll('.float-toolbar .ft-btn')].slice(0, 1); },",
    replace: "rings: () => { " + FAB + "if (f && f.getBoundingClientRect().width > 4) return [f]; const s = document.querySelector('.sidebar'); return s ? [] : [...document.querySelectorAll('.float-toolbar .ft-btn')].slice(0, 1); },",
  },
  {
    file: TOUR,
    marker: 'Open Lagen met de ronde knop linksonder',
    find: "nl: 'Open Lagen links (op een telefoon: onderaan)', en: 'Open Layers on the left (on a phone: at the bottom)'",
    replace: "nl: 'Open Lagen met de ronde knop linksonder (op een telefoon: onderaan)', en: 'Open Layers with the round button at the bottom left (on a phone: at the bottom)'",
  },
  {
    file: APP,
    marker: 'infoOpen: false }));',
    find: 'infoOpen: window.innerWidth > 760 }));',
    replace: 'infoOpen: false }));',
  },
  {
    file: APP,
    marker: 'useState(false); // browser version: every bar starts closed',
    find: 'useState(() => window.innerWidth > 760); // on a phone the side panels start closed',
    replace: 'useState(false); // browser version: every bar starts closed',
  },
  {
    file: TOUR,
    marker: "const left = s.id !== 'layers' && (sbRight >= 280 || !sb);",
    find: "const left = s.id !== 'layers' && sbRight >= 280;",
    replace: "const left = s.id !== 'layers' && (sbRight >= 280 || !sb);",
  },
  {
    file: TOUR,
    marker: 'left && sbRight >= 280 ? sbRight - 24 : 380',
    find: 'left ? sbRight - 24 : 380',
    replace: 'left && sbRight >= 280 ? sbRight - 24 : 380',
  },
  {
    file: TOUR,
    marker: "'left:' + (sb ? 12 : 72) + 'px;right:auto'",
    find: "(left ? 'left:12px;right:auto' : 'right:12px;left:auto')",
    replace: "(left ? 'left:' + (sb ? 12 : 72) + 'px;right:auto' : 'right:12px;left:auto')",
  },
  {
    file: PROFILE,
    marker: 'const pendingEr:',
    find: 'const pendingEs: Record<string, number> = {};',
    replace: 'const pendingEs: Record<string, number> = {};\nconst pendingEr: Array<Record<string, string>> = []; // error details (where and what), sent with the next beat',
  },
  {
    file: PROFILE,
    marker: 'export function trackError',
    find: '/** Where the visitor came from, as a class. */',
    replace: '/** Keeps the details of one error (kind, where, what, screen, last button); at most 6 wait for the next beat. */\nexport function trackError(e: Record<string, string>): void {\n  if (!started || !statsEnabled() || pendingEr.length >= 6) return;\n  pendingEr.push(e);\n}\n\n/** Where the visitor came from, as a class. */',
  },
  {
    file: PROFILE,
    marker: '...(pendingEr.length',
    find: '...(first ? classes() : {}), ...takePending() }),',
    replace: '...(first ? classes() : {}), ...takePending(), ...(pendingEr.length ? { er: pendingEr.splice(0, 3) } : {}) }),',
  },
  {
    file: PROFILE,
    marker: "read('osteo.owner') !== '1'",
    find: "export function statsEnabled(): boolean { return read(K_STATS) !== '0'; }",
    replace: "export function statsEnabled(): boolean { return read(K_STATS) !== '0' && read('osteo.owner') !== '1'; }",
  },
  {
    file: PROFILE,
    marker: "get('owner')",
    find: 'erase(K_OLD_NAME); // no names are kept any more',
    replace: "erase(K_OLD_NAME); // no names are kept any more\n  // the owner's own browser is not counted: add ?owner=1 to the address once (?owner=0 puts it back)\n  try { const q = new URLSearchParams(location.search).get('owner'); if (q === '1') write('osteo.owner', '1'); else if (q === '0') erase('osteo.owner'); } catch { /* no address bar */ }",
  },
  {
    file: PROFILE,
    marker: 'extras/insight',
    find: "void import('./extras/usage').then((m) => m.startUsage()).catch(() => undefined);",
    replace: "void import('./extras/usage').then((m) => m.startUsage()).catch(() => undefined);\n  void import('./extras/insight').then((m) => m.startInsight()).catch(() => undefined);",
  },
  // ---- 5. the tour on a phone
  {
    file: TOUR,
    marker: '/*m14t*/',
    find: 'for (const o of s.opts) {',
    replace: String.raw`for (const o of s.opts) {
      if (coarse() && /^(\u{1F5B1}\uFE0F|\u2328\uFE0F)$/u.test(o.icon)) continue; /*m14t*/`,
  },
  {
    file: TOUR,
    marker: '/*m14k*/',
    find: "const tx = document.createElement('span'); tx.textContent = T(o.nl, o.en);",
    replace: String.raw`const tx = document.createElement('span'); tx.textContent = coarse() ? T(o.nl, o.en).replace(/\s*\((?:Ctrl\+K|knop of L|button or L)\)/, '') : T(o.nl, o.en); /*m14k*/`,
  },
  {
    file: TOUR,
    marker: '/*m14s*/',
    find: "const latinNow = (): string => (document.querySelector('.info-panel .latin-name')?.childNodes[0]?.textContent ?? '').trim();",
    replace: "const latinNow = (): string => ((document.querySelector('.info-panel .latin-name')?.childNodes[0] ?? document.querySelector('.peek strong, .m2-peek strong'))?.textContent ?? '').trim(); /*m14s*/",
  },
  {
    file: TOUR,
    marker: '/*m14z*/',
    find: "on('pointermove', () => { if (down.size >= 2) done(); }, cap);",
    replace: "const pos = new Map<number, { x: number; y: number }>(); let d0 = 0; /*m14z*/\n    on('pointermove', (e) => { if (down.has(e.pointerId)) pos.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (down.size < 2) { d0 = 0; return; } const pts = [...pos.entries()].filter(([id]) => down.has(id)).map(([, v]) => v); if (pts.length < 2) return; const d = Math.hypot(pts[0]!.x - pts[1]!.x, pts[0]!.y - pts[1]!.y); if (!d0) d0 = d; else if (Math.abs(d - d0) > 40) done(); }, cap);",
  },
  {
    file: TOUR,
    marker: 'coarse() && W <= 1100',
    find: 'if (W < 760) {',
    replace: 'if (W < 760 || (coarse() && W <= 1100)) {',
  },
  {
    file: TOUR,
    marker: '__tr3ro = o',
    find: 'layoutTimer = window.setInterval(layout, 500);',
    replace: 'layoutTimer = window.setInterval(layout, 1500); try { const w = window as unknown as { __tr3ro?: ResizeObserver }; w.__tr3ro?.disconnect(); const o = new ResizeObserver(() => layout()); o.observe(document.body); w.__tr3ro = o; } catch { /* no ResizeObserver */ }',
  },
  {
    file: TOUR,
    marker: '/*m14c*/',
    find: 'window.clearInterval(layoutTimer);',
    replace: "window.clearInterval(layoutTimer); (window as unknown as { __tr3ro?: ResizeObserver }).__tr3ro?.disconnect(); /*m14c*/",
  },
  {
    file: TOUR,
    marker: '/*m14b*/',
    find: 'card.append(top, title);',
    replace: "if (step > 0) { const bk = document.createElement('button'); bk.type = 'button'; bk.textContent = '‹'; bk.setAttribute('aria-label', T('Vorige stap', 'Previous step')); bk.style.cssText = 'flex:none;min-width:44px;min-height:36px;border:0;border-radius:10px;background:rgba(160,190,255,.14);color:inherit;font-size:20px;cursor:pointer'; bk.addEventListener('click', () => go(step - 1)); top.prepend(bk); } /*m14b*/\n  card.append(top, title);",
  },
  {
    file: TOUR,
    marker: "count('tour3d_s' + (n + 1));",
    find: 'step = n;\n  const s = STEPS[step]!;',
    replace: "step = n;\n  count('tour3d_s' + (n + 1));\n  const s = STEPS[step]!;",
  },
  // ---- 6. the page may be zoomed; blocking only on the 3D view
  {
    file: GUARDS,
    marker: "closest?.('.viewer')) e.preventDefault(); };",
    find: 'const stop = (e: Event): void => { e.preventDefault(); };',
    replace: "const stop = (e: Event): void => { if ((e.target as Element | null)?.closest?.('.viewer')) e.preventDefault(); };",
  },
  {
    file: GUARDS,
    marker: 'touches.length > 1 && (e.target',
    find: 'if (e.touches.length > 1) e.preventDefault(); }, { passive: false });',
    replace: "if (e.touches.length > 1 && (e.target as Element | null)?.closest?.('.viewer')) e.preventDefault(); }, { passive: false });",
  },
  {
    file: HTML,
    marker: 'viewport-fit=cover" />',
    find: ', maximum-scale=1.0, user-scalable=no',
    replace: '',
  },
];

let applied = 0, there = 0;
for (const p of PATCHES) {
  if (!fs.existsSync(p.file)) { console.log('::warning title=Web patch 14::file missing: ' + p.file); continue; }
  const text = fs.readFileSync(p.file, 'utf8');
  if (text.includes(p.marker)) { there++; continue; }
  if (!text.includes(p.find)) { console.log('::warning title=Web patch 14::cannot find in ' + p.file + ': ' + p.find.slice(0, 80)); continue; }
  fs.writeFileSync(p.file, text.replace(p.find, () => p.replace));
  applied++;
}
console.log('Web patch 14: ' + applied + ' applied, ' + there + ' already there.');
