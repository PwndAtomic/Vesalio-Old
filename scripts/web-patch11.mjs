// Eleventh browser patch (PC site only): what you see when you click a structure.
// The earlier patches leave the engine like this (ios-patch11): the clicked structure at full strength, its region at 30 %, and EVERY other structure of EVERY layer at 13 % ("the rest of the body stays faintly visible").
// With all layers loaded that is hundreds of half-transparent muscles, nerves and vessels on top of each other: a pink pile with flickering lines where surfaces overlap.
// Now: the clicked structure at full strength; the parts of its region that lie close to it (within about twice its own size, at least 8 cm) as light ghosts (18 %);
// of the rest of the body only the skeleton stays faintly visible (13 %), so you still see where you are; the glow on the clicked part is a little over a third as strong.
// The phone build is not changed. This script runs after the other patches, so it searches for the text they leave behind.
import fs from 'node:fs';

const NL = String.fromCharCode(10);
const ENGINE = 'src/renderer/viewer/engine.ts';

const PATCHES = [
  {
    marker: 'web-patch11: skeleton only',
    find: '!this.detailRequested) return 0.13;',
    replace: "!this.detailRequested) return e.layer === 'skeleton' ? 0.13 : 0; /* web-patch11: skeleton only */",
  },
  {
    marker: '(web-patch11)',
    find: 'return 0.3; // context dims more so the selected part stands out',
    replace: 'return 0.18; // context dims more so the selected part stands out (web-patch11)',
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
