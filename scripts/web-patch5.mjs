// Browser version, round 5: a faster 3D window (no ambient occlusion or shadows by default, a lighter canvas, labels measured only when the camera rests, Balanced quality),
// labels that stay out from under the panels, and an Anatomy Standard picture viewer that fits the whole window.
// Balanced quality is stored as 'medium' in the settings (the valid values are eco, low, medium and high; the engine maps medium to its own balanced level, see App.tsx).
import fs from 'node:fs';

const NL = String.fromCharCode(10);
const L = (...lines) => lines.join(NL);
const SHIM = 'src/renderer/ios/osteoShim.ts';
const KEYLINE = "const KEY = { settings: 'osteo.settings', progress: 'osteo.progress', session: 'osteo.session', quiz: 'osteo.quiz', anchors: 'osteo.anchors', dutch: 'osteo.dutch' };";
const ENGINE = 'src/renderer/viewer/engine.ts';
const LABELS = 'src/renderer/viewer/labels.ts';
const STATE = 'src/renderer/viewer/state.ts';
const AS = 'src/renderer/ui/AnatomyStandard.tsx';

const PATCHES = [
  { file: STATE, marker: 'landmarks: true, ambientOcclusion: false', find: 'landmarks: true, ambientOcclusion: true', replace: 'landmarks: true, ambientOcclusion: false' },
  { file: STATE, marker: 'wireframe: false, shadows: false', find: 'wireframe: false, shadows: true', replace: 'wireframe: false, shadows: false' },
  { file: ENGINE, marker: 'Math.max(1, Math.min(dpr, 2))', find: 'Math.max(1.5, Math.min(dpr * 1.25, 2.5))', replace: 'Math.max(1, Math.min(dpr, 2))' },
  { file: ENGINE, marker: 'performance.now() - this.lastMotion > 220', find: "const heavy = this.quality !== 'low' && !this.tools.xray", replace: "const heavy = this.quality !== 'low' && performance.now() - this.lastMotion > 220 && !this.tools.xray" },
  { file: SHIM, marker: "quality: 'medium', sounds: false", find: "quality: 'high', sounds: false", replace: "quality: 'medium', sounds: false" },
  { file: SHIM, marker: 'osteo.webFast2', find: KEYLINE, replace: L(KEYLINE,
    "try { if (!studyEmbed() && localStorage.getItem('osteo.webFast') !== '1') { const s = JSON.parse(localStorage.getItem(KEY.settings) ?? '{}') as { quality?: string }; if (s && s.quality === 'high') { s.quality = 'medium'; localStorage.setItem(KEY.settings, JSON.stringify(s)); } localStorage.setItem('osteo.webFast', '1'); } } catch { /* storage not available */ }",
    "try { if (!studyEmbed() && localStorage.getItem('osteo.webFast2') !== '1') { const s = JSON.parse(localStorage.getItem(KEY.settings) ?? '{}') as { quality?: string }; if (s && s.quality === 'balanced') { s.quality = 'medium'; localStorage.setItem(KEY.settings, JSON.stringify(s)); } localStorage.setItem('osteo.webFast2', '1'); } } catch { /* storage not available */ }") },
  { file: LABELS, marker: 'private padL = 0', find: '  private readonly tmp = new THREE.Vector3();', replace: L('  private readonly tmp = new THREE.Vector3();', '  private padL = 0; private padR = 0; // room taken by the panels on the left and right (CSS variables --lab-left and --lab-right of the label host)') },
  { file: LABELS, marker: "getPropertyValue('--lab-left')", find: '    const budget = labelBudget(zoom);', replace: L("    const cs = getComputedStyle(this.host); this.padL = parseFloat(cs.getPropertyValue('--lab-left')) || 0; this.padR = parseFloat(cs.getPropertyValue('--lab-right')) || 0;", '    const budget = labelBudget(zoom);') },
  { file: LABELS, marker: 'Math.max(this.padL, viewW - this.padR - p.w)', find: '      const bx = ax + p.dx - p.w / 2, by = ay + p.dy - p.h / 2;', replace: L('      let bx = ax + p.dx - p.w / 2; const by = ay + p.dy - p.h / 2;', '      if (this.padL || this.padR) bx = Math.min(Math.max(bx, this.padL), Math.max(this.padL, viewW - this.padR - p.w));') },
  { file: AS, marker: "from 'react-dom'", find: 'function ASFigureView(', replace: L("import { createPortal } from 'react-dom';", '', 'function ASFigureView(') },
  { file: AS, marker: '{zoom && createPortal(', find: L('      {zoom && (', '        <div className="as-lightbox">'), replace: L('      {zoom && createPortal(', '        <div className="as-lightbox">') },
  { file: AS, marker: 'document.body)}', find: L('        </div>', '      )}', '    </figure>'), replace: L('        </div>,', '        document.body)}', '    </figure>') },
  { file: AS, marker: "['--lzs' as string]", find: "style={{ width: (lz * 100) + 'vw' }}", replace: "style={{ width: (lz * 100) + 'vw', ['--lzs' as string]: lz }}" },
];

let applied = 0, skipped = 0;
for (const p of PATCHES) {
  if (!fs.existsSync(p.file)) { console.log('::warning title=Web patch 5::file missing: ' + p.file); continue; }
  const text = fs.readFileSync(p.file, 'utf8');
  if (text.includes(p.marker)) { skipped++; continue; }
  if (!text.includes(p.find)) { console.log('::warning title=Web patch 5::cannot find in ' + p.file + ': ' + p.find.slice(0, 90)); continue; }
  fs.writeFileSync(p.file, text.replace(p.find, () => p.replace));
  applied++;
}
console.log('Web patch 5: ' + applied + ' applied, ' + skipped + ' already there.');
