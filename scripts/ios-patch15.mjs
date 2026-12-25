// Fifteenth set of patches: muscles that came out white. A muscle was treated as tendon when the word "fascia", "ligament" and so on appeared anywhere in its latin name, category or synonyms;
// now only the latin name decides, and only when it starts with such a word. The glossy and sheen settings that came with the Z-Anatomy files are toned down so a red muscle does not shine white.
// Also: the box that asks for a Dutch name is only shown in the Dutch version.
import fs from 'node:fs';

const TISSUE = 'src/renderer/viewer/tissue.ts';
const INFO = 'src/renderer/ui/InfoPanel.tsx';
const PATCHES = [
  { file: TISSUE, marker: 's.latin)) return 0xf0e6d2', find: 'if (/tendo|tendin|aponeur|fascia|retinacul|raphe|linea alba|ligament|vagina/i.test(text)) return 0xf0e6d2;', replace: 'if (/^(tendo|tendines|tendin|aponeurosis|fascia|retinacul|raphe|linea alba|vagina|ligament)|\\btendo\\b|\\baponeur/i.test(s.latin)) return 0xf0e6d2;' },
  { file: TISSUE, marker: 'ph.sheenColor.set(0x7a3a34)', find: 'if (ph.isMeshPhysicalMaterial) { ph.transmission = 0; ph.attenuationDistance = Infinity; }', replace: 'if (ph.isMeshPhysicalMaterial) { ph.transmission = 0; ph.attenuationDistance = Infinity; ph.clearcoat = Math.min(ph.clearcoat, 0.12); ph.sheen = Math.min(ph.sheen, 0.2); ph.sheenColor.set(0x7a3a34); ph.iridescence = 0; ph.specularIntensity = Math.min(ph.specularIntensity, 0.6); }' + String.fromCharCode(10) + '    mat.roughness = Math.max(mat.roughness, 0.5);' },
  { file: INFO, marker: "if (lang !== 'nl') return null;", find: '  return (' + String.fromCharCode(10) + '    <form className="dutch-edit"', replace: "  if (lang !== 'nl') return null; // no Dutch-name box in the English version" + String.fromCharCode(10) + '  return (' + String.fromCharCode(10) + '    <form className="dutch-edit"' },
];

let applied = 0, skipped = 0;
for (const p of PATCHES) {
  if (!fs.existsSync(p.file)) { console.log('::warning title=Patch 15::file missing: ' + p.file); continue; }
  const text = fs.readFileSync(p.file, 'utf8');
  if (text.includes(p.marker)) { skipped++; continue; }
  if (!text.includes(p.find)) { console.log('::warning title=Patch 15::cannot find in ' + p.file + ': ' + p.find.slice(0, 90)); continue; }
  fs.writeFileSync(p.file, text.replace(p.find, () => p.replace));
  applied++;
}
console.log('Patch 15: ' + applied + ' applied, ' + skipped + ' already there.');
