// Your profile, for the site and the apps (same code).
// - The name, the daily goal and everything in your overview stay on this device (localStorage) and are never sent anywhere.
// - Anonymous statistics: while the page or app is open it tells the statistics service (osteoatlas-stats) that a session is alive. It sends only a random code that exists in memory
//   for this session, the platform (web, ios, android, desktop), the language and the version number: no name, no address, no device number.
//   The service forgets the code 2.5 minutes after the last sign. The country is worked out by the network and only counted. Settings, Profile has the switch.
// The settings page (ui/ProfileSection.tsx) uses the functions at the bottom.

const STATS_URL = 'https://osteoatlas-stats.pwndatomic.workers.dev';
const VERSION = '1.7.0';
const K_NAME = 'osteo.profile.name';
const K_STATS = 'osteo.profile.stats'; // '0' = off
const K_NOTICE = 'osteo.profile.notice';
const K_GOAL = 'osteo.profile.goal';
const BEAT_MS = 90000;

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

function randomCode(): string {
  const a = new Uint8Array(12);
  crypto.getRandomValues(a);
  return Array.from(a, (b) => b.toString(16).padStart(2, '0')).join('');
}

let sid = '';
let timer = 0;
let started = false;

export function statsEnabled(): boolean { return read(K_STATS) !== '0'; }

function send(first: boolean): void {
  if (!sid) sid = randomCode();
  const lang = (document.documentElement.lang || navigator.language || 'en').slice(0, 2).toLowerCase();
  try {
    void fetch(STATS_URL + '/ping', {
      method: 'POST',
      mode: 'cors',
      credentials: 'omit',
      keepalive: true,
      headers: { 'Content-Type': 'text/plain' },
      body: JSON.stringify({ sid, first, platform: platform(), lang, version: VERSION }),
    }).catch(() => { /* offline: nothing is sent, nothing is lost */ });
  } catch { /* fetch not available */ }
}

function stopStats(): void {
  if (timer) { window.clearInterval(timer); timer = 0; }
  started = false;
  sid = '';
}

function startStats(): void {
  if (started || !statsEnabled()) return;
  started = true;
  send(true);
  timer = window.setInterval(() => { if (document.visibilityState === 'visible') send(false); }, BEAT_MS);
}

// ---------------------------------------------------------------- what Settings, Profile uses

export function getName(): string { return read(K_NAME) || ''; }

export function setName(name: string): void {
  const clean = name.replace(/[\u0000-\u001f]/g, '').trim().slice(0, 40);
  if (clean) write(K_NAME, clean); else erase(K_NAME);
  applyTitle();
}

export function setStatsEnabled(on: boolean): void {
  write(K_NOTICE, '1');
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

// ---------------------------------------------------------------- start

function applyTitle(): void {
  const name = getName();
  document.title = name ? 'OsteoAtlas \u00b7 ' + name : 'OsteoAtlas';
}

/** One quiet notice, shown once, before the first sign of life is sent. */
function showNotice(): void {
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
  const close = (): void => { if (done) return; done = true; box.remove(); write(K_NOTICE, '1'); startStats(); };
  ok.addEventListener('click', close);
  box.append(msg, ok);
  document.body.appendChild(box);
  window.setTimeout(close, 20000);
}

export function startProfile(): void {
  applyTitle();
  const go = (): void => {
    if (!statsEnabled()) { write(K_NOTICE, '1'); return; }
    if (read(K_NOTICE) === '1') startStats(); else window.setTimeout(showNotice, 1500);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go, { once: true });
  else go();
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && started) send(false); });
}
