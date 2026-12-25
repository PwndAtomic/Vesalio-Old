// Fourteenth set of patches: tapping a label no longer makes the other labels disappear. The labels that were showing (for example the parts of a joint)
// stay while you tap through them; they only change when you select something outside that group.
import fs from 'node:fs';

const NL = String.fromCharCode(10);
const ENGINE = 'src/renderer/viewer/engine.ts';
const L = (...lines) => lines.join(NL);

const PATCHES = [
  { file: ENGINE, marker: 'private labelCohort', find: 'private dotPick: string | null = null;', replace: 'private dotPick: string | null = null;' + NL + '  private labelCohort = new Set<string>(); // the parts whose names are showing: they stay when you tap one of them' },
  { file: ENGINE, marker: 'this.labelCohort = keepCohort', find: 'if (this.dotFor !== this.selectionId) { this.dotFor = this.selectionId; this.dotPick = null; }', replace: L(
    'if (this.dotFor !== this.selectionId) {',
    '      const next = this.selectionId;',
    '      const keepCohort = next !== null && this.labelCohort.has(next);',
    '      this.labelCohort = keepCohort ? this.labelCohort : new Set<string>(next ? [next, ...this.selectionMembers] : []);',
    '      this.dotFor = next; this.dotPick = null;',
    '    }') },
  { file: ENGINE, marker: 'this.labelCohort.has(e.id)', find: 'const picked = e.id === this.selectionId || this.selectionMembers.has(e.id);', replace: 'const picked = e.id === this.selectionId || this.selectionMembers.has(e.id) || this.labelCohort.has(e.id);' },
];

let applied = 0, skipped = 0;
for (const p of PATCHES) {
  if (!fs.existsSync(p.file)) { console.log('::warning title=Patch 14::file missing: ' + p.file); continue; }
  const text = fs.readFileSync(p.file, 'utf8');
  if (text.includes(p.marker)) { skipped++; continue; }
  if (!text.includes(p.find)) { console.log('::warning title=Patch 14::cannot find in ' + p.file + ': ' + p.find.slice(0, 90)); continue; }
  fs.writeFileSync(p.file, text.replace(p.find, () => p.replace));
  applied++;
}
console.log('Patch 14: ' + applied + ' applied, ' + skipped + ' already there.');
