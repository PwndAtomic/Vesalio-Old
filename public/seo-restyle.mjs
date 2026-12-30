// Gives every generated public page (the study guides under learn/ and nl/anatomie/ and the structure pages under structure/) the look of the app:
// the same quiet neutral palette, coral accent, 8 to 12 px corners and system font as src/renderer/theme/theme.ts. Dark by default (like the app), light when the visitor's system asks for it.
// Only the <style> block is replaced, so the markup, the headings and the links stay as they are. Pages that do not carry the old style marker are left alone.
import fs from 'node:fs';
import path from 'node:path';

export const SEO_CSS = ':root{color-scheme:dark light;--scene:#191b1e;--bg:#22252a;--fill:#2a2e34;--text:#f3f4f2;--muted:#939a96;--line:rgba(240,244,242,.09);--accent:#ffa691;--on-accent:#2a1511;--shadow:rgba(0,0,0,.5)}@media(prefers-color-scheme:light){:root{--scene:#f0f1f3;--bg:#fafafb;--fill:#f2f3f5;--text:#171918;--muted:#5c625f;--line:rgba(17,20,18,.09);--accent:#9c3e2e;--on-accent:#fff;--shadow:rgba(60,50,40,.16)}}*{box-sizing:border-box}html{background:var(--scene);color:var(--text);font:15px/1.6 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;-webkit-text-size-adjust:100%}body{margin:0;min-height:100vh;display:flex;flex-direction:column}a{color:var(--accent);text-underline-offset:3px}a:focus-visible{outline:2px solid var(--accent);outline-offset:2px;border-radius:4px}header{position:sticky;top:0;z-index:10;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px clamp(16px,4vw,32px);background:var(--bg);border-bottom:1px solid var(--line)}header a{color:var(--text);text-decoration:none;display:inline-flex;align-items:center;gap:10px;font-size:14px}header a+a{color:var(--muted);padding:5px 12px;border:1px solid var(--line);border-radius:999px;font-size:13px}header a+a:hover{color:var(--text)}header img{width:24px;height:24px}main{width:100%;max-width:760px;margin:0 auto;padding:clamp(28px,6vw,64px) clamp(16px,4vw,32px);flex:1}h1{font-size:clamp(1.75rem,4vw,2.4rem);line-height:1.15;font-weight:650;letter-spacing:-.02em;margin:0 0 .5em}h1 small{color:var(--muted);font-weight:400;font-size:.5em;letter-spacing:0}h2{font-size:12px;line-height:1.3;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:var(--muted);margin:2.6em 0 .9em}p,li{max-width:68ch}p{margin:0 0 1em}.sub{color:var(--muted)}ol{padding-left:1.3em;margin:0}ol li{margin:.5em 0;padding-left:.2em}ol li::marker{color:var(--muted)}.cta{display:inline-block;background:var(--accent);color:var(--on-accent);padding:10px 18px;font-weight:600;font-size:14px;text-decoration:none;border-radius:8px;margin-top:.4em}.cta:hover{filter:brightness(1.08)}.structure-links,ul.links{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:8px;list-style:none;padding:0;margin:0}.structure-links li,ul.links li{max-width:none;background:var(--bg);border:1px solid var(--line);border-radius:8px;padding:10px 14px}.structure-links li:hover,ul.links li:hover{border-color:var(--accent)}.structure-links a,ul.links a{color:var(--text);font-weight:500;text-decoration:none}.structure-links span{display:block;font-size:12px;color:var(--muted);font-style:italic}dl{display:grid;grid-template-columns:max-content 1fr;margin:0;background:var(--bg);border:1px solid var(--line);border-radius:12px;overflow:hidden}dt,dd{margin:0;padding:10px 16px;border-top:1px solid var(--line)}dt{color:var(--muted);font-size:13px;font-weight:500}dt:first-of-type,dt:first-of-type+dd{border-top:0}nav ul{display:flex;flex-wrap:wrap;gap:8px;list-style:none;padding:0;margin:0}nav li{max-width:none}nav a{display:inline-block;padding:6px 12px;background:var(--bg);border:1px solid var(--line);border-radius:999px;color:var(--text);font-size:13px;text-decoration:none}nav a:hover{border-color:var(--accent)}footer{width:100%;max-width:760px;margin:0 auto;padding:20px clamp(16px,4vw,32px) 40px;border-top:1px solid var(--line);color:var(--muted);font-size:12.5px}footer p{margin:0 0 .6em}footer a{color:var(--muted)}@media(max-width:520px){dl{grid-template-columns:1fr}dt{padding-bottom:0}dt+dd{border-top:0;padding-top:2px}}@media(prefers-reduced-motion:no-preference){a,.cta,li{transition:border-color 150ms,color 150ms,filter 150ms}}';

const ROOTS = ['learn', 'nl/anatomie', 'structure'];

function walk(dir, out) {
  if (!fs.existsSync(dir)) return;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (e.name === 'index.html') out.push(p);
  }
}

export function restyleSeoPages(root) {
  const files = [];
  for (const r of ROOTS) walk(path.join(root, r), files);
  let n = 0;
  for (const f of files) {
    const html = fs.readFileSync(f, 'utf8');
    if (!html.includes('<style>html{color-scheme:light dark')) continue;
    fs.writeFileSync(f, html.replace(/<style>[\s\S]*?<\/style>/, () => '<style>' + SEO_CSS + '</style>').replace('<meta name="viewport"', () => '<meta name="theme-color" content="#22252a" media="(prefers-color-scheme: dark)"><meta name="theme-color" content="#fafafb" media="(prefers-color-scheme: light)"><meta name="viewport"'));
    n++;
  }
  console.log('SEO restyle: ' + n + ' pages');
}
