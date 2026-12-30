// Static, crawlable pages for individual anatomical structures (muscles, nerves, vessels), generated for each deployment next to the guides of seo-build.mjs.
// Only structures with a real, verified description get a page: no template text, nothing marked UNVERIFIED, no group entries. Every text is escaped.
// Per language a page exists only when that language has a description of at least MIN_TEXT characters.
// Paths: structure/<layer>/<slug>/ (English) and nl/anatomie/structuren/<layer-nl>/<slug>/ (Dutch); each layer has an overview page that links to all of its pages.
// sitemap.xml becomes a sitemap index (sitemap-guides.xml = the old list, plus one file per layer). Switch off with SEO_STRUCTURES=0; choose layers with SEO_LAYERS=muscles,nerves,vessels.
import fs from 'node:fs';
import path from 'node:path';

const BRAND = 'Vesalio';
const DEFAULT_CANONICAL = 'https://pwndatomic.github.io/Vesalio/';
const MIN_TEXT = 80;
const LAYERS = {
  muscles: { en: 'Muscles', nl: 'Spieren', nlSlug: 'spieren', topicEn: 'learn/muscular-system/', topicNl: 'nl/anatomie/spieren/' },
  nerves: { en: 'Nerves', nl: 'Zenuwen', nlSlug: 'zenuwen', topicEn: 'learn/nervous-system/', topicNl: 'nl/anatomie/zenuwstelsel/' },
  vessels: { en: 'Blood vessels', nl: 'Bloedvaten', nlSlug: 'bloedvaten', topicEn: 'learn/blood-vessels/', topicNl: 'nl/anatomie/bloedvaten/' },
  skeleton: { en: 'Bones', nl: 'Botten', nlSlug: 'botten', topicEn: 'learn/skeletal-system/', topicNl: 'nl/anatomie/skelet/' },
};
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const json = (x) => JSON.stringify(x).replace(/</g, '\\u003c');
const slugify = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);
const cut = (s, n) => { const t = String(s ?? '').replace(/\s+/g, ' ').trim(); if (t.length <= n) return t; const c = t.slice(0, n - 1); return c.slice(0, Math.max(c.lastIndexOf(' '), n - 30)).trimEnd() + '\u2026'; };
const text = (v) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim() : '');

const CSS = 'html{color-scheme:light dark;font:16px/1.65 system-ui,sans-serif;background:#f6f7f8;color:#18242b}body{max-width:900px;margin:auto;padding:24px clamp(18px,4vw,48px) 48px}header{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;border-bottom:1px solid #c3ced1;padding-bottom:18px}header img{width:32px;height:32px;vertical-align:middle}a{color:#006d71;text-underline-offset:3px}a:focus-visible{outline:2px solid currentColor;outline-offset:3px}main{max-width:760px;margin:34px 0}h1{font-size:clamp(1.8rem,4vw,2.6rem);line-height:1.15;letter-spacing:-.02em}h2{font-size:1.25rem;margin-top:28px}p,li{max-width:72ch}.sub{opacity:.8;margin-top:-8px}.cta{display:inline-block;background:#08696c;color:#fff;padding:12px 20px;font-weight:650;text-decoration:none;border-radius:10px}dl{display:grid;grid-template-columns:max-content 1fr;gap:6px 18px}dt{font-weight:650}dd{margin:0}ul.links{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:6px 18px;list-style:none;padding:0}nav ul{display:flex;flex-wrap:wrap;list-style:none;gap:10px 18px;padding:0}footer{border-top:1px solid #c3ced1;padding-top:18px;font-size:.9rem}@media(prefers-color-scheme:dark){html{background:#151e24;color:#eef3f3}a{color:#7edade}.cta{background:#146b6d;color:#fff}header,footer{border-color:#435259}}';
const DISCLAIMER = {
  en: 'Educational use only. Anatomy data may be simplified or incomplete; use your course materials for assessment and never use this atlas for diagnosis.',
  nl: 'Alleen voor onderwijs. Anatomische gegevens kunnen vereenvoudigd of onvolledig zijn; gebruik je cursus voor toetsing en gebruik deze atlas nooit voor diagnose.',
};

function canonicalAddress(raw) {
  const url = new URL(raw || DEFAULT_CANONICAL);
  if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash) throw new Error('Invalid SITE_CANONICAL');
  return url.href.endsWith('/') ? url.href : url.href + '/';
}

function readJson(file) { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return null; } }

function loadRegions(root) {
  const raw = readJson(path.join(root, 'data', 'regions.json'));
  const list = Array.isArray(raw) ? raw : Array.isArray(raw?.regions) ? raw.regions : [];
  const map = new Map();
  for (const r of list) if (r && typeof r.id === 'string') map.set(r.id, r);
  return map;
}

const sideWord = (side, lang) => (side === 'dexter' ? (lang === 'nl' ? 'rechts' : 'right') : side === 'sinister' ? (lang === 'nl' ? 'links' : 'left') : '');
const hasText = (s, lang) => text(s.description?.[lang]).length >= MIN_TEXT;
const eligible = (s) => s && typeof s.id === 'string' && typeof s.latin === 'string' && s.latin.trim() && !s.members && s.verification !== 'UNVERIFIED' && s.descriptionSource !== 'template';

function collect(root, layerKey) {
  const raw = readJson(path.join(root, 'data', layerKey + '.json'));
  const list = Array.isArray(raw?.structures) ? raw.structures : [];
  const items = list.filter(eligible).filter((s) => hasText(s, 'en') || hasText(s, 'nl'))
    .sort((a, b) => (a.latin < b.latin ? -1 : a.latin > b.latin ? 1 : a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const used = new Set();
  return items.map((s) => {
    const base = slugify(s.latin + ' ' + (s.side && s.side !== 'midline' ? s.side : '')) || 'structure';
    let slug = base, n = 2;
    while (used.has(slug)) slug = base + '-' + n++;
    used.add(slug);
    return { s, slug, langs: ['en', 'nl'].filter((l) => hasText(s, l)) };
  });
}

export function prepareStructureSeo(root, rawCanonical = process.env.SITE_CANONICAL) {
  if (process.env.SEO_STRUCTURES === '0') { console.log('SEO structures: switched off'); return; }
  const canonical = canonicalAddress(rawCanonical);
  const href = (rel) => new URL(rel, canonical).href;
  const wanted = String(process.env.SEO_LAYERS || 'muscles,nerves,vessels').split(',').map((x) => x.trim()).filter((x) => LAYERS[x]);
  const regions = loadRegions(root);
  const dirOf = (layerKey, lang, slug) => (lang === 'nl' ? `nl/anatomie/structuren/${LAYERS[layerKey].nlSlug}/` : `structure/${layerKey}/`) + (slug ? slug + '/' : '');
  const regionName = (id, lang) => { const r = regions.get(id); return r ? text(lang === 'nl' ? r.dutch : r.english) || text(r.latin) : ''; };
  const nav = (lang) => wanted.map((k) => '<li><a href="' + href(dirOf(k, lang)) + '">' + esc(LAYERS[k][lang]) + '</a></li>').join('');

  const shell = ({ lang, title, desc, url, alternates, schema, body }) => {
    const alt = alternates.map(([l, u]) => '<link rel="alternate" hreflang="' + l + '" href="' + esc(u) + '">').join('') + (alternates.length ? '<link rel="alternate" hreflang="x-default" href="' + esc(alternates[0][1]) + '">' : '');
    return '<!doctype html><html lang="' + lang + '"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">'
      + '<title>' + esc(title) + '</title>\n<meta name="description" content="' + esc(desc) + '">\n<link rel="canonical" href="' + esc(url) + '">\n<meta name="robots" content="index, follow, max-image-preview:large">\n'
      + '<meta property="og:type" content="article"><meta property="og:title" content="' + esc(title) + '"><meta property="og:description" content="' + esc(desc) + '"><meta property="og:url" content="' + esc(url) + '"><meta property="og:site_name" content="Vesalio"><meta property="og:image" content="' + href('icon-512.png') + '"><meta name="twitter:card" content="summary">'
      + alt + '<link rel="icon" href="' + href('favicon.svg') + '" type="image/svg+xml"><style>' + CSS + '</style><script type="application/ld+json">' + json(schema) + '</script></head><body>'
      + '<header><a href="' + canonical + '"><img src="' + href('favicon.svg') + '" alt=""> <strong>Vesalio</strong></a>' + (alternates.length > 1 ? '<a href="' + esc(alternates.find(([l]) => l !== lang)[1]) + '" lang="' + (lang === 'nl' ? 'en' : 'nl') + '">' + (lang === 'nl' ? 'English' : 'Nederlands') + '</a>' : '') + '</header>'
      + '<main>' + body + '<h2>' + (lang === 'nl' ? 'Meer anatomie bestuderen' : 'Explore more anatomy') + '</h2><nav aria-label="' + (lang === 'nl' ? 'Studieonderwerpen' : 'Study topics') + '"><ul>' + nav(lang) + '</ul></nav></main>'
      + '<footer><p>' + esc(DISCLAIMER[lang]) + '</p><a href="' + canonical + '">Vesalio 3D</a></footer></body></html>';
  };
  const write = (rel, html) => { const dir = path.join(root, rel); fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, 'index.html'), html); };

  const sitemapFiles = [];
  const injected = [];
  let total = 0;
  for (const layerKey of wanted) {
    const L = LAYERS[layerKey];
    const items = collect(root, layerKey);
    if (items.length === 0) continue;
    const urls = [];
    const byLang = { en: items.filter((i) => i.langs.includes('en')), nl: items.filter((i) => i.langs.includes('nl')) };
    for (const lang of ['en', 'nl']) {
      const isNl = lang === 'nl';
      const mine = byLang[lang];
      if (mine.length === 0) continue;
      const byRegion = new Map();
      for (const it of mine) { const k = it.s.region ?? ''; const l = byRegion.get(k) ?? []; l.push(it); byRegion.set(k, l); }
      for (const it of mine) {
        const s = it.s;
        const url = href(dirOf(layerKey, lang, it.slug));
        const alternates = it.langs.map((l) => [l, href(dirOf(layerKey, l, it.slug))]);
        const dutch = text(s.dutch) && text(s.dutch) !== text(s.latin) ? text(s.dutch) : '';
        const side = sideWord(s.side, lang);
        const name = text(s.latin);
        const desc = text(s.description[lang]);
        const title = cut(name + (isNl && dutch ? ' \u2013 ' + dutch : isNl ? '' : dutch ? ' (' + dutch + ')' : ''), 52) + ' | ' + BRAND;
        const metaDesc = cut(desc, 155);
        const rows = [];
        const add = (label, v) => { const t = text(v); if (t) rows.push('<dt>' + esc(label) + '</dt><dd>' + esc(t) + '</dd>'); };
        add(isNl ? 'Latijnse naam' : 'Latin name', name);
        add(isNl ? 'Nederlandse naam' : 'Dutch name', dutch);
        add(isNl ? 'Zijde' : 'Side', side);
        add(isNl ? 'Regio' : 'Region', regionName(s.region, lang));
        add(isNl ? 'Oorsprong' : 'Origin', s.attachments?.origin);
        add(isNl ? 'Aanhechting' : 'Insertion', s.attachments?.insertion);
        add(isNl ? 'Functie' : 'Action', s.attachments?.action);
        add(isNl ? 'Innervatie' : 'Innervation', s.innervation);
        add(isNl ? 'Bloedvoorziening' : 'Blood supply', s.bloodSupply);
        add(isNl ? 'Verloop' : 'Course', s.course);
        if (Array.isArray(s.articulations) && s.articulations.length) add(isNl ? 'Articulaties' : 'Articulations', s.articulations.map(text).filter(Boolean).join(', '));
        const sib = byRegion.get(s.region ?? '') ?? [];
        const at = sib.indexOf(it);
        const related = [];
        for (let k = 1; k < sib.length && related.length < 8; k++) related.push(sib[(at + k) % sib.length]);
        const app = new URL(canonical);
        app.searchParams.set('structure', s.id);
        app.searchParams.set('q', name);
        const schema = {
          '@context': 'https://schema.org', '@type': 'WebPage', name: name, description: metaDesc, url, inLanguage: lang,
          isPartOf: { '@type': 'WebSite', name: BRAND, url: canonical },
          breadcrumb: { '@type': 'BreadcrumbList', itemListElement: [
            { '@type': 'ListItem', position: 1, name: BRAND, item: canonical },
            { '@type': 'ListItem', position: 2, name: L[lang], item: href(dirOf(layerKey, lang)) },
            { '@type': 'ListItem', position: 3, name: name, item: url },
          ] },
        };
        const body = '<p class="sub"><a href="' + href(dirOf(layerKey, lang)) + '">' + esc(L[lang]) + '</a></p><h1>' + esc(name) + (side ? ' <small>(' + esc(side) + ')</small>' : '') + '</h1>'
          + (dutch && isNl ? '<p class="sub">' + esc(dutch) + '</p>' : '')
          + '<p>' + esc(desc) + '</p>'
          + '<p><a class="cta" href="' + esc(app.href) + '">' + (isNl ? 'Bekijk in 3D' : 'View in 3D') + '</a></p>'
          + '<h2>' + (isNl ? 'Gegevens' : 'Details') + '</h2><dl>' + rows.join('') + '</dl>'
          + (related.length ? '<h2>' + (isNl ? 'Verwante structuren in dezelfde regio' : 'Related structures in the same region') + '</h2><ul class="links">' + related.map((r) => '<li><a href="' + href(dirOf(layerKey, lang, r.slug)) + '" lang="la">' + esc(text(r.s.latin)) + '</a></li>').join('') + '</ul>' : '');
        write(dirOf(layerKey, lang, it.slug), shell({ lang, title, desc: metaDesc, url, alternates, schema, body }));
        urls.push(url);
        total++;
      }
      // the overview page of this layer: links to every page, grouped by first letter
      const hubUrl = href(dirOf(layerKey, lang));
      const hubAlt = [['en', href(dirOf(layerKey, 'en'))], ['nl', href(dirOf(layerKey, 'nl'))]].filter(([l]) => byLang[l].length > 0);
      const groups = new Map();
      for (const it of mine) { const k = (text(it.s.latin)[0] || '#').toUpperCase(); const l = groups.get(k) ?? []; l.push(it); groups.set(k, l); }
      const hubTitle = (isNl ? L.nl + ' \u2013 alle structuren' : L.en + ' \u2013 all structures') + ' | ' + BRAND;
      const hubDesc = isNl ? `Overzicht van ${mine.length} anatomische structuren (${L.nl.toLowerCase()}) met naam, ligging en beschrijving.` : `Overview of ${mine.length} anatomical structures (${L.en.toLowerCase()}) with name, location and description.`;
      const hubBody = '<h1>' + esc(isNl ? L.nl + ': alle structuren' : L.en + ': all structures') + '</h1><p>' + esc(hubDesc) + '</p><p><a class="cta" href="' + canonical + '">' + (isNl ? 'Open gratis 3D-atlas' : 'Open free 3D atlas') + '</a></p>'
        + [...groups.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([k, l]) => '<h2>' + esc(k) + '</h2><ul class="links">' + l.map((r) => '<li><a href="' + href(dirOf(layerKey, lang, r.slug)) + '" lang="la">' + esc(text(r.s.latin)) + '</a></li>').join('') + '</ul>').join('');
      write(dirOf(layerKey, lang), shell({ lang, title: hubTitle, desc: hubDesc, url: hubUrl, alternates: hubAlt.length > 1 ? hubAlt : [], schema: { '@context': 'https://schema.org', '@type': 'CollectionPage', name: hubTitle, url: hubUrl, inLanguage: lang, isPartOf: { '@type': 'WebSite', name: BRAND, url: canonical } }, body: hubBody }));
      urls.push(hubUrl);
      // a link from the existing topic page to the overview
      const topicFile = path.join(root, isNl ? L.topicNl : L.topicEn, 'index.html');
      if (fs.existsSync(topicFile)) {
        let h = fs.readFileSync(topicFile, 'utf8');
        if (!h.includes('vesalio-structures')) {
          const block = '<!-- vesalio-structures --><h2>' + (isNl ? 'Alle structuren' : 'All structures') + '</h2><p><a href="' + hubUrl + '">' + esc(isNl ? `Bekijk alle ${mine.length} ${L.nl.toLowerCase()} met beschrijving` : `Browse all ${mine.length} ${L.en.toLowerCase()} with descriptions`) + '</a></p>';
          h = h.replace('<h2>' + (isNl ? 'Meer anatomie bestuderen' : 'Explore more anatomy') + '</h2>', block + '<h2>' + (isNl ? 'Meer anatomie bestuderen' : 'Explore more anatomy') + '</h2>');
          fs.writeFileSync(topicFile, h);
          injected.push(topicFile);
        }
      }
    }
    const file = 'sitemap-structures-' + layerKey + '.xml';
    fs.writeFileSync(path.join(root, file), '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + urls.map((u) => '<url><loc>' + esc(u) + '</loc></url>').join('\n') + '</urlset>\n');
    sitemapFiles.push(file);
  }
  if (sitemapFiles.length === 0) { console.log('SEO structures: no pages (no eligible structures)'); return; }
  // sitemap.xml becomes an index; the old list moves to sitemap-guides.xml
  const old = path.join(root, 'sitemap.xml');
  if (fs.existsSync(old)) {
    const xml = fs.readFileSync(old, 'utf8');
    if (xml.includes('<urlset')) fs.writeFileSync(path.join(root, 'sitemap-guides.xml'), xml);
  }
  const all = [...(fs.existsSync(path.join(root, 'sitemap-guides.xml')) ? ['sitemap-guides.xml'] : []), ...sitemapFiles];
  fs.writeFileSync(old, '<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + all.map((f) => '<sitemap><loc>' + esc(href(f)) + '</loc></sitemap>').join('\n') + '</sitemapindex>\n');
  console.log('SEO structures: ' + total + ' pages in ' + sitemapFiles.length + ' layers, ' + injected.length + ' guide pages linked');
}
