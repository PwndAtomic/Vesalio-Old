// Bundles the Electron main process and preload script into dist-electron/ with esbuild.
import { build } from 'esbuild';

const common = {
  bundle: true,
  platform: 'node',
  target: 'node20',
  format: 'cjs',
  external: ['electron'],
  sourcemap: false,
  logLevel: 'info',
};

await build({ ...common, entryPoints: ['src/main/main.ts'], outfile: 'dist-electron/main.cjs' });
await build({ ...common, entryPoints: ['src/main/preload.ts'], outfile: 'dist-electron/preload.cjs' });
console.log('Main process and preload built.');
