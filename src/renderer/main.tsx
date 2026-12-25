import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/inter'; // bundled font (no CDN): the app works fully offline
import { App } from './App';
import { installWebShim } from './ios/osteoShim';
import { startProfile } from './profile';
import { startUpdates } from './updates';
import { installGuards } from './guards';
import { mountStudyHub } from './study/StudyHub';
import { mountExtras } from './extras/extras';
import { startZoomSettings } from './extras/zoomSettings';
import './styles.css';
import './tools2.css'; // the Tools panel: grouped cards and switches (after every other style sheet)
import './align.css'; // alignment pass over the whole interface (last)

declare const __OSTEO_BUILD__: string | undefined;

if (!('osteo' in window)) installWebShim(); // iPhone build: no Electron, the same API is provided by the web view
installGuards(); // a pinch zooms the 3D window, not the page
const container = document.getElementById('root');
if (!container) throw new Error('Root element not found');
createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
startProfile(); // anonymous statistics (see profile.ts)
startUpdates(); // looks for a newer version every 90 seconds (see updates.ts)
mountStudyHub(); // Study+: spaced repetition, exam, notes (see study/StudyHub.tsx)
mountExtras(); // Extra menu: share link, ruler, drawing, layer peeling (see extras/extras.tsx)
startZoomSettings(); // computer: zoom speed of the wheel and the touchpad pinch, set in Settings

// Website only (https): keep the app and the models for offline use. Not in the Windows app or the phone apps (they carry everything themselves).
if ('serviceWorker' in navigator && location.protocol === 'https:' && !navigator.userAgent.includes('Electron')) {
  const build = typeof __OSTEO_BUILD__ === 'string' ? __OSTEO_BUILD__ : 'dev';
  window.addEventListener('load', () => { navigator.serviceWorker.register('./sw.js?b=' + encodeURIComponent(build)).catch(() => undefined); });
}
