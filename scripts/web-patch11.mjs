// Eleventh browser patch (PC site only): what you see when you click a structure.
// History: the phone patches leave the engine so that, after a first click, the clicked structure is at full strength, its region at 30 % and EVERY other structure at 13 % opacity.
// On the PC with all layers loaded that is hundreds of half-transparent parts on top of each other: a pink pile with flickering lines. Hiding the rest (previous version of this patch) made the muscles disappear.
// Now: after a first click NOTHING disappears and nothing is half-transparent. Every visible part stays solid, but is darkened (multiplied colour):
//   the clicked part (and the members of a joint) at full colour, the parts of its region that lie close to it at 70 %, everything else at 38 %.
// The clicked part stands out by brightness (and a softer glow), without any see-through layers. A second click on it still shows the part alone (unchanged).
// The phone build is not changed. This script runs after the other patches, so it searches for the text they leave behind.
import fs from 'node:fs';

const NL = String.fromCharCode(10);
const ENGINE = 'src/renderer/viewer/engine.ts';

const PATCHES = [
  {
    marker: 'web-patch11: the rest stays',
    find: '!this.detailRequested) return 0.13;',
    replace: '!this.detailRequested) return 1; /* web-patch11: the rest stays, darkened (web-patch12) */',
  },
  {
    marker: '(web-patch11)',
    find: 'return 0.3; // context dims more so the selected part stands out',
    replace: 'return 1; // the region stays visible, darkened in applyEntry (web-patch11)',
  },
  {
    marker: 'web-patch11: nearby only',
    find: 'if (s) this.contextSet = new Set(this.index.structuresOfRegion(s.region).map((x) => x.id));',
    replace: [
      'if (s) { // web-patch11: nearby only',
      '          const sel = this.entries.get(t.id);',
      '          const near = sel && sel.meshes.length > 0 ? sel.baseCenter : null;',
      '          const lim = sel ? Math.max(0.08, sel.radius * 2.2) : 0;',
      '          this.contextSet = new Set(this.index.structuresOfRegion(s.region).filter((x) => { const en = this.entries.get(x.id); return !near || !en || en.meshes.length === 0 || en.baseCenter.distanceTo(near) < lim; }).map((x) => x.id));',
      '        }',
    ].join(NL),
  },
  {
    marker: 'selected && !fb ? e.glow.value * 0.4',
    find: 'm.emissiveIntensity = e.glow.value;',
    replace: 'm.emissiveIntensity = selected && !fb ? e.glow.value * 0.4 : e.glow.value;',
  },
  {
    marker: 'web-patch12: darken',
    find: 'm.depthWrite = !(transparent && eff < 0.55);',
    replace: [
      'm.depthWrite = !(transparent && eff < 0.55);',
      '      { // web-patch12: darken',
      "        const dimK = this.focus.kind === 'structure' && !this.isolatedIds && !this.detailRequested ? (selected || this.selectionMembers.has(e.id) ? 1 : this.contextSet && this.contextSet.has(e.id) ? 0.7 : 0.38) : 1;",
      '        const bc = (m.userData.baseColor as THREE.Color | undefined) ?? (m.userData.baseColor = m.color.clone());',
      '        m.color.copy(bc).multiplyScalar(dimK);',
      '      }',
    ].join(NL),
  },
];

let applied = 0, skipped = 0;
if (!fs.existsSync(ENGINE)) console.log('::warning title=Web patch 11::file missing: ' + ENGINE);
else {
  let text = fs.readFileSync(ENGINE, 'utf8');
  for (const p of PATCHES) {
    if (text.includes(p.marker)) { skipped++; continue; }
    if (!text.includes(p.find)) { console.log('::warning title=Web patch 11::cannot find in ' + ENGINE + ': ' + p.find.slice(0, 90)); continue; }
    text = text.replace(p.find, () => p.replace);
    applied++;
  }
  fs.writeFileSync(ENGINE, text);
}
console.log('Web patch 11: ' + applied + ' applied, ' + skipped + ' already there.');
