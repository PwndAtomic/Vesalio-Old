import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/inter'; // bundled font (no CDN): the app works fully offline
// The deck-export bridge intentionally avoids loading the React viewer module.
import {atlasQuizLumoraUrl} from './lab/lumoraLink';
import { installWebShim } from './ios/osteoShim';
import { startProfile } from './profile';
import { startUpdates } from './updates';
import { installGuards } from './guards';
import { mountExtras } from './extras/extras';
import { startZoomSettings } from './extras/zoomSettings';
import { startAppearance } from './extras/appearance';
import { startThemeBoot } from './extras/themeBoot';
import { startModelSwitch } from './extras/modelSwitch';
import { startGhost } from './extras/ghost';
import { startInstallHint } from './extras/installHint';
import { startCrumbs } from './extras/crumbs';
import { startNetAware } from './extras/netAware';
import { startDataSaver } from './extras/dataSaver';
import { startMinimalMode } from './extras/minimalMode';
import './styles.css';
import './tools2.css'; // the Tools panel: grouped cards and switches (after every other style sheet)
import './align.css'; // alignment pass over the whole interface
import './polish2.css'; // polish pass: shared rules, themes, accessibility
import './switches.css'; // one on/off switch design
import './roomy.css'; // the roomy view mode (compact is in polish2.css)
import './icons.css'; // one icon style: the same line thickness at every size
import './ui/kit/kit.css'; // the shared UI kit: menu surface, ghost button, popup rows
import './panels.css'; // left layer list and right info panel: whole words, no sideways scrolling
import './crumbs.css'; // location bar: the most precise place in full, earlier levels behind an arrow
import './calm.css'; // the calm interface: flat surfaces, small corners, one accent, less noise (class vs-glass on the html element brings the glass back)
import './controls.css'; // controls like professional 3D software: flat toolbars, bottom viewer toolbar, thin sliders, underline tabs
import './refine.css'; // the refine pass (1.8.7): type scale, uniform toolbars, side panel hierarchy, one dialog design, minimal workspace
import './workspacePolish.css';
import './adaptiveTouch.css';
import './standalone.css'; // home-screen web app: no rubber-band scrolling (last)

declare const __OSTEO_BUILD__: string | undefined;

const studyParams=new URLSearchParams(location.search);
if(window.parent===window&&location.protocol==='https:'&&location.hostname==='pwndatomic.github.io'&&studyParams.get('start')==='quiz'&&!studyParams.has('structure')&&!studyParams.has('q')){
 let model=studyParams.get('model-set');try{if(!model)model=localStorage.getItem('osteo.modelSet');}catch{/* storage unavailable */}
 location.replace(atlasQuizLumoraUrl(model||'z-anatomy'));
}
const atlasEmbedded=window.parent!==window&&['lumora','atlas-quiz','atlas-flash','card','deck'].includes(studyParams.get('fc-view')||'');
if (!('osteo' in window)) installWebShim(); // iPhone build: no Electron, the same API is provided by the web view
const deckEmbedded=window.parent!==window&&studyParams.get('fc-view')==='deck';
if(deckEmbedded){void import('./lab/DeckExportEmbed').then(m=>m.startDeckExport(studyParams)).catch(()=>{const root=document.getElementById('root');if(root)root.textContent='Unable to load the deck. Please reload Anatavio.';});}else{
if(!atlasEmbedded)startNetAware(); // study embeds already force on-demand loading without writing native preferences
startDataSaver(); // model files that have not started downloading wait while the tab is hidden
if(atlasEmbedded){document.documentElement.classList.add('lumora-embedded');const theme=studyParams.get('theme');if(theme==='dark'||theme==='light')document.documentElement.dataset.theme=theme;}else{startThemeBoot();startAppearance();}
if(!atlasEmbedded){startModelSwitch();startGhost();startCrumbs();startMinimalMode();installGuards();}
const container = document.getElementById('root');
if (!container) throw new Error('Root element not found');
void import('./App').then(({App})=>createRoot(container).render(<StrictMode><App/></StrictMode>)).catch(()=>{container.textContent='Anatavio could not start. Reload the page to try again.';});
if(!atlasEmbedded)mountExtras(); // Extra menu: share link, ruler, drawing, layer peeling, views (see extras/)

// Everything that is not needed for the first picture waits until the browser is idle, so the 3D view appears sooner.
const idle = (fn: () => void): void => {
  const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number };
  if (w.requestIdleCallback) w.requestIdleCallback(fn, { timeout: 3000 }); else window.setTimeout(fn, 1200);
};
if(!atlasEmbedded)idle(() => { startProfile(); startUpdates(); startZoomSettings(); startInstallHint(); }); // anonymous statistics, update check, zoom speed, home-screen hint on iPhone
if(!atlasEmbedded)idle(() => { void import('./extras/undo').then((m) => m.startUndo()).catch(() => undefined); }); // undo and redo of viewer changes (Ctrl/Cmd+Z)
if(!atlasEmbedded)idle(() => { void import('./extras/structureMenu').then((m) => m.startStructureMenu()).catch(() => undefined); }); // context menu for structures (right-click, press and hold)
if(!atlasEmbedded)idle(() => { void import('./extras/panelResize').then((m) => m.startPanelResize()).catch(() => undefined); }); // resizable side panels with a saved width

// Study+ is a separate part of the code, loaded the first time it is opened (button in the Extra menu or Ctrl+Shift+L).
let studyLoading = false;
const loadStudy = (): void => {
  if (studyLoading) return;
  studyLoading = true;
  void import('./study/StudyHub').then((m) => {
    m.mountStudyHub();
    for (const ms of [150, 700]) window.setTimeout(() => window.dispatchEvent(new Event('vesalio:study')), ms);
  }).catch(()=>{studyLoading=false;});
};
window.addEventListener('vesalio:study', loadStudy);
window.addEventListener('keydown', (e) => {
  if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'l') { e.preventDefault(); loadStudy(); }
  if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'e') { e.preventDefault(); window.dispatchEvent(new Event('vesalio:extra')); }
});

// Website only (https): keep the app and the models for offline use. Not in the Windows app or the phone apps (they carry everything themselves).
if ('serviceWorker' in navigator && location.protocol === 'https:' && !navigator.userAgent.includes('Electron')) {
  const build = typeof __OSTEO_BUILD__ === 'string' ? __OSTEO_BUILD__ : 'dev';
  window.addEventListener('load', () => { navigator.serviceWorker.register('./sw.js?b=' + encodeURIComponent(build)).catch(() => undefined); });
}

}
