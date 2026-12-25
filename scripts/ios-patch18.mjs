// Eighteenth set of patches: the content policy of the page lets Anatomy Standard pictures and data come from cdn.jsdelivr.net,
// fascia, bursae and tendon sheaths are separate from the muscles (own switch under the muscle layer, viewer/fascia.ts; hidden until it is on, a selected one always shows),
// the muscle meshes are drawn on both sides (open surfaces: the inside of a muscle showed as black pieces where a sheet of fascia is hidden),
// the 3D background matches the theme (blue-black at night, white-beige by day),
// labels and landmark spheres show only on the side of the model that faces the camera, a tapped sphere hides the others until you tap elsewhere,
// Z/Q/S/D move the picture up, left, down and right, A zooms in, E zooms out (all eased), the arrow keys turn around the model, and the picture resolution adapts to the speed of the computer (never in the High quality level),
// bones get a softer ivory with a fine sheen, the panel shadows are lighter,
// below the High level see-through structures use screen-door dithering instead of blending, the floor shadow is a soft texture (the shadow map is for High only),
// turning (mouse, one finger, arrow keys, pads) is done by the engine itself: the camera turns rigidly around the centre of the body (or of the structure you look at), so the model turns in its place and the picture does not move; zooming goes to the centre of the picture; the point the picture is centred on is kept near the body,
// the label layout (a depth read-back from the graphics card) waits until the camera is still, so turning with the keys stays smooth,
// and background loading of the other layers waits for a still camera and an idle browser.
import fs from 'node:fs';

const NL = String.fromCharCode(10);
const L = (...lines) => lines.join(NL);
const HTML = 'src/renderer/index.html';
const STATE = 'src/renderer/viewer/state.ts';
const ENGINE = 'src/renderer/viewer/engine.ts';
const LABELS = 'src/renderer/viewer/labels.ts';
const LEFT = 'src/renderer/ui/LeftPanel.tsx';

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
  'function StructureButton(');

const KEY_MEMBERS = String.raw`  private readonly keysDown = new Set<string>();
  private readonly keyVel = [0, 0, 0, 0, 0];
  private smDt = 1 / 60;
  private dynScale = 1;
  private lastDyn = 0;
  private activeMarker: string | null = null;
  private readonly pivot = new THREE.Vector3(0, 0.9, 0);
  private turn: { id: number; x: number; y: number } | null = null;
  private readonly touchIds = new Set<number>();
  private readonly spin = [0, 0];
  private lastTurnMove = 0;

  private setKey(key: string, down: boolean): boolean {
    const k = key.length === 1 ? key.toLowerCase() : key;
    if (!['z', 'q', 's', 'd', 'a', 'e', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(k)) return false;
    if (down) this.keysDown.add(k); else this.keysDown.delete(k);
    this.invalidate();
    return true;
  }

  private readonly onKeyUp = (ev: KeyboardEvent): void => { this.setKey(ev.key, false); };
  private readonly onBlur = (): void => { this.keysDown.clear(); };

  /** Turns the camera rigidly around the pivot (the centre of the body or of the structure you look at): the model turns in its place and stays where it is on the screen. yaw is around the vertical axis, pitch changes the angle from above. */
  private rotateRigid(yaw: number, pitch: number): void {
    const P = this.pivot, C = this.camera.position, T = this.controls.target;
    const sph = new THREE.Spherical().setFromVector3(C.clone().sub(P));
    const phi = Math.min(Math.PI - 0.05, Math.max(0.05, sph.phi + pitch));
    const dPitch = phi - sph.phi;
    this.camera.updateMatrixWorld();
    const right = new THREE.Vector3().setFromMatrixColumn(this.camera.matrixWorld, 0).normalize();
    const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw).multiply(new THREE.Quaternion().setFromAxisAngle(right, dPitch));
    const c = C.clone().sub(P).applyQuaternion(q).add(P);
    const t = T.clone().sub(P).applyQuaternion(q).add(P);
    C.copy(c); T.copy(t);
    this.camera.lookAt(T);
    this.camera.updateMatrixWorld();
  }

  private readonly onTurnDown = (ev: PointerEvent): void => {
    if (ev.pointerType === 'touch') {
      this.touchIds.add(ev.pointerId);
      if (this.touchIds.size > 1) { this.turn = null; this.spin[0] = 0; this.spin[1] = 0; return; }
    } else if (ev.button !== 0 || ev.ctrlKey || ev.metaKey || ev.shiftKey) return;
    this.cancelFlight();
    this.turn = { id: ev.pointerId, x: ev.clientX, y: ev.clientY };
    this.spin[0] = 0; this.spin[1] = 0;
  };

  private readonly onTurnMove = (ev: PointerEvent): void => {
    const t = this.turn;
    if (!t || ev.pointerId !== t.id) return;
    const k = (2 * Math.PI * 0.7) / Math.max(1, this.renderer.domElement.clientHeight);
    const yaw = -(ev.clientX - t.x) * k, pitch = -(ev.clientY - t.y) * k;
    t.x = ev.clientX; t.y = ev.clientY;
    this.spin[0] = yaw; this.spin[1] = pitch;
    this.lastTurnMove = performance.now();
    this.rotateRigid(yaw, pitch);
    this.controls.update();
    this.markMotion();
  };

  private readonly onTurnUp = (ev: PointerEvent): void => {
    this.touchIds.delete(ev.pointerId);
    if (this.turn && ev.pointerId === this.turn.id) {
      this.turn = null;
      if (performance.now() - this.lastTurnMove > 70) { this.spin[0] = 0; this.spin[1] = 0; }
    }
  };

  /** A little glide after you let go of the mouse or your finger. */
  private spinStep(): boolean {
    if (this.turn || this.flying || (Math.abs(this.spin[0]) < 1e-4 && Math.abs(this.spin[1]) < 1e-4)) return false;
    this.rotateRigid(this.spin[0], this.spin[1]);
    this.spin[0] *= 0.9; this.spin[1] *= 0.9;
    this.controls.update();
    this.markMotion();
    return true;
  }

  /** Z up, S down, Q left, D right (the picture moves smoothly), A zoom in, E zoom out, the arrow keys turn the model in its place. Speeds ease in and out. */
  private applyKeys(dt: number): boolean {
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
    if (!busy || this.flying) return false;
    if (this.keyVel[3] !== 0 || this.keyVel[4] !== 0) this.rotateRigid(this.keyVel[3] * 1.4 * sdt, -this.keyVel[4] * 1.2 * sdt);
    const target = this.controls.target, cam = this.camera.position;
    const offset = cam.clone().sub(target);
    if (this.keyVel[2] !== 0) {
      const len = Math.min(this.controls.maxDistance, Math.max(this.controls.minDistance, offset.length() * Math.exp(this.keyVel[2] * 1.3 * sdt)));
      offset.setLength(len);
    }
    const dist = Math.max(0.01, offset.length());
    cam.copy(target).add(offset);
    if (this.keyVel[0] !== 0 || this.keyVel[1] !== 0) {
      this.camera.updateMatrixWorld();
      const right = new THREE.Vector3().setFromMatrixColumn(this.camera.matrixWorld, 0);
      const upv = new THREE.Vector3().setFromMatrixColumn(this.camera.matrixWorld, 1);
      const move = right.multiplyScalar(this.keyVel[0] * dist * 0.8 * sdt).add(upv.multiplyScalar(this.keyVel[1] * dist * 0.8 * sdt));
      cam.add(move);
      target.add(move);
    }
    this.camera.lookAt(target);
    this.controls.update();
    this.markMotion();
    return true;
  }

  /** The point the picture is centred on cannot wander away from the body (panning with the pads, keys or mouse used to drag it into empty space). */
  private clampTarget(): void {
    if (this.flying) return;
    const t = this.controls.target;
    const nx = Math.min(1.2, Math.max(-1.2, t.x)), ny = Math.min(2.4, Math.max(-0.3, t.y)), nz = Math.min(1.2, Math.max(-1.2, t.z));
    const dx = nx - t.x, dy = ny - t.y, dz = nz - t.z;
    if (dx * dx + dy * dy + dz * dz < 1e-10) return;
    t.set(nx, ny, nz);
    this.camera.position.x += dx; this.camera.position.y += dy; this.camera.position.z += dz;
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
      await this.ensureLayer(L.info.id);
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
  // keys, turning, spheres, adaptive resolution
  { file: ENGINE, marker: 'private applyKeys(', find: '  private readonly onMouseButtons = ', replace: KEY_MEMBERS },
  { file: ENGINE, marker: 'this.onKeyUp', find: "    window.addEventListener('keydown', this.onKeyDown);", replace: L("    window.addEventListener('keydown', this.onKeyDown);", "    window.addEventListener('keyup', this.onKeyUp);", "    window.addEventListener('blur', this.onBlur);", "    el.addEventListener('pointerdown', this.onTurnDown);", "    el.addEventListener('pointermove', this.onTurnMove);", "    el.addEventListener('pointerup', this.onTurnUp);", "    el.addEventListener('pointercancel', this.onTurnUp);") },
  { file: ENGINE, marker: "removeEventListener('keyup'", find: "    window.removeEventListener('keydown', this.onKeyDown);", replace: L("    window.removeEventListener('keydown', this.onKeyDown);", "    window.removeEventListener('keyup', this.onKeyUp);", "    window.removeEventListener('blur', this.onBlur);") },
  { file: ENGINE, marker: 'this.setKey(ev.key, true)', find: "    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;\n    if (ev.altKey && ev.key === 'ArrowLeft')", replace: L("    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;", "    if (!ev.ctrlKey && !ev.metaKey && !ev.altKey && (ev.target === document.body || ev.target instanceof HTMLCanvasElement) && this.setKey(ev.key, true)) { ev.preventDefault(); return; }", "    if (ev.altKey && ev.key === 'ArrowLeft')") },
  { file: ENGINE, marker: 'this.applyKeys(dt)', find: '    let springsActive = false;', replace: L('    if (this.applyKeys(dt)) active = true;', '    if (this.spinStep()) active = true;', '    this.clampTarget();', '    let springsActive = false;') },
  { file: ENGINE, marker: 'this.pivot.copy(target)', find: '    const c = this.camera.position, t = this.controls.target;\n    this.camPos.snap([c.x, c.y, c.z]);', replace: L('    const c = this.camera.position, t = this.controls.target;', '    if (target.distanceToSquared(t) > 1e-8) this.pivot.copy(target);', '    this.camPos.snap([c.x, c.y, c.z]);') },
  { file: ENGINE, marker: 'this.pivot.set(target[0]', find: '    this.camera.position.set(pos[0], pos[1], pos[2]);\n    this.controls.target.set(target[0], target[1], target[2]);', replace: L('    { const ct = this.controls.target; if (Math.abs(target[0] - ct.x) + Math.abs(target[1] - ct.y) + Math.abs(target[2] - ct.z) > 1e-4) this.pivot.set(target[0], target[1], target[2]); }', '    this.camera.position.set(pos[0], pos[1], pos[2]);', '    this.controls.target.set(target[0], target[1], target[2]);') },
  { file: ENGINE, marker: 'enableRotate = false', find: 'this.controls.zoomToCursor = true;', replace: L('this.controls.zoomToCursor = false;', '    this.controls.enableRotate = false; // turning is done by the engine itself (rotateRigid), around the centre of what you look at') },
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
  { file: ENGINE, marker: 'await this.whenIdle();\n      await this.ensureLayer', find: "      await this.ensureLayer(L.info.id);\n      if (L.state.load === 'loaded') this.warmUp(L);", replace: PRELOAD_LOOP },
  { file: ENGINE, marker: 'this.keysDown.size === 0 && performance.now()', find: 'if (time - this.lastLayout > (performance.now() - this.lastMotion < 400 ? 170 : 300) && this.labelsDirty) {', replace: 'if (time - this.lastLayout > 300 && this.labelsDirty && this.keysDown.size === 0 && performance.now() - this.lastMotion > 200) {' },
  { file: 'src/renderer/viewer/materials.ts', marker: 'color: 0xe8dcc0', find: 'bone:      { color: 0xe2d8bf, roughness: 0.62, clearcoat: 0.05, clearcoatRoughness: 0.6, sheen: 0.0, sheenColor: 0xffffff, vary: 0.05 }', replace: 'bone:      { color: 0xe8dcc0, roughness: 0.5, clearcoat: 0.12, clearcoatRoughness: 0.45, sheen: 0.18, sheenColor: 0xfff4dc, vary: 0.06 }' },
  { file: LABELS, marker: 'faces the camera', find: "    for (const c of candidates) {\n      this.tmp.copy(c.world).project(camera);", replace: LABEL_FACING },
  { file: LEFT, marker: 'function FasciaToggle', find: 'function StructureButton(', replace: FASCIA_UI },
  { file: LEFT, marker: '<FasciaToggle', find: "{info.id === 'muscles' && !unavailable && (", replace: L("{info.id === 'muscles' && !unavailable && <FasciaToggle lang={lang} engine={engine} on={vs.tools.fascia} />}", "      {info.id === 'muscles' && !unavailable && (") },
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
