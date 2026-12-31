// Fifth set of iPhone patches: labels (only what you can see from where you look, dots when crowded, full names), tight atlas pictures,
// a lightbox that fits the screen, joints and ligaments in the 3D atlas, dots in the atlas pictures, terms from Anatomy Standard on 3D atlas pages.
import fs from 'node:fs';

const NL = String.fromCharCode(10);
const ENGINE = 'src/renderer/viewer/engine.ts';
const LABELS = 'src/renderer/viewer/labels.ts';
const LAYOUT = 'src/renderer/viewer/labelLayout.ts';
const ATLAS = 'src/renderer/ui/Atlas.tsx';
const AS = 'src/renderer/ui/AnatomyStandard.tsx';

const L = (...lines) => lines.join(NL);

const PATCHES = [
  // ---- labels: full names, dots for what does not fit
  { file: LABELS, marker: 'MAX_LABEL_WIDTH = 340', find: 'const MAX_LABEL_WIDTH = 270;', replace: 'const MAX_LABEL_WIDTH = 340;' },
  { file: LABELS, marker: 'onDot:', find: '  private readonly tmp = new THREE.Vector3();', replace: L(
    '  private readonly tmp = new THREE.Vector3();',
    '  private readonly dots = new Map<string, { el: HTMLDivElement; world: THREE.Vector3 }>();',
    '  /** Called when a dot is tapped: the engine then shows the name of that part. */',
    '  onDot: ((id: string) => void) | null = null;') },
  { file: LABELS, marker: 'names that did not fit', find: L(
    '    for (const [id, p] of this.placed) {',
    '      if (!keep.has(id)) { p.el.remove(); p.line.remove(); this.placed.delete(id); }',
    '    }',
    '  }'), replace: L(
    '    for (const [id, p] of this.placed) {',
    '      if (!keep.has(id)) { p.el.remove(); p.line.remove(); this.placed.delete(id); }',
    '    }',
    '    // names that did not fit (or would crowd the picture) become small dots: tap a dot to see its name',
    '    const wanted = new Set<string>();',
    '    const dotLimit = viewW < 600 || viewH < 500 ? 4 : viewW < 900 ? 10 : 24;',
    '    const dotsPlaced: {ax:number;ay:number}[] = [];',
    '    for (const i of [...inputs].sort((a,b)=>b.importance-a.importance)) {',
    '      if (wanted.size >= dotLimit) break;',
    '      if (keep.has(i.id) || dotsPlaced.some(d=>Math.hypot(i.ax-d.ax,i.ay-d.ay)<44)) continue;',
    '      dotsPlaced.push(i); wanted.add(i.id);',
    '    }',
    '    let made = 0;',
    '    for (const id of wanted) {',
    '      const cand = byId.get(id);',
    '      if (!cand || made >= 80) continue;',
    '      made++;',
    '      let d = this.dots.get(id);',
    '      if (!d) {',
    "        const el = document.createElement('div');",
    "        el.className = 'osteo-dot';",
    "        el.addEventListener('pointerdown', (ev) => ev.stopPropagation());",
    "        el.addEventListener('click', (ev) => { ev.stopPropagation(); this.onDot?.(id); });",
    '        this.host.appendChild(el);',
    '        d = { el, world: cand.world.clone() };',
    '        this.dots.set(id, d);',
    '      }',
    '      d.world.copy(cand.world);',
    '    }',
    '    for (const [id, d] of this.dots) if (!wanted.has(id) || keep.has(id)) { d.el.remove(); this.dots.delete(id); }',
    '  }') },
  { file: LABELS, marker: 'for (const d of this.dots.values())', find: L(
    "      p.line.style.opacity = behind ? '0' : String(p.opacity * 0.8 * fade);",
    '    }',
    '  }'), replace: L(
    "      p.line.style.opacity = behind ? '0' : String(p.opacity * 0.8 * fade);",
    '    }',
    '    for (const d of this.dots.values()) {',
    '      this.tmp.copy(d.world).project(camera);',
    '      const off = this.tmp.z > 1 || this.tmp.z < -1;',
    '      d.el.style.transform = ' + "`translate(${((this.tmp.x * 0.5 + 0.5) * viewW - 11).toFixed(1)}px, ${((-this.tmp.y * 0.5 + 0.5) * viewH - 11).toFixed(1)}px)`;",
    "      d.el.style.opacity = off || hideAll ? '0' : '1';",
    '    }',
    '  }') },
  { file: LABELS, marker: 'this.dots.clear()', find: '    this.placed.clear();' + NL + '  }', replace: L('    this.placed.clear();', '    for (const d of this.dots.values()) d.el.remove();', '    this.dots.clear();', '  }') },
  { file: LAYOUT, marker: 'directions: 16, pad: 16', find: 'directions: 16, pad: 8,', replace: 'directions: 16, pad: 16,' },

  // ---- labels: only parts that can be seen from where the camera is, a tapped dot shows its name
  { file: ENGINE, marker: 'private seen(', find: L('  private layoutLabels(): void {', '    const cands: LabelCandidate[] = [];'), replace: L(
    '  private readonly occRay = new THREE.Raycaster();',
    '  private readonly occCache = new Map<string, boolean>();',
    '  private dotPick: string | null = null;',
    '  private dotFor: string | null = null;',
    '',
    "  /** True when a point on a structure can be seen from the camera: none of the structure's own surface lies in front of it. While the camera moves the last answer is reused. */",
    '  private seen(key: string, world: THREE.Vector3, e: Entry | undefined): boolean {',
    '    if (!e || e.meshes.length === 0) return true;',
    '    if (performance.now() - this.lastMotion < 150 && this.occCache.has(key)) return this.occCache.get(key) as boolean;',
    '    const dir = world.clone().sub(this.camera.position);',
    '    const dist = dir.length();',
    '    if (dist < 1e-6) return true;',
    '    this.occRay.layers.enableAll();',
    '    this.occRay.set(this.camera.position, dir.normalize());',
    '    this.occRay.near = 0; this.occRay.far = dist;',
    '    const hit = this.occRay.intersectObjects(e.meshes, false)[0];',
    '    const ok = !hit || hit.distance > dist - Math.max(0.004, dist * 0.03);',
    '    this.occCache.set(key, ok);',
    '    return ok;',
    '  }',
    '',
    '  private layoutLabels(): void {',
    '    if (this.dotFor !== this.selectionId) { this.dotFor = this.selectionId; this.dotPick = null; }',
    '    this.labels.onDot = (id) => { this.dotPick = id === this.dotPick ? null : id; this.labelsDirty = true; this.invalidate(); };',
    '    const cands: LabelCandidate[] = [];') },
  { file: ENGINE, marker: "this.seen('s:'", find: '      const world = this.labelPoint(e);', replace: L('      const world = this.labelPoint(e);', "      if (!this.seen('s:' + e.id, world, e)) continue;") },
  { file: ENGINE, marker: "this.seen('lm:'", find: "        const focused = !!e && (e.id === this.selectionId || this.zoom === 'detail');", replace: L("        const focused = !!e && (e.id === this.selectionId || this.zoom === 'detail');", "        if (!this.seen('lm:' + m.key, m.mesh.getWorldPosition(new THREE.Vector3()), e)) continue;") },
  { file: ENGINE, marker: 'c.id === this.dotPick', find: "    const heavy = this.quality !== 'low'", replace: L('    for (const c of cands) if (c.id === this.dotPick) { c.pinned = true; c.importance += 2000; }', "    const heavy = this.quality !== 'low'") },

  // ---- atlas pictures: tight framing on the real outline of the parts
  { file: ENGINE, marker: 'tight framing', find: L(
    '    cam.position.copy(sphere.center).addScaledVector(viewDir, (r / Math.sin(THREE.MathUtils.degToRad(14))) * 1.08);',
    '    cam.lookAt(sphere.center);'), replace: L(
    '    cam.position.copy(sphere.center).addScaledVector(viewDir, r * 10);',
    '    cam.lookAt(sphere.center);',
    '    cam.updateMatrixWorld(true);',
    '    {',
    '      // tight framing: the camera is placed so the real outline of the parts fills the picture (not the sphere around them)',
    '      const right = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0);',
    '      const upv = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1);',
    '      const rel: [number, number, number][] = [];',
    '      const v = new THREE.Vector3();',
    '      for (const id of ids) {',
    '        const en = this.entries.get(id);',
    '        if (!en) continue;',
    '        en.root.updateWorldMatrix(true, true);',
    '        for (const m of en.meshes) {',
    "          const pos = m.geometry.getAttribute('position');",
    '          if (!pos) continue;',
    '          const step = Math.max(1, Math.floor(pos.count / 2500));',
    '          for (let i = 0; i < pos.count; i += step) { v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld).sub(sphere.center); rel.push([v.dot(right), v.dot(upv), v.dot(viewDir)]); }',
    '        }',
    '      }',
    '      if (rel.length > 0) {',
    '        let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, zmax = -Infinity;',
    '        for (const q of rel) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); zmax = Math.max(zmax, q[2]); }',
    '        const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, t = Math.tan(THREE.MathUtils.degToRad(14)) * 0.93;',
    '        let d = zmax + r * 0.2;',
    '        for (const q of rel) d = Math.max(d, Math.max(Math.abs(q[0] - cx), Math.abs(q[1] - cy)) / t + q[2]);',
    '        const centre = sphere.center.clone().addScaledVector(right, cx).addScaledVector(upv, cy);',
    '        cam.position.copy(centre).addScaledVector(viewDir, d);',
    '        cam.lookAt(centre);',
    '      }',
    '    }') },

  // ---- Anatomy Standard: the picture fits the screen first; + and - zoom in steps
  { file: AS, marker: 'setLz', find: '  const [zoom, setZoom] = useState(false);', replace: L('  const [zoom, setZoom] = useState(false);', '  const [lz, setLz] = useState(1);') },
  { file: AS, marker: 'width: (lz * 100)', find: '<div className="as-lightbox-inner">', replace: "<div className=\"as-lightbox-inner\" style={{ width: (lz * 100) + 'vw' }}>" },
  { file: AS, marker: 'className="as-lz"', find: "<button className=\"atlas-x\" onClick={() => setZoom(false)} aria-label={nl ? 'Sluiten' : 'Close'}><Icon name=\"close\" size={18} /></button>",
    replace: L("<button className=\"atlas-x\" onClick={() => setZoom(false)} aria-label={nl ? 'Sluiten' : 'Close'}><Icon name=\"close\" size={18} /></button>",
    "          <div className=\"as-lz\"><button onClick={() => setLz((v) => Math.max(1, +(v - 0.5).toFixed(1)))} aria-label=\"-\">\u2212</button><button onClick={() => setLz((v) => Math.min(4, +(v + 0.5).toFixed(1)))} aria-label=\"+\">+</button></div>") },
  { file: 'src/renderer/atlas2.css', marker: '.as-lz', find: '/* Atlas, second part', replace: L(
    '.as-lightbox-scroll { display: flex; } .as-lightbox-inner { width: 100vw; flex: none; margin: auto; }',
    '.as-lz { position: absolute; z-index: 2; left: 14px; top: calc(var(--safe-top, 0px) + 10px); display: flex; gap: 8px; } .as-lz button { width: 40px; height: 40px; border-radius: 50%; border: none; background: rgba(20,20,20,.62); color: #fff; font: 600 22px var(--font); cursor: pointer; }',
    '.as-term { display: flex; justify-content: space-between; gap: 10px; padding: 8px 4px; border-bottom: .5px solid color-mix(in srgb, var(--text) 14%, transparent); } .as-term span { color: var(--muted); text-align: right; }',
    '.atlas-lines .hit { fill: transparent; pointer-events: all; cursor: pointer; } .atlas-dot { fill: var(--accent); stroke: #fff; stroke-width: 2; } .atlas-dot.hot { fill: #e0462e; }',
    '.atlas-pop { position: absolute; transform: translateX(-50%); z-index: 3; max-width: 94%; padding: 5px 11px; border-radius: 10px; background: rgba(20,20,20,.9); color: #fff; font: 600 13px var(--font); white-space: nowrap; pointer-events: none; }',
    '.atlas-label { max-width: none; overflow: visible; text-overflow: clip; white-space: nowrap; }',
    '',
    '/* Atlas, second part') },
  { file: 'src/renderer/phone2.css', marker: '.osteo-dot', find: '/* top bar */', replace: L(
    '/* labels: full names; dots for names that do not fit (tap a dot for its name) */',
    '.osteo-label, .hover-tag { max-width: none !important; overflow: visible !important; text-overflow: clip !important; }',
    '.osteo-dot { position: absolute; left: 0; top: 0; width: 22px; height: 22px; z-index: 4; pointer-events: auto; touch-action: manipulation; -webkit-tap-highlight-color: transparent; }',
    ".osteo-dot::before { content: ''; position: absolute; inset: 6px; border-radius: 50%; background: var(--accent, #4aa3ff); border: 2px solid #fff; box-shadow: 0 0 0 1px rgba(0,0,0,.45), 0 1px 4px rgba(0,0,0,.4); }",
    '',
    '/* top bar */') },

  // ---- 3D atlas: joints and ligaments are listed and drawn, many names become dots, terms from Anatomy Standard
  { file: ATLAS, marker: 'setOnlyTerms] = useState(false)', find: 'const [onlyTerms, setOnlyTerms] = useState(true);', replace: 'const [onlyTerms, setOnlyTerms] = useState(false);' },
  { file: ATLAS, marker: "ensureLayer('skeleton'", find: 'try { await ae.ensureLayer(s.layer); }', replace: "try { await ae.ensureLayer(s.layer); if (s.layer !== 'skeleton') await ae.ensureLayer('skeleton' as LayerId); }" },
  { file: ATLAS, marker: 'const crowded', find: '  const points = img?.points ?? [];', replace: L('  const points = img?.points ?? [];', '  const crowded = points.length > 6;') },
  { file: ATLAS, marker: 'show && !crowded', find: '{img && show && (', replace: '{img && show && !crowded && (' },
  { file: ATLAS, marker: 'crowded ? setMark(null)', find: 'onClick={() => setShow((v) => !v)} role="button"', replace: 'onClick={() => (crowded ? setMark(null) : setShow((v) => !v))} role="button"' },
  { file: ATLAS, marker: 'atlas-pop', find: '          {img && <span className="atlas-hint">', replace: L(
    '          {img && crowded && (',
    '            <>',
    '              <svg className="atlas-lines" width={w} height={w}>',
    '                {points.map((p) => (',
    '                  <g key={p.key} onClick={(ev) => { ev.stopPropagation(); setMark(mark === p.key ? null : p.key); }}>',
    '                    <circle className="hit" cx={(p.x / 760) * w} cy={(p.y / 760) * w} r={16} />',
    "                    <circle className={'atlas-dot' + (mark === p.key ? ' hot' : '')} cx={(p.x / 760) * w} cy={(p.y / 760) * w} r={mark === p.key ? 7 : 5} />",
    '                  </g>',
    '                ))}',
    '              </svg>',
    '              {points.filter((p) => p.key === mark).map((p) => <span key={p.key} className="atlas-pop" lang="la" style={{ left: Math.min(Math.max((p.x / 760) * w, 80), w - 80), top: Math.max(4, (p.y / 760) * w - 40) }}>{p.latin}</span>)}',
    '            </>',
    '          )}',
    '          {img && <span className="atlas-hint">') },
  { file: ATLAS, marker: 'Tik op een stip', find: '{img && <span className="atlas-hint">{show ? (nl ?', replace: "{img && <span className=\"atlas-hint\">{crowded ? (nl ? 'Tik op een stip voor de naam' : 'Tap a dot for its name') : show ? (nl ?" },
  { file: ATLAS, marker: "from './ASTerms'", find: "import '../atlas.css';", replace: L("import { ASTerms } from './ASTerms';", "import '../atlas.css';") },
  { file: ATLAS, marker: '<ASTerms', find: '        <AtlasQuiz key=', replace: L('        <ASTerms s={s} lang={lang} />', '', '        <AtlasQuiz key=') },
];

let applied = 0, skipped = 0;
for (const p of PATCHES) {
  if (!fs.existsSync(p.file)) { console.log('::warning title=Labels patch::file missing: ' + p.file); continue; }
  const text = fs.readFileSync(p.file, 'utf8');
  if (text.includes(p.marker)) { skipped++; continue; }
  if (!text.includes(p.find)) { console.log('::warning title=Labels patch::cannot find in ' + p.file + ': ' + p.find.slice(0, 90)); continue; }
  fs.writeFileSync(p.file, text.replace(p.find, () => p.replace));
  applied++;
}
console.log('Labels patch: ' + applied + ' applied, ' + skipped + ' already there.');
