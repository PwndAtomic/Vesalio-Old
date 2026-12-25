// Anonymous statistics and your own daily goal, for the site and the apps (same code).
// - The daily goal and the overview in Settings stay on this device (localStorage) and are never sent anywhere. There is no name and no account.
// - Anonymous statistics: while the page or app is open it tells the statistics service (osteoatlas-stats) every 30 seconds that a session is alive. It sends only a random code that exists in memory
//   for this session, the platform (web, ios, android, desktop), the kind of screen (phone, tablet, computer), the theme (light or dark), the language and the version number: no address, no device number.
//   The service forgets the code 90 seconds after the last sign. Country and province are worked out by the network and only counted. Settings, Profile has the switch and a test button.
// A new user sees one short notice about this before anything is sent.

const STATS_URL = 'https://osteoatlas-stats.pwndatomic.workers.dev';
const VERSION = '1.7.0';
const K_STATS = 'osteo.profile.stats'; // '0' = off
const K_ASKED = 'osteo.profile.asked'; // the notice has been shown
const K_GOAL = 'osteo.profile.goal';
const K_OLD_NAME = 'osteo.profile.name'; // an earlier version kept a name here: removed
const BEAT_MS = 30000;

const read = (k: string): string | null => { try { return localStorage.getItem(k); } catch { return null; } };
const write = (k: string, v: string): void => { try { localStorage.setItem(k, v); } catch { /* storage not available */ } };
const erase = (k: string): void => { try { localStorage.removeItem(k); } catch { /* storage not available */ } };

const nl = (): boolean => (document.documentElement.lang || navigator.language || 'en').toLowerCase().startsWith('nl');
const T = (a: string, b: string): string => (nl() ? a : b);

function platform(): 'web' | 'ios' | 'android' | 'desktop' {
  const ua = navigator.userAgent || '';
  if (ua.includes('Electron')) return 'desktop';
  if (location.protocol === 'capacitor:') return 'ios';
  if (location.hostname === 'localhost' && /Android/i.test(ua)) return 'android';
  return 'web';
}

function device(): 'phone' | 'tablet' | 'desktop' {
  try {
    if (!window.matchMedia('(pointer: coarse)').matches) return 'desktop';
    return Math.min(screen.width, screen.height) < 600 ? 'phone' : 'tablet';
  } catch { return 'desktop'; }
}

function theme(): 'light' | 'dark' { return document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark'; }

function randomCode(): string {
  const a = new Uint8Array(12);
  crypto.getRandomValues(a);
  return Array.from(a, (b) => b.toString(16).padStart(2, '0')).join('');
}

let sid = '';
let timer = 0;
let started = false;

/** What the last message to the statistics service did: code -1 = nothing sent yet, 0 = no connection or blocked, otherwise the HTTP code. */
export interface StatsStatus { ok: boolean; code: number; at: number }
let status: StatsStatus = { ok: false, code: -1, at: 0 };
export function getStatus(): StatsStatus { return status; }

export function statsEnabled(): boolean { return read(K_STATS) !== '0'; }

function send(first: boolean): Promise<void> {
  if (!sid) sid = randomCode();
  const lang = (document.documentElement.lang || navigator.language || 'en').slice(0, 2).toLowerCase();
  try {
    return fetch(STATS_URL + '/ping', {
      method: 'POST',
      mode: 'cors',
      credentials: 'omit',
      keepalive: true,
      headers: { 'Content-Type': 'text/plain' },
      body: JSON.stringify({ sid, first, platform: platform(), device: device(), theme: theme(), lang, version: VERSION }),
    }).then((r) => { status = { ok: r.ok, code: r.status, at: Date.now() }; })
      .catch(() => { status = { ok: false, code: 0, at: Date.now() }; });
  } catch { status = { ok: false, code: 0, at: Date.now() }; return Promise.resolve(); }
}

/** Sends one message now (only when the statistics are on) and returns what came back. Used by the test button in Settings. */
export function testNow(): Promise<StatsStatus> {
  if (!statsEnabled()) return Promise.resolve(status);
  return send(!started && !sid).then(() => status);
}

function stopStats(): void {
  if (timer) { window.clearInterval(timer); timer = 0; }
  started = false;
  sid = '';
}

function startStats(): void {
  if (started || !statsEnabled()) return;
  started = true;
  void send(true);
  timer = window.setInterval(() => { if (document.visibilityState === 'visible') void send(false); }, BEAT_MS);
}

// ---------------------------------------------------------------- what Settings, Profile uses

export function setStatsEnabled(on: boolean): void {
  write(K_ASKED, '1');
  if (on) { erase(K_STATS); startStats(); } else { write(K_STATS, '0'); stopStats(); }
}

export function getGoal(): number {
  const n = Number(read(K_GOAL));
  return Number.isFinite(n) && n >= 1 && n <= 200 ? Math.round(n) : 5;
}

export function setGoal(n: number): void {
  write(K_GOAL, String(Math.min(200, Math.max(1, Math.round(n) || 5))));
}

export interface Overview { learned: number; today: number; streak: number; best: number; favourites: number; recent: number }

const dayKey = (ms: number): string => { const d = new Date(ms); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };

/** Your own numbers, worked out on this device from your saved progress: structures learned, learned today, days in a row, favourites. */
export function readOverview(): Overview {
  const out: Overview = { learned: 0, today: 0, streak: 0, best: 0, favourites: 0, recent: 0 };
  try {
    const raw = JSON.parse(read('osteo.progress') || 'null') as { learned?: Record<string, number>; favorites?: string[]; recent?: string[] } | null;
    if (!raw) return out;
    const times = Object.values(raw.learned || {}).filter((v) => typeof v === 'number');
    out.learned = times.length;
    out.favourites = (raw.favorites || []).length;
    out.recent = (raw.recent || []).length;
    const days = new Set(times.map(dayKey));
    out.today = times.filter((v) => dayKey(v) === dayKey(Date.now())).length;
    let cursor = Date.now();
    if (!days.has(dayKey(cursor))) cursor -= 86400000;
    while (days.has(dayKey(cursor))) { out.streak++; cursor -= 86400000; }
    const sorted = [...days].map((k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d).getTime(); }).sort((a, b) => a - b);
    let run = 0;
    for (let i = 0; i < sorted.length; i++) {
      run = i > 0 && Math.round((sorted[i] - sorted[i - 1]) / 86400000) === 1 ? run + 1 : 1;
      if (run > out.best) out.best = run;
    }
  } catch { /* unreadable progress: all zeros */ }
  return out;
}

// ---------------------------------------------------------------- the one-time notice

function showNotice(): void {
  if (document.querySelector('.osp-note')) return;
  if (!document.getElementById('osp-css')) {
    const s = document.createElement('style');
    s.id = 'osp-css';
    s.textContent = '.osp-note{position:fixed;left:50%;bottom:calc(env(safe-area-inset-bottom,0px) + 14px);transform:translateX(-50%);z-index:2000;display:flex;gap:12px;align-items:center;max-width:min(560px,calc(100vw - 24px));padding:10px 14px;border-radius:14px;border:1px solid #2a3446;background:#1b2230;color:#e8edf5;box-shadow:0 10px 30px rgba(0,0,0,.4);font:13px/1.45 system-ui,-apple-system,"Segoe UI",sans-serif}html[data-theme=light] .osp-note{background:#fffaf0;color:#2b2a27;border-color:#e3d9c6}.osp-note button{border:0;border-radius:9px;padding:7px 14px;font:600 13px system-ui,sans-serif;cursor:pointer;background:#59d2e0;color:#0b1220;flex:none}';
    document.head.appendChild(s);
  }
  const box = document.createElement('div');
  box.className = 'osp-note';
  box.setAttribute('role', 'status');
  const msg = document.createElement('span');
  msg.textContent = T('OsteoAtlas telt anoniem hoeveel mensen de app gebruiken (alleen tellers, geen naam of adres). Uitzetten kan bij Instellingen, Profiel.', 'OsteoAtlas counts anonymously how many people use the app (counters only, no name or address). You can turn it off in Settings, Profile.');
  const ok = document.createElement('button');
  ok.type = 'button';
  ok.textContent = 'OK';
  let done = false;
  const close = (): void => { if (done) return; done = true; box.remove(); write(K_ASKED, '1'); startStats(); };
  ok.addEventListener('click', close);
  box.append(msg, ok);
  document.body.appendChild(box);
  window.setTimeout(close, 20000);
}

export function startProfile(): void {
  erase(K_OLD_NAME); // no names are kept any more
  const go = (): void => {
    if (!statsEnabled()) { write(K_ASKED, '1'); return; }
    if (read(K_ASKED) === '1') startStats(); else window.setTimeout(showNotice, 1200);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go, { once: true });
  else go();
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && started) void send(false); });
  window.addEventListener('focus', () => { if (started) void send(false); });
}
