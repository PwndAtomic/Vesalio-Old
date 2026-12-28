// The rating popup (src/renderer/extras/rate.tsx) and the install card (extras/installHint.ts) are wired in here, so no other file has to be retyped:
//  - main.tsx: starts the 60 second timer once the app is idle,
//  - About.tsx: next to the feedback button, a button "What do you think of the app?", a button "Share the app" and a button "Get the app",
//  - Dialogs.tsx (Settings): a block "Share and feedback" with Rate, Send feedback, Share the app and Get the app.
// Loaded from global-patch3.mjs, so in every build. A text that cannot be found is reported as a warning.
import fs from 'node:fs';

const NL = String.fromCharCode(10);
const MAIN = 'src/renderer/main.tsx';
const ABOUT = 'src/renderer/ui/About.tsx';
const DIALOGS = 'src/renderer/ui/Dialogs.tsx';

const ABOUT_FN_FIND = `const feedback = (): void => { onClose(); void import('../extras/feedback').then((m) => m.openFeedback()); };`;
const ABOUT_FN_REPLACE = [
  ABOUT_FN_FIND,
  `  const rate = (): void => { onClose(); void import('../extras/rate').then((m) => m.openRate()); };`,
  `  const share = (): void => { void import('../extras/rate').then((m) => m.shareApp()); };`,
  `  const install = (): void => { onClose(); void import('../extras/installHint').then((m) => m.showInstallHelp()); };`,
].join(NL);

const ABOUT_BTN_FIND = `{nl ? 'Feedback of klacht sturen' : 'Send feedback or a complaint'}</button></dd></div>`;
const ABOUT_BTN_REPLACE = `{nl ? 'Feedback of klacht sturen' : 'Send feedback or a complaint'}</button> <button className="chip" style={{ marginTop: 8 }} onClick={rate}>{nl ? 'Wat vind je van de app?' : 'What do you think of the app?'}</button> <button className="chip" style={{ marginTop: 8 }} onClick={share}>{nl ? 'App delen' : 'Share the app'}</button> <button className="chip" style={{ marginTop: 8 }} onClick={install}>{nl ? 'App downloaden of installeren' : 'Get or install the app'}</button></dd></div>`;

const SET_FIND = `<div className="modal-foot"><button className="primary" onClick={onClose}>{t(lang, 'doneWord')}</button></div>`;
const SET_REPLACE = [
  `<h4>{nl ? 'Delen en feedback' : 'Share and feedback'}</h4>`,
  `        <div className="form-row"><span>{nl ? 'Wat vind je van de app?' : 'What do you think of the app?'}</span><span className="btn-row">`,
  `          <button className="chip" onClick={() => { onClose(); void import('../extras/rate').then((m) => m.openRate()); }}>{nl ? 'Beoordelen' : 'Rate'}</button>`,
  `          <button className="chip" onClick={() => { onClose(); void import('../extras/feedback').then((m) => m.openFeedback()); }}>{nl ? 'Feedback sturen' : 'Send feedback'}</button>`,
  `          <button className="chip" onClick={() => { void import('../extras/rate').then((m) => m.shareApp()); }}>{nl ? 'App delen' : 'Share the app'}</button>`,
  `          <button className="chip" onClick={() => { onClose(); void import('../extras/installHint').then((m) => m.showInstallHelp()); }}>{nl ? 'App downloaden' : 'Get the app'}</button></span></div>`,
  `        ` + SET_FIND,
].join(NL);

// builds that already carry the first version of these buttons (without the install button) get it added
const ABOUT_ADD_FIND = `onClick={share}>{nl ? 'App delen' : 'Share the app'}</button></dd></div>`;
const ABOUT_ADD_REPLACE = `onClick={share}>{nl ? 'App delen' : 'Share the app'}</button> <button className="chip" style={{ marginTop: 8 }} onClick={install}>{nl ? 'App downloaden of installeren' : 'Get or install the app'}</button></dd></div>`;

const PATCHES = [
  { file: MAIN, marker: 'extras/rate', find: 'startInstallHint(); });', replace: `startInstallHint(); void import('./extras/rate').then((m) => m.startRatePrompt()); });` },
  { file: ABOUT, marker: 'const rate = ', find: ABOUT_FN_FIND, replace: ABOUT_FN_REPLACE },
  { file: ABOUT, marker: 'onClick={rate}', find: ABOUT_BTN_FIND, replace: ABOUT_BTN_REPLACE },
  { file: DIALOGS, marker: 'extras/rate', find: SET_FIND, replace: SET_REPLACE },
];

let applied = 0, skipped = 0;
for (const p of PATCHES) {
  if (!fs.existsSync(p.file)) { console.log('::warning title=Rate patch::file missing: ' + p.file); continue; }
  const text = fs.readFileSync(p.file, 'utf8');
  if (text.includes(p.marker)) { skipped++; continue; }
  if (!text.includes(p.find)) { console.log('::warning title=Rate patch::cannot find in ' + p.file + ': ' + p.find.slice(0, 90)); continue; }
  fs.writeFileSync(p.file, text.replace(p.find, () => p.replace));
  applied++;
}
// a source that already has the share button but not the install button: add the install button
if (fs.existsSync(ABOUT)) {
  const text = fs.readFileSync(ABOUT, 'utf8');
  if (text.includes('onClick={share}') && !text.includes('onClick={install}') && text.includes(ABOUT_ADD_FIND)) {
    fs.writeFileSync(ABOUT, text.replace(ABOUT_ADD_FIND, () => ABOUT_ADD_REPLACE).replace(`const share = (): void => { void import('../extras/rate').then((m) => m.shareApp()); };`, () => `const share = (): void => { void import('../extras/rate').then((m) => m.shareApp()); };` + NL + `  const install = (): void => { onClose(); void import('../extras/installHint').then((m) => m.showInstallHelp()); };`));
    applied++;
  }
}
console.log('Rate patch: ' + applied + ' applied, ' + skipped + ' already there.');
