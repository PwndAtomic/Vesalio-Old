// Eleventh browser patch (PC site only): what you see when you click a structure.
// Before: the clicked structure at full strength and EVERY other structure of its region at 62 % opacity. For a muscle the region is the whole muscular system (hundreds of parts),
// so the picture was a washed-out pile of half-transparent muscles with flickering lines where surfaces overlap, and the glow bleached the clicked muscle to pale blue-white.
// Now: the clicked structure at full strength, only the structures of its region that lie close to it (within about twice its own size, at least 8 cm) as faint ghosts (12 %),
// ghosts stay clickable, and the glow on the clicked part is a little over a third as strong. The phone build is not changed.
import fs from 'node:fs';

const NL = String.fromCharCode(10);
const ENGINE = 'src/renderer/viewer/engine.ts';

const PATCHES = [
  {
    marker: 'return 0.12; // web-patch11',
    find: 'if (this.contextSet && this.contextSet.has(e.id)) return 0.62;',
    replace: 'if (this.contextSet && this.contextSet.has(e.id)) return 0.12; // web-patch11: faint ghost',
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
    marker: 'e.pickable = eff > 0.08;',
    find: 'e.pickable = eff > 0.25;',
    replace: 'e.pickable = eff > 0.08;',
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
