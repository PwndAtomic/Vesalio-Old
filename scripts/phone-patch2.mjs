// Phone patch 2: the model stays visible above the panel of the Course, the nerve maps and the other tabs, and folding the panel no longer resets the model. See scripts/lib/phone-patch2-core.mjs.
import fs from 'node:fs';
import { PATCHES, applyPatches } from './lib/phone-patch2-core.mjs';

const r = applyPatches(PATCHES, (f) => (fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : null), (f, t) => fs.writeFileSync(f, t), (m) => console.log('::warning title=Phone patch 2::' + m));
console.log('Phone patch 2: ' + r.applied + ' applied, ' + r.skipped + ' already there.');
