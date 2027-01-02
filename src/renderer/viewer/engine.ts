import { anatomyGroup } from '../../shared/anatomyGroups';
// The 3D viewer engine: scene, rendering, layers, regions, focus/camera, tools, labels, landmarks.
// It owns all three.js objects and publishes plain state snapshots to the React UI.
import * as THREE from 'three';
import {releaseTree,wantsPreload} from './layerResources';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import type { Bootstrap, Difficulty, LandmarkAnchor, LayerId, LayerInfo, Structure } from '../../shared/types';
import { buildFallbackSkeleton } from '../fallbackSkeleton';
import { Spring, Spring3 } from './spring';
import { NavHistory } from './history';
import { AnatomyIndex, difficultyAllowed, focusKey, type FocusTarget } from './regionIndex';
import { LabelSystem, type DepthCapture, type LabelCandidate } from './labels';
import { unpackDepth } from './labelLayout';
import { kindOf, makeMaterial } from './materials';
import type { Entry } from './entry';
import { musclePlane } from './dissection';
import { AdaptiveGeometry } from './adaptiveGeometry';
import type { Session } from '../../shared/sessionModel';
import {
  DEFAULT_TOOLS, type LandmarkEntry, type LayerState, type PresetId, type Quality, type ToolState, type ViewerState, type ZoomLevel,
} from './state';

const BODY_HEIGHT = 1.75; // metres: models are normalised to a standing human of this height
// Study hosts retain Lumora's canvas palette rather than the atlas theme.
const THEME_BG = (theme:'dark'|'light'):number => window.parent!==window&&['lumora','atlas-quiz','atlas-flash'].includes(new URLSearchParams(location.search).get('fc-view')||'')?(theme==='dark'?0x242633:0xe9ecf3):(theme==='dark'?0x1a1d22:0xe8eaed);

interface LayerRuntime {
  info: LayerInfo;
  group: THREE.Group;
  state: LayerState;
  promise: Promise<void> | null;
  unmapped: THREE.Mesh[];
  unmappedMaterials: THREE.MeshStandardMaterial[];
}

interface ViewSnapshot { target: FocusTarget; detail: boolean; camPos: [number, number, number]; camTarget: [number, number, number] }
interface Marker { key: string; latin: string; entryId: string; mesh: THREE.Mesh; difficulty: Difficulty; local: THREE.Vector3 }
interface ModelTransform { rotation: THREE.Euler; scale: number; position: THREE.Vector3 }

export interface EngineOptions {
  container: HTMLElement;
  labelHost: HTMLElement;
  boot: Bootstrap;
  theme: 'dark' | 'light';
  onState: (s: ViewerState) => void;
}

export interface SmokeReport { rendered: boolean; modelsLoaded: string[]; fallbackSkeleton: boolean; triangles: number; error: string | null }

const nextFrame = (): Promise<void> => new Promise((r) => requestAnimationFrame(() => r()));
const sideTag = (side: string): string => (side === 'dexter' ? ' (dext.)' : side === 'sinister' ? ' (sin.)' : '');

export class ViewerEngine {
  private readonly container: HTMLElement;
  private readonly boot: Bootstrap;
  private readonly onState: (s: ViewerState) => void;
  private readonly index: AnatomyIndex;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(32, 1, 0.05, 100);
  private readonly controls: OrbitControls;
  private readonly composer: EffectComposer;
  private readonly gtao: GTAOPass;
  private readonly modelRoot = new THREE.Group();
  private readonly floor: THREE.Mesh;
  private readonly keyLight = new THREE.DirectionalLight(0xfff1e0, 1.7);
  private readonly pmrem: THREE.PMREMGenerator;
  private readonly envTexture: THREE.Texture;
  private readonly envTarget:THREE.WebGLRenderTarget;
  private readonly draco: DRACOLoader;
  private readonly ktx2: KTX2Loader;
  private readonly loader: GLTFLoader;
  private readonly labels: LabelSystem;
  private readonly raycaster = new THREE.Raycaster();
  private readonly clipPlane = new THREE.Plane(new THREE.Vector3(1, 0, 0), 0);
  private readonly depthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  private maskTarget: THREE.WebGLRenderTarget | null = null;
  private readonly ro: ResizeObserver;

  private readonly layers = new Map<LayerId, LayerRuntime>();
  private readonly entries = new Map<string, Entry>();
  private readonly markers: Marker[] = [];
  private readonly landmarksByLatin=new Map<string,Bootstrap['landmarks']>();
  private readonly markerGeometry = new THREE.SphereGeometry(1, 14, 10);
  private readonly markerMaterial = new THREE.MeshBasicMaterial({ color: 0x59d2e0, toneMapped: false });
  private readonly studyLandmarkMaterial = new THREE.MeshBasicMaterial({color:0xe72720,toneMapped:false,depthTest:false});
  private anchors: Record<string, LandmarkAnchor>;
  private bodyTransform: ModelTransform | null = null;
  private fallbackGroup: THREE.Group | null = null;

  private tools: ToolState = { ...DEFAULT_TOOLS };
  private focus: FocusTarget = { kind: 'body' };
  private selectionId: string | null = null;
  private hoverId: string | null = null;
  private detailRequested = false;
  private hidden = new Set<string>();
  private isolatedIds: Set<string> | null = null;
  private zoom: ZoomLevel = 'body';
  private landmarkEditKey: string | null = null;
  private studyLandmarkKey: string | null = null;
  private notice: string | null = null;
  private ready = false;
  private quality: Quality = 'balanced';
  private reduced = false;
  private quizMode = false;
  private parallaxOn = true;
  private par = { x: 0, y: 0 };
  private quizClick: ((id: string | null) => void) | null = null;
  private feedback: { id: string; kind: 'good' | 'bad' } | null = null;
  private feedbackTimers: number[] = [];
  private theme: 'dark' | 'light';

  private readonly history = new NavHistory<ViewSnapshot>();
  private readonly camPos = new Spring3([0, 1, 4], 0.5);
  private readonly camTarget = new Spring3([0, 0.9, 0], 0.5);
  private flying = false;
  private readonly adaptiveGeometry = new AdaptiveGeometry();
  private explodePhase = 0;
  private traceIds: Set<string> | null = null;
  private traceRequest = 0;
  private readonly explodeSpring = new Spring(0, 0.45);
  private explodeCenter = new THREE.Vector3();
  private needRender = 3;
  private shadowDirty = true;
  private labelsDirty = true;
  private lastLayout = 0;
  private lastMotion = 0;
  private lastTime = 0;
  private lastStats = 0;
  private frameTimes: number[] = [];
  private fps = 60;
  private frameMs = 16;
  private fpsCap = 0;
  private lastRenderTime = 0;
  private disposed = false;
  private drawingPaused=false;
  private viewW = 1;
  private viewH = 1;
  private pointer: { x: number; y: number; inside: boolean } = { x: 0, y: 0, inside: false };
  private down: { x: number; y: number; t: number; shift: boolean } | null = null;
  private lastHoverCheck = 0;
  private hoverMarkerKey: string | null = null;
  private historyTimer: number | undefined;
  private readonly tmpBox = new THREE.Box3();
  private readonly tmpV = new THREE.Vector3();

  constructor(opts: EngineOptions) {
    this.container = opts.container;
    this.boot = opts.boot;
    this.onState = opts.onState;
    this.theme = opts.theme;
    this.index = new AnatomyIndex(opts.boot);
    this.anchors = { ...opts.boot.landmarkAnchors };
    for(const def of opts.boot.landmarks){const list=this.landmarksByLatin.get(def.structureLatin)??[];list.push(def);this.landmarksByLatin.set(def.structureLatin,list);}

    // WebGL renderer: physically based, correct colour management (sRGB output, linear working space), MSAA.
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: false });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.0;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.shadowMap.autoUpdate = false; // shadows are re-rendered only when something moved
    this.renderer.domElement.style.touchAction = 'none';
    this.renderer.domElement.className = 'viewer-canvas';
    this.container.appendChild(this.renderer.domElement);

    // Studio lighting: procedural image-based lighting + soft key, fill and rim.
    this.pmrem = new THREE.PMREMGenerator(this.renderer);
    const room=new RoomEnvironment();
    const envTarget=this.pmrem.fromScene(room,0.04);room.dispose();
    this.envTexture=envTarget.texture;this.envTarget=envTarget;
    this.scene.environment = this.envTexture;
    this.scene.environmentIntensity = 0.85;
    this.scene.background = new THREE.Color(THEME_BG(this.theme));
    this.keyLight.position.set(2.4, 4.2, 3.2);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.set(2048, 2048);
    this.keyLight.shadow.bias = -0.0003;
    this.keyLight.shadow.normalBias = 0.01;
    const sc = this.keyLight.shadow.camera;
    sc.left = -1.6; sc.right = 1.6; sc.top = 1.6; sc.bottom = -1.6; sc.near = 0.5; sc.far = 12;
    this.scene.add(this.keyLight);
    this.scene.add(new THREE.HemisphereLight(0xdfe8ff, 0x3a342c, 0.22));
    const rim = new THREE.DirectionalLight(0xbfd4ff, 0.55);
    rim.position.set(-3, 2.5, -3);
    this.scene.add(rim);
    this.floor = new THREE.Mesh(new THREE.CircleGeometry(3, 64), new THREE.ShadowMaterial({ opacity: 0.2 }));
    this.floor.rotation.x = -Math.PI / 2;
    this.floor.receiveShadow = true;
    this.floor.layers.set(1);
    this.scene.add(this.floor);
    this.scene.add(this.modelRoot);
    this.camera.layers.enable(1);

    // Camera controls: rotate, pan, zoom with inertia; mouse, touchpad and touch.
    this.camera.position.set(0, 1.1, 4.4);
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.09;
    this.controls.screenSpacePanning = true;
    this.controls.zoomToCursor = true;
    this.controls.minDistance = 0.004;
    this.controls.maxDistance = 15;
    this.controls.rotateSpeed = 0.7;
    this.controls.target.set(0, 0.9, 0);
    this.controls.update();
    this.controls.addEventListener('change', () => { this.markMotion(); });
    this.controls.addEventListener('end', () => { this.scheduleHistoryCamera(); });

    // Post-processing: MSAA render target + ground-truth ambient occlusion + output (tone mapping / sRGB).
    const rt = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, samples: 4 });
    this.composer = new EffectComposer(this.renderer, rt);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.gtao = new GTAOPass(this.scene, this.camera, 2, 2);
    this.gtao.blendIntensity = 0.85;
    this.gtao.updateGtaoMaterial({ radius: 0.1, samples: 8 });
    this.composer.addPass(this.gtao);
    this.composer.addPass(new OutputPass());

    this.draco = new DRACOLoader().setDecoderPath('./draco/');
    this.ktx2 = new KTX2Loader().setTranscoderPath('./basis/').detectSupport(this.renderer);
    this.loader = new GLTFLoader().setDRACOLoader(this.draco).setKTX2Loader(this.ktx2).setMeshoptDecoder(MeshoptDecoder);
    this.labels = new LabelSystem(opts.labelHost);

    for (const info of this.boot.layers) {
      const group = new THREE.Group();
      group.name = 'layer:' + info.id;
      group.visible = false;
      this.modelRoot.add(group);
      const unavailable = info.status !== 'ready';
      this.layers.set(info.id, {
        info, group, promise: null, unmapped: [], unmappedMaterials: [],
        state: {
          id: info.id, visible: false, opacity: info.id === 'bodyregions' || info.id === 'reference' ? 0.4 : 1, load: unavailable ? 'unavailable' : 'idle', triangles: 0, trianglesLod: 0,
          structures: 0, unmapped: 0, hasDepthLevels: false, error: null,
        },
      });
      this.tools.labelLayers[info.id] = true;
    }

    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(this.container);
    this.resize();
    const el = this.renderer.domElement;
    el.addEventListener('pointerdown', this.onPointerDown);
    el.addEventListener('pointerup', this.onPointerUp);
    el.addEventListener('pointermove', this.onPointerMove);
    el.addEventListener('pointerleave', this.onPointerLeave);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('mouseup', this.onMouseButtons);
    this.applyQuality();
    this.renderer.setAnimationLoop((t) => this.frame(t));
  }

  // ---------------------------------------------------------------- startup and loading

  async start(): Promise<SmokeReport> {
    let error: string | null = null;
    const skeleton = this.layers.get('skeleton');
    if (skeleton && skeleton.info.status === 'ready') {
      skeleton.state.visible = true;
      skeleton.group.visible = true;
      await this.ensureLayer('skeleton');
      if (skeleton.state.load === 'error') error = skeleton.state.error;
    }
    if(this.disposed)throw new Error('Viewer closed');
    const fallback = !skeleton || skeleton.state.load !== 'loaded';
    if (fallback) {
      this.fallbackGroup = buildFallbackSkeleton();
      this.modelRoot.add(this.fallbackGroup);
      this.notice = 'fallback-skeleton';
      this.fitCameraToBox(new THREE.Box3().setFromObject(this.fallbackGroup), true, false);
    } else if ((skeleton?.state.structures ?? 0) === 0) {
      this.notice = 'skeleton-unmapped';
    }
    this.history.push('body', this.snapshot({ kind: 'body' }, false));
    this.ready = true;
    this.recompute();
    this.emit();
    await nextFrame(); await nextFrame();
    this.invalidate();
    await nextFrame();
    if(this.disposed)throw new Error('Viewer closed');
    const rendered = this.checkRendered();
    { // one line that tells whether something is on screen: shows up in the log
      const visible = [...this.entries.values()].filter((e) => e.root.visible).length;
      const cam = this.camera.position.toArray().map((n) => n.toFixed(2)).join(', ');
      window.osteo.log('info', `viewer: entries=${this.entries.size} visible=${visible} rendered=${String(rendered)} camera=(${cam}) drawCalls=${this.renderer.info.render.calls} triangles=${this.renderer.info.render.triangles}`);
    }
    const loaded = [...this.layers.values()].filter((l) => l.state.load === 'loaded').map((l) => l.info.id);
    const triangles = [...this.layers.values()].reduce((a, l) => a + l.state.triangles, 0) + (this.fallbackGroup ? this.countTriangles(this.fallbackGroup) : 0);
    if (window.matchMedia('(pointer:coarse)').matches) window.setTimeout(()=>{if(!this.disposed)void this.preloadAll();},10000);
    else void this.preloadAll();
    return { rendered, modelsLoaded: loaded, fallbackSkeleton: !!this.fallbackGroup, triangles, error };
  }

  /** Loads every layer in the background behind a progress bar, so that switching layers on later is instant. Not in Eco quality (memory). */
  private released = new Set<LayerId>();
  private stopPreloading(): boolean { return this.disposed || !wantsPreload() || this.quality === 'eco' || this.boot.settings.preloadAll === false; }

  private async preloadAll(): Promise<void> {
    if (this.stopPreloading()) return;
    const ready = [...this.layers.values()].filter((l) => l.info.status === 'ready' && l.state.load !== 'unavailable' && (l.info.id !== 'skin' || l.state.visible));
    const todo = ready.filter(l=>l.state.load!=='loaded').sort((a,b)=>Number(b.state.visible)-Number(a.state.visible));
    if (todo.length === 0) return;
    this.preload = { active: true, done: ready.length - todo.length, total: ready.length, label: '' };
    this.emit();
    for (const L of todo) {
      if (this.disposed) return;
      if (this.stopPreloading()) break;
      this.preload.label = L.info.latin;
      this.emit();
      await this.whenIdle();
      if (this.stopPreloading()) break;
      if (this.released.has(L.info.id)) continue;
      await this.ensureLayer(L.info.id, 'background');
      if(this.disposed)return;
      if (L.state.load === 'loaded' && (navigator.hardwareConcurrency || 8)>4) {
        await this.whenIdle();
        if (!this.disposed && L.state.load==='loaded') this.warmUp(L);
      }
      if (L.state.load === 'loaded') this.preload.done++;
      this.emit();
      await nextFrame();
    }
    this.preload = { active: false, done: this.preload.done, total: ready.length, label: '' };
    this.emit();
  }

  /** Resolves when the camera has been still for a moment and the browser is idle: background loading never competes with moving the model. */
  private whenIdle(): Promise<void> {
    return new Promise((resolve) => {
      const attempt = (): void => {
        if (this.disposed) { resolve(); return; }
        if (document.hidden || performance.now() - this.lastMotion < 900) { setTimeout(attempt, 400); return; }
        const ric = (window as unknown as { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
        if (ric) ric(() => resolve(), { timeout: 1500 }); else setTimeout(resolve, 60);
      };
      attempt();
    });
  }

  /** Draws a layer once into a tiny hidden target so that its geometry is already on the graphics card when the user switches it on. */
  private warmUp(L: LayerRuntime): void {
    const box = new THREE.Box3().setFromObject(L.group);
    if (box.isEmpty()) return;
    const sphere = box.getBoundingSphere(new THREE.Sphere());
    const cam = new THREE.PerspectiveCamera(50, 1, 0.01, 100);
    cam.position.copy(sphere.center).add(new THREE.Vector3(0, 0, Math.max(0.5, sphere.radius * 3)));
    cam.lookAt(sphere.center);
    cam.updateMatrixWorld(true);
    const groupWas = L.group.visible;
    const entries = [...this.entries.values()].filter((e) => e.layer === L.info.id);
    const was = entries.map((e) => e.root.visible);
    L.group.visible = true;
    for (const e of entries) e.root.visible = true;
    const target = new THREE.WebGLRenderTarget(8, 8);
    try { this.renderer.setRenderTarget(target); this.renderer.render(this.scene, cam); } catch { /* the warm-up is only an optimisation */ } finally { this.renderer.setRenderTarget(null); target.dispose(); }
    entries.forEach((e, i) => { e.root.visible = was[i] ?? false; });
    L.group.visible = groupWas;
    this.invalidate();
  }

  ensureLayer(id: LayerId, _intent: 'foreground' | 'background' = 'foreground'): Promise<void> {
    if(this.disposed)return Promise.resolve();
    const rt = this.layers.get(id);
    if (!rt) return Promise.resolve();
    if (rt.state.load === 'loaded' || rt.state.load === 'unavailable') return Promise.resolve();
    if (rt.promise) return rt.promise;
    rt.state.load = 'loading';
    rt.state.error = null;
    this.emit();
    rt.promise = this.loadLayer(rt)
      .then(() => { if(!this.disposed)rt.state.load = 'loaded'; })
      .catch((e: unknown) => { if(!this.disposed){rt.state.load = 'error'; rt.state.error = String(e); window.osteo.log('error', `layer ${id}: ${String(e)}`);} })
      .finally(() => { rt.promise = null;if(!this.disposed){this.recompute(); this.emit();} });
    return rt.promise;
  }

  layerFailed(id: LayerId): boolean {
    return this.layers.get(id)?.state.load === 'error';
  }

  private readonly gltfCache = new Map<string, Promise<THREE.Group>>();

  /** Loads a GLB once; layers that share a file (joints and ligaments) each get their own copy of the node tree (geometry is shared). */
  private async loadModelScene(u: string): Promise<THREE.Group> {
    let p = this.gltfCache.get(u);
    if (!p) {
      p = this.loader.loadAsync(u).then((gltf) => gltf.scene);
      this.gltfCache.set(u, p);
    }
    try {
      const base = await p;
      const clone = base.clone(true);
      const shared = [...this.layers.values()].filter(l => l.info.modelUrl === u || l.info.extraModelUrls?.includes(u)).length > 1;
      if (!shared || this.disposed) this.gltfCache.delete(u);
      return clone;
    } catch (err) {
      this.gltfCache.delete(u);
      throw new Error(`cannot load ${u}: ${String(err)}`);
    }
  }

  /** Structures that sit inside another structure (nerve branches, liver segments) are moved to the top, keeping their place in space, so each one can be selected and shown on its own. */
  private flattenStructures(rt: LayerRuntime, scene: THREE.Group): void {
    const names = new Set(rt.info.structures.map((s) => s.meshName));
    scene.updateMatrixWorld(true);
    const hits: THREE.Object3D[] = [];
    scene.traverse((o) => { if (o !== scene && names.has(o.name)) hits.push(o); });
    for (const o of hits) if (o.parent !== scene) scene.attach(o);
  }

  private async fetchJson<T>(url: string): Promise<T | null> {
    try {
      const r = await fetch(url);
      return r.ok ? ((await r.json()) as T) : null;
    } catch { return null; }
  }

  private async loadLayer(rt: LayerRuntime): Promise<void> {
    const url = rt.info.modelUrl;
    if (!url) throw new Error('model file not found');
    // The Z-Anatomy export: one GLB per layer (organs also has the lymphoid file). Node names are the Z-Anatomy names without
    // spaces and dots (that is what three.js makes of them) and the data uses the same spelling, so no mapping file is needed.
    const zana = rt.info.modelFolder === 'z-anatomy';
    let scene: THREE.Group;
    let mapping: Record<string, string> | null = null;
    if (zana) {
      scene = new THREE.Group();
      scene.name = 'zanatomy:' + rt.info.id;
      for (const u of [url, ...rt.info.extraModelUrls]) {
        scene.add(await this.loadModelScene(u));
        if(this.disposed){releaseTree(scene,[]);return;}
      }
      if (!this.bodyTransform) this.bodyTransform = { rotation: new THREE.Euler(), scale: 1, position: new THREE.Vector3() };
      this.flattenStructures(rt, scene);
    } else {
      const base = url.replace(/[^/]+$/, '');
      const [map, tf] = await Promise.all([
        this.fetchJson<Record<string, string>>(base + 'mapping.json'),
        this.fetchJson<{ scale?: number; rotationDeg?: number[]; offset?: number[] }>(base + 'transform.json'),
      ]);
      mapping = map;
      // Draco / KTX2 decoding runs in web workers; image decoding uses ImageBitmap off the main thread.
      const gltf = await this.loader.loadAsync(url).catch((err: unknown) => { throw new Error(`cannot load ${url}: ${String(err)}`); });
      scene = gltf.scene;
      if(this.disposed){releaseTree(scene,[]);return;}
      this.normalize(scene, tf, rt.info.id);
    }
    rt.group.add(scene);
    scene.updateMatrixWorld(true);
    { // log where this layer sits in the world, to check that layers from different files line up
      const b = new THREE.Box3().setFromObject(scene), sz = b.getSize(new THREE.Vector3()), ce = b.getCenter(new THREE.Vector3());
      const f = (v: THREE.Vector3) => [v.x, v.y, v.z].map((n) => n.toFixed(3)).join(', ');
      window.osteo.log('info', `bounds ${rt.info.id}: size (${f(sz)}) m, center (${f(ce)}) m`);
    }
    await this.registerEntries(rt, scene, mapping ?? {});
    if(this.disposed)return;
    if (zana) { // meshes that belong to no structure of this layer (the other layer of a shared file) are not shown
      for (const m of rt.unmapped) m.removeFromParent();
      rt.unmapped.length = 0; rt.unmappedMaterials.length = 0;
    }
    rt.state.triangles = this.countTriangles(scene);
    rt.state.structures = rt.info.structures.filter((s) => this.entries.has(s.id)).length;
    rt.state.unmapped = rt.unmapped.length;
    rt.state.hasDepthLevels = rt.info.structures.some((s) => musclePlane(s) !== undefined);
    this.shadowDirty = true;
    if (rt.info.id === 'skeleton') {
      if (this.fallbackGroup && rt.state.structures) {
        this.fallbackGroup.removeFromParent();
        releaseTree(this.fallbackGroup,[this.modelRoot]);
        this.fallbackGroup=null; this.notice=null;
      }
      if (!this.ready) this.fitCameraToBox(this.bodyBox(), true, false);
    }
    // Optional lower level of detail, loaded in the background after the first paint (not for the Z-Anatomy files).
    if (zana || !wantsPreload() || this.tools.detailMode === 'full') return;
    const lodUrl = url.replace(/\.glb$/i, '.lod1.glb');
    this.loader.loadAsync(lodUrl).then((lod) => {
      if (this.disposed || scene.parent!==rt.group) { releaseTree(lod.scene,[]); return; }
      lod.scene.updateMatrixWorld(true);
      rt.state.trianglesLod = this.countTriangles(lod.scene);
      this.attachLod(rt, lod.scene);
      this.emit();
    }).catch(() => { /* no lod1 file: full detail only */ });
  }

  private normalize(scene: THREE.Group, tf: { scale?: number; rotationDeg?: number[]; offset?: number[] } | null, id: LayerId): void {
    const finite = (a: number[] | undefined): a is [number, number, number] => !!a && a.length === 3 && a.every((n) => Number.isFinite(n));
    if (tf && typeof tf.scale === 'number' && tf.scale > 0) {
      scene.scale.setScalar(tf.scale);
      if (finite(tf.rotationDeg)) scene.rotation.set(THREE.MathUtils.degToRad(tf.rotationDeg[0]), THREE.MathUtils.degToRad(tf.rotationDeg[1]), THREE.MathUtils.degToRad(tf.rotationDeg[2]));
      if (finite(tf.offset)) scene.position.set(tf.offset[0], tf.offset[1], tf.offset[2]);
      if (id === 'skeleton' && !this.bodyTransform) this.bodyTransform = { rotation: scene.rotation.clone(), scale: tf.scale, position: scene.position.clone() };
      return;
    }
    if (this.bodyTransform) {
      scene.rotation.copy(this.bodyTransform.rotation);
      scene.scale.setScalar(this.bodyTransform.scale);
      scene.position.copy(this.bodyTransform.position);
      return;
    }
    // Automatic normalisation: stand the longest axis upright, scale to a 1.75 m human, feet on the floor.
    scene.updateMatrixWorld(true);
    let size = new THREE.Box3().setFromObject(scene).getSize(new THREE.Vector3());
    if (size.z > size.y * 1.2 && size.z >= size.x) scene.rotation.x = -Math.PI / 2;
    else if (size.x > size.y * 1.2) scene.rotation.z = Math.PI / 2;
    scene.updateMatrixWorld(true);
    size = new THREE.Box3().setFromObject(scene).getSize(new THREE.Vector3());
    const scale = size.y > 0 ? BODY_HEIGHT / size.y : 1;
    scene.scale.setScalar(scale);
    scene.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(scene);
    const c = box.getCenter(new THREE.Vector3());
    scene.position.set(scene.position.x - c.x, scene.position.y - box.min.y, scene.position.z - c.z);
    this.bodyTransform = { rotation: scene.rotation.clone(), scale, position: scene.position.clone() };
  }

  private async registerEntries(rt: LayerRuntime, scene: THREE.Group, mapping: Record<string, string>): Promise<void> {
    const byMesh = new Map(rt.info.structures.map((s) => [s.meshName, s]));
    const claimed = new WeakSet<THREE.Object3D>();
    const roots: { s: (typeof rt.info.structures)[number]; o: THREE.Object3D }[] = [];
    const rootIds=new Set<string>();
    const visit = (o: THREE.Object3D): void => {
      const s = byMesh.get(mapping[o.name] ?? o.name);
      if (s && !this.entries.has(s.id) && !rootIds.has(s.id)) { rootIds.add(s.id);roots.push({ s, o }); o.traverse((c) => claimed.add(c)); return; }
      for (const c of [...o.children]) visit(c);
    };
    for (const c of [...scene.children]) visit(c);
    let n = 0;
    for (const r of roots) {
      if(this.disposed)return;
      this.makeEntry(rt, r.s, r.o);
      if (++n % 10 === 0) await nextFrame(); // time-slice so the UI never blocks
    }
    if(this.disposed)return;
    for (const s of rt.info.structures) if (s.members && s.members.length > 0 && !this.entries.has(s.id)) this.makeVirtualEntry(rt, s);
    scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh || claimed.has(m)) return;
      const mat = makeMaterial(m.material, kindOf(rt.info.id, null), m.name || 'unmapped', !!m.geometry.attributes.uv, !!m.geometry.attributes.color, rt.info.modelFolder === 'z-anatomy');
      m.material = mat; m.castShadow = true; m.receiveShadow = true;
      rt.unmapped.push(m); rt.unmappedMaterials.push(mat);
    });
    this.rebuildMarkers();
  }

  /** A joint: no mesh of its own, it is shown through the structures it is made of (bones, capsule, ligaments). */
  private makeVirtualEntry(rt: LayerRuntime, s: Structure): void {
    const root = new THREE.Group();
    root.name = 'virtual:' + s.id;
    root.visible = false;
    rt.group.add(root);
    this.entries.set(s.id, {
      id: s.id, structure: s, layer: rt.info.id, root, meshes: [], materials: [], fade: new Spring(0, this.reduced ? 0.001 : 0.3), glow: new Spring(0, this.reduced ? 0.001 : 0.16),
      baseLocalPos: new THREE.Vector3(), baseWorldPos: new THREE.Vector3(), baseCenter: new THREE.Vector3(), radius: 0.01, effective: 0, pickable: false,
    });
  }

  private makeEntry(rt: LayerRuntime, s: (typeof rt.info.structures)[number], root: THREE.Object3D): void {
    const meshes: THREE.Mesh[] = [];
    const materials: THREE.MeshStandardMaterial[] = [];
    const kind = kindOf(rt.info.id, s);
    root.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      const mat = makeMaterial(m.material, kind, s.id, !!m.geometry.attributes.uv, !!m.geometry.attributes.color, rt.info.modelFolder === 'z-anatomy');
      m.material = mat; m.castShadow = true; m.receiveShadow = true; m.userData.entryId = s.id;
      meshes.push(m); materials.push(mat);
    });
    root.updateWorldMatrix(true, true);
    const box = new THREE.Box3().setFromObject(root);
    const center = box.getCenter(new THREE.Vector3());
    const radius = Math.max(0.002, box.getSize(new THREE.Vector3()).length() / 2);
    const entry: Entry = {
      id: s.id, structure: s, layer: rt.info.id, root, meshes, materials, fade: new Spring(0, this.reduced ? 0.001 : 0.3), glow: new Spring(0, this.reduced ? 0.001 : 0.16),
      baseLocalPos: root.position.clone(), baseWorldPos: root.getWorldPosition(new THREE.Vector3()), baseCenter: center, radius, effective: 0, pickable: false,
    };
    root.visible = false;
    this.entries.set(s.id, entry);
  }

  /** Adds a lower-detail copy of each mesh (same node names) and switches by camera distance (THREE.LOD). */
  private attachLod(rt: LayerRuntime, lodScene: THREE.Object3D): void {
    const lodMeshes = new Map<string, THREE.Mesh>();
    lodScene.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && m.name) lodMeshes.set(m.name, m); });
    for (const e of this.entries.values()) {
      if (e.layer !== rt.info.id) continue;
      for (const full of [...e.meshes]) {
        const lm = lodMeshes.get(full.name);
        const parent = full.parent;
        if (!lm || !parent || full.userData.lodDone) continue;
        const lod = new THREE.LOD();
        lod.name = full.name;
        lod.position.copy(full.position); lod.quaternion.copy(full.quaternion); lod.scale.copy(full.scale);
        full.position.set(0, 0, 0); full.quaternion.identity(); full.scale.set(1, 1, 1);
        const low = new THREE.Mesh(lm.geometry, full.material);
        low.castShadow = true; low.receiveShadow = true; low.userData.entryId = e.id; low.name = full.name + '.lod1';
        parent.remove(full);
        lod.addLevel(full, 0);
        const far = Math.max(0.6, e.radius * 14);
        lod.userData.lodFar = far;
        lod.addLevel(low, far);
        parent.add(lod);
        full.userData.lodDone = true;
        e.meshes.push(low);
        if (e.root === full) e.root = lod;
      }
    }
    this.applyLodBias();
    this.invalidate();
  }

  /** In eco mode the lighter mesh level is used at every distance. */
  private applyLodBias(): void {
    for (const e of this.entries.values()) {
      e.root.traverse((node) => {
        const lod = node as THREE.LOD;
        if (!lod.isLOD || lod.levels.length < 2) return;
        lod.levels[1].distance = this.tools.detailMode === 'full' ? 1e6 : this.tools.detailMode === 'overview' || this.quality === 'eco' ? 0.0001 : (lod.userData.lodFar as number | undefined) ?? lod.levels[1].distance;
      });
    }
    this.invalidate();
  }

  private countTriangles(root: THREE.Object3D): number {
    let t = 0;
    root.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      const g = m.geometry;
      t += g.index ? g.index.count / 3 : (g.attributes.position?.count ?? 0) / 3;
    });
    return Math.round(t);
  }

  // ---------------------------------------------------------------- camera, focus, history

  private snapshot(target: FocusTarget, detail: boolean): ViewSnapshot {
    const p = this.camera.position, t = this.controls.target;
    return { target, detail, camPos: [p.x, p.y, p.z], camTarget: [t.x, t.y, t.z] };
  }

  /** The box around what is shown: loaded structures of visible layers (and of the chosen body part). Far-away strays are ignored. */
  private bodyBox(): THREE.Box3 {
    const boxes: THREE.Box3[] = [];
    for (const e of this.entries.values()) {
      if (e.meshes.length === 0) continue;
      const L = this.layers.get(e.layer);
      if (!L || !L.state.visible) continue;
      if (this.tools.bodyPart && e.structure.bodyPart !== this.tools.bodyPart) continue;
      if (this.hidden.has(e.id) || (this.isolatedIds && !this.isolatedIds.has(e.id))) continue;
      boxes.push(new THREE.Box3().setFromObject(e.root));
    }
    if (boxes.length === 0) for (const e of this.entries.values()) if (e.meshes.length > 0) boxes.push(new THREE.Box3().setFromObject(e.root));
    const b = new THREE.Box3();
    if (boxes.length > 0) {
      // median centre; boxes whose centre is more than 1.2 m away from it are strays and do not count
      const cs = boxes.map((x) => x.getCenter(new THREE.Vector3()));
      const med = (f: (v: THREE.Vector3) => number): number => { const a = cs.map(f).sort((p, q) => p - q); return a[Math.floor(a.length / 2)] ?? 0; };
      const m = new THREE.Vector3(med((v) => v.x), med((v) => v.y), med((v) => v.z));
      boxes.forEach((x, i) => { if (cs[i]!.distanceTo(m) < 1.2) b.union(x); });
    }
    if (b.isEmpty()) b.setFromObject(this.modelRoot);
    return b;
  }

  private boxOfTarget(t: FocusTarget): THREE.Box3 {
    if (t.kind === 'body') return this.bodyBox();
    const b = new THREE.Box3();
    for (const s of this.index.structuresOfTarget(t)) {
      for (const id of s.members && s.members.length > 0 ? s.members : [s.id]) {
        const e = this.entries.get(id);
        if (e && e.meshes.length > 0) { this.tmpBox.setFromObject(e.root); b.union(this.tmpBox); }
      }
    }
    return b.isEmpty() ? this.bodyBox() : b;
  }

  private focusRadius = 1;

  private fitCameraToBox(box: THREE.Box3, snap: boolean, keepDirection: boolean, factor = 1.12, noZoomOut = false, minDist = 0): void {
    if (box.isEmpty()) return;
    const sphere = box.getBoundingSphere(new THREE.Sphere());
    const r = Math.min(Math.max(sphere.radius, 0.003), 1.4); // never frame more than a body
    const vHalf = THREE.MathUtils.degToRad(this.camera.fov / 2);
    const hHalf = Math.atan(Math.tan(vHalf) * this.camera.aspect);
    let dist = (r / Math.sin(Math.min(vHalf, hHalf))) * factor;
    if (noZoomOut) dist = Math.min(dist, this.camera.position.distanceTo(this.controls.target));
    dist = Math.max(dist, minDist);
    const dir = keepDirection ? this.camera.position.clone().sub(this.controls.target) : new THREE.Vector3(0, 0.12, 1);
    if (dir.lengthSq() < 1e-8) dir.set(0, 0.12, 1);
    dir.normalize();
    const pos = sphere.center.clone().addScaledVector(dir, dist);
    this.focusRadius = r;
    if (snap) {
      this.camera.position.copy(pos);
      this.controls.target.copy(sphere.center);
      this.controls.update();
      this.markMotion();
    } else {
      this.flyTo(pos, sphere.center);
    }
  }

  /** Frame actual projected bounds rather than a bounding sphere, especially for thin nerves and bones. */
  private framePrecise(box: THREE.Box3, snap: boolean, fill = 0.85): void {
    if (box.isEmpty()) return;
    const center = box.getCenter(new THREE.Vector3());
    const dir = this.camera.position.clone().sub(this.controls.target);
    if (dir.lengthSq() < 1e-8) dir.set(0, 0.12, 1);
    dir.normalize();
    const right = new THREE.Vector3().crossVectors(this.camera.up, dir);
    if (right.lengthSq() < 1e-8) right.set(1, 0, 0);
    right.normalize();
    const up = new THREE.Vector3().crossVectors(dir, right).normalize();
    const free = Math.max(0.35, Math.min(1, (this as unknown as { insetFree?: number }).insetFree ?? 1));
    const v = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));
    const h = v * Math.max(0.1, this.camera.aspect);
    let distance = this.controls.minDistance;
    const corner = new THREE.Vector3();
    for (let i = 0; i < 8; i++) {
      corner.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).sub(center);
      distance = Math.max(distance, corner.dot(dir) + Math.max(Math.abs(corner.dot(right)) / (h * fill), Math.abs(corner.dot(up)) / (v * fill * free), this.camera.near * 2));
    }
    const pos = center.clone().addScaledVector(dir, Math.min(this.controls.maxDistance, distance));
    this.focusRadius = Math.max(0.003, box.getBoundingSphere(new THREE.Sphere()).radius);
    if (snap) this.snapCamera([pos.x, pos.y, pos.z], [center.x, center.y, center.z]);
    else this.flyTo(pos, center);
  }

  /** Independent, disposable snapshot of selected anatomical meshes. No changes to the main scene or its materials. */
  cloneStudyMeshes(ids: string[]): THREE.Group {
    const group = new THREE.Group();
    const seen = new Set<THREE.Mesh>();
    for (const id of ids) {
      const entry = this.entries.get(id);
      if (!entry) continue;
      const part = new THREE.Group();
      part.name = entry.structure.latin;
      part.userData = { structureId: id, latin: entry.structure.latin, layer: entry.layer };
      for (const mesh of entry.meshes) {
        if (seen.has(mesh) || !mesh.geometry) continue;
        seen.add(mesh);
        mesh.updateWorldMatrix(true, false);
        const geometry = mesh.geometry.clone();
        geometry.applyMatrix4(mesh.matrixWorld);
        const source = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
        const color = ('color' in source && source.color instanceof THREE.Color) ? source.color.clone() : new THREE.Color(0xd8d0bc);
        const copy = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color, roughness: .8, metalness: 0, side: THREE.DoubleSide }));
        copy.name = mesh.name;
        part.add(copy);
      }
      if (part.children.length) group.add(part);
    }
    return group;
  }

  frameStructures(ids: string[], snap = false): boolean {
    const box = ids.length ? new THREE.Box3() : this.bodyBox();
    for (const id of ids) {
      const entry = this.entries.get(id);
      if (entry) for (const mesh of entry.meshes) { if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox(); if (mesh.geometry.boundingBox) { mesh.updateWorldMatrix(true,false); box.union(mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrixWorld)); } }
    }
    if (box.isEmpty()) return false;
    this.framePrecise(box, snap);
    return true;
  }

  private flyTo(pos: THREE.Vector3, target: THREE.Vector3): void {
    if (this.reduced) { this.snapCamera([pos.x, pos.y, pos.z], [target.x, target.y, target.z]); return; }
    const c = this.camera.position, t = this.controls.target;
    this.camPos.snap([c.x, c.y, c.z]);
    this.camTarget.snap([t.x, t.y, t.z]);
    this.camPos.setTarget([pos.x, pos.y, pos.z]);
    this.camTarget.setTarget([target.x, target.y, target.z]);
    this.flying = true;
    this.controls.enabled = false;
    this.invalidate();
  }

  private cancelFlight(): void {
    if (!this.flying) return;
    this.flying = false;
    this.controls.enabled = true;
    this.controls.update();
  }

  private markMotion(): void {
    this.lastMotion = performance.now();
    this.labelsDirty = true;
    const dist = this.camera.position.distanceTo(this.controls.target);
    const near = Math.max(0.0008, dist * 0.015), far = dist * 30 + 8;
    if (Math.abs(near - this.camera.near) > near * 0.05 || Math.abs(far - this.camera.far) > far * 0.05) {
      this.camera.near = near; this.camera.far = far; this.camera.updateProjectionMatrix();
    }
    this.invalidate();
    const z = this.computeZoom(dist);
    if (z !== this.zoom) { this.zoom = z; this.emit(); }
  }

  private computeZoom(dist = this.camera.position.distanceTo(this.controls.target)): ZoomLevel {
    const base = this.focus.kind === 'body' ? 0 : this.focus.kind === 'structure' ? 2 : 1;
    const closer = dist < this.focusRadius * 0.9 ? 1 : 0;
    const level = Math.min(3, base + closer + (this.detailRequested ? 1 : 0));
    return (['body', 'region', 'structure', 'detail'] as const)[level];
  }

  private scheduleHistoryCamera(): void {
    window.clearTimeout(this.historyTimer);
    this.historyTimer = window.setTimeout(() => this.commitHistoryCamera(), 350);
  }

  private commitHistoryCamera(): void {
    const cur = this.history.current;
    if (!cur) return;
    const p = this.camera.position, t = this.controls.target;
    cur.camPos = [p.x, p.y, p.z];
    cur.camTarget = [t.x, t.y, t.z];
  }

  private selectionMembers = new Set<string>();
  private quizCam: { pos: [number, number, number]; target: [number, number, number] } | null = null;
  private quizFramed = '';
  private preload = { active: false, done: 0, total: 0, label: '' };

  /** Switches a layer on (for example the skeleton when a joint is selected while only the ligaments are shown). */
  private showLayer(id: LayerId): void {
    const L = this.layers.get(id);
    if (L && !L.state.visible && L.state.load !== 'unavailable') this.setLayerVisible(id, true);
  }

  private focusSet: Set<string> | null = null;
  private contextSet: Set<string> | null = null;

  private setFocus(t: FocusTarget, o: { record?: boolean; detail?: boolean; keepCamera?: boolean; forceCamera?: boolean; minDist?: number; camera?: { pos: [number, number, number]; target: [number, number, number] } } = {}): void {
    if (focusKey(t) !== focusKey(this.focus)) { this.traceIds = null; this.traceRequest++; }
    this.focus = t;
    this.studyLandmarkKey = null;
    const joint = t.kind === 'structure' ? this.index.structures.get(t.id) : undefined;
    if (joint && this.tools.bodyPart && joint.bodyPart !== this.tools.bodyPart) this.tools = { ...this.tools, bodyPart: null };
    this.selectionMembers = new Set(joint?.members ?? []);
    for (const id of this.selectionMembers) { const L = this.index.structures.get(id)?.layer; if (L) this.showLayer(L); }
    this.detailRequested = !!o.detail;
    this.selectionId = t.kind === 'structure' ? t.id : null;
    if (t.kind === 'body') { this.focusSet = null; this.contextSet = null; }
    else {
      this.focusSet = new Set(this.index.structuresOfTarget(t).map((s) => s.id));
      for (const id of this.selectionMembers) this.focusSet.add(id);
      this.contextSet = null;
      if (t.kind === 'structure') {
        const s = this.index.structures.get(t.id);
        if (s) this.contextSet = new Set(this.index.structuresOfRegion(s.region).map((x) => x.id));
      }
    }
    for (const e of this.entries.values()) e.glow.target = e.id === this.selectionId ? 0.55 : this.selectionMembers.has(e.id) ? 0.4 : e.id === this.hoverId ? 0.25 : 0;
    this.updateExplodeCenter();
    if (this.tools.clipEnabled && this.tools.clipScope === 'selection') this.updateClipPlane();
    this.recompute();
    if (o.camera) {
      this.flyTo(new THREE.Vector3(...o.camera.pos), new THREE.Vector3(...o.camera.target));
      const box = this.boxOfTarget(t);
      if (!box.isEmpty()) this.focusRadius = Math.max(0.003, box.getBoundingSphere(new THREE.Sphere()).radius);
    } else if (!o.keepCamera && (this.tools.autoZoom || o.forceCamera)) {
      const factor = t.kind === 'body' ? 1.1 : t.kind === 'structure' ? (o.detail ? 0.85 : 1.5) : 1.15;
      if (t.kind === 'structure' && o.forceCamera) this.framePrecise(this.boxOfTarget(t), false, o.detail ? 0.92 : 0.83);
      else this.fitCameraToBox(this.boxOfTarget(t), false, t.kind !== 'body', factor, t.kind === 'structure' && !o.detail && (!o.forceCamera || o.minDist !== undefined), o.minDist ?? 0);
    }
    if (o.record !== false) this.history.push(focusKey(t) + (o.detail ? '!' : ''), this.snapshot(t, !!o.detail));
    this.zoom = this.computeZoom();
    this.labelsDirty = true;
    this.emit();
  }

  /** Explicit selections must remain visible after a dissection, hide or isolate action. */
  revealForSearch(id: string): void { this.revealStructures([id]); }

  /** Reveal a selection in one pass, rather than recomputing the scene per mesh. */
  revealStructures(ids: string[]): void {
    this.traceIds = null; this.traceRequest++;
    const keys = new Set<string>();
    const hiddenGroups = new Set(this.tools.anatomyGroupsOff ?? []);
    let tools = {...this.tools};
    for (const id of ids) {
      const structure = this.index.structures.get(id);
      if (!structure) continue;
      keys.add(id); this.hidden.delete(id);
      const group = anatomyGroup(structure);
      if (group) {
        hiddenGroups.delete(structure.layer + ':' + group);
        if(structure.layer==='vessels') hiddenGroups.delete('vessels:'+group.split('-')[0]);
      }
      if (tools.bodyPart && structure.bodyPart !== tools.bodyPart) tools.bodyPart = null;
      if (structure.layer === 'muscles') {
        const plane = musclePlane(structure);
        if (plane !== undefined && plane <= tools.musclePeel) tools.musclePeel = Math.max(0, plane-1);
        if (plane === undefined) tools.hideUnclassifiedMuscles = false;
        if (structure.depthLevel !== undefined) tools.muscleDepth = Math.max(tools.muscleDepth, structure.depthLevel);
      }
    }
    if(this.isolatedIds && [...keys].some(id=>!this.isolatedIds!.has(id))) this.isolatedIds = null;
    this.tools = {...tools, anatomyGroupsOff:[...hiddenGroups]};
    this.recompute(); this.emit();
  }

  focusTarget(t: FocusTarget): void { this.setFocus(t, { forceCamera: true }); }
  backToBody(): void { this.setFocus({ kind: 'body' }, { forceCamera: true }); }
  focusDetail(id: string): void { this.setFocus({ kind: 'structure', id }, { detail: true, forceCamera: true }); }

  /** Explicit touch/desktop camera controls for a model-only study or quiz host.
   * Keep the selected anatomical target and original camera/gesture logic intact. */
  quizNavigate(action: 'zoom-in'|'zoom-out'|'pan-left'|'pan-right'|'pan-up'|'pan-down'|'orbit-left'|'orbit-right'|'orbit-up'|'orbit-down'): void {
    this.cancelFlight();
    const target=this.controls.target.clone(),offset=this.camera.position.clone().sub(target);
    const dist=Math.max(.0001,offset.length());
    const right=new THREE.Vector3(1,0,0).applyQuaternion(this.camera.quaternion).normalize();
    const up=new THREE.Vector3(0,1,0).applyQuaternion(this.camera.quaternion).normalize();
    if(action==='zoom-in'||action==='zoom-out'){
      const d=THREE.MathUtils.clamp(dist*(action==='zoom-in' ? .80 : 1.25),this.controls.minDistance,this.controls.maxDistance);
      offset.setLength(d);
    }else if(action.startsWith('pan-')){
      const step=dist*.12;
      if(action==='pan-left')target.addScaledVector(right,step);
      else if(action==='pan-right')target.addScaledVector(right,-step);
      else if(action==='pan-up')target.addScaledVector(up,-step);
      else if(action==='pan-down')target.addScaledVector(up,step);
    }else{
      const spherical=new THREE.Spherical().setFromVector3(offset);
      const step=Math.PI/12;
      if(action==='orbit-left')spherical.theta+=step;
      else if(action==='orbit-right')spherical.theta-=step;
      else if(action==='orbit-up')spherical.phi=Math.max(.05,spherical.phi-step);
      else if(action==='orbit-down')spherical.phi=Math.min(Math.PI-.05,spherical.phi+step);
      offset.setFromSpherical(spherical);
    }
    const p=target.clone().add(offset);
    this.snapCamera([p.x,p.y,p.z],[target.x,target.y,target.z]);
  }

  /** Open the exact selected structure or stored landmark from a Lumora card. */
  focusStudyTarget(id: string, markerKey?: string): void {
    const target:FocusTarget={kind:'structure',id};
    this.setFocus(target,{detail:true,keepCamera:true});
    const entry=this.entries.get(id), anchor=markerKey?this.anchors[markerKey]:undefined;
    if (!entry || !anchor || !markerKey || !markerKey.endsWith('@'+id)) {this.framePrecise(this.boxOfTarget(target),true,.9);return;}
    this.studyLandmarkKey=markerKey;
    this.tools={...this.tools,landmarks:true};
    const point=entry.root.localToWorld(new THREE.Vector3(...anchor.local));
    const anatomyBox=new THREE.Box3().setFromObject(entry.root);
    const r=Math.max(.005,anatomyBox.getBoundingSphere(new THREE.Sphere()).radius);
    const direction=point.clone().sub(anatomyBox.getCenter(new THREE.Vector3()));
    if(direction.lengthSq()<r*r*.0001)direction.set(0,.1,1);
    direction.normalize();if(Math.abs(direction.y)>.92){direction.z+=.35;direction.normalize();}
    // Target the stored local-space anchor itself, not the midpoint of its bone.
    const distance=Math.max(this.controls.minDistance,r*1.65,.018);
    const pos=point.clone().addScaledVector(direction,distance);
    this.snapCamera([pos.x,pos.y,pos.z],[point.x,point.y,point.z]);
    this.focusRadius=r;this.zoom=this.computeZoom();this.labelsDirty=true;this.invalidate();this.emit();
  }

  goBack(): void { const s = this.history.back(); if (s) this.restore(s); }
  goForward(): void { const s = this.history.forward(); if (s) this.restore(s); }
  private restore(s: ViewSnapshot): void { this.setFocus(s.target, { record: false, detail: s.detail, camera: { pos: s.camPos, target: s.camTarget } }); }

  private clearSelection(): void {
    if (this.focus.kind !== 'structure') return;
    const s = this.index.structures.get(this.focus.id);
    // Clicking on empty space only drops the selection: the camera stays where it is.
    this.setFocus(s ? { kind: 'region', id: s.region } : { kind: 'body' }, { keepCamera: true });
  }

  private clickEntry(e: Entry): void {
    // A click goes straight to that structure (never to its whole region, which can be far bigger than the view); a second click on it zooms in.
    if (this.focus.kind === 'structure' && this.focus.id === e.id) { this.setFocus(this.focus, { detail: !this.detailRequested, forceCamera: true }); return; }
    this.setFocus({ kind: 'structure', id: e.id });
  }

  // ---------------------------------------------------------------- layers, tools, visibility

  private layerOpacity(id: LayerId): number { return this.layers.get(id)?.state.opacity ?? 1; }

  private targetFor(e: Entry): number {
    const L = this.layers.get(e.layer);
    if (!L || !L.state.visible) return 0;
    const s = e.structure;
    if (this.traceIds) return this.traceIds.has(e.id) ? 1 : 0;
    const group = this.tools.anatomyGroupsOff?.length ? anatomyGroup(s) : undefined;
    if (!this.quizMode && group && (this.tools.anatomyGroupsOff?.includes(e.layer + ':' + group) || (e.layer==='vessels' && this.tools.anatomyGroupsOff?.includes('vessels:'+group.split('-')[0])))) return 0;
    if (this.hidden.has(e.id)) return 0;
    if (this.isolatedIds && !this.isolatedIds.has(e.id)) return 0;
    if (this.tools.bodyPart && s.bodyPart !== this.tools.bodyPart && !this.selectionMembers.has(e.id)) return 0;
    if (this.tools.difficultyHidesModel && !difficultyAllowed(s.difficulty, this.tools.difficulty)) return 0;
    if (e.layer === 'muscles' && typeof s.depthLevel === 'number' && s.depthLevel > this.tools.muscleDepth) return 0;
    if (e.layer === 'muscles' && (this.tools.musclePeel > 0 || this.tools.hideUnclassifiedMuscles)) {
      const depth = musclePlane(s);
      if (depth === undefined ? this.tools.hideUnclassifiedMuscles : depth <= this.tools.musclePeel) return 0;
    }
    if (this.focus.kind === 'body') return 1;
    if (this.focusSet && this.focusSet.has(e.id)) return 1;
    if (this.contextSet && this.contextSet.has(e.id)) return 0.62;
    return 0;
  }

  /** Recomputes all fade targets and applies the non-animated factors (layer opacity, transparency, x-ray). */
  private recompute(): void {
    for (const e of this.entries.values()) e.fade.target = this.targetFor(e);
    this.applyAll();
    this.shadowDirty = true;
    this.labelsDirty = true;
    this.invalidate();
  }

  private applyAll(): void {
    for (const e of this.entries.values()) this.applyEntry(e);
    for (const L of this.layers.values()) {
      const show = L.state.visible && this.focus.kind === 'body' && !this.isolatedIds;
      const op = L.state.opacity * (1 - this.tools.transparency) * (this.tools.xray ? 0.3 : 1);
      for (const m of L.unmappedMaterials) { m.opacity = op; m.transparent = op < 0.995; m.needsUpdate = true; }
      for (const m of L.unmapped) m.visible = show && op > 0.01;
    }
  }

  private applyEntry(e: Entry): void {
    const selected = e.id === this.selectionId, hovered = e.id === this.hoverId;
    let mul = 1 - this.tools.transparency;
    if (this.tools.xray && !selected && !hovered) mul *= 0.26;
    const eff = e.fade.value * this.layerOpacity(e.layer) * mul * (this.quizMode ? 1 : (this.tools.structureOpacity?.[e.id] ?? 1));
    e.effective = eff;
    e.pickable = eff > 0.25;
    e.root.visible = eff > 0.01;
    const transparent = eff < 0.995;
    const side = this.tools.clipEnabled ? THREE.DoubleSide : THREE.FrontSide;
    const fb = this.feedback && this.feedback.id === e.id ? this.feedback.kind : null;
    for (const m of e.materials) {
      m.opacity = eff;
      if (m.wireframe !== this.tools.wireframe) { m.wireframe = this.tools.wireframe; m.needsUpdate = true; }
      if (m.transparent !== transparent || m.side !== side) { m.transparent = transparent; m.side = side; m.needsUpdate = true; }
      m.depthWrite = !(transparent && eff < 0.55);
      if (fb === 'good') m.emissive.setRGB(0.12, 0.8, 0.38); else if (fb === 'bad') m.emissive.setRGB(0.9, 0.14, 0.1); else m.emissive.setRGB(0.12, 0.55, 0.62);
      m.emissiveIntensity = e.glow.value;
    }
  }

  releaseHiddenLayers(): number {
    if (this.disposed || this.quizMode || this.traceIds || this.isolatedIds) return 0;
    let count = 0;
    for (const [id,L] of this.layers) {
      if (L.state.visible || L.state.load!=='loaded' || L.promise || id==='skeleton') continue;
      const urls = [L.info.modelUrl,...L.info.extraModelUrls];
      const shared = [...this.layers.values()].some(other => other!==L &&
        [other.info.modelUrl,...other.info.extraModelUrls].some(u=>u && urls.includes(u)));
      if (shared && [...this.layers.values()].some(other=>other.promise)) continue;
      const owned = [...this.entries.values()].filter(e=>e.layer===id);
      if (owned.some(e=>this.selectionId===e.id || this.selectionMembers.has(e.id) || this.markers.some(m=>m.entryId===e.id) ||
        e.root.position.distanceToSquared(e.baseLocalPos)>1e-8)) continue;
      for (const e of owned) {
        for (const mesh of e.meshes) this.adaptiveGeometry.release(mesh);
        this.entries.delete(e.id); this.labelAnchors.delete(e.id);
        if (this.hoverId===e.id) this.hoverId=null;
      }
      for (const url of urls) if (url) this.gltfCache.delete(url);
      releaseTree(L.group,[...this.layers.values()].filter(x=>x!==L).map(x=>x.group));
      L.unmapped.length=0; L.unmappedMaterials.length=0;
      Object.assign(L.state,{load:'idle',error:null,triangles:0,trianglesLod:0,structures:0,unmapped:0});
      this.released.add(id); count++;
    }
    if (count) { this.labelsDirty=true; this.shadowDirty=true; this.recompute(); this.emit(); }
    return count;
  }

  setLayerVisible(id: LayerId, visible: boolean): void {
    const L = this.layers.get(id);
    if (!L || L.state.load === 'unavailable') return;
    L.state.visible = visible;
    L.group.visible = visible;
    if (visible && (L.state.load === 'idle' || L.state.load === 'error')) void this.ensureLayer(id);
    this.recompute();
    this.emit();
  }

  /** Per-structure transparency is independent of the containing layer. */
  setStructureOpacity(id: string, value: number): void {
    if (!Number.isFinite(value) || this.quizMode) return;
    const opacity = Math.max(0.05, Math.min(1, value));
    const overrides = { ...this.tools.structureOpacity };
    const seen = new Set<string>();
    const apply = (key: string): void => {
      if (seen.has(key)) return;
      seen.add(key);
      const structure = this.index.structures.get(key);
      if (!structure) return;
      if (opacity >= 0.995) delete overrides[key]; else overrides[key] = opacity;
      structure.members?.forEach(apply);
    };
    apply(id); this.setTools({structureOpacity:overrides});
  }

  setLayerOpacity(id: LayerId, opacity: number): void {
    const L = this.layers.get(id);
    if (!L) return;
    L.state.opacity = Math.min(1, Math.max(0, opacity));
    this.applyAll();
    this.shadowDirty = true;
    this.invalidate();
    this.emit();
  }

  soloLayer(id: LayerId): void {
    for (const L of this.layers.values()) if (L.state.load !== 'unavailable') { L.state.visible = L.info.id === id; L.group.visible = L.state.visible; }
    void this.ensureLayer(id);
    this.recompute();
    this.emit();
  }

  applyPreset(id: PresetId): void {
    const plan: Record<PresetId, Partial<Record<LayerId, number>>> = {
      skeleton: { skeleton: 1 },
      muscles: { skeleton: 0.5, muscles: 1 },
      neurovascular: { skeleton: 0.35, nerves: 1, vessels: 1 },
      full: { skeleton: 1, joints: 1, ligaments: 1, muscles: 1, nerves: 1, vessels: 1, organs: 1 },
    };
    this.tools = {...this.tools, anatomyGroupsOff: []};
    const p = plan[id];
    for (const L of this.layers.values()) {
      if (L.state.load === 'unavailable') continue;
      const op = p[L.info.id];
      L.state.visible = op !== undefined;
      L.group.visible = L.state.visible;
      if (op !== undefined) { L.state.opacity = op; void this.ensureLayer(L.info.id); }
    }
    this.recompute();
    this.emit();
  }

  hideStructure(id: string): void { this.hidden.add(id); if (this.selectionId === id) this.clearSelection(); this.recompute(); this.emit(); }
  isolateStructure(id: string | null): void { this.isolatedIds = id ? new Set([id]) : null; this.recompute(); this.emit(); }
  showAll(): void { this.tools = {...this.tools, anatomyGroupsOff: []}; this.traceIds = null; this.traceRequest++; this.hidden.clear(); this.isolatedIds = null; this.recompute(); this.emit(); }

  async showAnatomyPath(ids: string[]): Promise<number> {
    const token = ++this.traceRequest;
    const chosen = [...new Set(ids)].map(id => this.index.structures.get(id)).filter((s): s is Structure => !!s && (s.layer === 'nerves' || s.layer === 'vessels'));
    for (const layer of new Set(chosen.map(s => s.layer))) {
      this.setLayerVisible(layer, true);
      await this.ensureLayer(layer);
      if (token !== this.traceRequest || this.disposed) return 0;
      if (this.layerFailed(layer)) throw new Error('Layer unavailable');
    }
    const available = chosen.map(s => s.id).filter(id => this.entries.has(id));
    if (!available.length) return 0;
    this.traceIds = new Set(available);
    this.recompute(); this.frameStructures(available); this.emit();
    return available.length;
  }

  clearAnatomyPath(): void {
    this.traceRequest++; this.traceIds = null; this.recompute(); this.emit();
  }

  setTools(patch: Partial<ToolState>): void {
    const prev = this.tools;
    if (patch.explode !== undefined && patch.explodePlaying === undefined) patch = { ...patch, explodePlaying: false };
    if (patch.explodePlaying === true) {
      if (this.reduced) patch = { ...patch, explodePlaying: false, explode: prev.explode > 0.5 ? 0 : 1 };
      else { this.explodePhase = Math.acos(1 - 2 * this.explodeSpring.value); this.updateExplodeCenter(); }
    }
    if (patch.explodePlaying === false && prev.explodePlaying && patch.explode === undefined) patch = { ...patch, explode: this.explodeSpring.target };
    this.tools = { ...prev, ...patch };
    if (patch.detailMode !== undefined) this.applyLodBias();
    if (patch.labelLayers) this.tools.labelLayers = { ...prev.labelLayers, ...patch.labelLayers };
    if (patch.explode !== undefined) { this.updateExplodeCenter(); this.explodeSpring.target = this.tools.explode; }
    if (patch.clipEnabled !== undefined || patch.clipAxis !== undefined || patch.clipPosition !== undefined || patch.clipFlip !== undefined || patch.clipScope !== undefined) this.updateClipPlane();
    if (patch.ambientOcclusion !== undefined || patch.shadows !== undefined) this.applyQuality();
    if (patch.exposure !== undefined) this.renderer.toneMappingExposure = patch.exposure;
    if (patch.fov !== undefined) { this.camera.fov = patch.fov; this.camera.updateProjectionMatrix(); }
    if (patch.autoRotate !== undefined) { this.controls.autoRotate = patch.autoRotate; this.controls.autoRotateSpeed = 1.2; }
    if (patch.labels === false) this.labels.clear();
    this.recompute();
    if (patch.bodyPart !== undefined) this.setFocus({ kind: 'body' }, { record: false, forceCamera: true });
    this.emit();
  }

  setTheme(theme: 'dark' | 'light'): void {
    this.theme = theme;
    this.scene.background = new THREE.Color(THEME_BG(theme));
    (this.floor.material as THREE.ShadowMaterial).opacity = theme === 'dark' ? 0.32 : 0.18;
    this.invalidate();
  }

  private updateClipPlane(): void {
    const t = this.tools;
    if (!t.clipEnabled) { this.renderer.clippingPlanes = []; return; }
    const box = t.clipScope === 'selection' && this.focus.kind !== 'body' ? this.boxOfTarget(this.focus) : this.bodyBox();
    const axis = new THREE.Vector3(t.clipAxis === 'x' ? 1 : 0, t.clipAxis === 'y' ? 1 : 0, t.clipAxis === 'z' ? 1 : 0);
    const lo = box.min.dot(axis), hi = box.max.dot(axis);
    const p = lo + ((t.clipPosition + 1) / 2) * (hi - lo);
    const normal = axis.clone().multiplyScalar(t.clipFlip ? -1 : 1);
    this.clipPlane.set(normal, -normal.dot(axis.clone().multiplyScalar(p)));
    this.renderer.clippingPlanes = [this.clipPlane];
  }

  private updateExplodeCenter(): void {
    const c = new THREE.Vector3();
    let n = 0;
    for (const e of this.entries.values()) {
      if (e.meshes.length === 0 || (this.focusSet && !this.focusSet.has(e.id))) continue;
      c.add(e.baseCenter); n++;
    }
    if (n > 0) this.explodeCenter.copy(c.multiplyScalar(1 / n));
  }

  private applyExplode(): void {
    const k = this.explodeSpring.value;
    const wp = new THREE.Vector3(), off = new THREE.Vector3();
    for (const e of this.entries.values()) {
      const parent = e.root.parent;
      if (!parent) continue;
      off.copy(e.baseCenter).sub(this.explodeCenter).multiplyScalar(k * 0.9);
      wp.copy(e.baseWorldPos).add(off);
      e.root.position.copy(parent.worldToLocal(wp));
    }
    this.labelsDirty = true;
  }

  // ---------------------------------------------------------------- quality and rendering

  private useComposer = true;

  /** Pixel ratio of the canvas: crisp for the quality level, but the canvas never gets more pixels than the level needs (window size x ratio is capped). */
  private pixelRatio(): number {
    const dpr = window.devicePixelRatio || 1;
    const want = this.quality === 'high' ? Math.max(1.5, Math.min(dpr * 1.25, 2.5)) : this.quality === 'balanced' ? Math.max(1.25, Math.min(dpr, 1.75)) : this.quality === 'low' ? 1 : 0.7;
    const budget = this.quality === 'high' ? 6e6 : this.quality === 'balanced' ? 3.5e6 : this.quality === 'low' ? 1.6e6 : 0.9e6;
    const cap = Math.sqrt(budget / Math.max(1, this.viewW * this.viewH));
    return Math.max(0.5, Math.min(want, cap));
  }

  private applyQuality(): void {
    // Eco renders into a smaller canvas buffer (70 % of the window size, stretched by CSS), caps the frame rate at 30,
    // switches off shadows and ambient occlusion and always uses the lighter mesh level. The shapes themselves are not changed.
    const pr = this.pixelRatio();
    this.renderer.setPixelRatio(pr);
    this.composer.setPixelRatio(pr);
    const fancy = this.quality === 'high' || this.quality === 'balanced';
    this.useComposer = this.tools.ambientOcclusion && fancy;
    this.gtao.updateGtaoMaterial({ radius: 0.1, samples: this.quality === 'high' ? 16 : 8 });
    this.keyLight.castShadow = fancy && this.tools.shadows;
    this.fpsCap = this.quality === 'eco' ? 30 : 0;
    this.applyLodBias();
    this.shadowDirty = true;
    this.resize();
  }

  setQuality(q: Quality): void { this.quality = q; this.applyQuality(); this.emit(); }

  private resize(): void {
    const w = Math.max(1, this.container.clientWidth), h = Math.max(1, this.container.clientHeight);
    this.viewW = w; this.viewH = h;
    const pr = this.pixelRatio();
    if (Math.abs(pr - this.renderer.getPixelRatio()) > 0.01) { this.renderer.setPixelRatio(pr); this.composer.setPixelRatio(pr); }
    this.renderer.setSize(w, h, false);
    this.composer.setSize(w, h);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.labelsDirty = true;
    this.invalidate();
  }

  private invalidate(): void { this.needRender = Math.max(this.needRender, 3); }

  /** The card embed uses an independent renderer; suspend the hidden backing canvas after startup. */
  setDrawingPaused(paused:boolean):void{if(this.disposed||this.drawingPaused===paused)return;this.drawingPaused=paused;this.lastTime=0;this.renderer.setAnimationLoop(paused?null:t=>this.frame(t));if(!paused)this.invalidate();}
  private frame(time: number): void {
    if (this.disposed||this.drawingPaused) return;
    const dt = this.lastTime ? Math.min(0.05, (time - this.lastTime) / 1000) : 1 / 60;
    const interval = time - this.lastTime;
    this.lastTime = time;
    let active = false;
    if (this.updateParallax(dt)) active = true;

    if (this.flying) {
      const p = this.camPos.update(dt), t = this.camTarget.update(dt);
      this.camera.position.set(p[0], p[1], p[2]);
      this.controls.target.set(t[0], t[1], t[2]);
      this.camera.lookAt(t[0], t[1], t[2]);
      this.markMotion();
      active = true;
      if (this.camPos.atRest(0.0002) && this.camTarget.atRest(0.0002)) {
        this.flying = false;
        this.controls.enabled = true;
        this.controls.update();
        this.commitHistoryCamera();
      }
    } else if (this.controls.enabled) {
      if (this.controls.update()) active = true;
    }

    let springsActive = false;
    for (const e of this.entries.values()) {
      if (!e.fade.atRest(0.001) || !e.glow.atRest(0.001)) { e.fade.update(dt); e.glow.update(dt); this.applyEntry(e); springsActive = true; }
    }
    if (this.tools.explodePlaying) {
      if (this.reduced) { this.tools.explodePlaying = false; this.explodeSpring.target = this.tools.explode; this.emit(); }
      else { this.explodePhase += dt * Math.PI / 1.8; this.explodeSpring.target = (1 - Math.cos(this.explodePhase)) / 2; active = true; }
    }
    if (this.adaptiveGeometry.update(time, this.entries.values(), this.camera, this.tools.detailMode, this.selectionId, this.quizMode || this.tools.clipEnabled, this.quality === 'eco')) { this.shadowDirty = true; this.invalidate(); active = true; }
    if (!this.explodeSpring.atRest(0.0005)) { this.explodeSpring.update(dt); this.applyExplode(); springsActive = true; }
    if (springsActive) { this.shadowDirty = true; this.labelsDirty = true; }

    this.updateHover(time);

    const needsLabels = this.tools.labels && this.labelsDirty && !this.quizMode;
    if (!(this.needRender > 0 || active || springsActive || needsLabels)) { this.frameTimes.length = 0; return; }
    // Frame-rate cap (eco): wait for the next display frame instead of drawing again straight away.
    if (this.fpsCap > 0 && time - this.lastRenderTime < 1000 / this.fpsCap - 2) return;
    this.lastRenderTime = time;
    if (this.needRender > 0) this.needRender--;

    const t0 = performance.now();
    this.updateMarkers();
    this.floor.visible = this.focus.kind === 'body' && !this.tools.clipEnabled;
    if (this.shadowDirty) { this.renderer.shadowMap.needsUpdate = true; this.shadowDirty = false; }
    this.renderer.info.reset();
    if (this.useComposer) this.composer.render(dt); else this.renderer.render(this.scene, this.camera);
    const drawCalls = this.renderer.info.render.calls, tris = this.renderer.info.render.triangles;

    if (this.tools.labels && !this.quizMode) {
      if (time - this.lastLayout > (performance.now() - this.lastMotion < 400 ? 170 : 300) && this.labelsDirty) {
        this.lastLayout = time;
        this.labelsDirty = false;
        this.layoutLabels();
      }
      const rectL = this.renderer.domElement.getBoundingClientRect();
      this.labels.follow(this.camera, this.viewW, this.viewH, this.pointer.inside ? { x: this.pointer.x - rectL.left, y: this.pointer.y - rectL.top } : null, !!this.down && performance.now() - this.down.t > 160);
    }
    this.frameMs = performance.now() - t0;

    // FPS and adaptive quality: only continuous frames count (not the first frame after idle).
    if (interval > 0 && interval < 80 && (active || springsActive)) {
      this.frameTimes.push(interval);
      if (this.frameTimes.length > 60) this.frameTimes.shift();
      const avg = this.frameTimes.reduce((a, b) => a + b, 0) / this.frameTimes.length;
      this.fps = 1000 / avg;

    }
    if (time - this.lastStats > 500) { this.lastStats = time; this.statsCache = { drawCalls, tris }; this.emit(); }
  }

  private statsCache = { drawCalls: 0, tris: 0 };

  // ---------------------------------------------------------------- labels

  private captureDepth(): DepthCapture {
    const w = Math.max(48, Math.round(this.viewW / 6)), h = Math.max(32, Math.round(this.viewH / 6));
    if (!this.maskTarget || this.maskTarget.width !== w || this.maskTarget.height !== h) {
      this.maskTarget?.dispose();
      this.maskTarget = new THREE.WebGLRenderTarget(w, h, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: true });
    }
    const prevClear = new THREE.Color(); this.renderer.getClearColor(prevClear);
    const prevAlpha = this.renderer.getClearAlpha();
    const prevBg = this.scene.background;
    const prevOverride = this.scene.overrideMaterial;
    this.scene.background = null;
    this.scene.overrideMaterial = this.depthMaterial;
    this.camera.layers.disable(1);
    this.renderer.setRenderTarget(this.maskTarget);
    this.renderer.setClearColor(0xffffff, 1);
    this.renderer.clear();
    this.renderer.render(this.scene, this.camera);
    const buf = new Uint8Array(w * h * 4);
    this.renderer.readRenderTargetPixels(this.maskTarget, 0, 0, w, h, buf);
    this.renderer.setRenderTarget(null);
    this.renderer.setClearColor(prevClear, prevAlpha);
    this.scene.background = prevBg;
    this.scene.overrideMaterial = prevOverride;
    this.camera.layers.enable(1);
    // GL rows start at the bottom: flip once so row 0 is the top of the picture, then unpack depth to floats.
    const flipped = new Float32Array(w * h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const s = ((h - 1 - y) * w + x) * 4;
        flipped[y * w + x] = unpackDepth(buf[s], buf[s + 1], buf[s + 2], buf[s + 3]);
      }
    }
    return { w, h, depth: flipped, near: this.camera.near, far: this.camera.far };
  }

  private readonly labelAnchors = new Map<string, THREE.Vector3>();

  /** Label anchor on the surface: the vertex of the structure that is nearest to the middle of its bounding box (the middle itself can lie in the air, for example in a vertebra). Cached in the local space of the structure. */
  private labelPoint(e: Entry): THREE.Vector3 {
    let local = this.labelAnchors.get(e.id);
    if (!local) {
      e.root.updateWorldMatrix(true, true);
      this.tmpBox.setFromObject(e.root);
      const c = this.tmpBox.getCenter(new THREE.Vector3());
      const best = c.clone(), v = new THREE.Vector3();
      let bestD = Infinity;
      for (const m of e.meshes) {
        const pos = m.geometry.getAttribute('position');
        if (!pos) continue;
        const step = Math.max(1, Math.floor(pos.count / 4000));
        for (let i = 0; i < pos.count; i += step) {
          v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld);
          const d = v.distanceToSquared(c);
          if (d < bestD) { bestD = d; best.copy(v); }
        }
      }
      local = e.root.worldToLocal(best.clone());
      this.labelAnchors.set(e.id, local);
    }
    return e.root.localToWorld(local.clone());
  }

  private mobileLandmarks = false;

  setMobileLandmarks(visible: boolean): void {
    this.mobileLandmarks = visible;
    this.labelsDirty = true;
    this.invalidate();
  }

  private layoutLabels(): void {
    const cands: LabelCandidate[] = [];
    const mobile = document.documentElement.classList.contains('m2');
    const diffOk = (d: Difficulty) => difficultyAllowed(d, this.tools.difficulty);
    const off = new Set(this.tools.labelCategoriesOff);
    const candidates = mobile ? (this.selectionId ? [this.entries.get(this.selectionId)] : []) : this.entries.values();
    for (const e of candidates) {
      if (!e) continue;
      const s = e.structure;
      if (e.effective < 0.5 || this.tools.labelLayers[e.layer] === false || off.has(`${e.layer}|${s.category}`) || !diffOk(s.difficulty)) continue;
      if (e.meshes.length === 0) continue; // joints have no mesh; their parts carry the labels
      // names appear when the pointer is over a part (hover tag) and, after a click, on the clicked part (and the parts of a joint)
      if (this.selectionId === null || (e.id !== this.selectionId && !this.selectionMembers.has(e.id))) continue;
      if (mobile && e.id !== this.selectionId) continue;
      const world = this.labelPoint(e);
      const member = this.selectionMembers.has(e.id);
      const sel = e.id === this.selectionId || member, hov = e.id === this.hoverId;
      cands.push({
        id: e.id, text: s.latin + sideTag(s.side), world, radius: e.radius,
        importance: (sel ? 1000 : 0) + (hov ? 300 : 0) + (s.difficulty === 'beginner' ? 20 : s.difficulty === 'intermediate' ? 8 : 0),
        pinned: sel,
      });
    }
    if (!mobile && this.tools.landmarks && this.zoom !== 'body') {
      for (const m of this.markers) {
        if (!m.mesh.visible) continue;
        const e = this.entries.get(m.entryId);
        const focused = !!e && (e.id === this.selectionId || this.zoom === 'detail');
        cands.push({ id: 'lm:' + m.key, text: m.latin + sideTag(e?.structure.side ?? 'midline'), world: m.mesh.getWorldPosition(new THREE.Vector3()), radius: 0.01, importance: focused ? 500 : 25, pinned: focused });
      }
    }
    const heavy = this.quality !== 'low' && !this.tools.xray;
    const depth = heavy ? this.captureDepth() : null;
    this.labels.relayout(cands, depth, this.camera, this.viewW, this.viewH, this.zoom, this.camera.position.distanceTo(this.controls.target));
  }


  // ---------------------------------------------------------------- reduced motion, session, thumbnails

  setReducedMotion(on: boolean): void {
    this.reduced = on;
    for (const e of this.entries.values()) { e.fade.smoothTime = on ? 0.001 : 0.3; e.glow.smoothTime = on ? 0.001 : 0.16; }
    this.explodeSpring.smoothTime = on ? 0.001 : 0.45;
  }

  /** Subtle parallax: the image shifts by at most 4 px against the pointer (view offset, not a camera move). Off with reduce motion. */
  setParallax(on: boolean): void { this.parallaxOn = on; this.invalidate(); }

  private updateParallax(dt: number): boolean {
    const enabled = this.parallaxOn && !this.reduced && !this.quizMode && !this.down && this.pointer.inside && !this.flying;
    let tx = 0, ty = 0;
    if (enabled) {
      const r = this.renderer.domElement.getBoundingClientRect();
      tx = ((this.pointer.x - (r.left + r.width / 2)) / Math.max(1, r.width)) * -8;
      ty = ((this.pointer.y - (r.top + r.height / 2)) / Math.max(1, r.height)) * -8;
    }
    const k = 1 - Math.exp(-dt * 5);
    const nx = this.par.x + (tx - this.par.x) * k, ny = this.par.y + (ty - this.par.y) * k;
    const settled = Math.abs(tx - nx) < 0.02 && Math.abs(ty - ny) < 0.02;
    this.par.x = nx; this.par.y = ny;
    if (!enabled && Math.abs(nx) < 0.01 && Math.abs(ny) < 0.01) {
      if (this.camera.view && this.camera.view.enabled) { this.camera.clearViewOffset(); this.invalidate(); }
      this.par.x = 0; this.par.y = 0;
      return false;
    }
    this.camera.setViewOffset(this.viewW, this.viewH, nx, ny, this.viewW, this.viewH);
    return !settled;
  }

  private snapCamera(pos: [number, number, number], target: [number, number, number]): void {
    this.flying = false;
    this.controls.enabled = true;
    this.camera.position.set(pos[0], pos[1], pos[2]);
    this.controls.target.set(target[0], target[1], target[2]);
    this.controls.update();
    this.markMotion();
    this.commitHistoryCamera();
  }

  exportSession(): Pick<Session, 'layers' | 'focus' | 'camera' | 'tools'> {
    const layers: Session['layers'] = {};
    for (const L of this.layers.values()) layers[L.info.id] = { visible: L.state.visible, opacity: L.state.opacity };
    const p = this.camera.position, t = this.controls.target;
    return {
      layers,
      focus: this.focus.kind === 'body' ? { kind: 'body' } : { kind: this.focus.kind, id: this.focus.id },
      camera: { pos: [p.x, p.y, p.z], target: [t.x, t.y, t.z] },
      tools: { structureOpacity: {...this.tools.structureOpacity}, anatomyGroupsOff: this.tools.anatomyGroupsOff ?? [], labels: this.tools.labels, landmarks: this.tools.landmarks, ambientOcclusion: this.tools.ambientOcclusion, difficulty: this.tools.difficulty },
    };
  }

  /** Restores layers, opacities, tools, last region/structure and camera from a saved session. */
  async applySession(s: Session): Promise<void> {
    const toLoad: Promise<void>[] = [];
    for (const [id, l] of Object.entries(s.layers)) {
      const L = this.layers.get(id as LayerId);
      if (!L || L.state.load === 'unavailable') continue;
      L.state.visible = l.visible;
      L.state.opacity = l.opacity;
      L.group.visible = l.visible;
      if (l.visible) toLoad.push(this.ensureLayer(L.info.id));
    }
    await Promise.all(toLoad);
    this.tools = { ...this.tools, ...s.tools, structureOpacity: s.tools.structureOpacity ?? {} };
    this.applyQuality();
    const f = s.focus;
    const valid = f.kind !== 'body' && !!f.id && (f.kind === 'structure' ? this.entries.has(f.id) : f.kind === 'region' ? this.index.regions.has(f.id) : this.index.divisions.has(f.id));
    if (valid && f.id) this.setFocus({ kind: f.kind, id: f.id } as FocusTarget,{keepCamera:!!s.camera});
    else this.setFocus({kind:'body'},{keepCamera:!!s.camera});
    // Restoring an explicit saved camera must not start a second focus animation.
    if (s.camera) this.snapCamera(s.camera.pos, s.camera.target);
    this.recompute();
    this.emit();
  }

  /** Renders the target on its own (opaque, front view, transparent background) into a PNG data URL. */
  renderThumbnail(target: FocusTarget, size = 160, layer: LayerId = 'skeleton'): string | null {
    if (!this.ready || this.disposed) return null;
    const idSet = new Set<string>();
    for (const x of this.index.structuresOfTarget(target)) {
      if (this.entries.get(x.id)?.layer !== layer) continue;
      if (x.members && x.members.length > 0) { for (const m of x.members) if (this.entries.get(m)?.meshes.length) idSet.add(m); } else idSet.add(x.id);
    }
    const ids = [...idSet];
    if (ids.length === 0) return null;
    const include = new Set(ids);
    const box = new THREE.Box3();
    for (const id of ids) { const e = this.entries.get(id); if (e) { this.tmpBox.setFromObject(e.root); box.union(this.tmpBox); } }
    const sphere = box.getBoundingSphere(new THREE.Sphere());
    const r = Math.max(sphere.radius, 0.003);
    const cam = new THREE.PerspectiveCamera(28, 1, Math.max(0.0005, r * 0.05), r * 60 + 10);
    cam.position.copy(sphere.center).addScaledVector(new THREE.Vector3(0, 0.12, 1).normalize(), (r / Math.sin(THREE.MathUtils.degToRad(14))) * 1.08);
    cam.lookAt(sphere.center);
    cam.updateMatrixWorld(true);

    const markerVis = this.markers.map((m) => m.mesh.visible);
    const fallbackVis = this.fallbackGroup ? this.fallbackGroup.visible : false;
    for (const e of this.entries.values()) {
      const on = include.has(e.id);
      e.root.visible = on;
      if (!on) continue;
      for (const m of e.materials) { m.opacity = 1; m.transparent = false; m.depthWrite = true; m.emissiveIntensity = 0; }
    }
    for (const L of this.layers.values()) for (const m of L.unmapped) m.visible = false;
    for (const m of this.markers) m.mesh.visible = false;
    if (this.fallbackGroup) this.fallbackGroup.visible = false;
    const prevBg = this.scene.background, prevClip = this.renderer.clippingPlanes;
    const prevClear = new THREE.Color(); this.renderer.getClearColor(prevClear);
    const prevAlpha = this.renderer.getClearAlpha();
    const floorWas = this.floor.visible;
    this.floor.visible = false;
    this.scene.background = null;
    this.renderer.clippingPlanes = [];
    const rt = new THREE.WebGLRenderTarget(size, size, { samples: 4 });
    rt.texture.colorSpace = THREE.SRGBColorSpace;
    const buf = new Uint8Array(size * size * 4);
    try {
      this.renderer.shadowMap.needsUpdate = true;
      this.renderer.setRenderTarget(rt);
      this.renderer.setClearColor(0x000000, 0);
      this.renderer.clear();
      this.renderer.render(this.scene, cam);
      this.renderer.readRenderTargetPixels(rt, 0, 0, size, size, buf);
    } finally {
      this.renderer.setRenderTarget(null);
      rt.dispose();
      this.renderer.setClearColor(prevClear, prevAlpha);
      this.scene.background = prevBg;
      this.renderer.clippingPlanes = prevClip;
      this.floor.visible = floorWas;
      if (this.fallbackGroup) this.fallbackGroup.visible = fallbackVis;
      this.markers.forEach((m, i) => { m.mesh.visible = markerVis[i]; });
      this.applyAll();
      this.shadowDirty = true;
      this.invalidate();
    }
    const canvas = document.createElement('canvas');
    canvas.width = size; canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    const img = ctx.createImageData(size, size);
    for (let y = 0; y < size; y++) img.data.set(buf.subarray((size - 1 - y) * size * 4, (size - y) * size * 4), y * size * 4);
    ctx.putImageData(img, 0, 0);
    return canvas.toDataURL('image/png');
  }

  /** Real, high-detail atlas geometry for an independent interactive study camera.
   * Share immutable source buffers, never the main scene's visibility, materials or camera. */
  createStudyModel(id: string, markerKey?: string): { group: THREE.Group; context: THREE.Group; body: THREE.Group; box: THREE.Box3; regionBox: THREE.Box3; bodyBox: THREE.Box3; expandBody: () => void; markerPoint: THREE.Vector3 | null; dispose: () => void } | null {
    if (this.disposed) return null;
    const ids = new Set<string>();
    const visit = (key: string) => {
      if (ids.has(key)) return;
      ids.add(key);
      this.index.structures.get(key)?.members?.forEach(visit);
    };
    visit(id);
    const anchor = markerKey ? this.anchors[markerKey] : undefined;
    const landmarkEntry = markerKey ? this.entries.get(markerKey.split('@')[1]) : undefined;
    if (markerKey && (!anchor || !landmarkEntry || !ids.has(landmarkEntry.id))) return null;
    const rootOffset = (entry: Entry) => entry.baseWorldPos.clone().sub(entry.root.getWorldPosition(new THREE.Vector3()));
    const markerPoint = anchor && landmarkEntry
      ? landmarkEntry.root.localToWorld(new THREE.Vector3(...anchor.local)).add(rootOffset(landmarkEntry)) : null;
    const group = new THREE.Group(), context = new THREE.Group(), body = new THREE.Group(), box = new THREE.Box3();
    const materials = new Set<THREE.MeshStandardMaterial>();
    const ownGeometry = new Set<THREE.BufferGeometry>();
    const seen = new Set<THREE.Mesh>();
    const isFull = (mesh: THREE.Mesh, root: THREE.Object3D) => {
      let obj: THREE.Object3D | null = mesh;
      while (obj && obj !== root) {
        if (obj.parent instanceof THREE.LOD && obj.parent.levels[0]?.object !== obj) return false;
        obj = obj.parent;
      }
      return true;
    };
    const worldBox = (mesh: THREE.Mesh, entry: Entry) => {
      const geometry = this.adaptiveGeometry.fullGeometry(mesh);
      mesh.updateWorldMatrix(true, false);
      if (!geometry.boundingBox) geometry.computeBoundingBox();
      return geometry.boundingBox?.clone().applyMatrix4(mesh.matrixWorld).translate(rootOffset(entry)) ?? new THREE.Box3();
    };
    const add = (mesh: THREE.Mesh, entry: Entry, host: THREE.Group, highlight: boolean) => {
      if (seen.has(mesh)) return;
      seen.add(mesh);
      const source = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
      const material = source instanceof THREE.MeshStandardMaterial
        ? source.clone() : new THREE.MeshStandardMaterial({color:0xd8d0bc,roughness:.8});
      material.opacity = 1; material.transparent = false; material.depthWrite = true;
      material.wireframe = false; material.clippingPlanes = null; material.side = THREE.DoubleSide;
      material.emissive.set(0); material.emissiveIntensity = 0;
      if (highlight && !markerPoint) {
        material.color.set(0xc52e24); material.map = null; material.vertexColors = false;
        material.emissive.set(0x71110c); material.emissiveIntensity = .22;
      }
      materials.add(material);
      // Independent geometry handle shares the full-resolution arrays, so disposing a card releases its GPU buffers without duplicating anatomy data.
      const sourceGeometry = this.adaptiveGeometry.fullGeometry(mesh), geometry = new THREE.BufferGeometry();
      geometry.setIndex(sourceGeometry.index);
      for (const [name, attribute] of Object.entries(sourceGeometry.attributes)) geometry.setAttribute(name, attribute);
      for (const g of sourceGeometry.groups) geometry.addGroup(g.start,g.count,g.materialIndex);
      geometry.setDrawRange(sourceGeometry.drawRange.start,sourceGeometry.drawRange.count);
      geometry.boundingBox = sourceGeometry.boundingBox?.clone() ?? null;
      geometry.boundingSphere = sourceGeometry.boundingSphere?.clone() ?? null;
      ownGeometry.add(geometry);
      const copy = new THREE.Mesh(geometry, material);
      copy.matrixAutoUpdate = false; copy.matrix.copy(mesh.matrixWorld);
      const pos = new THREE.Vector3().setFromMatrixPosition(copy.matrix).add(rootOffset(entry)); copy.matrix.setPosition(pos);
      copy.userData.studyLayer = entry.layer;
      copy.userData.studySupport = (this.index.structures.get(id)?.layer==='nerves'||this.index.structures.get(id)?.layer==='vessels')&&entry.layer==='muscles';
      host.add(copy);
    };
    for (const key of ids) {
      const entry = this.entries.get(key);
      if (!entry) continue;
      for (const mesh of entry.meshes) if (isFull(mesh, entry.root)) {
        box.union(worldBox(mesh,entry)); add(mesh, entry, group, true);
      }
    }
    const dispose = () => { materials.forEach(m => m.dispose()); ownGeometry.forEach(g => g.dispose()); group.clear(); context.clear(); body.clear(); };
    if (box.isEmpty()) { dispose(); return null; }
    const sphere = box.getBoundingSphere(new THREE.Sphere()), r = Math.max(sphere.radius,.0005);
    const target = this.index.structures.get(id);
    const selected = [...ids].flatMap(key => {
      const entry = this.entries.get(key);
      return entry && entry.meshes.length ? [entry.structure] : [];
    });
    const correctPart=(s:Structure|undefined)=>s?.layer==='skeleton'&&['bones-of-cranium','auditory-ossicles','anterior-teeth','posterior-teeth'].includes(s.region)?'caput':s?.bodyPart;
    const targetParts = new Set([correctPart(target),...selected.map(correctPart)].filter((x):x is string=>!!x));
    const targetRegions = new Set([target?.region,...selected.map(s=>s.region)].filter((x):x is string=>!!x));
    const sides = new Set(selected.filter(s=>s.side!=='midline').map(s=>s.side));
    if (target && target.side!=='midline') sides.add(target.side);
    const limb = targetParts.has('membrum-superius') || targetParts.has('membrum-inferius');
    const chosenLayers = new Set<LayerId>(['skeleton',...(target?[target.layer]:[]),...selected.map(s=>s.layer)]);
    if(target?.layer==='nerves'||target?.layer==='vessels')chosenLayers.add('muscles');
    const regionBox = box.clone();
    const eligible = (e: Entry) => {
      if (ids.has(e.id) || !chosenLayers.has(e.layer) || ['skin','bodyregions','reference','insertions'].includes(e.layer)) return false;
      const p=correctPart(e.structure);
      // The entire relevant limb is the default context, not a few nearest meshes.
      // Keep the correct side so the opposite limb never obscures it.
      if (limb && sides.size && e.structure.side!=='midline' && !sides.has(e.structure.side)) return false;
      if (p && targetParts.has(p)) return true;
      // Include the girdle and adjacent bony supports where anatomically useful.
      if (e.layer==='skeleton' && p) {
        if (targetParts.has('membrum-inferius') && p==='pelvis') return true;
        if (targetParts.has('collum') && p==='caput') return true;
        if (targetParts.has('caput') && p==='collum') return true;
        if (targetParts.has('abdomen') && (p==='pelvis'||p==='thorax') && /vertebra|sacrum|os coxae|costa/i.test(e.structure.latin)) return e.baseCenter.distanceTo(sphere.center)<r*2+.18;
      }
      // Some legacy entries have no body-part tag; use their actual region and spatial adjacency.
      return (!p||targetParts.size===0) && targetRegions.has(e.structure.region) && e.baseCenter.distanceTo(sphere.center)<Math.max(.18,r*4)+e.radius;
    };
    for (const entry of this.entries.values()) if (eligible(entry)) for (const mesh of entry.meshes) {
      if (!isFull(mesh,entry.root)) continue;
      const b=worldBox(mesh,entry);
      if (b.isEmpty()) continue;
      regionBox.union(b);
      add(mesh,entry,context,false);
    }
    if (markerPoint) {
      const geometry = new THREE.SphereGeometry(Math.max(r*.022,.00025),24,16);
      const material = new THREE.MeshStandardMaterial({color:0xe72720,emissive:0x9d160d,emissiveIntensity:.5,roughness:.45});
      ownGeometry.add(geometry); materials.add(material);
      const marker = new THREE.Mesh(geometry,material);
      marker.position.copy(markerPoint); group.add(marker);
    }
    const bodyBox=regionBox.clone();
    let expanded=false;
    const expandBody=()=>{
      if(expanded)return;expanded=true;
      // Build off-region mesh handles only when the learner requests the whole body.
      // All of these still reference the original full-resolution anatomy buffers.
      for(const entry of this.entries.values()){
        if(!chosenLayers.has(entry.layer)||ids.has(entry.id)||['skin','bodyregions','reference','insertions'].includes(entry.layer))continue;
        for(const mesh of entry.meshes){
          if(seen.has(mesh)||!isFull(mesh,entry.root))continue;
          const b=worldBox(mesh,entry);if(b.isEmpty())continue;
          bodyBox.union(b);add(mesh,entry,body,false);
        }
      }
    };
    return {group,context,body,box,regionBox,bodyBox,expandBody,markerPoint,dispose};
  }

  /** High-detail study illustration, framed independently from the atlas camera.
   * For a real landmark, use its stored anchor and mark that point on the neutral bone. */
  renderStudyCard(id: string, angle = 0, context = true, size = 768, markerKey?: string, aspect = 1): string | null {
    if (!this.ready || this.disposed || this.renderer.getContext().isContextLost()) return null;
    const ids = new Set<string>();
    const visit = (key: string) => {
      if (ids.has(key)) return;
      ids.add(key);
      for (const child of this.index.structures.get(key)?.members ?? []) visit(child);
    };
    visit(id);
    const chosen = [...ids].flatMap(key => { const e = this.entries.get(key); return e ? [e] : []; });
    const anchor = markerKey ? this.anchors[markerKey] : undefined;
    const landmarkEntry = markerKey ? this.entries.get(markerKey.split('@')[1]) : undefined;
    if (markerKey && (!anchor || !landmarkEntry || !ids.has(landmarkEntry.id))) return null;
    const markPoint = anchor && landmarkEntry
      ? landmarkEntry.root.localToWorld(new THREE.Vector3(...anchor.local)) : null;
    const scene = new THREE.Scene();
    const selected = new THREE.MeshStandardMaterial({
      color: markPoint ? 0xe2d6c3 : 0xc52e24, roughness: 0.58, metalness: 0, side: THREE.DoubleSide,
    });
    const nearby = new THREE.MeshStandardMaterial({
      color: 0xa39b91, roughness: 0.86, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide,
    });
    const box = new THREE.Box3();
    const meshBox = new THREE.Box3();
    const bounds = (m: THREE.Mesh) => {
      m.updateWorldMatrix(true, false);
      if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
      return m.geometry.boundingBox ? meshBox.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld) : meshBox.makeEmpty();
    };
    const copy = (m: THREE.Mesh, mat: THREE.Material) => {
      const o = new THREE.Mesh(m.geometry, mat);
      o.matrixAutoUpdate = false;
      o.matrix.copy(m.matrixWorld);
      scene.add(o);
    };
    // Always use level zero for a study illustration, regardless of the live camera's LOD or Eco mode.
    const fullDetail = (m: THREE.Mesh, root: THREE.Object3D) => {
      let obj: THREE.Object3D | null = m;
      while (obj && obj !== root) {
        if (obj.parent instanceof THREE.LOD && obj.parent.levels[0]?.object !== obj) return false;
        obj = obj.parent;
      }
      return true;
    };
    for (const e of chosen) for (const m of e.meshes) if (fullDetail(m,e.root)) {
      box.union(bounds(m));
      copy(m,selected);
    }
    if (box.isEmpty()) { selected.dispose(); nearby.dispose(); return null; }
    const sphere = box.getBoundingSphere(new THREE.Sphere());
    const r = Math.max(sphere.radius, 0.0005);
    const region = this.index.structures.get(id)?.region;
    if (context && !markPoint) {
      const candidates = [...this.entries.values()].filter(e=>!ids.has(e.id) && e.layer!=='skin' && (e.layer==='skeleton' || e.structure.region===region) && e.radius <= r*3 && e.baseCenter.distanceTo(sphere.center)<r*3+e.radius)
        .sort((a,b)=>a.baseCenter.distanceToSquared(sphere.center)-b.baseCenter.distanceToSquared(sphere.center)).slice(0,20);
      const margin = box.clone().expandByScalar(r*0.52);
      let count=0;
      for (const e of candidates) for(const m of e.meshes) {
        if(count>=100 || !fullDetail(m,e.root) || !margin.intersectsBox(bounds(m))) continue;
        copy(m,nearby); count++;
      }
    }
    const a=angle*Math.PI/180;
    const direction = new THREE.Vector3(0,0.12,1).normalize();
    if (markPoint) {
      const outward = markPoint.clone().sub(sphere.center);
      if (outward.lengthSq() > r*r*0.0001) {
        direction.copy(outward.normalize());
        // Avoid a camera direction exactly parallel to its up vector.
        if (Math.abs(direction.y)>0.92) direction.z += 0.35;
        direction.normalize();
      }
    }
    direction.applyAxisAngle(new THREE.Vector3(0,1,0),a);
    const ratio = THREE.MathUtils.clamp(Number.isFinite(aspect) ? aspect : 1, 0.55, 2.8);
    const cam = new THREE.OrthographicCamera(-r,r,r,-r,Math.max(0.00001,r*0.02),r*30);
    cam.position.copy(sphere.center).addScaledVector(direction,r*6);
    cam.lookAt(sphere.center);
    cam.updateMatrixWorld(true);
    // Fit the projected geometry bounds to the rectangular card, not to the full-body camera.
    let xExtent=0,yExtent=0;
    const corner=new THREE.Vector3();
    for (const x of [box.min.x,box.max.x]) for (const y of [box.min.y,box.max.y]) for (const z of [box.min.z,box.max.z]) {
      corner.set(x,y,z).applyMatrix4(cam.matrixWorldInverse);
      xExtent=Math.max(xExtent,Math.abs(corner.x)); yExtent=Math.max(yExtent,Math.abs(corner.y));
    }
    const halfHeight=Math.max(yExtent,xExtent/ratio,r*0.12)*1.12;
    cam.left=-halfHeight*ratio;cam.right=halfHeight*ratio;cam.top=halfHeight;cam.bottom=-halfHeight;
    cam.updateProjectionMatrix();
    let marker: THREE.Mesh | null = null;
    let markerOutline: THREE.Mesh | null = null;
    if (markPoint) {
      // The marker is attached to a real stored anchor, never to an estimated point.
      const radius=Math.min(r*0.075, Math.max(r*0.018,halfHeight*0.032));
      const mat = new THREE.MeshStandardMaterial({color:0xc41f19,emissive:0x6d0905,emissiveIntensity:0.35,roughness:0.48});
      marker = new THREE.Mesh(new THREE.SphereGeometry(radius,24,16),mat);
      marker.position.copy(markPoint);
      scene.add(marker);
      // A contrasting white ring on the visible surface makes the exact point readable.
      markerOutline = new THREE.Mesh(new THREE.RingGeometry(radius*1.12,radius*1.31,32),new THREE.MeshBasicMaterial({color:0xffffff,side:THREE.DoubleSide,depthTest:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));
      markerOutline.position.copy(markPoint).addScaledVector(direction,radius*0.18);
      markerOutline.quaternion.copy(cam.quaternion);
      scene.add(markerOutline);
    }
    scene.add(new THREE.HemisphereLight(0xffffff,0x6c7279,1.9));
    const key = new THREE.DirectionalLight(0xffffff,2.25);
    key.position.copy(cam.position).add(new THREE.Vector3(-r,r,r));
    scene.add(key);
    const fill=new THREE.DirectionalLight(0xffffff,0.8);
    fill.position.copy(sphere.center).add(new THREE.Vector3(r,r,-r));
    scene.add(fill);
    const edge=new THREE.DirectionalLight(0xffffff,0.6);
    edge.position.copy(sphere.center).addScaledVector(direction,-r*4).add(new THREE.Vector3(0,r*2,0));
    scene.add(edge);
    const maxSide = Math.round(THREE.MathUtils.clamp(Number.isFinite(size) ? size : 768,320,1280));
    const width = Math.max(1,Math.round(ratio>=1?maxSide:maxSide*ratio));
    const height = Math.max(1,Math.round(ratio>=1?maxSide/ratio:maxSide));
    const rt=new THREE.WebGLRenderTarget(width,height,{samples:4});
    rt.texture.colorSpace=THREE.SRGBColorSpace;
    const prevTarget=this.renderer.getRenderTarget(), prevClip=this.renderer.clippingPlanes;
    const prevClear=this.renderer.getClearColor(new THREE.Color()), prevAlpha=this.renderer.getClearAlpha();
    const buf=new Uint8Array(width*height*4);
    try {
      this.renderer.clippingPlanes=[];
      this.renderer.setRenderTarget(rt);
      this.renderer.setClearColor(0x000000,0);
      this.renderer.clear();
      this.renderer.render(scene,cam);
      this.renderer.readRenderTargetPixels(rt,0,0,width,height,buf);
      const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
      const ctx=canvas.getContext('2d');if(!ctx)return null;
      const pixels=ctx.createImageData(width,height);
      for(let y=0;y<height;y++)pixels.data.set(buf.subarray((height-y-1)*width*4,(height-y)*width*4),y*width*4);
      ctx.putImageData(pixels,0,0);
      return canvas.toDataURL('image/png');
    } catch { return null; }
    finally {
      this.renderer.setRenderTarget(prevTarget);
      this.renderer.clippingPlanes=prevClip;
      this.renderer.setClearColor(prevClear,prevAlpha);
      rt.dispose(); selected.dispose(); nearby.dispose();
      if(marker){marker.geometry.dispose();(marker.material as THREE.Material).dispose();}
      if(markerOutline){markerOutline.geometry.dispose();(markerOutline.material as THREE.Material).dispose();}
      this.invalidate();
    }
  }

  cancelTapGesture(): void { this.down = null; }

  hasEntry(id: string): boolean { return this.entries.has(id); }
  /** Ids of all structures that exist in the loaded 3D scene (quiz questions need them). */
  availableIds(): Set<string> { return new Set(this.entries.keys()); }

  // ---------------------------------------------------------------- quiz mode

  /** In quiz mode no names are shown anywhere in the 3D view (no labels, hover tags or landmark markers). */
  setQuizMode(on: boolean): void {
    this.quizMode = on;
    this.clearFeedbackTimers();
    this.feedback = null;
    this.labels.clear();
    this.labels.setHover(null, 0, 0);
    this.quizCam = null; this.quizFramed = '';
    if (!on) { this.quizClick = null; this.labelsDirty = true; this.setFocus({ kind: 'body' }, { forceCamera: true }); }
    this.recompute();
  }

  setQuizClickHandler(handler: ((id: string | null) => void) | null): void { this.quizClick = handler; }

  /** Highlights one structure in its region (type questions), or shows a region/the whole body without highlight (click questions). */
  quizShow(opts: { highlight?: string; region?: string }): void {
    this.hoverId = null;
    this.clearFeedbackTimers();
    this.feedback = null;
    const saved = this.quizCam;
    this.quizCam = null;
    if (opts.highlight) {
      // a type question frames its structure, never closer than half a metre and never further out than the view is now
      this.setFocus({ kind: 'structure', id: opts.highlight }, { record: false, forceCamera: true, minDist: 0.5 });
      return;
    }
    const target: FocusTarget = opts.region && opts.region !== 'all' ? { kind: 'region', id: opts.region } : { kind: 'body' };
    // A quiz region can span several body parts (e.g. the vertebral column).
    // Do not let an earlier single-part view hide eligible click answers.
    if (this.tools.bodyPart) this.tools = { ...this.tools, bodyPart: null };
    const key = target.kind === 'body' ? 'body' : target.id;
    if (saved) this.setFocus(target, { record: false, camera: saved }); // back to the view from before the answer was shown
    else if (this.quizFramed === key) this.setFocus(target, { record: false, keepCamera: true }); // the camera stays where you put it
    else { this.setFocus(target, { record: false, forceCamera: true }); this.quizFramed = key; }
  }

  /** Reset only the current quiz camera; do not clear feedback or reveal a hidden answer. */
  quizFrame():void{const target=this.focus,box=this.boxOfTarget(target);this.fitCameraToBox(box,true,false,1.2,false,target.kind==='structure' ? .5 : 0);this.invalidate();}

  /** Smooth green (correct) or red (wrong) glow on one structure. */
  quizFeedback(id: string, kind: 'good' | 'bad'): void {
    const e = this.entries.get(id);
    if (!e) return;
    this.clearFeedbackTimers();
    this.feedback = { id, kind };
    e.glow.target = 1.1;
    this.applyEntry(e);
    this.invalidate();
    this.feedbackTimers.push(window.setTimeout(() => { e.glow.target = e.id === this.selectionId ? 0.55 : 0; this.invalidate(); }, kind === 'good' ? 1200 : 600));
    this.feedbackTimers.push(window.setTimeout(() => { this.feedback = null; this.applyEntry(e); this.invalidate(); }, kind === 'good' ? 2400 : 1500));
  }

  /** After a wrong answer: switches the right structure on, frames it and keeps it lit in green until the next question. */
  quizReveal(id: string): void {
    const e = this.entries.get(id);
    if (!e) return;
    this.clearFeedbackTimers();
    if (!this.quizCam) this.quizCam = { pos: this.camera.position.toArray() as [number, number, number], target: this.controls.target.toArray() as [number, number, number] };
    this.showLayer(e.structure.layer);
    if (this.tools.bodyPart && e.structure.bodyPart !== this.tools.bodyPart) this.tools = { ...this.tools, bodyPart: null };
    this.setFocus({ kind: 'structure', id }, { record: false, forceCamera: true, minDist: 0.5 });
    this.feedback = { id, kind: 'good' };
    e.glow.target = 0.9;
    this.applyEntry(e);
    this.invalidate();
  }

  private clearFeedbackTimers(): void { for (const t of this.feedbackTimers) window.clearTimeout(t); this.feedbackTimers = []; }

  // ---------------------------------------------------------------- picking, hover, input

  private pick(clientX: number, clientY: number, onlyEntry?: string): { entry?: Entry; marker?: Marker; point?: THREE.Vector3 } {
    const rect = this.renderer.domElement.getBoundingClientRect();
    const px = clientX - rect.left, py = clientY - rect.top;
    if (!onlyEntry) {
      let best: Marker | null = null, bestD = 11;
      for (const m of this.markers) {
        if (!m.mesh.visible) continue;
        m.mesh.getWorldPosition(this.tmpV);
        this.tmpV.project(this.camera);
        if (this.tmpV.z > 1) continue;
        const sx = (this.tmpV.x * 0.5 + 0.5) * rect.width, sy = (-this.tmpV.y * 0.5 + 0.5) * rect.height;
        const d = Math.hypot(sx - px, sy - py);
        if (d < bestD) { bestD = d; best = m; }
      }
      if (best) return { marker: best };
    }
    this.raycaster.setFromCamera(new THREE.Vector2((px / rect.width) * 2 - 1, -(py / rect.height) * 2 + 1), this.camera);
    const list: THREE.Mesh[] = [];
    for (const e of this.entries.values()) {
      if (!e.pickable || (onlyEntry && e.id !== onlyEntry)) continue;
      for (const m of e.meshes) if (m.visible) list.push(m);
    }
    const hits = this.raycaster.intersectObjects(list, false);
    for (const h of hits) {
      if (this.tools.clipEnabled && this.clipPlane.distanceToPoint(h.point) < 0) continue;
      const entry = this.entries.get(String(h.object.userData.entryId));
      if (entry) return { entry, point: h.point.clone() };
    }
    return {};
  }

  private updateHover(time: number): void {
    this.lastHoverCheck = time;
    let entry: Entry | undefined, marker: Marker | undefined;
    if (this.pointer.inside && !this.down && !this.flying) {
      const hit = this.pick(this.pointer.x, this.pointer.y);
      entry = hit.entry; marker = hit.marker;
    }
    const newId = entry ? entry.id : null;
    const newMarker = marker ? marker.key : null;
    if (newId !== this.hoverId) {
      const prev = this.hoverId ? this.entries.get(this.hoverId) : undefined;
      this.hoverId = newId;
      if (prev) { prev.glow.target = prev.id === this.selectionId ? 0.55 : 0; this.applyEntry(prev); }
      if (entry) { entry.glow.target = entry.id === this.selectionId ? 0.55 : 0.25; this.applyEntry(entry); }
      this.invalidate();
    }
    this.hoverMarkerKey = newMarker;
    const text = marker ? marker.latin + sideTag(this.entries.get(marker.entryId)?.structure.side ?? 'midline')
      : entry ? entry.structure.latin + sideTag(entry.structure.side) : null;
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.labels.setHover(this.quizMode ? null : text, this.pointer.x - rect.left, this.pointer.y - rect.top);
    this.renderer.domElement.style.cursor = text || (this.quizMode && entry) ? 'pointer' : 'grab';
  }

  private readonly onPointerDown = (ev: PointerEvent): void => {
    this.down = { x: ev.clientX, y: ev.clientY, t: performance.now(), shift: ev.shiftKey };
    this.cancelFlight();
    this.labels.setHover(null, 0, 0);
  };

  private readonly onPointerUp = (ev: PointerEvent): void => {
    const d = this.down;
    this.down = null;
    if (!d || ev.button !== 0) return;
    if (Math.hypot(ev.clientX - d.x, ev.clientY - d.y) < 5 && performance.now() - d.t < 600) this.handleClick(ev);
  };

  private readonly onPointerMove = (ev: PointerEvent): void => {
    this.pointer = { x: ev.clientX, y: ev.clientY, inside: true };
    const now = performance.now();
    if (now - this.lastHoverCheck > 60 && !this.down) this.updateHover(now);
  };

  private readonly onPointerLeave = (): void => {
    this.pointer.inside = false;
    this.updateHover(performance.now());
  };

  private readonly onKeyDown = (ev: KeyboardEvent): void => {
    const tag = (ev.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
    if (ev.altKey && ev.key === 'ArrowLeft') { ev.preventDefault(); this.goBack(); }
    else if (ev.altKey && ev.key === 'ArrowRight') { ev.preventDefault(); this.goForward(); }
    else if (ev.key === 'Home') this.backToBody();
    else if (ev.key === 'Escape' && !document.fullscreenElement) this.clearSelection();
  };

  private readonly onMouseButtons = (ev: MouseEvent): void => {
    if (ev.button === 3) { ev.preventDefault(); this.goBack(); }
    else if (ev.button === 4) { ev.preventDefault(); this.goForward(); }
  };

  private handleClick(ev: PointerEvent): void {
    if (this.quizMode) { const h = this.pick(ev.clientX, ev.clientY); this.quizClick?.(h.entry ? h.entry.id : null); return; }
    if (this.landmarkEditKey && ev.shiftKey) { this.placeAnchor(ev.clientX, ev.clientY); return; }
    const hit = this.pick(ev.clientX, ev.clientY);
    if (hit.marker) {this.focusStudyTarget(hit.marker.entryId,hit.marker.key);return;}
    if (hit.entry) { this.clickEntry(hit.entry); return; }
    this.clearSelection();
  }

  // ---------------------------------------------------------------- landmarks

  private rebuildMarkers(): void {
    for (const m of this.markers) m.mesh.removeFromParent();
    this.markers.length = 0;
    for(const e of this.entries.values()){
      for(const def of this.landmarksByLatin.get(e.structure.latin)??[]){
        const key = `${def.id}@${e.id}`;
        const a = this.anchors[key];
        if (!a) continue;
        const mesh = new THREE.Mesh(this.markerGeometry, this.markerMaterial);
        mesh.position.set(a.local[0], a.local[1], a.local[2]);
        mesh.renderOrder = 10;
        mesh.visible = false;
        mesh.userData.unit = e.root.getWorldScale(new THREE.Vector3()).x || 1;
        mesh.raycast = () => { /* markers are picked in screen space */ };
        e.root.add(mesh);
        this.markers.push({ key, latin: def.latin, entryId: e.id, mesh, difficulty: def.difficulty, local: mesh.position.clone() });
      }
    }
  }

  private updateMarkers(): void {
    const mobile = document.documentElement.classList.contains('m2');
    for (const m of this.markers) {
      const e = this.entries.get(m.entryId);
      // markers only for the selected structure (or for everything in focus at the closest zoom): otherwise they crowd the view
      const vis = this.tools.landmarks && !this.quizMode && this.zoom !== 'body' && !!e && e.effective > 0.5 && (mobile ? (this.mobileLandmarks && m.entryId === this.selectionId) || m.key === this.landmarkEditKey : m.entryId === this.selectionId || this.zoom === 'detail') && difficultyAllowed(m.difficulty, this.tools.difficulty);
      const study = m.key===this.studyLandmarkKey && m.entryId===this.selectionId && !this.quizMode;
      m.mesh.material = study ? this.studyLandmarkMaterial : this.markerMaterial;
      m.mesh.visible = study || vis;
      if (!m.mesh.visible) continue;
      m.mesh.getWorldPosition(this.tmpV);
      const dist = this.camera.position.distanceTo(this.tmpV);
      const unit = Number(m.mesh.userData.unit) || 1;
      m.mesh.scale.setScalar(((dist * 0.0042) / unit) * (study ? 2 : m.key === this.hoverMarkerKey ? 1.6 : 1));
    }
  }

  setLandmarkEdit(key: string | null): void { this.landmarkEditKey = key; this.emit(); }

  private placeAnchor(x: number, y: number): void {
    const key = this.landmarkEditKey;
    if (!key) return;
    const entryId = key.split('@')[1];
    const e = this.entries.get(entryId);
    if (!e) return;
    const hit = this.pick(x, y, entryId);
    if (!hit.point) { this.notice = 'landmark-miss'; this.emit(); return; }
    e.root.updateWorldMatrix(true, false);
    const local = e.root.worldToLocal(hit.point.clone());
    this.anchors[key] = { local: [local.x, local.y, local.z] };
    this.persistAnchors();
    this.rebuildMarkers();
    this.labelsDirty = true;
    this.invalidate();
    this.emit();
  }

  removeAnchor(key: string): void {
    if (!this.anchors[key]) return;
    delete this.anchors[key];
    this.persistAnchors();
    this.rebuildMarkers();
    this.invalidate();
    this.emit();
  }

  private persistAnchors(): void {
    window.osteo.saveLandmarkAnchors(this.anchors).catch((e: unknown) => window.osteo.log('error', 'saving landmark anchors failed: ' + String(e)));
  }

  // ---------------------------------------------------------------- screenshot, render check, state

  /** Returns a PNG data URL of the current view. Transparent mode renders without background and floor shadow. */
  captureImage(transparent: boolean, scale: number): string {
    const pr = this.renderer.getPixelRatio();
    const target = Math.min(pr * scale, 4096 / Math.max(1, this.viewW));
    const prevBg = this.scene.background;
    const floorWas = this.floor.visible;
    this.renderer.setPixelRatio(target);
    this.composer.setPixelRatio(target);
    this.renderer.setSize(this.viewW, this.viewH, false);
    this.composer.setSize(this.viewW, this.viewH);
    let url: string;
    try {
      this.shadowDirty = true;
      this.renderer.shadowMap.needsUpdate = true;
      if (transparent) {
        this.scene.background = null;
        this.floor.visible = false;
        this.renderer.setClearColor(0x000000, 0);
        this.renderer.render(this.scene, this.camera);
      } else if (this.useComposer) this.composer.render(0.016);
      else this.renderer.render(this.scene, this.camera);
      url = this.renderer.domElement.toDataURL('image/png');
    } finally {
      this.scene.background = prevBg;
      this.floor.visible = floorWas;
      this.renderer.setPixelRatio(pr);
      this.composer.setPixelRatio(pr);
      this.renderer.setSize(this.viewW, this.viewH, false);
      this.composer.setSize(this.viewW, this.viewH);
      this.invalidate();
    }
    return url;
  }

  /** Proves that the scene produces pixels: renders into a small target without background and counts covered pixels. */
  private checkRendered(): boolean {
    const bg = this.scene.background, fv = this.floor.visible;
    this.scene.background = null;
    this.floor.visible = false;
    const rt = new THREE.WebGLRenderTarget(96, 96);
    const buf = new Uint8Array(96 * 96 * 4);
    this.renderer.setRenderTarget(rt);
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.clear();
    this.renderer.render(this.scene, this.camera);
    this.renderer.readRenderTargetPixels(rt, 0, 0, 96, 96, buf);
    this.renderer.setRenderTarget(null);
    rt.dispose();
    this.scene.background = bg;
    this.floor.visible = fv;
    let covered = 0;
    for (let i = 3; i < buf.length; i += 4) if (buf[i] > 0) covered++;
    return covered > 150;
  }

  private emit(): void {
    if (this.disposed) return;
    const layers = [...this.layers.values()].map((l) => ({ ...l.state }));
    const landmarkList: LandmarkEntry[] = [];
    for(const e of this.entries.values()){
      for(const def of this.landmarksByLatin.get(e.structure.latin)??[]){
        const key = `${def.id}@${e.id}`;
        landmarkList.push({ key, latin: def.latin + sideTag(e.structure.side), structureId: e.id, placed: !!this.anchors[key] });
      }
    }
    const depthLevels = this.boot.layers.find((l) => l.id === 'muscles')?.structures.map((s) => s.depthLevel ?? 1) ?? [1];
    this.onState({
      ready: this.ready, layers, focus: this.focus, crumbs: this.index.crumbs(this.focus), canBack: this.history.canBack, canForward: this.history.canForward,
      selectionId: this.selectionId, hiddenCount: this.hidden.size, isolated: this.isolatedIds !== null, zoom: this.zoom, tools: { ...this.tools },
      maxMuscleDepth: Math.max(1, ...depthLevels),
      stats: { fps: Math.round(this.fps), trianglesVisible: this.statsCache.tris, drawCalls: this.statsCache.drawCalls, quality: this.quality, frameMs: Math.round(this.frameMs * 10) / 10 },
      landmarkList, landmarkEditKey: this.landmarkEditKey, notice: this.notice, preload: { ...this.preload },
    });
  }

  dismissNotice(): void { this.notice = null; this.emit(); }

  dispose(): void {
    if(this.disposed)return;
    this.disposed = true;
    window.clearTimeout(this.historyTimer);
    this.clearFeedbackTimers();
    this.renderer.setAnimationLoop(null);
    this.gltfCache.clear();
    this.adaptiveGeometry.dispose();
    const el = this.renderer.domElement;
    el.removeEventListener('pointerdown', this.onPointerDown);
    el.removeEventListener('pointerup', this.onPointerUp);
    el.removeEventListener('pointermove', this.onPointerMove);
    el.removeEventListener('pointerleave', this.onPointerLeave);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('mouseup', this.onMouseButtons);
    this.ro.disconnect();
    this.labels.dispose();
    this.controls.dispose();
    this.gtao.dispose();
    this.composer.dispose();
    this.maskTarget?.dispose();
    this.draco.dispose();
    this.ktx2.dispose();
    for(const marker of this.markers)marker.mesh.removeFromParent();this.markers.length=0;
    releaseTree(this.modelRoot,[]);this.entries.clear();this.layers.clear();
    this.floor.geometry.dispose();(this.floor.material as THREE.Material).dispose();
    this.keyLight.shadow.dispose();
    this.envTarget.dispose();
    this.pmrem.dispose();
    this.markerGeometry.dispose();
    this.markerMaterial.dispose();
    this.studyLandmarkMaterial.dispose();
    this.depthMaterial.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    el.remove();
  }
}
