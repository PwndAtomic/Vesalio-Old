// Thirteenth browser patch: when the models are hosted on another address (environment variable MODEL_BASE, see scripts/web-prepare.mjs), the content policy of the page lets it fetch them from there.
// Only that one address is added to connect-src, and only when MODEL_BASE is set; without it nothing changes. Runs last, after the other patches that touch the content policy.
import fs from 'node:fs';

const HTML = 'src/renderer/index.html';
const raw = String(process.env.MODEL_BASE || '').trim();
if (raw) {
  let origin = '';
  try { const u = new URL(raw); if (u.protocol === 'https:') origin = u.origin; } catch { /* not an address */ }
  if (!origin) console.log('::warning title=Web patch 13::MODEL_BASE is not a valid https address: ' + raw);
  else if (!fs.existsSync(HTML)) console.log('::warning title=Web patch 13::file missing: ' + HTML);
  else {
    let text = fs.readFileSync(HTML, 'utf8');
    if (text.includes('connect-src') && text.split('connect-src')[1].split(';')[0].includes(origin)) console.log('Web patch 13: 0 applied, 1 already there.');
    else if (!text.includes("connect-src 'self'")) console.log("::warning title=Web patch 13::cannot find in " + HTML + ": connect-src 'self'");
    else {
      text = text.replace("connect-src 'self'", () => "connect-src 'self' " + origin);
      fs.writeFileSync(HTML, text);
      console.log('Web patch 13: 1 applied (' + origin + ').');
    }
  }
}
