// Phone patch 1 (iPhone and Android app): Move mode in the More sheet.
// The engine part (setMoveMode, resetMoves, dragging a part with a finger) comes from web-patch12.mjs, which is imported before this one in vite.ios.config.ts.
// More > Move parts: on = dragging a part with one finger moves that part loose (dragging empty space still turns the view); a button on the screen turns it off again.
// More > Put moved parts back: everything returns to its place. Moves are only for display and are not saved.
import fs from 'node:fs';

const NL = String.fromCharCode(10);
const FILE = 'src/renderer/ui/PhoneChrome.tsx';

const PATCHES = [
  {
    marker: 'const [moving, setMoving]',
    find: 'const [switching, setSwitching] = useState<ModelId | null>(null);',
    replace: 'const [switching, setSwitching] = useState<ModelId | null>(null);' + NL + '  const [moving, setMoving] = useState(false);' + NL + '  const moveApi = engine as unknown as { setMoveMode(on: boolean): void; resetMoves(): void };',
  },
  {
    marker: "{nl ? 'Onderdelen verplaatsen' : 'Move parts'}",
    find: "<button onClick={() => { setSheet(null); setModelOpen(true); }}>{nl ? 'Model wisselen' : 'Switch model'}",
    replace: [
      "<button onClick={() => { const on = !moving; setMoving(on); moveApi.setMoveMode(on); setSheet(null); }}>{nl ? 'Onderdelen verplaatsen' : 'Move parts'}<em>{moving ? (nl ? 'aan' : 'on') : (nl ? 'uit' : 'off')}</em></button>",
      "            <button onClick={() => { moveApi.resetMoves(); setSheet(null); }}>{nl ? 'Verplaatste onderdelen terugzetten' : 'Put moved parts back'}</button>",
      "            <button onClick={() => { setSheet(null); setModelOpen(true); }}>{nl ? 'Model wisselen' : 'Switch model'}",
    ].join(NL),
  },
  {
    marker: 'Verplaatsen aan',
    find: "<nav className=\"tabbar\" aria-label={nl ? 'Hoofdmenu' : 'Main menu'}>",
    replace: [
      '{moving && (',
      "        <button className=\"chip on\" style={{ position: 'fixed', right: 12, top: 'calc(env(safe-area-inset-top, 0px) + 64px)', zIndex: 30 }} onClick={() => { setMoving(false); moveApi.setMoveMode(false); }}>{nl ? 'Verplaatsen aan \u00b7 tik om te stoppen' : 'Move on \u00b7 tap to stop'}</button>",
      '      )}',
      "      <nav className=\"tabbar\" aria-label={nl ? 'Hoofdmenu' : 'Main menu'}>",
    ].join(NL),
  },
];

let applied = 0, skipped = 0;
if (!fs.existsSync(FILE)) console.log('::warning title=Phone patch 1::file missing: ' + FILE);
else {
  let text = fs.readFileSync(FILE, 'utf8');
  for (const p of PATCHES) {
    if (text.includes(p.marker)) { skipped++; continue; }
    if (!text.includes(p.find)) { console.log('::warning title=Phone patch 1::cannot find in ' + FILE + ': ' + p.find.slice(0, 90)); continue; }
    text = text.replace(p.find, () => p.replace);
    applied++;
  }
  fs.writeFileSync(FILE, text);
}
console.log('Phone patch 1: ' + applied + ' applied, ' + skipped + ' already there.');
