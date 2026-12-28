// Phone patch 3: the info panel of the phone layout gets the same three handlers as the computer layout.
// ios-patch.mjs builds the phone screen with <InfoPanel ... onClose={...} /> and no onPick, onMark or onClearMark, so on the phone the buttons "Markeer in 3D" / "Markeer zenuw in 3D" / "Mark muscles in 3D"
// (Wikidata block and the Connections block) and every name in those blocks did nothing: the components call onMark?.() and onPick?.() and a missing handler is silently skipped.
// The handlers are the ones the computer layout uses in App.tsx: goToStructure, markStructures and clearMarking. They are only added when App.tsx has all three; otherwise a warning is written and nothing changes.
// Loaded from global-patch3.mjs (which ios-patch26.mjs loads), after ios-patch.mjs has made the phone screen.
import fs from 'node:fs';

const APP = 'src/renderer/App.tsx';
const MARKER = 'info={<InfoPanel onPick=';
const FIND = 'info={<InfoPanel lang={lang}';
const REPLACE = 'info={<InfoPanel onPick={(id) => void goToStructure(id, false)} onMark={(ids) => void markStructures(ids)} onClearMark={clearMarking} lang={lang}';

if (!fs.existsSync(APP)) console.log('::warning title=Phone patch 3::file missing: ' + APP);
else {
  const text = fs.readFileSync(APP, 'utf8');
  if (text.includes(MARKER)) console.log('Phone patch 3: 0 applied, 1 already there.');
  else if (!text.includes(FIND)) console.log('::warning title=Phone patch 3::cannot find in ' + APP + ': ' + FIND);
  else if (!/const markStructures\b/.test(text) || !/const clearMarking\b/.test(text) || !/\bgoToStructure\b/.test(text)) console.log('::warning title=Phone patch 3::App.tsx has no markStructures, clearMarking or goToStructure: nothing changed');
  else {
    fs.writeFileSync(APP, text.replace(FIND, () => REPLACE));
    console.log('Phone patch 3: 1 applied, 0 already there.');
  }
}
