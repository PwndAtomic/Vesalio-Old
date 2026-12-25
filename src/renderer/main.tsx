import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/inter'; // bundled font (no CDN): the app works fully offline
import { App } from './App';
import { installWebShim } from './ios/osteoShim';
import { startProfile } from './profile';
import './styles.css';

if (!('osteo' in window)) installWebShim(); // iPhone build: no Electron, the same API is provided by the web view
const container = document.getElementById('root');
if (!container) throw new Error('Root element not found');
createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
startProfile(); // local name and anonymous statistics (see profile.ts)
