// Reads the course of Anatomy Studio (MIT licence, https://github.com/PwndAtomic/anatomy-studio, a fork of anaba5is/anatomy-studio) and writes public/data-course/en.json:
// the course blocks with their readings and the labs of the male reference (steps, questions, mesh ids). Female labs are left out on purpose.
// It also copies the CT slices (public/ct) and the ear model (public/ear) for the CT and Oor screens.
// The Dutch text lives next to it in public/data-course/nl.json (written by hand) and is laid over the English one by the app.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { build } from 'esbuild';

const DIR = '.tmp-anatomy-studio';
const out = [];
const say = (s = '') => { out.push(s); console.log(s); };
fs.rmSync(DIR, { recursive: true, force: true });
execFileSync('git', ['clone', '--depth', '1', 'https://github.com/PwndAtomic/anatomy-studio.git', DIR], { stdio: 'inherit' });
const sha = execFileSync('git', ['-C', DIR, 'rev-parse', 'HEAD']).toString().trim();
const entry = path.join(DIR, '__course_entry.ts');
fs.writeFileSync(entry, "export { BLOCKS } from './app/course-content.ts';\nexport { PRACTICALS } from './app/practicals.ts';\n");

try {
  const res = await build({ entryPoints: [entry], bundle: true, platform: 'node', format: 'esm', write: false, logLevel: 'error', loader: { '.json': 'json' } });
  const mod = await import('data:text/javascript;base64,' + Buffer.from(res.outputFiles[0].text).toString('base64'));
  const male = mod.PRACTICALS.filter((l) => l.sex === 'male');
  const ids = new Set(male.map((l) => l.id));
  const blocks = mod.BLOCKS.map((b) => ({ ...b, lessons: b.lessons.filter((id) => ids.has(id)) })).filter((b) => b.lessons.length > 0);
  fs.mkdirSync('public/data-course', { recursive: true });
  fs.writeFileSync('public/data-course/en.json', JSON.stringify({ source: 'Anatomy Studio (MIT)', repo: 'https://github.com/anaba5is/anatomy-studio', sha, date: new Date().toISOString().slice(0, 10), blocks, labs: male }));
  const steps = male.reduce((n, l) => n + l.steps.length, 0), qs = male.reduce((n, l) => n + l.questions.length, 0);
  say(`Anatomy Studio ${sha.slice(0, 7)}: ${blocks.length} blocks, ${male.length} male labs, ${steps} steps, ${qs} questions.`);
  const kinds = {};
  for (const l of male) for (const s of [...l.steps.flatMap((x) => [...x.only, ...x.highlight]), ...l.questions.flatMap((x) => [...x.only, ...(x.correctIds ?? [])])]) { const k = /^FJ\d+M?$/.test(s) ? 'FJ (BodyParts3D)' : s.replace(/[0-9].*$/, '') || 'other'; kinds[k] = (kinds[k] ?? 0) + 1; }
  say('Mesh id kinds in the labs: ' + Object.entries(kinds).map(([k, v]) => `${k} ${v}`).join(', '));
  say('Labs: ' + male.map((l) => l.id).join(', '));
} catch (e) {
  say('Import failed: ' + (e instanceof Error ? e.stack : String(e)));
  process.exitCode = 1;
}
const copy = (from, to) => {
  const src = path.join(DIR, from);
  if (!fs.existsSync(src)) { say('Missing in the fork: ' + from); return; }
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.cpSync(src, to, { recursive: true });
  say('Copied ' + from + ' to ' + to);
};
copy('public/ct', 'public/ct');
copy('public/models/zanatomy-ear-male.bin.gz', 'public/ear/zanatomy-ear-male.bin.gz');
copy('app/male-ear.json', 'public/ear/male-ear.json');
fs.rmSync(DIR, { recursive: true, force: true });
if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, '## Course import\n' + out.join('\n') + '\n');
