// Eighteenth set of patches: the content policy of the page lets Anatomy Standard pictures and data come from cdn.jsdelivr.net,
// fascia, bursae and tendon sheaths are separate from the muscles (own switch in the Layers panel under the muscle layer, ui/LayersPanel.tsx and viewer/fascia.ts; hidden until it is on, a selected one always shows),
// the muscle meshes are drawn on both sides (open surfaces: the inside of a muscle showed as black pieces where a sheet of fascia is hidden),
// the 3D background matches the theme (blue-black at night, white-beige by day),
// labels and landmark spheres show only on the side of the model that faces the camera, a tapped sphere hides the others until you tap elsewhere,
// the picture resolution adapts to the speed of the computer (never in the High quality level),
// bones get a softer ivory with a fine sheen, the panel shadows are lighter,
// below the High level see-through structures use screen-door dithering instead of blending, the floor shadow is a soft texture (the shadow map is for High only),
// THE CAMERA RIG (new): the input of OrbitControls is switched off and the engine moves the camera itself, from a small pose (turn, tilt, distance and a sideways/up shift) around the centre of the body or of the structure you look at.
// Turning (mouse, one finger, arrow keys, pads) never moves the picture, so the model turns in its place; panning (right mouse button, Shift or Ctrl with the left button, two fingers, Z/Q/S/D, pads) only shifts the picture;
// zooming (wheel, pinch, A/E, + and -) goes to the centre. All of it eases in and out, independent of the frame rate. The idea comes from the Navigation class of the anatomy-studio project.
// the label layout (a depth read-back from the graphics card) waits until the camera is still, so turning with the keys stays smooth,
// and background loading of the other layers waits for a still camera and an idle browser.
import fs from 'node:fs';

const NL = String.fromCharCode(10);
const L = (...lines) => lines.join(NL);
const HTML = 'src/renderer/index.html';
const STATE = 'src/renderer/viewer/state.ts';
const ENGINE = 'src/renderer/viewer/engine.ts';
const LABELS = 'src/renderer/viewer/labels.ts';
const LAYERS = 'src/renderer/ui/LayersPanel.tsx';

const FASCIA_UI = L(
  'function FasciaToggle({ lang, engine, on }: { lang: string; engine: { setTools(p: { fascia: boolean }): void }; on: boolean }) {',
  '  return (',
  '    <label className="depth fascia-toggle">',
  '      <input type="checkbox" checked={on} onChange={(e) => engine.setTools({ fascia: e.target.checked })} />',
  "      {lang === 'nl' ? ' Fascia, slijmbeurzen en peesscheden' : ' Fascia, bursae and tendon sheaths'}",
  '    </label>',
  '  );',
  '}',
  '',
  'function LayerRow(');

const KEY_MEMBERS = String.raw`  private readonly keysDown = new Set<string>();
  private readonly keyVel = [0, 0, 0, 0, 0];
  private smDt = 1 / 60;
  private dynScale = 1;
  private lastDyn = 0;
  private activeMarker: string | null = null;

  // ---- camera rig: pose = centre P, turn (yaw), tilt (pitch), distance, and a sideways/up shift (ax, ay) in units of the distance
  private readonly rig = { P: new THREE.Vector3(), yaw: 0, pitch: 0, dist: 4, ax: 0, ay: 0 };
  private readonly rigGoal = { yaw: 0, pitch: 0, dist: 4, ax: 0, ay: 0 };
  private rigSpeed = 20;
  private rigStale = true;
  private readonly rigLastC = new THREE.Vector3();
  private readonly rigLastT = new THREE.Vector3();
  private readonly rigPts = new Map<number, { x: number; y: number }>();
  private rigMode: 'none' | 'rotate' | 'pan' | 'pinch' = 'none';
  private rigSpan = 0;
  private readonly rigTmp = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  private readonly rigMat = new THREE.Matrix4();

  private setKey(key: string, down: boolean): boolean {
    const k = key.length === 1 ? key.toLowerCase() : key;
    if (!['z', 'q', 's', 'd', 'a', 'e', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(k)) return false;
    if (down) this.keysDown.add(k); else this.keysDown.delete(k);
    this.invalidate();
    return true;
  }

  private readonly onKeyUp = (ev: KeyboardEvent): void => { this.setKey(ev.key, false); };
  private readonly onBlur = (): void => { this.keysDown.clear(); };

  private rigFocalPx(): number {
    return (Math.max(1, this.viewH) / 2) / Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));
  }

  /** Takes the pose over from the camera when something else moved it (a flight, a view from the cube, a saved view). */
  private rigSync(): void {
    const C = this.camera.position, T = this.controls.target;
    const off = this.rigTmp[0].copy(C).sub(T);
    const d = Math.max(1e-4, off.length());
    off.multiplyScalar(1 / d);
    const r = this.rig, g = this.rigGoal;
    r.P.copy(T);
    r.dist = d;
    r.pitch = Math.min(1.55, Math.max(-1.55, Math.asin(Math.min(1, Math.max(-1, off.y)))));
    r.yaw = Math.atan2(off.x, off.z);
    r.ax = 0; r.ay = 0;
    g.yaw = r.yaw; g.pitch = r.pitch; g.dist = r.dist; g.ax = 0; g.ay = 0;
    this.rigStale = false;
  }

  /** Puts the camera where the pose says. */
  private rigApply(): void {
    const r = this.rig;
    const cp = Math.cos(r.pitch);
    const f = this.rigTmp[1].set(cp * Math.sin(r.yaw), Math.sin(r.pitch), cp * Math.cos(r.yaw));
    const right = this.rigTmp[2].set(Math.cos(r.yaw), 0, -Math.sin(r.yaw));
    const up = this.rigTmp[3].crossVectors(f, right);
    this.camera.position.copy(r.P).addScaledVector(right, r.ax * r.dist).addScaledVector(up, r.ay * r.dist).addScaledVector(f, r.dist);
    this.rigMat.makeBasis(right, up, f);
    this.camera.quaternion.setFromRotationMatrix(this.rigMat);
    this.camera.updateMatrixWorld();
    this.controls.target.copy(r.P);
    this.rigLastC.copy(this.camera.position);
    this.rigLastT.copy(this.controls.target);
  }

  private rigEnsure(): void {
    if (this.flying) this.cancelFlight();
    if (this.rigStale || this.camera.position.distanceToSquared(this.rigLastC) > 1e-9 || this.controls.target.distanceToSquared(this.rigLastT) > 1e-9) {
      this.rigSync();
      this.rigApply();
    }
  }

  private rigClamp(): void {
    const g = this.rigGoal;
    g.pitch = Math.min(1.55, Math.max(-1.55, g.pitch));
    g.dist = Math.min(this.controls.maxDistance, Math.max(this.controls.minDistance, g.dist));
    const f = this.rigFocalPx();
    const mx = (0.8 * Math.max(1, this.viewW)) / 2 / f, my = (0.8 * Math.max(1, this.viewH)) / 2 / f;
    g.ax = Math.min(mx, Math.max(-mx, g.ax));
    g.ay = Math.min(my, Math.max(-my, g.ay));
  }

  /** Turn (yaw) and tilt (pitch) in radians: the model turns in its place. */
  private rigOrbit(dyaw: number, dpitch: number, speed = 20): void {
    this.rigEnsure();
    this.rigGoal.yaw += dyaw; this.rigGoal.pitch += dpitch;
    this.rigClamp(); this.rigSpeed = speed; this.invalidate();
  }

  /** Shift the picture (fractions of the distance): positive moves the view right or up, so the model moves left or down. */
  private rigPan(ax: number, ay: number, speed = 20): void {
    this.rigEnsure();
    this.rigGoal.ax += ax; this.rigGoal.ay += ay;
    this.rigClamp(); this.rigSpeed = speed; this.invalidate();
  }

  /** Zoom: factor below 1 comes closer. */
  private rigZoom(f: number, speed = 14): void {
    this.rigEnsure();
    this.rigGoal.dist *= f;
    this.rigClamp(); this.rigSpeed = speed; this.invalidate();
  }

  /** Z up, S down, Q left, D right (the picture moves smoothly), A zoom in, E zoom out, the arrow keys turn the model in its place. Speeds ease in and out. */
  private rigKeys(dt: number): void {
    const has = (n: string): boolean => this.keysDown.has(n);
    const want = [(has('d') ? 1 : 0) - (has('q') ? 1 : 0), (has('z') ? 1 : 0) - (has('s') ? 1 : 0), (has('e') ? 1 : 0) - (has('a') ? 1 : 0),
      (has('ArrowLeft') ? 1 : 0) - (has('ArrowRight') ? 1 : 0), (has('ArrowUp') ? 1 : 0) - (has('ArrowDown') ? 1 : 0)];
    this.smDt += (Math.min(0.05, dt) - this.smDt) * 0.15;
    const sdt = Math.min(0.034, Math.max(0.008, this.smDt));
    const ease = 1 - Math.exp(-sdt * 7);
    let busy = false;
    for (let i = 0; i < 5; i++) {
      this.keyVel[i] += (want[i] - this.keyVel[i]) * ease;
      if (want[i] === 0 && Math.abs(this.keyVel[i]) < 0.003) this.keyVel[i] = 0; else busy = true;
    }
    if (!busy) return;
    const g = this.rigGoal;
    g.yaw += this.keyVel[3] * 1.4 * sdt;
    g.pitch += this.keyVel[4] * 1.2 * sdt;
    g.dist *= Math.exp(this.keyVel[2] * 1.3 * sdt);
    g.ax += this.keyVel[0] * 0.8 * sdt;
    g.ay += this.keyVel[1] * 0.8 * sdt;
    this.rigClamp();
    this.rigSpeed = 40;
  }

  /** Called every frame: follows the goal pose with an ease that does not depend on the frame rate. Returns true while the camera moves. */
  private rigStep(dt: number): boolean {
    if (this.flying) { this.rigStale = true; return false; }
    this.rigEnsure();
    this.rigKeys(dt);
    const r = this.rig, g = this.rigGoal;
    const t = 1 - Math.exp(-this.rigSpeed * dt);
    let moving = false as boolean;
    const ease = (a: number, b: number, eps: number): number => {
      if (a === b) return b;
      moving = true;
      return Math.abs(a - b) < eps ? b : a + (b - a) * t;
    };
    r.yaw = ease(r.yaw, g.yaw, 1e-5);
    r.pitch = ease(r.pitch, g.pitch, 1e-5);
    r.dist = ease(r.dist, g.dist, r.dist * 1e-4);
    r.ax = ease(r.ax, g.ax, 1e-5);
    r.ay = ease(r.ay, g.ay, 1e-5);
    if (moving) { this.rigApply(); this.markMotion(); }
    return moving;
  }

  private rigSpanNow(): number {
    const p = [...this.rigPts.values()];
    return p.length < 2 ? 0 : Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y);
  }

  private readonly onRigDown = (ev: PointerEvent): void => {
    if (this.studyOn || (ev.pointerType === 'mouse' && ev.button > 2)) return;
    this.rigEnsure();
    this.rigPts.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
    try { this.renderer.domElement.setPointerCapture(ev.pointerId); } catch { /* not needed */ }
    if (this.rigPts.size === 1) this.rigMode = ev.pointerType === 'mouse' && (ev.button !== 0 || ev.shiftKey || ev.ctrlKey || ev.metaKey) ? 'pan' : 'rotate';
    else if (this.rigPts.size === 2) { this.rigMode = 'pinch'; this.rigSpan = this.rigSpanNow(); }
  };

  private readonly onRigMove = (ev: PointerEvent): void => {
    const p = this.rigPts.get(ev.pointerId);
    if (!p) return;
    if (this.rigPts.size === 1) {
      const dx = ev.clientX - p.x, dy = ev.clientY - p.y;
      p.x = ev.clientX; p.y = ev.clientY;
      if (this.rigMode === 'rotate') {
        const s = Math.PI / Math.min(660, Math.max(260, Math.min(this.viewW, this.viewH)));
        this.rigOrbit(-dx * s, dy * s, 30);
      } else if (this.rigMode === 'pan') {
        const f = this.rigFocalPx();
        this.rigPan(-dx / f, dy / f, 30);
      }
    } else if (this.rigPts.size === 2) {
      const pts = [...this.rigPts.values()];
      const ox = (pts[0].x + pts[1].x) / 2, oy = (pts[0].y + pts[1].y) / 2;
      p.x = ev.clientX; p.y = ev.clientY;
      const nx = (pts[0].x + pts[1].x) / 2, ny = (pts[0].y + pts[1].y) / 2;
      const span = this.rigSpanNow();
      if (this.rigSpan > 4 && span > 4) this.rigZoom(this.rigSpan / span, 30);
      this.rigSpan = span;
      const f = this.rigFocalPx();
      this.rigPan(-(nx - ox) / f, (ny - oy) / f, 30);
    }
  };

  private readonly onRigUp = (ev: PointerEvent): void => {
    if (!this.rigPts.delete(ev.pointerId)) return;
    try { this.renderer.domElement.releasePointerCapture(ev.pointerId); } catch { /* not needed */ }
    if (this.rigPts.size === 0) { this.rigMode = 'none'; this.scheduleHistoryCamera(); }
    else if (this.rigPts.size === 1) this.rigMode = 'rotate';
  };

  private readonly onRigWheel = (ev: WheelEvent): void => {
    if (this.studyOn) return;
    ev.preventDefault();
    const k = ev.deltaMode === 1 ? 0.05 : ev.deltaMode === 2 ? 1 : 0.0015;
    this.rigZoom(Math.exp(Math.max(-300, Math.min(300, ev.deltaY)) * k), 14);
    this.scheduleHistoryCamera();
  };

  private readonly onRigMenu = (ev: Event): void => { ev.preventDefault(); };

  private rigListen(): void {
    const el = this.renderer.domElement;
    el.addEventListener('pointerdown', this.onRigDown);
    el.addEventListener('pointermove', this.onRigMove);
    el.addEventListener('pointerup', this.onRigUp);
    el.addEventListener('pointercancel', this.onRigUp);
    el.addEventListener('wheel', this.onRigWheel, { passive: false });
    el.addEventListener('contextmenu', this.onRigMenu);
  }

  private rigUnlisten(): void {
    const el = this.renderer.domElement;
    el.removeEventListener('pointerdown', this.onRigDown);
    el.removeEventListener('pointermove', this.onRigMove);
    el.removeEventListener('pointerup', this.onRigUp);
    el.removeEventListener('pointercancel', this.onRigUp);
    el.removeEventListener('wheel', this.onRigWheel);
    el.removeEventListener('contextmenu', this.onRigMenu);
  }

  /** A landmark sphere is shown only on the side of its structure that faces the camera. */
  private markerFacing(p: THREE.Vector3, e: Entry): boolean {
    const c = e.baseCenter, cp = this.camera.position;
    return (p.x - c.x) * (cp.x - p.x) + (p.y - c.y) * (cp.y - p.y) + (p.z - c.z) * (cp.z - p.z) > 0;
  }

  private readonly onMouseButtons = `;

const DYN_SCALE = String.raw`this.fps = 1000 / avg;
      if (this.quality !== 'high' && this.fpsCap === 0 && this.frameTimes.length >= 60 && time - this.lastDyn > 2500) {
        this.lastDyn = time;
        const before = this.dynScale;
        if (this.fps < 26) this.dynScale = Math.max(0.75, this.dynScale - 0.1);
        else if (this.fps > 50 && this.dynScale < 1) this.dynScale = Math.min(1, this.dynScale + 0.1);
        if (before !== this.dynScale) { this.frameTimes.length = 0; this.applyQuality(); }
      }`;

const LABEL_FACING = String.raw`    // only labels on the side of the model that faces the camera: the structures behind the middle of the shown set are skipped
    const centre = new THREE.Vector3();
    for (const c of candidates) centre.add(c.world);
    if (candidates.length > 0) centre.multiplyScalar(1 / candidates.length);
    const toCam = camera.position.clone().sub(centre).normalize();

    for (const c of candidates) {
      if (!c.pinned && candidates.length > 3 && c.world.clone().sub(centre).dot(toCam) < 0) continue;
      this.tmp.copy(c.world).project(camera);`;

const SET_DITHER = String.raw`  /** Below the High level a partly see-through structure is drawn opaque with screen-door dithering: no sorting, no blending, and the depth buffer stays correct. */
  private setDither(m: THREE.Material, eff: number): void {
    const data = m.userData as { dU?: { value: number } };
    let u = data.dU;
    if (!u) {
      const uu = { value: 1 };
      u = uu;
      data.dU = uu;
      const prev = m.onBeforeCompile;
      m.onBeforeCompile = (shader, renderer) => {
        prev.call(m, shader, renderer);
        shader.uniforms.uDither = uu;
        shader.fragmentShader = 'uniform float uDither;' + String.fromCharCode(10) + shader.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>' + String.fromCharCode(10) + 'if (uDither < 0.999 && fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) > uDither) discard;');
      };
      m.needsUpdate = true;
    }
    u.value = this.quality === 'high' ? 1 : eff;
  }

  private applyEntry(e: Entry): void {`;

const WHEN_IDLE = String.raw`  /** Resolves when the camera has been still for a moment and the browser is idle: background loading never competes with moving the model. */
  private whenIdle(): Promise<void> {
    return new Promise((resolve) => {
      const attempt = (): void => {
        if (this.disposed) { resolve(); return; }
        if (performance.now() - this.lastMotion < 900) { setTimeout(attempt, 400); return; }
        const ric = (window as unknown as { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
        if (ric) ric(() => resolve(), { timeout: 1500 }); else setTimeout(resolve, 60);
      };
      attempt();
    });
  }

  /** Draws a layer once into a tiny hidden target`;

const PRELOAD_LOOP = String.raw`      await this.whenIdle();
      await this.ensureLayer(L.info.id, 'background');
      if (L.state.load === 'loaded' && (navigator.hardwareConcurrency || 8) > 4) { await this.whenIdle(); this.warmUp(L); }`;

const FLOOR_SHADOW = String.raw`this.floor = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 0.7), (() => {
      const c = document.createElement('canvas');
      c.width = c.height = 128;
      const g = c.getContext('2d');
      if (g) { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.5, 'rgba(0,0,0,0.35)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); }
      return new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, toneMapped: false, opacity: 0.2 });
    })());`;

const PATCHES = [
  { file: HTML, marker: "connect-src 'self' https://cdn.jsdelivr.net", find: "img-src 'self' data: blob:; connect-src 'self';", replace: "img-src 'self' data: blob: https://cdn.jsdelivr.net; connect-src 'self' https://cdn.jsdelivr.net;" },
  { file: STATE, marker: 'fascia: boolean', find: 'muscleDepth: number;', replace: 'muscleDepth: number; fascia: boolean;' },
  { file: STATE, marker: 'muscleDepth: 99, fascia: false', find: 'muscleDepth: 99,', replace: 'muscleDepth: 99, fascia: false,' },
  { file: ENGINE, marker: "from './fascia'", find: 'export class ViewerEngine', replace: L("import { isFasciaLike } from './fascia';", '', 'export class ViewerEngine') },
  { file: ENGINE, marker: 'isFasciaLike(s)', find: "    if (e.layer === 'muscles' && typeof s.depthLevel === 'number' && s.depthLevel > this.tools.muscleDepth) return 0;", replace: L("    if (e.layer === 'muscles' && typeof s.depthLevel === 'number' && s.depthLevel > this.tools.muscleDepth) return 0;", "    if (e.layer === 'muscles' && !this.tools.fascia && isFasciaLike(s) && !this.selectionMembers.has(e.id) && !(this.focus.kind === 'structure' && this.focus.id === e.id)) return 0;") },
  { file: ENGINE, marker: "e.layer === 'muscles' ? THREE.DoubleSide", find: 'const side = this.tools.clipEnabled ? THREE.DoubleSide : THREE.FrontSide;', replace: "const side = this.tools.clipEnabled || e.layer === 'muscles' ? THREE.DoubleSide : THREE.FrontSide;" },
  { file: ENGINE, marker: '0xece8df', find: '{ dark: 0x1a1d22, light: 0xe8eaed }', replace: '{ dark: 0x131822, light: 0xece8df }' },
  { file: ENGINE, marker: '0xece8df', find: '{ dark: 0x1b1e1e, light: 0xeeede9 }', replace: '{ dark: 0x131822, light: 0xece8df }' },
  // camera rig, keys, spheres, adaptive resolution
  { file: ENGINE, marker: 'private rigStep(', find: '  private readonly onMouseButtons = ', replace: KEY_MEMBERS },
  { file: ENGINE, marker: 'this.rigListen();', find: "    this.controls.addEventListener('end', () => { this.scheduleHistoryCamera(); });", replace: L("    this.controls.addEventListener('end', () => { this.scheduleHistoryCamera(); });", "    this.controls.dispose(); // the input of OrbitControls is off: the camera rig below moves the camera", "    this.controls.update = (): boolean => false;", "    this.rigListen();") },
  { file: ENGINE, marker: 'this.onKeyUp', find: "    window.addEventListener('keydown', this.onKeyDown);", replace: L("    window.addEventListener('keydown', this.onKeyDown);", "    window.addEventListener('keyup', this.onKeyUp);", "    window.addEventListener('blur', this.onBlur);") },
  { file: ENGINE, marker: "removeEventListener('keyup'", find: "    window.removeEventListener('keydown', this.onKeyDown);", replace: L("    window.removeEventListener('keydown', this.onKeyDown);", "    window.removeEventListener('keyup', this.onKeyUp);", "    window.removeEventListener('blur', this.onBlur);", "    this.rigUnlisten();") },
  { file: ENGINE, marker: 'this.setKey(ev.key, true)', find: "    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;\n    if (ev.altKey && ev.key === 'ArrowLeft')", replace: L("    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;", "    if (!ev.ctrlKey && !ev.metaKey && !ev.altKey && (ev.target === document.body || ev.target instanceof HTMLCanvasElement) && this.setKey(ev.key, true)) { ev.preventDefault(); return; }", "    if (ev.altKey && ev.key === 'ArrowLeft')") },
  { file: ENGINE, marker: 'this.rigStep(dt)', find: '    let springsActive = false;', replace: L('    if (this.rigStep(dt)) active = true;', '    let springsActive = false;') },
  { file: ENGINE, marker: 'this.activeMarker !== m.key', find: "      m.mesh.visible = vis;\n      if (!vis) continue;\n      m.mesh.getWorldPosition(this.tmpV);", replace: L("      m.mesh.visible = vis;", "      if (!vis) continue;", "      m.mesh.getWorldPosition(this.tmpV);", "      if ((this.activeMarker && this.activeMarker !== m.key) || (e && !this.markerFacing(this.tmpV, e))) { m.mesh.visible = false; continue; }") },
  { file: ENGINE, marker: 'this.activeMarker = this.activeMarker === ', find: "    const hit = this.pick(ev.clientX, ev.clientY);\n    if (hit.marker) { this.setFocus({ kind: 'structure', id: hit.marker.entryId }, { detail: true }); return; }", replace: L("    const hit = this.pick(ev.clientX, ev.clientY);", "    if (!hit.marker && this.activeMarker) { this.activeMarker = null; this.labelsDirty = true; this.invalidate(); }", "    if (hit.marker) { this.activeMarker = this.activeMarker === hit.marker.key ? null : hit.marker.key; this.labelsDirty = true; this.invalidate(); this.setFocus({ kind: 'structure', id: hit.marker.entryId }, { detail: true }); return; }") },
  { file: ENGINE, marker: 'this.dynScale);', find: 'return Math.max(0.5, Math.min(want, cap));', replace: 'return Math.max(0.5, Math.min(want, cap) * this.dynScale);' },
  { file: ENGINE, marker: 'this.lastDyn > 2500', find: 'this.fps = 1000 / avg;', replace: DYN_SCALE },
  { file: ENGINE, marker: 'private setDither(', find: '  private applyEntry(e: Entry): void {', replace: SET_DITHER },
  { file: ENGINE, marker: "this.quality === 'high' && eff < 0.995", find: 'const transparent = eff < 0.995;', replace: "const transparent = this.quality === 'high' && eff < 0.995;" },
  { file: ENGINE, marker: 'this.setDither(m, eff)', find: '      m.opacity = eff;\n', replace: L('      m.opacity = eff;', '      this.setDither(m, eff);', '') },
  { file: ENGINE, marker: 'this.quality = q; this.applyAll();', find: 'setQuality(q: Quality): void { this.quality = q; this.applyQuality(); this.emit(); }', replace: 'setQuality(q: Quality): void { this.quality = q; this.applyAll(); this.applyQuality(); this.emit(); }' },
  { file: ENGINE, marker: 'createRadialGradient', find: 'this.floor = new THREE.Mesh(new THREE.CircleGeometry(3, 64), new THREE.ShadowMaterial({ opacity: 0.2 }));', replace: FLOOR_SHADOW },
  { file: ENGINE, marker: "this.quality === 'high' && this.tools.shadows", find: "this.keyLight.castShadow = fancy && this.tools.shadows && !window.matchMedia('(pointer: coarse)').matches;", replace: "this.keyLight.castShadow = this.quality === 'high' && this.tools.shadows && !window.matchMedia('(pointer: coarse)').matches;" },
  { file: ENGINE, marker: 'Number(b.state.visible)', find: "const todo = ready.filter((l) => l.state.load !== 'loaded');", replace: "const todo = ready.filter((l) => l.state.load !== 'loaded').sort((a, b) => Number(b.state.visible) - Number(a.state.visible));" },
  { file: ENGINE, marker: 'private whenIdle(', find: '  /** Draws a layer once into a tiny hidden target', replace: WHEN_IDLE },
  { file: ENGINE, marker: 'await this.whenIdle();\n      await this.ensureLayer', find: "      await this.ensureLayer(L.info.id, 'background');\n      if (L.state.load === 'loaded') this.warmUp(L);", replace: PRELOAD_LOOP },
  { file: ENGINE, marker: 'this.keysDown.size === 0 && performance.now()', find: 'if (time - this.lastLayout > (performance.now() - this.lastMotion < 400 ? 170 : 300) && this.labelsDirty) {', replace: 'if (time - this.lastLayout > 300 && this.labelsDirty && this.keysDown.size === 0 && performance.now() - this.lastMotion > 200) {' },
  { file: 'src/renderer/viewer/materials.ts', marker: 'color: 0xe8dcc0', find: 'bone:      { color: 0xe2d8bf, roughness: 0.62, clearcoat: 0.05, clearcoatRoughness: 0.6, sheen: 0.0, sheenColor: 0xffffff, vary: 0.05 }', replace: 'bone:      { color: 0xe8dcc0, roughness: 0.5, clearcoat: 0.12, clearcoatRoughness: 0.45, sheen: 0.18, sheenColor: 0xfff4dc, vary: 0.06 }' },
  { file: LABELS, marker: 'faces the camera', find: "    for (const c of candidates) {\n      this.tmp.copy(c.world).project(camera);", replace: LABEL_FACING },
  // the fascia switch: the Layers panel is one shared component (LayersPanel.tsx, used by the PC dock, the left panel and the phone sheet); the switch goes under the muscle layer's options
  { file: LAYERS, marker: 'function FasciaToggle', find: 'function LayerRow(', replace: FASCIA_UI },
  { file: LAYERS, marker: '<FasciaToggle', find: "          {info.id === 'muscles' && (\n            <label className=\"depth\">", replace: L("          {info.id === 'muscles' && <FasciaToggle lang={lang} engine={engine} on={vs.tools.fascia} />}", "          {info.id === 'muscles' && (", "            <label className=\"depth\">") },
];

let applied = 0, skipped = 0;
for (const p of PATCHES) {
  if (!fs.existsSync(p.file)) { console.log('::warning title=Patch 18::file missing: ' + p.file); continue; }
  const text = fs.readFileSync(p.file, 'utf8');
  if (text.includes(p.marker)) { skipped++; continue; }
  if (!text.includes(p.find)) { console.log('::warning title=Patch 18::cannot find in ' + p.file + ': ' + p.find.slice(0, 90)); continue; }
  fs.writeFileSync(p.file, text.replace(p.find, () => p.replace));
  applied++;
}
console.log('Patch 18: ' + applied + ' applied, ' + skipped + ' already there.');
