// Design system step 3, in the build: coral becomes a real accent colour and the default one (the palette itself is in src/renderer/theme/theme.ts).
// Four small text replacements: the type of the accent names, the default in the Windows/web settings, the default in the iPhone settings, and the fallback in themeBoot.
// People who already chose an accent keep it. A text that cannot be found is reported as a warning. Loaded from global-patch3.mjs, so in every build.
import fs from 'node:fs';

const PATCHES = [
  { file: 'src/shared/types.ts', marker: "'coral' | 'teal'", find: "export type AccentName = 'teal' |", replace: "export type AccentName = 'coral' | 'teal' |" },
  { file: 'src/main/settings.ts', marker: "accent: 'coral'", find: "accent: 'teal'", replace: "accent: 'coral'" },
  { file: 'src/renderer/ios/osteoShim.ts', marker: "accent: 'coral'", find: "accent: 'teal'", replace: "accent: 'coral'" },
  { file: 'src/renderer/extras/themeBoot.ts', marker: ": 'coral') as AccentId", find: ": 'teal') as AccentId", replace: ": 'coral') as AccentId" },
];

let applied = 0, skipped = 0;
for (const p of PATCHES) {
  if (!fs.existsSync(p.file)) { console.log('::warning title=Coral patch::file missing: ' + p.file); continue; }
  const text = fs.readFileSync(p.file, 'utf8');
  if (text.includes(p.marker)) { skipped++; continue; }
  if (!text.includes(p.find)) { console.log('::warning title=Coral patch::cannot find in ' + p.file + ': ' + p.find); continue; }
  fs.writeFileSync(p.file, text.replace(p.find, () => p.replace));
  applied++;
}
console.log('Coral patch: ' + applied + ' applied, ' + skipped + ' already there.');
