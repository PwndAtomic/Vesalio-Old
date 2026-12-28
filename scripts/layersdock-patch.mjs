// Layers dock, in the build: the Layers panel is no longer a tab of the left panel in the browser (PC) layout, it is its own dock on the right (ui/LayersDock.tsx).
// Five small changes in ui/WebExtras.tsx: the import, a hook in the rail, the two places of the Layers button of the rail (it opens and closes the dock instead of the left panel), and the dock itself next to the right-hand controls.
// The left panel keeps its Layers tab for the other layouts; where the dock exists it shows a short note instead (see layersDock.css). Nothing is written unless all five places are found; a text that cannot be found is a warning.
import fs from 'node:fs';

const FILE = 'src/renderer/ui/WebExtras.tsx';
const JOBS = [
  ["import { NerveMapTab } from './NerveMapTab';", "import { NerveMapTab } from './NerveMapTab';\nimport { LayersDock, toggleLayersDock, useLayersDock } from './LayersDock';"],
  ["const nl = p.lang === 'nl';", "const nl = p.lang === 'nl';\n  const dockOpen = useLayersDock();"],
  ["className={p.open && p.tab === id && !p.quizActive ? 'on' : ''} aria-pressed={p.open && p.tab === id}", "className={(id === 'layers' ? dockOpen : p.open && p.tab === id) && !p.quizActive ? 'on' : ''} aria-pressed={id === 'layers' ? dockOpen : p.open && p.tab === id}"],
  ["disabled={p.quizActive} onClick={() => p.onTab(id)}><Ico name={id} /></button>", "disabled={p.quizActive} onClick={() => (id === 'layers' ? toggleLayersDock() : p.onTab(id))}><Ico name={id} /></button>"],
  ["<WebRight lang={lang} engine={engine} vs={vs} />", "<WebRight lang={lang} engine={engine} vs={vs} />\n      <LayersDock lang={lang} boot={boot} engine={engine} vs={vs} />"],
];

if (!fs.existsSync(FILE)) console.log('::warning title=Layers dock patch::file missing: ' + FILE);
else {
  let text = fs.readFileSync(FILE, 'utf8');
  if (text.includes('LayersDock')) console.log('Layers dock patch: already applied.');
  else {
    let applied = 0;
    for (const [find, replace] of JOBS) {
      if (!text.includes(find)) { console.log('::warning title=Layers dock patch::cannot find in ' + FILE + ': ' + find.slice(0, 80)); continue; }
      text = text.replace(find, () => replace); applied++;
    }
    if (applied === JOBS.length) { fs.writeFileSync(FILE, text); console.log('Layers dock patch: ' + applied + ' changes applied.'); }
    else console.log('::warning title=Layers dock patch::not applied: only ' + applied + ' of ' + JOBS.length + ' places were found, so the file is left as it was.');
  }
}
