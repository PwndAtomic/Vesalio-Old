// Fourteenth browser patch.
// 1. The last step of the 3D tour ("Lagen weghalen" / "Peel the layers") pointed at the left panel; it now points at the round layers button at the bottom left (and at the layer panel when it is open).
// 2. A new visitor sees no open bars: the left panel and the info panel start closed (the info panel still opens by itself when a structure is picked, the rail opens both).
// 3. With the left panel closed the tour card sits on the left, next to the rail, so it does not cover the turn and zoom buttons on the right.
import fs from 'node:fs';

const TOUR = 'src/renderer/extras/tour3d.ts';
const APP = 'src/renderer/App.tsx';
const FAB = "const f = document.querySelector('.web-layers-fab'); ";
const PATCHES = [
  {
    file: TOUR,
    marker: "focus: () => { const f = document.querySelector('.web-layers-fab');",
    find: "focus: () => { const s = document.querySelector('.sidebar'); return s ? [s] : [...document.querySelectorAll('.float-toolbar .ft-btn')].slice(0, 1); },",
    replace: "focus: () => { " + FAB + "if (f && f.getBoundingClientRect().width > 4) return [f, ...document.querySelectorAll('.web-layers-dock.is-open')]; const s = document.querySelector('.sidebar'); return s ? [s] : [...document.querySelectorAll('.float-toolbar .ft-btn')].slice(0, 1); },",
  },
  {
    file: TOUR,
    marker: "rings: () => { const f = document.querySelector('.web-layers-fab');",
    find: "rings: () => { const s = document.querySelector('.sidebar'); return s ? [] : [...document.querySelectorAll('.float-toolbar .ft-btn')].slice(0, 1); },",
    replace: "rings: () => { " + FAB + "if (f && f.getBoundingClientRect().width > 4) return [f]; const s = document.querySelector('.sidebar'); return s ? [] : [...document.querySelectorAll('.float-toolbar .ft-btn')].slice(0, 1); },",
  },
  {
    file: TOUR,
    marker: 'Open Lagen met de ronde knop linksonder',
    find: "nl: 'Open Lagen links (op een telefoon: onderaan)', en: 'Open Layers on the left (on a phone: at the bottom)'",
    replace: "nl: 'Open Lagen met de ronde knop linksonder (op een telefoon: onderaan)', en: 'Open Layers with the round button at the bottom left (on a phone: at the bottom)'",
  },
  {
    file: APP,
    marker: 'infoOpen: false }));',
    find: 'infoOpen: window.innerWidth > 760 }));',
    replace: 'infoOpen: false }));',
  },
  {
    file: APP,
    marker: 'useState(false); // browser version: every bar starts closed',
    find: 'useState(() => window.innerWidth > 760); // on a phone the side panels start closed',
    replace: 'useState(false); // browser version: every bar starts closed',
  },
  {
    file: TOUR,
    marker: "const left = s.id !== 'layers' && (sbRight >= 280 || !sb);",
    find: "const left = s.id !== 'layers' && sbRight >= 280;",
    replace: "const left = s.id !== 'layers' && (sbRight >= 280 || !sb);",
  },
  {
    file: TOUR,
    marker: 'left && sbRight >= 280 ? sbRight - 24 : 380',
    find: 'left ? sbRight - 24 : 380',
    replace: 'left && sbRight >= 280 ? sbRight - 24 : 380',
  },
  {
    file: TOUR,
    marker: "'left:' + (sb ? 12 : 72) + 'px;right:auto'",
    find: "(left ? 'left:12px;right:auto' : 'right:12px;left:auto')",
    replace: "(left ? 'left:' + (sb ? 12 : 72) + 'px;right:auto' : 'right:12px;left:auto')",
  },
];

let applied = 0, there = 0;
for (const p of PATCHES) {
  if (!fs.existsSync(p.file)) { console.log('::warning title=Web patch 14::file missing: ' + p.file); continue; }
  const text = fs.readFileSync(p.file, 'utf8');
  if (text.includes(p.marker)) { there++; continue; }
  if (!text.includes(p.find)) { console.log('::warning title=Web patch 14::cannot find in ' + p.file + ': ' + p.find.slice(0, 80)); continue; }
  fs.writeFileSync(p.file, text.replace(p.find, () => p.replace));
  applied++;
}
console.log('Web patch 14: ' + applied + ' applied, ' + there + ' already there.');
