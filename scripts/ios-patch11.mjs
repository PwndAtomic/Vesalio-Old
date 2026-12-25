// Eleventh set of iPhone patches: skeleton fills the screen, first tap highlights (rest stays faint), second tap shows the part alone, 3D print (STL), nerve maps, Leren tiles, polish.
import fs from 'node:fs';

const NL = String.fromCharCode(10);
const ENGINE = 'src/renderer/viewer/engine.ts';
const CHROME = 'src/renderer/ui/PhoneChrome.tsx';
const L = (...lines) => lines.join(NL);

const EXPORT = L(
  '  /** 3D print: the selected structure (with its joint members) as a binary STL in millimetres, Z up. Open ends are not closed. */',
  '  async exportSelectionStl(): Promise<string> {',
  '    const ids = this.selectionId ? [this.selectionId, ...this.selectionMembers] : [];',
  '    const tris: number[] = [];',
  '    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();',
  '    for (const id of ids) {',
  '      const en = this.entries.get(id);',
  '      if (!en) continue;',
  '      en.root.updateWorldMatrix(true, true);',
  '      en.root.traverse((o) => {',
  '        const m = o as THREE.Mesh;',
  '        if (!m.isMesh) return;',
  '        const g = m.geometry as THREE.BufferGeometry;',
  "        const pos = g.getAttribute('position');",
  '        if (!pos) return;',
  '        const idx = g.getIndex();',
  '        const n = idx ? idx.count : pos.count;',
  '        for (let i = 0; i + 2 < n; i += 3) {',
  '          a.fromBufferAttribute(pos, idx ? idx.getX(i) : i).applyMatrix4(m.matrixWorld);',
  '          b.fromBufferAttribute(pos, idx ? idx.getX(i + 1) : i + 1).applyMatrix4(m.matrixWorld);',
  '          c.fromBufferAttribute(pos, idx ? idx.getX(i + 2) : i + 2).applyMatrix4(m.matrixWorld);',
  '          tris.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);',
  '        }',
  '      });',
  '    }',
  "    if (tris.length === 0) return 'Selecteer eerst een onderdeel.';",
  '    const count = tris.length / 9;',
  '    const buf = new ArrayBuffer(84 + count * 50);',
  '    const dv = new DataView(buf);',
  '    dv.setUint32(80, count, true);',
  '    const S = 1000;',
  '    const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];',
  '    let o = 84;',
  '    const p = (x: number, y: number, z: number): [number, number, number] => [x * S, -z * S, y * S];',
  '    for (let t = 0; t < count; t++) {',
  '      const q = t * 9;',
  '      const A = p(tris[q], tris[q + 1], tris[q + 2]), B = p(tris[q + 3], tris[q + 4], tris[q + 5]), C = p(tris[q + 6], tris[q + 7], tris[q + 8]);',
  '      const ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], vx = C[0] - A[0], vy = C[1] - A[1], vz = C[2] - A[2];',
  '      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;',
  '      const len = Math.hypot(nx, ny, nz) || 1;',
  '      nx /= len; ny /= len; nz /= len;',
  '      dv.setFloat32(o, nx, true); dv.setFloat32(o + 4, ny, true); dv.setFloat32(o + 8, nz, true);',
  '      o += 12;',
  '      for (const V of [A, B, C]) {',
  '        for (let k = 0; k < 3; k++) { dv.setFloat32(o, V[k], true); o += 4; if (V[k] < lo[k]) lo[k] = V[k]; if (V[k] > hi[k]) hi[k] = V[k]; }',
  '      }',
  '      o += 2;',
  '    }',
  "    const name = (this.index.structures.get(this.selectionId ?? '')?.latin ?? 'onderdeel').replace(/[^a-zA-Z0-9]+/g, '-');",
  "    const blob = new Blob([buf], { type: 'model/stl' });",
  "    const file = new File([blob], name + '.stl', { type: 'model/stl' });",
  "    const size = `${(hi[0] - lo[0]).toFixed(0)} \u00d7 ${(hi[1] - lo[1]).toFixed(0)} \u00d7 ${(hi[2] - lo[2]).toFixed(0)} mm`;",
  "    const note = ' De uiteinden van vaten en zenuwen zijn niet gesloten; controleer dunne delen en gaten in je slicer.';",
  '    const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };',
  '    if (nav.canShare && nav.canShare({ files: [file] })) {',
  "      try { await navigator.share({ files: [file], title: name }); return `Gedeeld: ${name}.stl (${count} driehoeken, ${size}).` + note; } catch { return 'Delen geannuleerd.'; }",
  '    }',
  '    const url = URL.createObjectURL(blob);',
  "    const link = document.createElement('a');",
  "    link.href = url; link.download = name + '.stl'; link.click();",
  '    window.setTimeout(() => URL.revokeObjectURL(url), 4000);',
  '    return `${name}.stl bewaard (${count} driehoeken, ${size}).` + note;',
  '  }',
  '',
  '  hasEntry(id: string): boolean { return this.entries.has(id); }');

const PATCHES = [
  // the whole skeleton fills the (portrait) screen
  { file: ENGINE, marker: 'fillBody', find: 'const extentDist = Math.max((shownH / 2) / Math.tan(vHalf), (shownW / 2) / Math.tan(hHalf)) + shownD / 2;', replace: L(
    '    const fillBody = this.camera.aspect < 0.9 && r > 0.6 && !keepDirection;',
    '    const extentDist = fillBody ? (shownH / 2) / Math.tan(vHalf) + shownD / 2 : Math.max((shownH / 2) / Math.tan(vHalf), (shownW / 2) / Math.tan(hHalf)) + shownD / 2;') },
  { file: ENGINE, marker: 'fillBody ? extentDist * 0.97', find: 'let dist = Math.min(sphereDist, Math.max(extentDist, sphereDist * 0.22)) * factor;', replace: 'let dist = fillBody ? extentDist * 0.97 : Math.min(sphereDist, Math.max(extentDist, sphereDist * 0.22)) * factor;' },
  { file: ENGINE, marker: 'maxDistance = 3.6;', find: 'this.controls.maxDistance = 5;', replace: 'this.controls.maxDistance = 3.6;' },
  // first tap: the rest of the body stays faintly visible; second tap: the part alone
  { file: ENGINE, marker: 'first tap: the rest of the body', find: 'if (this.contextSet && this.contextSet.has(e.id)) return 0.3; // context dims more so the selected part stands out', replace: L(
    'if (this.contextSet && this.contextSet.has(e.id)) return 0.3; // context dims more so the selected part stands out',
    "    if (!this.isolatedIds && this.focus.kind === 'structure' && !this.detailRequested) return 0.13; // first tap: the rest of the body stays faintly visible, so you see where you are") },
  { file: ENGINE, marker: 'e.pickable = eff > 0.1;', find: 'e.pickable = eff > 0.25;', replace: 'e.pickable = eff > 0.1;' },
  { file: ENGINE, marker: 'exportSelectionStl(', find: '  hasEntry(id: string): boolean { return this.entries.has(id); }', replace: EXPORT },
  // phone chrome
  { file: CHROME, marker: "from './NerveMapTab'", find: "import { MrcsTab } from './MrcsTab';", replace: L("import { MrcsTab } from './MrcsTab';", "import { NerveMapTab } from './NerveMapTab';", "import '../polish.css';") },
  { file: CHROME, marker: "| 'mrcs' | 'nerves'", find: "| 'ear' | 'mrcs';", replace: "| 'ear' | 'mrcs' | 'nerves';" },
  { file: CHROME, marker: "sheet === 'nerves'", find: "|| sheet === 'mrcs'", replace: "|| sheet === 'mrcs' || sheet === 'nerves'" },
  { file: CHROME, marker: 'learn-grid', find: "<Sheet title={nl ? 'Leren' : 'Learn'} full={full} compact onFull={setFull} onClose={() => setSheet(null)}>" + NL + '          <div className="more-list">', replace: "<Sheet title={nl ? 'Leren' : 'Learn'} full={full} compact onFull={setFull} onClose={() => setSheet(null)}>" + NL + '          <div className="more-list learn-grid">' },
  { file: CHROME, marker: 'Zenuwkaarten', find: "<button onClick={() => setSheet('mrcs')}>{nl ? 'MRCS-notities' : 'MRCS notes'}</button>", replace: L(
    "<button onClick={() => setSheet('mrcs')}>{nl ? 'MRCS-notities' : 'MRCS notes'}</button>",
    "            <button onClick={() => setSheet('nerves')}>{nl ? 'Zenuwkaarten' : 'Nerve maps'}</button>") },
  { file: CHROME, marker: "sheet === 'nerves' && <NerveMapTab", find: "      {sheet === 'mrcs' && <MrcsTab boot={p.boot} engine={engine} onClose={() => setSheet(null)} />}", replace: L(
    "      {sheet === 'mrcs' && <MrcsTab boot={p.boot} engine={engine} onClose={() => setSheet(null)} />}",
    "      {sheet === 'nerves' && <NerveMapTab boot={p.boot} engine={engine} onClose={() => setSheet(null)} />}") },
  { file: CHROME, marker: 'exportSelectionStl', find: "<button onClick={() => { setSheet(null); p.onTour(); }}>{nl ? 'Rondleiding' : 'Tour'}</button>", replace: L(
    "<button onClick={() => { void (engine as unknown as { exportSelectionStl(): Promise<string> }).exportSelectionStl().then((m) => window.alert(m)); }}>{nl ? '3D-print: selectie als STL' : '3D print: selection as STL'}</button>",
    "            <button onClick={() => { setSheet(null); p.onTour(); }}>{nl ? 'Rondleiding' : 'Tour'}</button>") },
];

let applied = 0, skipped = 0;
for (const p of PATCHES) {
  if (!fs.existsSync(p.file)) { console.log('::warning title=Patch 11::file missing: ' + p.file); continue; }
  const text = fs.readFileSync(p.file, 'utf8');
  if (text.includes(p.marker)) { skipped++; continue; }
  if (!text.includes(p.find)) { console.log('::warning title=Patch 11::cannot find in ' + p.file + ': ' + p.find.slice(0, 90)); continue; }
  fs.writeFileSync(p.file, text.replace(p.find, () => p.replace));
  applied++;
}
console.log('Patch 11: ' + applied + ' applied, ' + skipped + ' already there.');
