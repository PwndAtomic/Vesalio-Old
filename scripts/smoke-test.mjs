// Smoke test: launches the BUILT app (release/win-unpacked), loads the model (or flagged fallback),
// checks that the 3D scene renders real pixels, and closes. Exit code 1 fails the build.
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import os from 'node:os';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const cfg = JSON.parse(fs.readFileSync('app.config.json', 'utf8'));

// Prefer the packaged exe; fall back to the dev Electron binary + built sources (non-Windows or --dev).
const unpacked = path.resolve('release', 'win-unpacked', cfg.fileSafeName + '.exe');
let command, args;
if (fs.existsSync(unpacked) && !process.argv.includes('--dev')) {
  command = unpacked; args = [];
  console.log('Smoke test target: packaged app ' + unpacked);
} else {
  command = require('electron'); args = ['.'];
  console.log('Smoke test target: electron . (packaged exe not found or --dev given)');
}
args.push('--smoke-test', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader');

const child = spawn(command, args, { stdio: ['ignore', 'pipe', 'pipe'] });
let out = '';
child.stdout.on('data', (d) => { out += d.toString(); process.stdout.write(d); });
child.stderr.on('data', (d) => { process.stderr.write(d); });

const killer = setTimeout(() => { console.error('Smoke test: timeout after 90 s, killing app.'); child.kill(); }, 90000);

child.on('error', (e) => { console.error('Smoke test: cannot start app: ' + e.message); process.exit(1); });
// On failure, print the tail of the app's own log (the smoke run keeps its data in the temp folder, named after the process id).
function printAppLog() {
  try {
    const dir = path.join(os.tmpdir(), cfg.dataFolderName + '-smoke-' + child.pid, 'logs');
    const newest = fs.readdirSync(dir).map((f) => ({ f, t: fs.statSync(path.join(dir, f)).mtimeMs })).sort((a, b) => b.t - a.t)[0];
    if (newest) console.error(`--- last lines of ${path.join(dir, newest.f)} ---\n` + fs.readFileSync(path.join(dir, newest.f), 'utf8').split(/\r?\n/).slice(-60).join('\n'));
  } catch { /* no log available */ }
}

child.on('exit', (code) => {
  clearTimeout(killer);
  const line = out.split(/\r?\n/).find((l) => l.startsWith('SMOKE_RESULT '));
  if (!line) { console.error('SMOKE TEST FAILED: app exited (code ' + code + ') without reporting a result.'); process.exit(1); }
  const result = JSON.parse(line.slice('SMOKE_RESULT '.length));
  console.log('\nSmoke result: ' + JSON.stringify(result, null, 2));
  if (!result.ok) { console.error('SMOKE TEST FAILED: ' + result.message); printAppLog(); process.exit(1); }
  if (result.fallbackSkeleton) console.warn('NOTE: the flagged FALLBACK skeleton was rendered because the real skeleton model is missing. This is not the final result.');
  console.log('SMOKE TEST PASSED');
  process.exit(0);
});
