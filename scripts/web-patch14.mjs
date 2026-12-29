// Fourteenth browser patch: the last step of the 3D tour ("Lagen weghalen" / "Peel the layers") pointed at the left panel, but in the browser version that panel only holds a short note
// ("De lagen kies je met de ronde knop linksonder."). The glowing frame and the rings now go to the round layers button at the bottom left (and to the layer panel when it is open).
// Without that button (a low window, where the rail button is used) the old behaviour stays. Changes only src/renderer/extras/tour3d.ts, only in the browser build.
import fs from 'node:fs';

const FILE = 'src/renderer/extras/tour3d.ts';
const FAB = "const f = document.querySelector('.web-layers-fab'); ";
const PATCHES = [
  {
    marker: "focus: () => { const f = document.querySelector('.web-layers-fab');",
    find: "focus: () => { const s = document.querySelector('.sidebar'); return s ? [s] : [...document.querySelectorAll('.float-toolbar .ft-btn')].slice(0, 1); },",
    replace: "focus: () => { " + FAB + "if (f && f.getBoundingClientRect().width > 4) return [f, ...document.querySelectorAll('.web-layers-dock.is-open')]; const s = document.querySelector('.sidebar'); return s ? [s] : [...document.querySelectorAll('.float-toolbar .ft-btn')].slice(0, 1); },",
  },
  {
    marker: "rings: () => { const f = document.querySelector('.web-layers-fab');",
    find: "rings: () => { const s = document.querySelector('.sidebar'); return s ? [] : [...document.querySelectorAll('.float-toolbar .ft-btn')].slice(0, 1); },",
    replace: "rings: () => { " + FAB + "if (f && f.getBoundingClientRect().width > 4) return [f]; const s = document.querySelector('.sidebar'); return s ? [] : [...document.querySelectorAll('.float-toolbar .ft-btn')].slice(0, 1); },",
  },
  {
    marker: 'Open Lagen met de ronde knop linksonder',
    find: "nl: 'Open Lagen links (op een telefoon: onderaan)', en: 'Open Layers on the left (on a phone: at the bottom)'",
    replace: "nl: 'Open Lagen met de ronde knop linksonder (op een telefoon: onderaan)', en: 'Open Layers with the round button at the bottom left (on a phone: at the bottom)'",
  },
];

if (!fs.existsSync(FILE)) console.log('::warning title=Web patch 14::file missing: ' + FILE);
else {
  let text = fs.readFileSync(FILE, 'utf8');
  let applied = 0, there = 0;
  for (const p of PATCHES) {
    if (text.includes(p.marker)) { there++; continue; }
    if (!text.includes(p.find)) { console.log('::warning title=Web patch 14::cannot find in ' + FILE + ': ' + p.find.slice(0, 80)); continue; }
    text = text.replace(p.find, () => p.replace);
    applied++;
  }
  if (applied) fs.writeFileSync(FILE, text);
  console.log('Web patch 14: ' + applied + ' applied, ' + there + ' already there.');
}
