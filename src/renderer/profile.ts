// Your name and anonymous statistics, for the site and the apps (same code).
// - The name is kept on this device only (localStorage) and is never sent anywhere.
// - Statistics: while the page or app is open it tells the statistics service (osteoatlas-stats) that a session is alive. It sends only a random code that exists in memory
//   for this session, the platform (web, ios, android, desktop), the language, the version number, and nothing else: no name, no address, no device number.
//   The service forgets the code 2.5 minutes after the last sign. The country is worked out by the network and only counted. The switch below turns it off.

const STATS_URL = 'https://osteoatlas-stats.pwndatomic.workers.dev';
const VERSION = '1.7.0';
const K_NAME = 'osteo.profile.name';
const K_STATS = 'osteo.profile.stats'; // '0' = off
const K_ASKED = 'osteo.profile.asked';
const BEAT_MS = 90000;

const read = (k: string): string | null => { try { return localStorage.getItem(k); } catch { return null; } };
const write = (k: string, v: string): void => { try { localStorage.setItem(k, v); } catch { /* storage not available */ } };
const erase = (k: string): void => { try { localStorage.removeItem(k); } catch { /* storage not available */ } };

const nl = (): boolean => (navigator.language || 'en').toLowerCase().startsWith('nl');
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

function statsOn(): boolean { return read(K_STATS) !== '0'; }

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
  if (started || !statsOn()) return;
  started = true;
  send(true);
  timer = window.setInterval(() => { if (document.visibilityState === 'visible') send(false); }, BEAT_MS);
}

// ---------------------------------------------------------------- dialog and chip

const CSS = `
.osp-chip{position:fixed;top:calc(env(safe-area-inset-top,0px) + 6px);left:50%;transform:translateX(-50%);z-index:1500;border:1px solid rgba(255,255,255,.14);border-radius:999px;padding:3px 12px;font:600 12px/1.6 system-ui,-apple-system,'Segoe UI',sans-serif;color:#e8edf5;background:rgba(27,34,48,.72);backdrop-filter:blur(6px);box-shadow:0 4px 14px rgba(0,0,0,.28);cursor:pointer;opacity:.82;max-width:60vw;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.osp-chip:hover,.osp-chip:focus-visible{opacity:1}
html[data-theme=light] .osp-chip{color:#2b2a27;background:rgba(255,250,240,.82);border-color:rgba(0,0,0,.14)}
.osp-back{position:fixed;inset:0;z-index:2000;display:flex;align-items:center;justify-content:center;background:rgba(10,14,22,.55);padding:16px}
.osp-card{width:min(420px,100%);border-radius:18px;padding:20px;color:#e8edf5;background:#1b2230;border:1px solid #2a3446;box-shadow:0 18px 50px rgba(0,0,0,.45);font:14px/1.5 system-ui,-apple-system,'Segoe UI',sans-serif}
html[data-theme=light] .osp-card{color:#2b2a27;background:#fffaf0;border-color:#e3d9c6}
.osp-card h2{margin:0 0 6px;font-size:18px}
.osp-card p{margin:0 0 12px;opacity:.85}
.osp-card input[type=text]{width:100%;box-sizing:border-box;padding:10px 12px;border-radius:10px;border:1px solid #3a475e;background:rgba(255,255,255,.06);color:inherit;font:inherit}
html[data-theme=light] .osp-card input[type=text]{border-color:#cdbfa6;background:#fff}
.osp-row{display:flex;gap:10px;align-items:flex-start;margin:14px 0}
.osp-row input{margin-top:4px}
.osp-small{font-size:12px;opacity:.75}
.osp-btns{display:flex;gap:8px;justify-content:flex-end;margin-top:14px;flex-wrap:wrap}
.osp-btns button{border:0;border-radius:10px;padding:9px 16px;font:600 14px system-ui,sans-serif;cursor:pointer;color:inherit;background:rgba(127,127,127,.22)}
.osp-btns button.osp-main{background:#59d2e0;color:#0b1220}
`;

let chip: HTMLButtonElement | null = null;

function ensureCss(): void {
  if (document.getElementById('osp-css')) return;
  const s = document.createElement('style');
  s.id = 'osp-css';
  s.textContent = CSS;
  document.head.appendChild(s);
}

function refreshChip(): void {
  ensureCss();
  if (!chip) {
    chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'osp-chip';
    chip.addEventListener('click', () => openProfile());
    document.body.appendChild(chip);
  }
  const name = read(K_NAME);
  chip.textContent = name ? T('Hallo, ', 'Hello, ') + name : T('Profiel', 'Profile');
  chip.setAttribute('aria-label', T('Profiel en privacy openen', 'Open profile and privacy'));
}

function openProfile(firstRun = false): void {
  ensureCss();
  if (document.querySelector('.osp-back')) return;
  const back = document.createElement('div');
  back.className = 'osp-back';
  const card = document.createElement('form');
  card.className = 'osp-card';
  card.setAttribute('role', 'dialog');
  card.setAttribute('aria-modal', 'true');

  const h = document.createElement('h2');
  h.textContent = firstRun ? T('Welkom bij OsteoAtlas', 'Welcome to OsteoAtlas') : T('Profiel en privacy', 'Profile and privacy');
  const p = document.createElement('p');
  p.textContent = T('Hoe mogen we je noemen? Dat is optioneel. Je naam blijft op dit toestel en wordt nergens naartoe gestuurd.', 'What should we call you? This is optional. Your name stays on this device and is never sent anywhere.');
  const input = document.createElement('input');
  input.type = 'text';
  input.maxLength = 40;
  input.autocomplete = 'off';
  input.placeholder = T('Je naam', 'Your name');
  input.value = read(K_NAME) || '';
  input.setAttribute('aria-label', T('Je naam', 'Your name'));

  const row = document.createElement('label');
  row.className = 'osp-row';
  const box = document.createElement('input');
  box.type = 'checkbox';
  box.checked = statsOn();
  const txt = document.createElement('span');
  txt.textContent = T('Anonieme gebruiksstatistieken delen. Alleen tellers voor het aantal gebruikers nu en in totaal, platform, taal, versie en land. Geen naam, geen adres, geen apparaatnummer.', 'Share anonymous usage statistics. Only counters for the number of users now and in total, platform, language, version and country. No name, no address, no device number.');
  row.appendChild(box);
  row.appendChild(txt);
  const small = document.createElement('div');
  small.className = 'osp-small';
  small.textContent = T('Je kunt dit altijd weer wijzigen door op de knop bovenaan te tikken.', 'You can change this at any time with the button at the top.');

  const btns = document.createElement('div');
  btns.className = 'osp-btns';
  const close = (): void => { back.remove(); };
  const save = document.createElement('button');
  save.type = 'submit';
  save.className = 'osp-main';
  save.textContent = T('Opslaan', 'Save');
  const skip = document.createElement('button');
  skip.type = 'button';
  skip.textContent = firstRun ? T('Overslaan', 'Skip') : T('Sluiten', 'Close');
  btns.appendChild(skip);
  if (!firstRun && read(K_NAME)) {
    const clear = document.createElement('button');
    clear.type = 'button';
    clear.textContent = T('Naam wissen', 'Remove name');
    clear.addEventListener('click', () => { erase(K_NAME); input.value = ''; refreshChip(); });
    btns.appendChild(clear);
  }
  btns.appendChild(save);

  const finish = (store: boolean): void => {
    write(K_ASKED, '1');
    if (store) {
      const name = input.value.trim().slice(0, 40);
      if (name) write(K_NAME, name); else erase(K_NAME);
      if (box.checked) erase(K_STATS); else write(K_STATS, '0');
    }
    refreshChip();
    close();
    if (statsOn()) startStats(); else stopStats();
  };
  card.addEventListener('submit', (e) => { e.preventDefault(); finish(true); });
  skip.addEventListener('click', () => finish(false));
  back.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); finish(false); } });
  back.addEventListener('pointerdown', (e) => { if (e.target === back) finish(false); });

  card.append(h, p, input, row, small, btns);
  back.appendChild(card);
  document.body.appendChild(back);
  window.setTimeout(() => input.focus(), 50);
}

export function startProfile(): void {
  const go = (): void => {
    refreshChip();
    if (read(K_ASKED) === '1') startStats();
    else window.setTimeout(() => openProfile(true), 700);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go, { once: true });
  else go();
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && started) send(false); });
  (window as unknown as { osteoProfile: { open: () => void } }).osteoProfile = { open: () => openProfile() };
}
