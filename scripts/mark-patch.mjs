// Mark in 3D, in App.tsx: only structures that really exist in the viewer are marked, and the isolation shows exactly those.
// Before, markStructures passed [] as the "only" list and the ids as the marking; when none of the ids had an entry in the viewer, nothing was marked and the camera simply stayed on the whole body, without a word.
// Now the ids are filtered with engine.hasEntry (after the layers have been loaded) and a message is shown when none is left.
// Loaded from global-patch3.mjs, so in every build. A text that cannot be found is reported as a warning.
import fs from 'node:fs';

const APP = 'src/renderer/App.tsx';
const NL = String.fromCharCode(10);
const MARKER = 'const marked = list.map((s) => s.id).filter((id) => engine.hasEntry(id));';
const FIND = '    const marked = list.map((s) => s.id);' + NL + '    api.courseShow([], marked, marked, null);';
const REPLACE = [
  '    ' + MARKER,
  "    if (marked.length === 0) { setToast(lang === 'nl' ? 'Deze structuren zijn niet beschikbaar in het 3D-model.' : 'These structures are not available in the 3D model.'); return; }",
  '    api.courseShow(marked, marked, marked.slice(0, 1), null);',
].join(NL);

if (!fs.existsSync(APP)) console.log('::warning title=Mark patch::file missing: ' + APP);
else {
  const text = fs.readFileSync(APP, 'utf8');
  if (text.includes(MARKER)) console.log('Mark patch: 0 applied, 1 already there.');
  else if (!text.includes(FIND)) console.log('::warning title=Mark patch::cannot find in ' + APP + ': ' + FIND.slice(0, 90));
  else {
    fs.writeFileSync(APP, text.replace(FIND, () => REPLACE));
    console.log('Mark patch: 1 applied, 0 already there.');
  }
}
