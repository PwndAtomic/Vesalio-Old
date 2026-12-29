import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';
import fs from 'node:fs';
import './scripts/ios-patch.mjs'; // applies the iPhone changes (tab bar layout, camera, touch) to the shared source before it is built
import './scripts/ios-patch2.mjs'; // the separate BodyParts3D model: makes its files and the switch between the two models
import './scripts/ios-patch3.mjs'; // atlas: more directions, direction labels, picture cache
import './scripts/ios-patch4.mjs'; // Anatomy Standard pages from the public data repository
import './scripts/ios-patch5.mjs'; // labels (visible parts only, dots, full names), tight atlas pictures, lightbox, joints and ligaments
import './scripts/ios-patch6.mjs'; // thumbnails and short names in the atlas lists
import './scripts/ios-patch7.mjs'; // Cursus (labs of Anatomy Studio) and the engine methods it needs
import './scripts/ios-patch8.mjs'; // lightbox alignment, zoom limit, Cursus under Leren, everyday names in search
import './scripts/ios-patch9.mjs'; // CT slices, ear viewer, plain Dutch sentences in the info panel
import './scripts/ios-patch10.mjs'; // MRCS notes under Leren
import './scripts/ios-patch11.mjs'; // skeleton fills the screen, tap behaviour, STL export, nerve maps, polish
import './scripts/ios-patch12.mjs'; // Z-Anatomy colours
import './scripts/ios-patch13.mjs'; // Study mode fits the body by height in the free part of the screen
import './scripts/ios-patch14.mjs'; // labels stay when you tap one of them
import './scripts/ios-patch15.mjs'; // muscles no longer white, no Dutch-name box in English
import './scripts/ios-patch16.mjs'; // tissue colours of Live Anatomy Atlas, small view cube
import './scripts/ios-patch17.mjs'; // atlas views with anatomical directions, source line, credits
import './scripts/ios-patch18.mjs'; // Lescursus under Leren, content policy for Anatomy Standard, the camera rig
import './scripts/ios-patch20.mjs'; // content policy: the statistics service and the version file
import './scripts/ios-patch21.mjs'; // Settings, Profile
import './scripts/ios-patch22.mjs'; // credit line in About (last, over every file)
import './scripts/ios-patch23.mjs'; // turning: no cursor parallax, no pull back to the middle on a grab
import './scripts/ios-patch25.mjs'; // a click on empty space clears the selection
import './scripts/ios-patch26.mjs'; // phone: zoom in Study mode, closer Study fit, start view of the whole body
import './scripts/web-patch8.mjs'; // the engine is reachable for the Extra menu (share link, ruler, drawing, layer peeling)
import './scripts/web-patch10.mjs'; // OLED black and compact layout in Settings
import './scripts/web-patch12.mjs'; // Move mode in the engine (the dock button belongs to the computer layout)
import './scripts/phone-patch1.mjs'; // phone: Move parts in the More sheet
import './scripts/global-patch1.mjs'; // all builds: no Dutch in English texts, dots only on the selection, nerve and vessel colours
import './scripts/global-patch2.mjs'; // all builds: no Dutch in the English MRCS notes and nerve maps (last)
import './scripts/phone-patch2.mjs'; // phone: the model stays visible above the Course / nerve map panel, and folding the panel keeps what the course shows
import './scripts/mobile-patch1.mjs'; // phone layer behind ?m2=1 and the touch guard (last of all patches that touch PhoneChrome and guards)

const appVersion = ((): string => { try { return String(JSON.parse(fs.readFileSync('app.config.json', 'utf8')).version || ''); } catch { return ''; } })();

// iPhone build: the same renderer, built for Safari and written to www/ (Capacitor's web folder).
export default defineConfig({
  root: path.resolve(__dirname, 'src/renderer'),
  publicDir: path.resolve(__dirname, 'public'),
  base: './',
  plugins: [react()],
  define: { __OSTEO_BUILD__: JSON.stringify('app'), __OSTEO_APP__: JSON.stringify(appVersion) },
  build: {
    outDir: path.resolve(__dirname, 'www'), emptyOutDir: true, target: 'safari17', sourcemap: false, chunkSizeWarningLimit: 2500,
    rollupOptions: {
      output: {
        manualChunks(id: string) {
          if (id.includes('node_modules/react-dom/') || id.includes('node_modules/react/') || id.includes('node_modules/scheduler/')) return 'react';
          if (id.includes('node_modules/three/')) return 'three';
          return undefined;
        },
      },
    },
  },
});
