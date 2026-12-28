// Global patch 3 (all builds): the title in the header of the MRCS tab. global-patch2 looked for the text ": 'MRCS-notities')" (with a closing bracket), but the source has ": 'MRCS-notities'," (a comma),
// so that line was never found and the English interface kept the Dutch title. This patch replaces the exact text that is in the source, and does not depend on other patches (it reads the language of the page itself).
// Loaded from ios-patch26.mjs. A text that cannot be found is reported as a warning. It also loads phone-patch3.mjs (the info panel of the phone layout gets its mark and pick handlers),
// mark-patch.mjs (Mark in 3D only marks what exists), rate-patch.mjs (the rating popup, install card and tour, with their buttons in Settings and About),
// coral-patch.mjs (coral is a real accent colour and the default), round-patch.mjs (rounding round 1: corners snap to the shared scale)
// and round2-patch.mjs (rounding round 2: font sizes snap to the scale, minimum 12 px).
import fs from 'node:fs';
import './phone-patch3.mjs';
import './mark-patch.mjs';
import './rate-patch.mjs';
import './coral-patch.mjs';
import './round-patch.mjs';
import './round2-patch.mjs';

const MRCS = 'src/renderer/ui/MrcsTab.tsx';
const FIND = ": 'MRCS-notities',";
const REPLACE = ": (document.documentElement.lang === 'en' ? 'MRCS notes' : 'MRCS-notities'),";

if (!fs.existsSync(MRCS)) console.log('::warning title=Global patch 3::file missing: ' + MRCS);
else {
  const text = fs.readFileSync(MRCS, 'utf8');
  if (text.includes(REPLACE) || text.includes("? 'MRCS notes'")) console.log('Global patch 3: 0 applied, 1 already there.');
  else if (!text.includes(FIND)) console.log('::warning title=Global patch 3::cannot find in ' + MRCS + ': ' + FIND);
  else {
    fs.writeFileSync(MRCS, text.replace(FIND, () => REPLACE));
    console.log('Global patch 3: 1 applied, 0 already there.');
  }
}
