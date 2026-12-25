// Global patch 2 (all builds): no Dutch in the English interface for the MRCS notes and the nerve maps (the CT and ear sheets were rewritten directly).
// The language is the lang attribute of the page. In Dutch nothing changes. The nerve map and MRCS texts that come from the data are English already; this patch translates the interface around them.
// Searches for exact text in the two files; a line that cannot be found is reported as a warning and the rest still applies.
import fs from 'node:fs';

const MRCS = 'src/renderer/ui/MrcsTab.tsx';
const NERVE = 'src/renderer/ui/NerveMapTab.tsx';
const EN = "const en = document.documentElement.lang === 'en';";
const T = (en, nl) => `{en ? ${JSON.stringify(en)} : ${JSON.stringify(nl)}}`;

const ISSUES = [
  'The 3D model of this atlas comes from Z-Anatomy, which builds on BodyParts3D: one man, with simplified, too small or missing parts. What the authors list:',
  'Wall of the maxillary sinus: about 6 mm thick (up to 10 mm at the zygomatic bone), while averages are 2.3 to 4.6 mm.',
  'Chewing muscles too small: masseter 14 cm\u00b3 (average 30), medial pterygoid 6 cm\u00b3 (9), lateral pterygoid 4 cm\u00b3 (10).',
  'Bile ducts narrower than average, like other vessels in the model.',
  'Patellar ligament slightly thin at its lower end; the patella sits low, so the free part is shorter than normal.',
  'All four wisdom teeth are smaller than average, because the jaws are short.',
  'Small intestine is 1.9 m long in the model; in life about 3 m.',
  'Small-bowel loops extend up to 7 mm into surrounding parts (colon, appendix, greater omentum).',
  'Missing: female reproductive organs (the model is male) and small parts of the ankle and toes (the fibres of the inferior retinaculum of the fibular muscles and the tendon sheaths of the toes).',
  'Tendons are light pink on 311 of 483 muscle parts; the rest is fully red because little tendon is visible.',
];
const issuesJsx = '<div className="mr-en-box"><style>{"details.crs-sec > :not(summary):not(.mr-en-box){display:none}"}</style>' +
  '<p>' + ISSUES[0] + '</p><ul className="crs-obj">' + ISSUES.slice(1).map((x) => '<li>' + x + '</li>').join('') + '</ul>' +
  '<p className="crs-meta">Source: KNOWN_MODEL_ISSUES.md of Live Anatomy Atlas. This is about their model; your models may differ.</p>' +
  '<p><strong>Changes to the model</strong> (from MODEL_CHANGES.md):</p>' +
  '{changes === null ? <p className="crs-meta">Tap to load\u2026</p> : <pre className="mr-pre">{changes}</pre>}</div>';

const PATCHES = [
  // ---- MRCS notes
  { file: MRCS, find: 'const ce = engine as unknown as Eng;', replace: 'const ce = engine as unknown as Eng;\n  ' + EN },
  { file: MRCS, find: 'TYPE_NL[note.type] ?? pretty(note.type)', replace: '(en ? pretty(note.type) : TYPE_NL[note.type] ?? pretty(note.type))' },
  { file: MRCS, find: 'TYPE_NL[t] ?? pretty(t)', replace: '(en ? pretty(t) : TYPE_NL[t] ?? pretty(t))' },
  { file: MRCS, find: 'TYPE_NL[n.type] ?? pretty(n.type)', replace: '(en ? pretty(n.type) : TYPE_NL[n.type] ?? pretty(n.type))' },
  { file: MRCS, find: 'REL_NL[f.relation] ?? pretty(f.relation)', replace: '(en ? pretty(f.relation) : REL_NL[f.relation] ?? pretty(f.relation))' },
  { file: MRCS, find: 'FIELD_NL[d.field] ?? pretty(d.field)', replace: '(en ? pretty(d.field) : FIELD_NL[d.field] ?? pretty(d.field))' },
  { file: MRCS, find: 'aria-label="Terug"', replace: "aria-label={en ? 'Back' : 'Terug'}" },
  { file: MRCS, find: "aria-label={open ? 'Inklappen' : 'Uitklappen'}", replace: "aria-label={en ? (open ? 'Collapse' : 'Expand') : (open ? 'Inklappen' : 'Uitklappen')}" },
  { file: MRCS, find: 'aria-label="Sluiten"', replace: "aria-label={en ? 'Close' : 'Sluiten'}" },
  { file: MRCS, find: 'De notities zijn nog niet in de app gezet. Start de workflow \u201cMRCS import\u201d in de private repository en bouw de app opnieuw.', replace: T('The notes are not in the app yet. Run the \u201cMRCS import\u201d workflow in the private repository and build the app again.', 'De notities zijn nog niet in de app gezet. Start de workflow \u201cMRCS import\u201d in de private repository en bouw de app opnieuw.') },
  { file: MRCS, find: '>Toon in 3D<', replace: '>' + T('Show in 3D', 'Toon in 3D') + '<' },
  { file: MRCS, find: '>Met verbanden<', replace: '>' + T('With connections', 'Met verbanden') + '<' },
  { file: MRCS, find: '>Dit onderdeel zit niet in het model dat je nu gebruikt.<', replace: '>' + T('This part is not in the model you are using.', 'Dit onderdeel zit niet in het model dat je nu gebruikt.') + '<' },
  { file: MRCS, find: '>Verbanden<', replace: '>' + T('Connections', 'Verbanden') + '<' },
  { file: MRCS, find: '>Bron: {d.source}<', replace: ">{en ? 'Source' : 'Bron'}: {d.source}<" },
  { file: MRCS, find: '>Deze notities zijn Engels en door de makers nog als concept gemarkeerd (nog niet nagekeken door een docent). Gebruik ze om mee te studeren, niet als enige bron.<', replace: '>' + T('These notes are marked as draft by their authors (not yet reviewed by a teacher). Use them to study with, not as your only source.', 'Deze notities zijn Engels en door de makers nog als concept gemarkeerd (nog niet nagekeken door een docent). Gebruik ze om mee te studeren, niet als enige bron.') + '<' },
  { file: MRCS, find: '>Notitie niet gevonden.<', replace: '>' + T('Note not found.', 'Notitie niet gevonden.') + '<' },
  { file: MRCS, find: 'placeholder="Zoek op naam of Latijn"', replace: "placeholder={en ? 'Search by name or Latin' : 'Zoek op naam of Latijn'}" },
  { file: MRCS, find: '>Alles</button>{types', replace: ">{en ? 'All' : 'Alles'}</button>{types" },
  { file: MRCS, find: '{list.length} van {notes.length} notities', replace: "{list.length} {en ? 'of' : 'van'} {notes.length} {en ? 'notes' : 'notities'}" },
  { file: MRCS, find: 'Toon meer (', replace: "{en ? 'Show more' : 'Toon meer'} (" },
  { file: MRCS, find: "'Niet beschikbaar.'", replace: "(document.documentElement.lang === 'en' ? 'Not available.' : 'Niet beschikbaar.')", all: true },
  { file: MRCS, find: '<summary>Bekende fouten in het model</summary>', replace: '<summary>' + T('Known errors in the model', 'Bekende fouten in het model') + '</summary>{en && (' + issuesJsx + ')}' },
  { file: MRCS, find: 'Notities uit <a', replace: "{en ? 'Notes from' : 'Notities uit'} <a" },
  { file: MRCS, find: '</a> (zie de licentie van de makers). Alleen voor studie, niet voor klinische beslissingen.</p>', replace: '</a>' + T(" (see the authors' licence). For study only, not for clinical decisions.", ' (zie de licentie van de makers). Alleen voor studie, niet voor klinische beslissingen.') + '</p>' },
  { file: MRCS, find: ": 'MRCS-notities')", replace: ": (en ? 'MRCS notes' : 'MRCS-notities'))" },
  // ---- nerve maps
  { file: NERVE, find: 'const ce = engine as unknown as Eng;', replace: 'const ce = engine as unknown as Eng;\n  ' + EN },
  { file: NERVE, find: 'aria-label="Terug"', replace: "aria-label={en ? 'Back' : 'Terug'}" },
  { file: NERVE, find: "aria-label={open ? 'Inklappen' : 'Uitklappen'}", replace: "aria-label={en ? (open ? 'Collapse' : 'Expand') : (open ? 'Inklappen' : 'Uitklappen')}" },
  { file: NERVE, find: 'aria-label="Sluiten"', replace: "aria-label={en ? 'Close' : 'Sluiten'}" },
  { file: NERVE, find: 'De zenuwkaarten zijn nog niet in de app gezet. Start de workflow \u201cMRCS import\u201d in de private repository en bouw de app opnieuw.', replace: T('The nerve maps are not in the app yet. Run the \u201cMRCS import\u201d workflow in the private repository and build the app again.', 'De zenuwkaarten zijn nog niet in de app gezet. Start de workflow \u201cMRCS import\u201d in de private repository en bouw de app opnieuw.') },
  { file: NERVE, find: 'LEVEL_NL[node.level] ?? node.level', replace: '(en ? node.level.charAt(0).toUpperCase() + node.level.slice(1) : LEVEL_NL[node.level] ?? node.level)' },
  { file: NERVE, find: "['Wortels', node.roots]", replace: "[en ? 'Roots' : 'Wortels', node.roots]" },
  { file: NERVE, find: "['Hoe het misgaat', node.eponymOrMechanism]", replace: "[en ? 'How it goes wrong' : 'Hoe het misgaat', node.eponymOrMechanism]" },
  { file: NERVE, find: "['Motorisch', node.motorSummary]", replace: "[en ? 'Motor' : 'Motorisch', node.motorSummary]" },
  { file: NERVE, find: "['Gevoel', node.sensoryDeficit]", replace: "[en ? 'Sensation' : 'Gevoel', node.sensoryDeficit]" },
  { file: NERVE, find: "['Klinisch beeld', node.clinicalPicture]", replace: "[en ? 'Clinical picture' : 'Klinisch beeld', node.clinicalPicture]" },
  { file: NERVE, find: '>Toon zenuw<', replace: '>' + T('Show nerve', 'Toon zenuw') + '<' },
  { file: NERVE, find: 'Met spieren ({muscles.length})', replace: "{en ? 'With muscles' : 'Met spieren'} ({muscles.length})" },
  { file: NERVE, find: "'Deze baan is alleen schematisch en zit niet als onderdeel in het model.'", replace: "(en ? 'This pathway is schematic only and is not a part of the model.' : 'Deze baan is alleen schematisch en zit niet als onderdeel in het model.')" },
  { file: NERVE, find: "'Dit onderdeel zit niet in het model dat je nu gebruikt.'", replace: "(en ? 'This part is not in the model you are using.' : 'Dit onderdeel zit niet in het model dat je nu gebruikt.')" },
  { file: NERVE, find: '>Spieren die deze zenuw voorziet<', replace: '>' + T('Muscles supplied by this nerve', 'Spieren die deze zenuw voorziet') + '<' },
  { file: NERVE, find: '>Bron: {node.source}<', replace: ">{en ? 'Source' : 'Bron'}: {node.source}<" },
  { file: NERVE, find: '>Teksten zijn Engels en door de makers als concept gemarkeerd. Gebruik ze om mee te studeren, niet voor klinische beslissingen.<', replace: '>' + T('The texts are marked as draft by their authors. Use them to study with, not for clinical decisions.', 'Teksten zijn Engels en door de makers als concept gemarkeerd. Gebruik ze om mee te studeren, niet voor klinische beslissingen.') + '<' },
  { file: NERVE, find: 'REGION_NL[region]?.[1] ?? meta?.subtitle', replace: '(en ? meta?.subtitle : REGION_NL[region]?.[1] ?? meta?.subtitle)' },
  { file: NERVE, find: '. Kies een zenuw of baan om een laesie na te bootsen.</p>', replace: T('. Pick a nerve or pathway to simulate a lesion.', '. Kies een zenuw of baan om een laesie na te bootsen.') + '</p>' },
  { file: NERVE, find: '>Zes kaarten met laesies per regio: wat valt er uit, hoe ontstaat het, en welke spieren zijn betrokken.<', replace: '>' + T('Six lesion maps by region: what stops working, how it happens and which muscles are involved.', 'Zes kaarten met laesies per regio: wat valt er uit, hoe ontstaat het, en welke spieren zijn betrokken.') + '<' },
  { file: NERVE, find: 'REGION_NL[r.id]?.[0] ?? r.title', replace: '(en ? r.title : REGION_NL[r.id]?.[0] ?? r.title)' },
  { file: NERVE, find: 'REGION_NL[r.id]?.[1] ?? r.subtitle', replace: '(en ? r.subtitle : REGION_NL[r.id]?.[1] ?? r.subtitle)' },
  { file: NERVE, find: '>Naar de zenuwkaarten van <a', replace: ">{en ? 'Based on the nerve maps of' : 'Naar de zenuwkaarten van'} <a" },
  { file: NERVE, find: '</a> (zie hun licentie). Alleen voor studie.</p>', replace: '</a>' + T(' (see their licence). For study only.', ' (zie hun licentie). Alleen voor studie.') + '</p>' },
  { file: NERVE, find: "region ? (REGION_NL[region]?.[0] ?? 'Zenuwkaart') : 'Zenuwkaarten'", replace: "region ? (en ? (data?.regions.find((r) => r.id === region)?.title ?? 'Nerve map') : (REGION_NL[region]?.[0] ?? 'Zenuwkaart')) : (en ? 'Nerve maps' : 'Zenuwkaarten')" },
];

let applied = 0, skipped = 0;
const cache = new Map();
for (const p of PATCHES) {
  if (!fs.existsSync(p.file)) { console.log('::warning title=Global patch 2::file missing: ' + p.file); continue; }
  if (!cache.has(p.file)) cache.set(p.file, fs.readFileSync(p.file, 'utf8'));
  const text = cache.get(p.file);
  if (text.includes(p.replace) && !p.replace.includes(p.find)) { skipped++; continue; }
  if (p.replace.includes(p.find) && text.includes(p.replace)) { skipped++; continue; }
  if (!text.includes(p.find)) { console.log('::warning title=Global patch 2::cannot find in ' + p.file + ': ' + p.find.slice(0, 80)); continue; }
  cache.set(p.file, p.all ? text.split(p.find).join(p.replace) : text.replace(p.find, () => p.replace));
  applied++;
}
for (const [file, text] of cache) fs.writeFileSync(file, text);
console.log('Global patch 2: ' + applied + ' applied, ' + skipped + ' already there.');
