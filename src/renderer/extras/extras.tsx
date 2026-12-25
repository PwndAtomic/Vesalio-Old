// Extra menu: share link, ruler, drawing (saved as PNG), and peeling the layers one by one; more tools live in more.tsx.
// A Share button also appears right at a structure when you click it.
// It reaches the viewer through window.__vesalioEngine (see scripts/web-patch8.mjs) and never changes the engine itself.
// The button sits in the left rail (computer) or in the top bar (phone). Study+ opens from here too.
import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import * as THREE from 'three';
import { MoreTools, startMore } from './more';
import './extras.css';

/* eslint-disable @typescript-eslint/no-explicit-any */
const eng = (): any => (window as any).__vesalioEngine ?? null;
const isNl = (): boolean => (document.documentElement.lang || navigator.language || 'en').toLowerCase().startsWith('nl');
const T = (a: string, b: string): string => (isNl() ? a : b);

// ---------------------------------------------------------------- share link
function makeLink(): string | null {
  const e = eng();
  if (!e?.exportSession) return null;
  const json = JSON.stringify(e.exportSession());
  const b64 = btoa(unescape(encodeURIComponent(json))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const base = /^https?:$/.test(location.protocol) ? location.origin + location.pathname : 'https://pwndatomic.github.io/Vesalio-Old/';
  return base + '#v=' + b64;
}

/** Copies the link (on a touch screen the share sheet is tried first). Returns what happened. */
async function shareCurrent(): Promise<'shared' | 'copied' | 'prompt' | null> {
  const link = makeLink();
  if (!link) return null;
  const touch = !!window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
  if (touch && (navigator as any).share) {
    try { await (navigator as any).share({ title: 'Vesalio', url: link }); return 'shared'; } catch { /* cancelled: copy instead */ }
  }
  try { await navigator.clipboard.writeText(link); return 'copied'; }
  catch { window.prompt(T('Kopieer deze link', 'Copy this link'), link); return 'prompt'; }
}

function readLink(): unknown | null {
  const m = /[#&]v=([A-Za-z0-9_-]+)/.exec(location.hash);
  if (!m) return null;
  try {
    const b64 = m[1]!.replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(decodeURIComponent(escape(atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4)))));
  } catch { return null; }
}

function applyLinkWhenReady(): void {
  const session = readLink();
  if (!session) return;
  let tries = 0;
  const timer = window.setInterval(() => {
    const e = eng();
    if (++tries > 200) { window.clearInterval(timer); return; }
    if (!e || !e.ready) return;
    window.clearInterval(timer);
    window.setTimeout(() => {
      try { void e.applySession({ version: 1, ...(session as object) }); } catch { /* an old or damaged link */ }
      try { history.replaceState(null, '', location.pathname + location.search); } catch { /* ignore */ }
    }, 1500);
  }, 300);
}

// ---------------------------------------------------------------- ruler
class Measure {
  private pts: THREE.Vector3[] = [];
  private svg: SVGSVGElement | null = null;
  private raf = 0;
  private down: { x: number; y: number; t: number } | null = null;
  private el: HTMLCanvasElement | null = null;
  private upHandler: ((ev: Event) => void) | null = null;
  active = false;

  private pick(ev: PointerEvent): THREE.Vector3 | null {
    const e = eng();
    if (!e || !this.el) return null;
    const r = this.el.getBoundingClientRect();
    e.raycaster.setFromCamera(new THREE.Vector2(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1), e.camera);
    for (const h of e.raycaster.intersectObject(e.modelRoot, true)) {
      let o: any = h.object, ok = !!h.object.isMesh;
      while (o && ok) { if (o.visible === false) ok = false; o = o.parent; }
      if (ok) return (h.point as THREE.Vector3).clone();
    }
    return null;
  }
  private onDown = (ev: PointerEvent): void => { this.down = { x: ev.clientX, y: ev.clientY, t: performance.now() }; };
  private onUp = (ev: PointerEvent): void => {
    const d = this.down; this.down = null;
    if (!d || Math.hypot(ev.clientX - d.x, ev.clientY - d.y) > 5 || performance.now() - d.t > 500) return;
    const p = this.pick(ev);
    if (!p) return;
    if (this.pts.length >= 2) this.pts = [];
    this.pts.push(p);
  };
  private draw = (): void => {
    const e = eng();
    if (!this.active || !e || !this.svg || !this.el) return;
    const r = this.el.getBoundingClientRect(), host = this.svg.getBoundingClientRect();
    const sc = this.pts.map((p) => { const v = p.clone().project(e.camera); return { x: (v.x * 0.5 + 0.5) * r.width + r.left - host.left, y: (-v.y * 0.5 + 0.5) * r.height + r.top - host.top, behind: v.z > 1 }; });
    let s = '';
    if (sc.length === 2 && !sc[0]!.behind && !sc[1]!.behind) {
      const m = this.pts[0]!.distanceTo(this.pts[1]!) * 100; // world units are metres
      const text = m < 1 ? (m * 10).toFixed(1) + ' mm' : m < 100 ? m.toFixed(1) + ' cm' : (m / 100).toFixed(2) + ' m';
      const mx = (sc[0]!.x + sc[1]!.x) / 2, my = (sc[0]!.y + sc[1]!.y) / 2;
      s += `<line x1="${sc[0]!.x}" y1="${sc[0]!.y}" x2="${sc[1]!.x}" y2="${sc[1]!.y}" stroke="#ffd23f" stroke-width="2"/>`;
      s += `<rect x="${mx - 38}" y="${my - 28}" width="76" height="22" rx="11" fill="#14161b" fill-opacity=".85"/><text x="${mx}" y="${my - 13}" fill="#ffd23f" font-size="12" font-weight="700" text-anchor="middle">${text}</text>`;
    }
    for (const c of sc) if (!c.behind) s += `<circle cx="${c.x}" cy="${c.y}" r="5" fill="#ffd23f" stroke="#14161b" stroke-width="2"/>`;
    this.svg.innerHTML = s;
    this.raf = requestAnimationFrame(this.draw);
  };
  start(): boolean {
    const e = eng();
    const stage = document.querySelector('.stage') as HTMLElement | null;
    if (!e || !stage) return false;
    this.el = e.renderer.domElement as HTMLCanvasElement;
    this.upHandler = e.onPointerUp ?? null;
    if (this.upHandler) this.el.removeEventListener('pointerup', this.upHandler); // a click measures, it does not select
    this.el.addEventListener('pointerdown', this.onDown);
    this.el.addEventListener('pointerup', this.onUp);
    this.svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    this.svg.setAttribute('class', 'ex-measure');
    stage.appendChild(this.svg);
    this.pts = []; this.active = true;
    this.raf = requestAnimationFrame(this.draw);
    return true;
  }
  stop(): void {
    this.active = false;
    cancelAnimationFrame(this.raf);
    if (this.el) {
      this.el.removeEventListener('pointerdown', this.onDown);
      this.el.removeEventListener('pointerup', this.onUp);
      if (this.upHandler) this.el.addEventListener('pointerup', this.upHandler);
    }
    this.svg?.remove(); this.svg = null; this.pts = [];
  }
}

// ---------------------------------------------------------------- drawing
interface Stroke { c: string; w: number; p: [number, number][] }
class Draw {
  private strokes: Stroke[] = [];
  private cur: Stroke | null = null;
  private canvas: HTMLCanvasElement | null = null;
  private bar: HTMLDivElement | null = null;
  private ro: ResizeObserver | null = null;
  private color = '#ff6b5b';
  private width = 4;
  active = false;
  onClose: (() => void) | null = null;

  private ensure(): boolean {
    if (this.canvas) return true;
    const stage = document.querySelector('.stage') as HTMLElement | null;
    if (!stage) return false;
    const c = document.createElement('canvas');
    c.className = 'ex-draw';
    stage.appendChild(c);
    c.addEventListener('pointerdown', (ev) => { if (!this.active) return; c.setPointerCapture(ev.pointerId); this.cur = { c: this.color, w: this.width, p: [this.norm(ev)] }; this.strokes.push(this.cur); });
    c.addEventListener('pointermove', (ev) => { if (!this.cur) return; this.cur.p.push(this.norm(ev)); this.redraw(); });
    const end = (): void => { this.cur = null; };
    c.addEventListener('pointerup', end); c.addEventListener('pointercancel', end);
    this.ro = new ResizeObserver(() => this.redraw()); this.ro.observe(stage);
    this.canvas = c;
    this.redraw();
    return true;
  }
  private norm(ev: PointerEvent): [number, number] { const r = this.canvas!.getBoundingClientRect(); return [(ev.clientX - r.left) / r.width, (ev.clientY - r.top) / r.height]; }
  private paint(ctx: CanvasRenderingContext2D, w: number, h: number, k: number): void {
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const s of this.strokes) {
      ctx.strokeStyle = s.c; ctx.lineWidth = s.w * k; ctx.beginPath();
      s.p.forEach((q, i) => { if (i === 0) ctx.moveTo(q[0] * w, q[1] * h); else ctx.lineTo(q[0] * w, q[1] * h); });
      if (s.p.length === 1) ctx.lineTo(s.p[0]![0] * w + 0.1, s.p[0]![1] * h);
      ctx.stroke();
    }
  }
  private redraw(): void {
    const c = this.canvas; if (!c) return;
    const r = c.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
    c.width = Math.max(1, Math.round(r.width * dpr)); c.height = Math.max(1, Math.round(r.height * dpr));
    const ctx = c.getContext('2d')!;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.paint(ctx, r.width, r.height, 1);
  }
  start(): boolean {
    if (!this.ensure()) return false;
    this.active = true;
    this.canvas!.style.pointerEvents = 'auto';
    this.buildBar();
    return true;
  }
  stop(): void {
    this.active = false;
    if (this.canvas) this.canvas.style.pointerEvents = 'none';
    this.bar?.remove(); this.bar = null;
  }
  clear(): void { this.strokes = []; this.redraw(); }
  private buildBar(): void {
    this.bar?.remove();
    const bar = document.createElement('div');
    bar.className = 'ex-drawbar glass';
    const add = (label: string, fn: () => void, cls = ''): HTMLButtonElement => { const b = document.createElement('button'); b.type = 'button'; b.className = 'chip ' + cls; b.textContent = label; b.addEventListener('click', fn); bar.appendChild(b); return b; };
    for (const col of ['#ff6b5b', '#59d2e0', '#ffd23f', '#ffffff']) {
      const b = add('', () => { this.color = col; bar.querySelectorAll('.ex-col').forEach((x) => x.classList.remove('on')); b.classList.add('on'); }, 'ex-col' + (col === this.color ? ' on' : ''));
      b.style.background = col; b.setAttribute('aria-label', col);
    }
    add(T('Dun', 'Thin'), () => { this.width = 2; });
    add(T('Dik', 'Thick'), () => { this.width = 7; });
    add(T('Ongedaan', 'Undo'), () => { this.strokes.pop(); this.redraw(); });
    add(T('Wis', 'Clear'), () => this.clear());
    add('PNG', () => { void this.save(); }, 'ex-primary');
    add(T('Klaar', 'Done'), () => { this.stop(); this.onClose?.(); });
    document.body.appendChild(bar);
    this.bar = bar;
  }
  async save(): Promise<void> {
    const e = eng();
    if (!e?.captureImage) return;
    const url: string = e.captureImage(false, 1);
    const img = new Image();
    await new Promise<void>((res, rej) => { img.onload = () => res(); img.onerror = () => rej(new Error('image')); img.src = url; }).catch(() => undefined);
    if (!img.width) return;
    const out = document.createElement('canvas');
    out.width = img.width; out.height = img.height;
    const ctx = out.getContext('2d')!;
    ctx.drawImage(img, 0, 0);
    const cssW = this.canvas?.getBoundingClientRect().width || img.width;
    this.paint(ctx, out.width, out.height, out.width / cssW);
    await (window as any).osteo.saveScreenshot(out.toDataURL('image/png'));
  }
}

// ---------------------------------------------------------------- peeling the layers
const ALL = ['skeleton', 'joints', 'ligaments', 'muscles', 'nerves', 'vessels', 'organs'];
const GROUPS = [['muscles'], ['vessels', 'nerves'], ['organs'], ['ligaments', 'joints']];
const STEP_NAMES: [string, string][] = [['Alle lagen', 'All layers'], ['Zonder spieren', 'Without muscles'], ['Zonder spieren, vaten en zenuwen', 'Without muscles, vessels and nerves'], ['Zonder ook organen', 'Without organs as well'], ['Alleen het skelet', 'Skeleton only']];
async function applyPeel(step: number): Promise<boolean> {
  const e = eng();
  if (!e?.setLayerVisible) return false;
  const hidden = new Set(GROUPS.slice(0, step).flat());
  for (const id of ALL) {
    const on = !hidden.has(id);
    if (on) { try { e.setLayerVisible(id, true); await e.ensureLayer?.(id); } catch { /* layer not available */ } }
    else e.setLayerVisible(id, false);
  }
  return true;
}

// ---------------------------------------------------------------- share button right at a clicked structure
const measure = new Measure();
const draw = new Draw();

function startSelectionShare(): void {
  let pin: HTMLButtonElement | null = null;
  let hideTimer = 0;
  let attached: HTMLElement | null = null;
  let down: { x: number; y: number } | null = null;

  const hide = (): void => { window.clearTimeout(hideTimer); pin?.remove(); pin = null; };
  const show = (x: number, y: number): void => {
    hide();
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'chip ex-pin';
    b.textContent = T('Delen', 'Share');
    b.setAttribute('aria-label', T('Deel dit onderdeel', 'Share this part'));
    b.style.left = Math.max(8, Math.min(window.innerWidth - 110, x + 14)) + 'px';
    b.style.top = Math.max(8, Math.min(window.innerHeight - 50, y - 18)) + 'px';
    b.addEventListener('pointerdown', (ev) => ev.stopPropagation());
    b.addEventListener('click', (ev) => {
      ev.stopPropagation();
      void shareCurrent().then((r) => {
        b.textContent = r === 'copied' ? T('Link gekopieerd', 'Link copied') : r === 'shared' ? T('Gedeeld', 'Shared') : T('Delen', 'Share');
        window.clearTimeout(hideTimer);
        hideTimer = window.setTimeout(hide, 1600);
      });
    });
    document.body.appendChild(b);
    pin = b;
    hideTimer = window.setTimeout(hide, 7000);
  };

  const onDown = (ev: PointerEvent): void => { down = { x: ev.clientX, y: ev.clientY }; };
  const onUp = (ev: PointerEvent): void => {
    const d = down; down = null;
    if (!d || Math.hypot(ev.clientX - d.x, ev.clientY - d.y) > 5 || measure.active || draw.active) return;
    const x = ev.clientX, y = ev.clientY;
    window.setTimeout(() => {
      const e = eng();
      if (e?.selectionId) show(x, y); else hide();
    }, 120);
  };
  const attach = (): void => {
    const el = eng()?.renderer?.domElement as HTMLElement | undefined;
    if (!el || el === attached) return;
    attached?.removeEventListener('pointerdown', onDown); attached?.removeEventListener('pointerup', onUp);
    el.addEventListener('pointerdown', onDown); el.addEventListener('pointerup', onUp);
    attached = el;
  };
  window.setInterval(() => { attach(); if (pin && !eng()?.selectionId) hide(); }, 600);
  window.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') hide(); });
}

// ---------------------------------------------------------------- menu
interface Pos { left: number; top: number }
function Menu() {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<Pos | null>(null);
  const [msg, setMsg] = useState('');
  const [meas, setMeas] = useState(false);
  const [drw, setDrw] = useState(false);
  const [step, setStep] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const toggle = (): void => {
      const l = document.querySelector('.ex-launch') as HTMLElement | null;
      if (l) { const r = l.getBoundingClientRect(); setPos({ left: Math.min(window.innerWidth - 290, r.right + 12), top: Math.max(8, Math.min(window.innerHeight - 330, r.top)) }); }
      setMsg('');
      setOpen((o) => !o);
    };
    window.addEventListener('vesalio:extra', toggle);
    return () => window.removeEventListener('vesalio:extra', toggle);
  }, []);
  useEffect(() => {
    draw.onClose = () => setDrw(false);
    if (!open) return;
    const away = (ev: Event): void => { const t = ev.target as HTMLElement; if (ref.current && !ref.current.contains(t) && !t.closest?.('.ex-launch')) setOpen(false); };
    const esc = (ev: KeyboardEvent): void => { if (ev.key === 'Escape') { setOpen(false); if (measure.active) { measure.stop(); setMeas(false); } } };
    document.addEventListener('pointerdown', away, true); window.addEventListener('keydown', esc);
    return () => { document.removeEventListener('pointerdown', away, true); window.removeEventListener('keydown', esc); };
  }, [open]);
  if (!open) return null;
  const phone = !!document.querySelector('.app.phone');
  const need = (): any => { const e = eng(); if (!e) setMsg(T('Het 3D-venster is hier nog niet beschikbaar.', 'The 3D view is not available here yet.')); return e; };
  const share = async (): Promise<void> => {
    if (!need()) return;
    const r = await shareCurrent();
    setMsg(r === 'copied' ? T('Link gekopieerd: plak hem waar je wilt.', 'Link copied: paste it anywhere.') : r === 'shared' ? T('Gedeeld.', 'Shared.') : r === null ? T('Delen is hier niet mogelijk.', 'Sharing is not possible here.') : '');
  };
  const toggleMeasure = (): void => {
    if (measure.active) { measure.stop(); setMeas(false); return; }
    if (!need()) return;
    if (draw.active) { draw.stop(); setDrw(false); }
    if (measure.start()) { setMeas(true); setOpen(false); }
  };
  const toggleDraw = (): void => {
    if (draw.active) { draw.stop(); setDrw(false); return; }
    if (!need()) return;
    if (measure.active) { measure.stop(); setMeas(false); }
    if (draw.start()) { setDrw(true); setOpen(false); }
  };
  const peel = async (d: number): Promise<void> => {
    if (!need()) return;
    const n = Math.min(STEP_NAMES.length - 1, Math.max(0, step + d));
    setStep(n);
    if (!(await applyPeel(n))) setMsg(T('Lagen wisselen is hier niet mogelijk.', 'Switching layers is not possible here.'));
  };
  const style = !phone && pos ? { left: pos.left, top: pos.top } : !phone ? { left: 84, top: 20 } : undefined;
  return (
    <div ref={ref} className={'ex-menu glass' + (phone ? ' phone' : '')} style={style} role="menu">
      <button className="chip" role="menuitem" onClick={() => { setOpen(false); window.dispatchEvent(new Event('vesalio:study')); }}>Study+ <small>Ctrl+Shift+L</small></button>
      <button className="chip" role="menuitem" onClick={() => { void share(); }}>{T('Link delen (huidige weergave)', 'Share link (current view)')}</button>
      <button className={'chip' + (meas ? ' selected' : '')} role="menuitem" onClick={toggleMeasure}>{T('Meten (liniaal)', 'Measure (ruler)')}</button>
      <button className={'chip' + (drw ? ' selected' : '')} role="menuitem" onClick={toggleDraw}>{T('Tekenen en PNG opslaan', 'Draw and save PNG')}</button>
      <div className="ex-peel">
        <button className="chip" aria-label={T('Vorige', 'Previous')} onClick={() => { void peel(-1); }}>◀</button>
        <span>{T('Lagen afpellen', 'Peel layers')}<small>{T(STEP_NAMES[step]![0], STEP_NAMES[step]![1])}</small></span>
        <button className="chip" aria-label={T('Volgende', 'Next')} onClick={() => { void peel(1); }}>▶</button>
      </div>
      <MoreTools setMsg={setMsg} need={need} close={() => setOpen(false)} />
      {msg && <p className="ex-msg" role="status">{msg}</p>}
    </div>
  );
}

// ---------------------------------------------------------------- launcher
function inject(): boolean {
  if (document.querySelector('.ex-launch')) return true;
  const rail = document.querySelector('.web-rail');
  const top = document.querySelector('.ptop');
  const host = rail ?? top;
  if (!host) return false;
  const b = document.createElement('button');
  b.type = 'button';
  b.className = rail ? 'text ex-launch' : 'chip ex-launch';
  b.textContent = rail ? '+' : T('Extra', 'Extra');
  b.setAttribute('data-tip', 'Extra');
  b.setAttribute('aria-label', 'Extra');
  host.appendChild(b);
  return true;
}

export function mountExtras(): void {
  const el = document.createElement('div');
  el.id = 'extras-root';
  document.body.appendChild(el);
  createRoot(el).render(<Menu />);
  // one click listener for every launcher button (works even if the page re-creates the rail)
  document.addEventListener('click', (ev) => {
    const t = ev.target as HTMLElement | null;
    if (t?.closest?.('.ex-launch, .ex-fab')) { ev.stopPropagation(); window.dispatchEvent(new Event('vesalio:extra')); }
  }, true);
  let timer = 0;
  new MutationObserver(() => { if (!timer && !document.querySelector('.ex-launch')) timer = window.setTimeout(() => { timer = 0; inject(); }, 400); }).observe(document.body, { childList: true, subtree: true });
  window.setTimeout(() => {
    if (!inject() && !document.querySelector('.ex-fab')) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'chip ex-fab'; b.textContent = 'Extra';
      document.body.appendChild(b);
    }
  }, 6000);
  applyLinkWhenReady();
  startSelectionShare();
  startMore();
}
