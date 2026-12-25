// window.osteo for the web, Windows and phone builds: the same API the old Electron main process offered, kept in the web view
// (localStorage) and the app bundle (data/*.json and models/*.glb served next to index.html).
import type { Bootstrap, LandmarkAnchor, LayerInfo, LayerStatus, LegalBundle, OsteoApi, Settings, Structure } from '../../shared/types';
import { applyOp, defaultProgress, makeExport, parseImport, sanitizeOp, sanitizeProgress, type Progress } from '../../shared/progressModel';
import { sanitizeSession, type Session } from '../../shared/sessionModel';
import { defaultQuizData, sanitizeQuizData, type QuizData } from '../../shared/quizModel';

const KEY = { settings: 'osteo.settings', progress: 'osteo.progress', session: 'osteo.session', quiz: 'osteo.quiz', anchors: 'osteo.anchors', dutch: 'osteo.dutch' };

// iPhone 14 Pro: 6 GB RAM and a web view with its own memory limit, so layers load on demand (not all at once) by default.
const DEFAULT_SETTINGS: Settings = {
  language: 'nl', theme: 'dark', nameDisplay: 'both', backdrop: 'none', accent: 'teal', reduceMotion: 'system', onboardingDone: false, pronunciation: true,
  quality: 'high', sounds: false, showFps: false, parallax: false, cursorGlow: false, preloadAll: false, qualityDefaultV2: true,
};

function read<T>(key: string, fallback: T): T {
  try { const raw = localStorage.getItem(key); return raw ? (JSON.parse(raw) as T) : fallback; } catch { return fallback; }
}
function write(key: string, value: unknown): void {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage full: the data of this session stays in memory only */ }
}
async function json<T>(url: string): Promise<T> {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url}: ${r.status}`);
  return (await r.json()) as T;
}
let present: Set<string> | null = null;
/** The bundle lists its model files in models/manifest.json (made by scripts/ios-prepare.mjs): no download is needed to find out what is there. */
async function exists(url: string): Promise<boolean> {
  if (!present) present = new Set(await json<{ files: string[] }>('models/manifest.json').then((m) => m.files).catch(() => []));
  return present.has(url);
}

// ---- files: save a picture or a backup to the device, and open one
const stamp = (): string => new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-');
const coarse = (): boolean => !!window.matchMedia && window.matchMedia('(pointer: coarse)').matches;

/** A data: address becomes a file without fetch() (the page's content policy does not allow fetching data: addresses). */
function dataUrlToBlob(u: string): Blob {
  const comma = u.indexOf(',');
  const head = u.slice(0, comma), body = u.slice(comma + 1);
  const mime = /^data:([^;,]+)/.exec(head)?.[1] ?? 'image/png';
  if (!/;base64/.test(head)) return new Blob([decodeURIComponent(body)], { type: mime });
  const bin = atob(body);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type: mime });
}
function download(blob: Blob, name: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name; a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 30000);
}
function pickTextFile(): Promise<string | null> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json,text/plain';
    input.onchange = () => { const f = input.files?.[0]; if (!f) { resolve(null); return; } void f.text().then(resolve, () => resolve(null)); };
    input.addEventListener('cancel', () => resolve(null));
    input.click();
  });
}

// ---- presentation mode = real full screen of the page
const fsListeners = new Set<(on: boolean) => void>();
if (typeof document !== 'undefined') document.addEventListener('fullscreenchange', () => { const on = !!document.fullscreenElement; fsListeners.forEach((f) => f(on)); });

interface LayerDef {
  id: LayerInfo['id']; latin: string; dutch: string; english: string; order: number; dataFile: string;
  modelFile: string; modelFolder: string; availability: string; unavailableReason: string | null; extraModelFiles?: string[];
}

async function loadLayers(): Promise<LayerInfo[]> {
  const dutch = read<Record<string, string>>(KEY.dutch, {});
  const defs = (await json<{ layers: LayerDef[] }>('data/layers.json')).layers.sort((a, b) => a.order - b.order);
  return Promise.all(defs.map(async (def): Promise<LayerInfo> => {
    let structures: Structure[] = [];
    try { structures = (await json<{ structures: Structure[] }>(`data/${def.dataFile}`)).structures; } catch { /* layer without data */ }
    for (const st of structures) { const own = dutch[st.id]; if (own) st.dutch = own; }
    const url = `models/${def.modelFolder}/${def.modelFile}`;
    const there = await exists(url);
    const status: LayerStatus = there ? 'ready' : def.availability === 'not-available' ? 'not-available' : 'models-missing';
    const extra: string[] = [];
    if (there) for (const f of def.extraModelFiles ?? []) { const u = `models/${def.modelFolder}/${f}`; if (await exists(u)) extra.push(u); }
    return {
      id: def.id, latin: def.latin, dutch: def.dutch, english: def.english, order: def.order, modelFile: def.modelFile, modelFolder: def.modelFolder,
      availability: def.availability, unavailableReason: def.unavailableReason, status, modelUrl: there ? url : null, extraModelUrls: extra, structures,
    } as LayerInfo;
  }));
}

export function installWebShim(): void {
  const api: OsteoApi = {
    async bootstrap(): Promise<Bootstrap> {
      const [config, layers, regions, landmarks, defaults] = await Promise.all([
        json<Bootstrap['config']>('app.config.json'),
        loadLayers(),
        json<{ regions: Bootstrap['regions'] }>('data/regions.json').then((r) => r.regions),
        json<{ landmarks: Bootstrap['landmarks'] }>('data/landmarks.json').then((r) => r.landmarks).catch(() => []),
        json<Record<string, LandmarkAnchor>>('data/landmark-anchors.default.json').catch(() => ({})),
      ]);
      const anchors = { ...(defaults as Record<string, LandmarkAnchor>), ...read<Record<string, LandmarkAnchor>>(KEY.anchors, {}) };
      const anatomyStandard = await json<NonNullable<Bootstrap['anatomyStandard']>>('data/anatomy-standard.json').then((d) => (d.pages.length > 0 ? d : null)).catch(() => null);
      const none = 'none' as const;
      return {
        config, settings: { ...DEFAULT_SETTINGS, ...read<Partial<Settings>>(KEY.settings, {}) }, layers, regions,
        micaActive: false, windowsBuild: 0, presentationMode: false, smokeTest: false, userModelsDir: '', dataRoot: '',
        landmarks, landmarkAnchors: anchors, progress: sanitizeProgress(read<unknown>(KEY.progress, null)) ?? defaultProgress(),
        session: sanitizeSession(read<unknown>(KEY.session, null)), modelSignatures: {},
        recovered: { settings: none, progress: none, session: none, quiz: none },
        quiz: sanitizeQuizData(read<unknown>(KEY.quiz, null)) ?? defaultQuizData(), anatomyStandard,
      };
    },
    async setSettings(patch) {
      const next = { ...DEFAULT_SETTINGS, ...read<Partial<Settings>>(KEY.settings, {}), ...patch };
      write(KEY.settings, next);
      return next;
    },
    async togglePresentation() {
      try {
        if (document.fullscreenElement) await document.exitFullscreen();
        else await document.documentElement.requestFullscreen();
      } catch { /* full screen not allowed here */ }
      return !!document.fullscreenElement;
    },
    onPresentationChanged: (cb: (on: boolean) => void) => { fsListeners.add(cb); return () => { fsListeners.delete(cb); }; },
    openModelsFolder: async () => undefined,
    log: (level, message) => { if (level !== 'info') console[level === 'error' ? 'error' : 'warn'](message); },
    smokeResult: () => undefined,
    saveLandmarkAnchors: async (anchors) => { write(KEY.anchors, anchors); },
    saveDutchName: async (id, name) => {
      const all = read<Record<string, string>>(KEY.dutch, {});
      const clean = name.replace(/[\u0000-\u001f]/g, '').trim().slice(0, 80);
      if (clean) all[id] = clean; else delete all[id];
      write(KEY.dutch, all);
    },
    async saveScreenshot(dataUrl) {
      let blob: Blob;
      try { blob = dataUrlToBlob(dataUrl); } catch { return null; }
      const name = 'Vesalio-' + stamp() + '.png';
      // touch devices: the share sheet (Save to Photos, send); computers: a normal download
      if (coarse()) {
        try {
          const file = new File([blob], name, { type: 'image/png' });
          if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file] }); return 'Gedeeld / shared'; }
        } catch { /* cancelled or not available: download instead */ }
      }
      try { download(blob, name); return name; } catch { return null; }
    },
    async progressOp(raw) {
      const op = sanitizeOp(raw);
      const cur = sanitizeProgress(read<unknown>(KEY.progress, null)) ?? defaultProgress();
      const next = op ? applyOp(cur, op) : cur;
      write(KEY.progress, next);
      return next;
    },
    saveSession: (session: Session) => { write(KEY.session, session); },
    async exportProgress() {
      const text = JSON.stringify(makeExport('OsteoAtlas', sanitizeProgress(read<unknown>(KEY.progress, null)) ?? defaultProgress()), null, 1);
      const name = 'Vesalio-voortgang-' + stamp() + '.json';
      try { download(new Blob([text], { type: 'application/json' }), name); return name; } catch { /* no download: clipboard */ }
      try { await navigator.clipboard.writeText(text); return 'klembord / clipboard'; } catch { return null; }
    },
    async importProgress() {
      const text = await pickTextFile();
      if (!text) return { ok: false, message: 'cancelled', progress: null };
      let parsed: unknown;
      try { parsed = JSON.parse(text); } catch { return { ok: false, message: 'not JSON', progress: null }; }
      const p = parseImport(parsed);
      if (!p) return { ok: false, message: 'not an OsteoAtlas export', progress: null };
      const next = applyOp(sanitizeProgress(read<unknown>(KEY.progress, null)) ?? defaultProgress(), { type: 'merge', progress: p });
      write(KEY.progress, next);
      return { ok: true, message: 'ok', progress: next };
    },
    async cacheSize() {
      try { return (await navigator.storage?.estimate?.())?.usage ?? 0; } catch { return 0; }
    },
    async clearCache() {
      try { for (const k of await caches.keys()) if (k.startsWith('vesalio-')) await caches.delete(k); } catch { /* no cache storage */ }
    },
    async clearHistory() {
      const next = applyOp(sanitizeProgress(read<unknown>(KEY.progress, null)) ?? defaultProgress(), { type: 'clearHistory' });
      write(KEY.progress, next);
      return next;
    },
    async resetApp() { Object.values(KEY).forEach((k) => localStorage.removeItem(k)); location.reload(); return true; },
    getThumbs: async () => ({}),
    putThumb: async () => undefined,
    saveQuiz: async (data: QuizData) => { write(KEY.quiz, data); },
    async getLegal(): Promise<LegalBundle> {
      const credits = await json<NonNullable<LegalBundle['credits']>>('legal/CREDITS.json').catch(() => null);
      const thirdParty = await fetch('legal/THIRD_PARTY_LICENSES.txt').then((r) => (r.ok ? r.text() : '')).catch(() => '');
      return { credits, thirdParty, licenses: [] };
    },
    exportQuizPdf: async () => null,
  };
  (window as unknown as { osteo: OsteoApi }).osteo = api;
}

export type { Progress };
