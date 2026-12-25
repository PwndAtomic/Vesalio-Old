// Your profile, for the site and the apps (same code).
// - The name, the daily goal and everything in your overview stay on this device (localStorage) and are never sent anywhere.
// - Anonymous statistics: while the page or app is open it tells the statistics service (osteoatlas-stats) that a session is alive. It sends only a random code that exists in memory
//   for this session, the platform (web, ios, android, desktop), the language and the version number: no name, no address, no device number.
//   The service forgets the code 2.5 minutes after the last sign. The country is worked out by the network and only counted. Settings, Profile has the switch.
// A new user is asked for a name once, at the start, in one window that also tells about the statistics. Nothing is sent before that window is closed.
// The settings page (ui/ProfileSection.tsx) uses the functions in the middle.

const STATS_URL = 'https://osteoatlas-stats.pwndatomic.workers.dev';
const VERSION = '1.7.0';
const K_NAME = 'osteo.profile.name';
const K_STATS = 'osteo.profile.stats'; // '0' = off
const K_ASKED = 'osteo.profile.asked'; // the welcome window has been shown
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

// ---------------------------------------------------------------- the welcome window for a new user

function applyTitle(): void {
  const name = getName();
  document.title = name ? 'OsteoAtlas \u00b7 ' + name : 'OsteoAtlas';
}

const CSS = '.osp-back{position:fixed;inset:0;z-index:3000;display:flex;align-items:center;justify-content:center;background:rgba(10,14,22,.62);padding:16px}'
  + '.osp-card{width:min(420px,100%);border-radius:18px;padding:20px;color:#e8edf5;background:#1b2230;border:1px solid #2a3446;box-shadow:0 18px 50px rgba(0,0,0,.45);font:14px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif}'
  + 'html[data-theme=light] .osp-card{color:#2b2a27;background:#fffaf0;border-color:#e3d9c6}'
  + '.osp-card h2{margin:0 0 6px;font-size:18px}.osp-card p{margin:0 0 12px;opacity:.85}'
  + '.osp-card input[type=text]{width:100%;box-sizing:border-box;padding:10px 12px;border-radius:10px;border:1px solid #3a475e;background:rgba(255,255,255,.06);color:inherit;font:inherit}'
  + 'html[data-theme=light] .osp-card input[type=text]{border-color:#cdbfa6;background:#fff}'
  + '.osp-row{display:flex;gap:10px;align-items:flex-start;margin:14px 0 4px}.osp-row input{margin-top:4px}.osp-small{font-size:12px;opacity:.75}'
  + '.osp-btns{display:flex;gap:8px;justify-content:flex-end;margin-top:14px}.osp-btns button{border:0;border-radius:10px;padding:9px 16px;font:600 14px system-ui,sans-serif;cursor:pointer;color:inherit;background:rgba(127,127,127,.22)}'
  + '.osp-btns button.osp-main{background:#59d2e0;color:#0b1220}';

function showWelcome(): void {
  if (document.querySelector('.osp-back')) return;
  if (!document.getElementById('osp-css')) {
    const s = document.createElement('style');
    s.id = 'osp-css';
    s.textContent = CSS;
    document.head.appendChild(s);
  }
  const back = document.createElement('div');
  back.className = 'osp-back';
  const card = document.createElement('form');
  card.className = 'osp-card';
  card.setAttribute('role', 'dialog');
  card.setAttribute('aria-modal', 'true');

  const h = document.createElement('h2');
  h.textContent = T('Welkom bij OsteoAtlas', 'Welcome to OsteoAtlas');
  const p = document.createElement('p');
  p.textContent = T('Hoe mogen we je noemen? Dat is optioneel. Je naam blijft op dit toestel en wordt nergens naartoe gestuurd.', 'What should we call you? This is optional. Your name stays on this device and is never sent anywhere.');
  const input = document.createElement('input');
  input.type = 'text';
  input.maxLength = 40;
  input.autocomplete = 'off';
  input.placeholder = T('Je naam', 'Your name');
  input.value = getName();
  input.setAttribute('aria-label', T('Je naam', 'Your name'));

  const row = document.createElement('label');
  row.className = 'osp-row';
  const box = document.createElement('input');
  box.type = 'checkbox';
  box.checked = statsEnabled();
  const txt = document.createElement('span');
  txt.textContent = T('Anonieme gebruiksstatistieken delen: alleen tellers voor het aantal gebruikers nu en in totaal, platform, taal, versie en land. Geen naam, geen adres, geen apparaatnummer.', 'Share anonymous usage statistics: only counters for the number of users now and in total, platform, language, version and country. No name, no address, no device number.');
  row.append(box, txt);
  const small = document.createElement('div');
  small.className = 'osp-small';
  small.textContent = T('Dit kun je altijd wijzigen bij Instellingen, Profiel.', 'You can change this at any time in Settings, Profile.');

  const btns = document.createElement('div');
  btns.className = 'osp-btns';
  const skip = document.createElement('button');
  skip.type = 'button';
  skip.textContent = T('Overslaan', 'Skip');
  const save = document.createElement('button');
  save.type = 'submit';
  save.className = 'osp-main';
  save.textContent = T('Doorgaan', 'Continue');
  btns.append(skip, save);

  let done = false;
  const finish = (store: boolean): void => {
    if (done) return;
    done = true;
    write(K_ASKED, '1');
    if (store) {
      setName(input.value);
      if (box.checked) erase(K_STATS); else write(K_STATS, '0');
    }
    back.remove();
    if (statsEnabled()) startStats(); else stopStats();
  };
  card.addEventListener('submit', (e) => { e.preventDefault(); finish(true); });
  skip.addEventListener('click', () => finish(false));
  back.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); finish(false); } });

  card.append(h, p, input, row, small, btns);
  back.appendChild(card);
  document.body.appendChild(back);
  window.setTimeout(() => input.focus(), 60);
}

export function startProfile(): void {
  applyTitle();
  const go = (): void => {
    if (read(K_ASKED) === '1') startStats();
    else window.setTimeout(showWelcome, 600);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go, { once: true });
  else go();
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && started) send(false); });
}
