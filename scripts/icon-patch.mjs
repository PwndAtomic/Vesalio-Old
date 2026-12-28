// Design system phase 6, in the build: the arrows that were typed characters become real line icons like the rest.
// The Atlas / Anatomy Standard arrows (the characters < and > in the next/previous buttons) and the fold button of the course and nerve-map headers (the characters for a small down / up arrow)
// become SVG chevrons of the same style as the back arrow (line icon, round ends, stroke 1.8; the thickness itself comes from icons.css). Skipped when already applied; nothing is changed in a file that has none of these.
import fs from 'node:fs';
import path from 'node:path';

const DIR = 'src/renderer/ui';
const S = (d) => `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="${d}" /></svg>`;
const LEFT = S('m15 5-7 7 7 7'), RIGHT = S('m9 5 7 7-7 7'), DOWN = S('m6 9 6 6 6-6'), UP = S('m6 15 6-6 6 6');

if (!fs.existsSync(DIR)) console.log('::warning title=Icon patch::folder missing: ' + DIR);
else {
  let files = 0, edits = 0;
  for (const f of fs.readdirSync(DIR).filter((x) => x.endsWith('.tsx'))) {
    const file = path.join(DIR, f);
    const text = fs.readFileSync(file, 'utf8');
    let n = 0;
    const out = text
      .replace(/>\u2039<\/button>/g, () => { n++; return '>' + LEFT + '</button>'; })
      .replace(/>\u203a<\/button>/g, () => { n++; return '>' + RIGHT + '</button>'; })
      .replace(/\{open \? '\u2304' : '\u2303'\}/g, () => { n++; return '{open ? ' + DOWN + ' : ' + UP + '}'; });
    if (out !== text) { fs.writeFileSync(file, out); files++; edits += n; console.log('Icon patch: ' + f + ': ' + n + ' arrows replaced.'); }
  }
  console.log('Icon patch: ' + edits + ' arrows in ' + files + ' files.');
}
