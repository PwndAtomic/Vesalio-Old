import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';
import fs from 'node:fs';
import './scripts/ios-patch.mjs'; // shared viewer fixes (camera fit, touch, labels)
import './scripts/ios-patch2.mjs'; // the separate BodyParts3D model
import './scripts/ios-patch3.mjs'; // atlas: more directions, picture cache
import './scripts/ios-patch4.mjs'; // Anatomy Standard pages from the public data repository
import './scripts/ios-patch5.mjs'; // labels, atlas pictures, lightbox
import './scripts/ios-patch6.mjs'; // thumbnails and short names
import './scripts/ios-patch7.mjs'; // Cursus and its engine methods
import './scripts/ios-patch8.mjs'; // lightbox, zoom limit, everyday names in search
import './scripts/ios-patch9.mjs'; // CT slices, ear viewer, plain sentences
import './scripts/ios-patch10.mjs'; // MRCS notes
import './scripts/ios-patch11.mjs'; // skeleton fills the screen, tap behaviour, STL export, nerve maps
import './scripts/ios-patch12.mjs'; // Z-Anatomy colours
import './scripts/ios-patch13.mjs'; // Study mode fits the body by height in the free part of the screen
import './scripts/ios-patch14.mjs'; // labels stay when you tap one of them
import './scripts/ios-patch15.mjs'; // muscles no longer white, no Dutch-name box in English
import './scripts/ios-patch16.mjs'; // tissue colours of Live Anatomy Atlas, camera methods
import './scripts/ios-patch17.mjs'; // atlas views with anatomical directions, source line, credits
import './scripts/ios-patch18.mjs'; // Lescursus, content policy for Anatomy Standard, the camera rig
import './scripts/ios-patch20.mjs'; // content policy: the statistics service and the version file
import './scripts/ios-patch21.mjs'; // Settings, Profile
import './scripts/web-patch.mjs'; // browser version: dock with the extra tools, side panels, Anatomy Standard switch
import './scripts/web-patch2.mjs'; // browser version: look of Anatomy Studio
import './scripts/web-patch3.mjs'; // browser version: PC layout, pads and keys
import './scripts/web-patch4.mjs'; // browser version: light studio stage, light theme by default, content policy
import './scripts/web-patch5.mjs'; // browser version: faster 3D window, labels clear of the panels, picture viewer
import './scripts/web-patch6.mjs'; // browser version: compass in the right dock, Lescursus in the Learn menu
import './scripts/ios-patch22.mjs'; // credit line in About (last, over every file)
import './scripts/ios-patch23.mjs'; // turning: no cursor parallax, no pull back to the middle on a grab
import './scripts/ios-patch25.mjs'; // a click on empty space clears the selection
import './scripts/ios-patch26.mjs'; // phone: zoom in Study mode, closer Study fit, start view of the whole body
import './scripts/web-patch7.mjs'; // computer: faster zoom
import './scripts/web-patch8.mjs'; // the engine is reachable for the Extra menu
import './scripts/web-patch9.mjs'; // computer: zoom sliders in Settings
import './scripts/web-patch10.mjs'; // OLED black and compact layout in Settings
import './scripts/web-patch11.mjs'; // computer: a clicked structure shows only nearby parts as faint ghosts
import './scripts/web-patch12.mjs'; // computer: Move mode, drag parts loose
import './scripts/global-patch1.mjs'; // all builds: no Dutch in English texts, dots only on the selection, nerve and vessel colours
import './scripts/global-patch2.mjs'; // all builds: no Dutch in the English MRCS notes and nerve maps (last)
import './scripts/phone-patch2.mjs'; // phone: the model stays visible above the Course / nerve map panel, and folding the panel keeps what the course shows
import './scripts/web-patch13.mjs'; // browser version: with MODEL_BASE the content policy lets the page fetch the models from that address (last)
import './scripts/web-patch14.mjs'; // browser version: the last step of the 3D tour points at the round layers button
import './scripts/mobile-patch1.mjs'; // browser version: the new phone layer behind ?m2=1 (last of everything that touches PhoneChrome.tsx)

const appVersion = ((): string => { try { return String(JSON.parse(fs.readFileSync('app.config.json', 'utf8')).version || ''); } catch { return ''; } })();

// Browser build (GitHub Pages): the same renderer for computer screens, written to www-web/.
// three.js and React are separate files: they hardly change between versions, so the browser keeps them in its cache after an update.
export default defineConfig({
  root: path.resolve(__dirname, 'src/renderer'),
  publicDir: path.resolve(__dirname, 'public'),
  base: './',
  plugins: [react()],
  define: { __OSTEO_BUILD__: JSON.stringify(process.env.OSTEO_BUILD || 'dev'), __OSTEO_APP__: JSON.stringify(appVersion) },
  build: {
    outDir: path.resolve(__dirname, 'www-web'), emptyOutDir: true, target: 'es2022', sourcemap: false, chunkSizeWarningLimit: 2500,
    rollupOptions: {
      output: {
        manualChunks(id: string) {
          if (id.includes('node_modules/three/')) return 'three';
          if (id.includes('node_modules/react-dom/') || id.includes('node_modules/react/') || id.includes('node_modules/scheduler/')) return 'react';
          return undefined;
        },
      },
    },
  },
});
