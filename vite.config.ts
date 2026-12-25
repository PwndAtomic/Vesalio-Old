import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';
import './scripts/ios-patch27.mjs'; // the project name (Vesalio) in every text of the source

// Renderer build. Output goes to dist/renderer and is served by the app through the osteo://app/ protocol.
export default defineConfig({
  root: path.resolve(__dirname, 'src/renderer'),
  publicDir: path.resolve(__dirname, 'public'),
  base: './',
  plugins: [react()],
  build: {
    outDir: path.resolve(__dirname, 'dist/renderer'),
    emptyOutDir: true,
    target: 'chrome130',
    sourcemap: false,
    chunkSizeWarningLimit: 1500,
  },
});
