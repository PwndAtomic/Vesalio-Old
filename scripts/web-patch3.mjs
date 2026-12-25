// Browser version, PC layout: engine methods for the move/turn/zoom pads and the keys, the rail gets search, quiz, tools, settings and language, and the controls stay available during a quiz.
import fs from 'node:fs';

const NL = String.fromCharCode(10);
const APP = 'src/renderer/App.tsx';
const ENGINE = 'src/renderer/viewer/engine.ts';
const L = (...lines) => lines.join(NL);

const PAD_METHODS = L(
  '  /** Pads and keys: move the view sideways or up/down by a fraction of the distance to the target, at once (no flight). */',
  '  panBy(dx: number, dy: number): void {',
  '    this.cancelFlight();',
  '    const t = this.controls.target, p = this.camera.position;',
  '    const d = p.distanceTo(t);',
  '    const right = new THREE.Vector3().setFromMatrixColumn(this.camera.matrixWorld, 0);',
  '    const up = new THREE.Vector3().setFromMatrixColumn(this.camera.matrixWorld, 1);',
  '    const mv = right.multiplyScalar(dx * d).add(up.multiplyScalar(dy * d));',
  '    p.add(mv); t.add(mv);',
  '    this.controls.update(); this.markMotion(); this.invalidate();',
  '  }',
  '',
  '  /** Look from higher (negative) or lower (positive): the model tips in its place (the picture does not move). */',
  '  tiltBy(deg: number): void {',
  '    this.cancelFlight();',
  '    this.rotateRigid(0, THREE.MathUtils.degToRad(deg));',
  '    this.controls.update(); this.markMotion(); this.invalidate();',
  '  }',
  '',
  '  /** Turn around the vertical axis through the centre of the body (or of the structure you look at): the model turns in its place. */',
  '  yawBy(deg: number): void {',
  '    this.cancelFlight();',
  '    this.rotateRigid(THREE.MathUtils.degToRad(deg), 0);',
  '    this.controls.update(); this.markMotion(); this.invalidate();',
  '  }',
  '',
  '  /** Zoom at once: factor below 1 comes closer, above 1 goes away, within the zoom limits. */',
  '  dollyBy(f: number): void {',
  '    this.cancelFlight();',
  '    const t = this.controls.target;',
  '    const off = this.camera.position.clone().sub(t);',
  '    const len = Math.min(this.controls.maxDistance, Math.max(this.controls.minDistance, off.length() * f));',
  '    off.setLength(len);',
  '    this.camera.position.copy(t).add(off);',
  '    this.controls.update(); this.markMotion(); this.invalidate();',
  '  }',
  '',
  '  courseClear(): void {');

const PATCHES = [
  { file: ENGINE, marker: 'panBy(dx: number', find: '  courseClear(): void {', replace: PAD_METHODS },
  { file: APP, marker: '<WebRail toolsOpen', find: "{!presentation && !phone && mode === 'explore' && <WebRail lang={lang}", replace: "{!presentation && !phone && <WebRail toolsOpen={panels.toolsOpen} quizActive={mode !== 'explore'} onTools={() => setPanels({ ...panels, toolsOpen: !panels.toolsOpen })} onSearch={() => setDialog('palette')} onQuiz={() => (mode === 'quiz' ? exitQuiz() : enterQuiz())} onSettings={() => setDialog('settings')} onLanguage={() => update({ language: lang === 'nl' ? 'en' : 'nl' })} onAbout={() => setDialog('about')} lang={lang}" },
  { file: APP, marker: '!presentation && <WebExtras', find: "!phone && ui && !presentation && mode === 'explore' && <WebExtras", replace: '!phone && ui && !presentation && <WebExtras' },
];

let applied = 0, skipped = 0;
for (const p of PATCHES) {
  if (!fs.existsSync(p.file)) { console.log('::warning title=Web patch 3::file missing: ' + p.file); continue; }
  const text = fs.readFileSync(p.file, 'utf8');
  if (text.includes(p.marker)) { skipped++; continue; }
  if (!text.includes(p.find)) { console.log('::warning title=Web patch 3::cannot find in ' + p.file + ': ' + p.find.slice(0, 90)); continue; }
  fs.writeFileSync(p.file, text.replace(p.find, () => p.replace));
  applied++;
}
console.log('Web patch 3: ' + applied + ' applied, ' + skipped + ' already there.');
