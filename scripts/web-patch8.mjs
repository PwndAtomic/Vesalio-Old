// Eighth browser patch: App.tsx hands the viewer engine to the page (window.__vesalioEngine), so the Extra menu (share link, ruler, drawing, layer peeling) can reach it.
// The engine itself is not changed. Skipped when the patch has already been applied.
import fs from 'node:fs';

const NL = String.fromCharCode(10);
const L = (...lines) => lines.join(NL);
const FILE = 'src/renderer/App.tsx';
const EXPOSE = '  useEffect(() => { (window as unknown as { __vesalioEngine?: unknown }).__vesalioEngine = engine; }, [engine]); // web-patch8: used by the Extra menu';

const PATCHES = [
  {
    marker: '__vesalioEngine',
    find: '  useEffect(() => { engine?.setReducedMotion(reduce); }, [engine, reduce]);',
    replace: L('  useEffect(() => { engine?.setReducedMotion(reduce); }, [engine, reduce]);', EXPOSE),
  },
  {
    marker: '__vesalioEngine',
    find: "  const { stageRef, labelRef, engine, state } = useViewer(boot, dark ? 'dark' : 'light', onReport);",
    replace: L("  const { stageRef, labelRef, engine, state } = useViewer(boot, dark ? 'dark' : 'light', onReport);", EXPOSE),
  },
];

let applied = 0, skipped = 0;
if (!fs.existsSync(FILE)) console.log('::warning title=Web patch 8::file missing: ' + FILE);
else {
  let text = fs.readFileSync(FILE, 'utf8');
  for (const p of PATCHES) {
    if (text.includes(p.marker)) { skipped++; continue; }
    if (!text.includes(p.find)) continue;
    text = text.replace(p.find, () => p.replace);
    applied++;
  }
  if (!text.includes('__vesalioEngine')) console.log('::warning title=Web patch 8::cannot find the place to expose the engine in App.tsx');
  fs.writeFileSync(FILE, text);
}
console.log('Web patch 8: ' + applied + ' applied, ' + skipped + ' already there.');
