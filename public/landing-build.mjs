import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { renderDownloads, VERIFIED_DOWNLOADS } from './landing-downloads.mjs';

const esc = s => String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const json = v => JSON.stringify(v).replace(/</g,'\\u003c');
const BASE = 'https://pwndatomic.github.io/anatavio/';
const content = {
 en: {
  nav:['Anatomy guides','Study','Help'], open:'Open 3D atlas', lang:'Nederlands',
  eyebrow:'Anatavio · Human anatomy',
  h1:'Free 3D anatomy atlas', lead:'Explore bones, muscles, nerves and organs in an interactive atlas with anatomy quizzes and 3D flashcards.',
  cta:'Open the 3D atlas', second:'Browse anatomy guides', tags:['No account required','Mobile, tablet & desktop','English and Dutch'],
  preview:'Explore the layers', previewNote:'Preview of the actual anatomical models', openLayer:'Explore this system in 3D',
  layers:[['skeleton','Skeleton','Explore bones, joints and landmarks.'],['muscles','Muscles','See superficial and deep muscle structures.'],['nerves','Nerves','Follow the course of nerves through the body.']],
  exploreTitle:'Anatomy guides', exploreLead:'Read about structures by system or region, with links to the corresponding 3D models.',
  systems:[['skeletal-system','Skeleton','Bones, joints and anatomical landmarks.'],['muscular-system','Muscles','Muscle groups, attachments and movement.'],['nervous-system','Nervous system','Peripheral nerves and nervous structures.'],['vascular-system','Blood vessels','Arteries, veins and their paths.'],['organs','Organs','Internal organs and spatial relationships.']],
  regions:['Head & neck','Upper limb','Thorax, abdomen & pelvis','Lower limb'],
  searchTitle:'Looking for a specific structure?', searchLabel:'Search anatomy', searchPlaceholder:'e.g. femur, median nerve, heart', search:'Search in 3D',
  studyTitle:'Study tools', studyLead:'Practise identifying anatomical structures without labels.',
  study:[['quiz','3D atlas quiz','Point to the named structure on the 3D model.'],['flash','3D flashcards','Rotate actual anatomical models, practise recognition and review text cards.'],['guides','Anatomy guides','Read individual descriptions and open the model at the relevant structure.']],
  demoTitle:'Try a quick anatomy question', question:'Which bone connects the sternum to the scapula?', options:['Humerus','Clavicle','Radius'], correct:'Correct. The clavicle connects the sternum and scapula.', incorrect:'Not quite. The clavicle connects the sternum and scapula.', tryQuiz:'Start a full quiz',
  howTitle:'How to use the atlas', steps:[['Explore','Rotate the body, zoom in, choose layers or isolate a structure.'],['Inspect','Read Latin and translated names, anatomical information and available relationships.'],['Practise','Use quizzes, flashcards and study material to revise your knowledge.']],
  toolsTitle:'Tools in the atlas', tools:['3D anatomy and multiple model sets','Layer visibility, isolation and transparency','Cross-sections and exploded views','Nerve maps and study material','Move and inspect individual parts','Personal progress, saved views and sharing'],
  faqTitle:'Questions about Anatavio', faqs:[['Is Anatavio free?','Yes. The web atlas and study tools are free to use; there is no account requirement.'],['Does it work on a phone or tablet?','Yes. The interface adapts to touch screens. Modern browsers with WebGL support are recommended.'],['Can I use the atlas offline?','The atlas offers offline storage for models. Open the atlas and use its offline options while connected.'],['Where are my notes and progress stored?','Study data is saved locally in your browser. Export a backup from Settings before clearing your browser data or switching devices.'],['Can I use it for medical diagnosis?','No. Anatavio is an educational anatomy resource. Models may be simplified or incomplete. Use approved course materials and clinical references.']],
  finalTitle:'Open the atlas', finalLead:'Pick a structure and turn it around to see what sits beside it.', credits:'Models include Z-Anatomy and BodyParts3D. Credits and licenses are available in the atlas.', footer:'Educational use only. Not a medical device.', browse:'Browse the human anatomy atlas'
 },
 nl: {
  nav:['Anatomiegidsen','Studeren','Help'], open:'Open 3D-atlas', lang:'English',
  eyebrow:'Anatavio · Menselijke anatomie',
  h1:'Gratis 3D-anatomieatlas', lead:'Bekijk botten, spieren, zenuwen en organen in een interactieve atlas met quizzen en 3D-flashcards.',
  cta:'Open de 3D-atlas', second:'Bekijk anatomiegidsen', tags:['Geen account nodig','Mobiel, tablet en pc','Nederlands en Engels'],
  preview:'Ontdek de lagen', previewNote:'Voorbeeld uit de atlas', openLayer:'Bekijk dit systeem in 3D',
  layers:[['skeleton','Skelet','Ontdek botten, gewrichten en oriëntatiepunten.'],['muscles','Spieren','Bekijk oppervlakkige en diepe spierstructuren.'],['nerves','Zenuwen','Volg het verloop van zenuwen door het lichaam.']],
  exploreTitle:'Anatomiegidsen', exploreLead:'Lees over structuren per stelsel of lichaamsregio en bekijk ze in 3D.',
  systems:[['skeletal-system','Skelet','Botten, gewrichten en anatomische oriëntatiepunten.'],['muscular-system','Spieren','Spiergroepen, aanhechtingen en beweging.'],['nervous-system','Zenuwstelsel','Perifere zenuwen en zenuwstructuren.'],['vascular-system','Bloedvaten','Arteriën, venen en hun verloop.'],['organs','Organen','Inwendige organen en ruimtelijke relaties.']],
  regions:['Hoofd en hals','Bovenste lidmaat','Thorax, buik en bekken','Onderste lidmaat'],
  searchTitle:'Zoek je een specifieke structuur?', searchLabel:'Zoek anatomie', searchPlaceholder:'bv. femur, nervus medianus, hart', search:'Zoek in 3D',
  studyTitle:'Studeren', studyLead:'Oefen het herkennen en benoemen van anatomische structuren.',
  study:[['quiz','3D-atlasquiz','Duid de gevraagde structuur aan op het 3D-model.'],['flash','3D-flashcards','Draai echte anatomische modellen, oefen herkenning en herhaal tekstkaarten.'],['guides','Anatomiegidsen','Lees individuele beschrijvingen en open het model bij de juiste structuur.']],
  demoTitle:'Weet jij het antwoord?', question:'Welk bot verbindt het borstbeen met het schouderblad?', options:['Humerus','Clavicula','Radius'], correct:'Juist. De clavicula verbindt het borstbeen en het schouderblad.', incorrect:'Niet helemaal. De clavicula verbindt het borstbeen en het schouderblad.', tryQuiz:'Start een volledige quiz',
  howTitle:'Zo gebruik je de atlas', steps:[['Verken','Draai het lichaam, zoom in, kies lagen of isoleer een structuur.'],['Bestudeer','Lees Latijnse en vertaalde namen, anatomische informatie en beschikbare relaties.'],['Oefen','Gebruik quizzen, flashcards en studiemateriaal om je kennis te herhalen.']],
  toolsTitle:'Wat kun je met de atlas?', tools:['3D-anatomie en meerdere modelsets','Lagen tonen, verbergen of doorzichtig maken','Doorsneden en exploded views','Zenuwkaarten en leermateriaal','Afzonderlijke delen verplaatsen en inspecteren','Persoonlijke voortgang, weergaven en delen'],
  faqTitle:'Vragen over Anatavio', faqs:[['Is Anatavio gratis?','Ja. De webatlas en studiefuncties zijn gratis te gebruiken, zonder verplicht account.'],['Werkt het op een telefoon of tablet?','Ja. De bediening past zich aan touchscreens aan. Een moderne browser met WebGL-ondersteuning is aanbevolen.'],['Kan ik Anatavio offline gebruiken?','De atlas biedt offline opslag voor modellen. Open de atlas en kies de offline-opties terwijl je verbonden bent.'],['Waar worden mijn notities en voortgang opgeslagen?','Studiegegevens worden lokaal in je browser bewaard. Exporteer een back-up via Instellingen voordat je browsergegevens wist of van toestel wisselt.'],['Kan ik dit voor medische diagnoses gebruiken?','Nee. Anatavio is bedoeld voor anatomieonderwijs. Modellen kunnen vereenvoudigd of onvolledig zijn. Gebruik goedgekeurde cursusmaterialen en klinische bronnen.']],
  finalTitle:'Kijk zelf in de atlas', finalLead:'Begin bij een structuur uit je les en bekijk wat er omheen ligt.', credits:'Modellen omvatten Z-Anatomy en BodyParts3D. Bronnen en licenties staan in de atlas.', footer:'Alleen voor onderwijs. Geen medisch hulpmiddel.', browse:'Alle anatomische structuren bekijken'
 }
};
const regionIds=['head-neck','upper-limb','trunk','lower-limb'];
const iconPaths = {
 skeleton:'M9 3a3 3 0 1 0-5 3l12 12a3 3 0 1 0 4 3 3 3 0 0 0-1-5L7 4',
 muscles:'M3 19c4-8 9-14 17-16-2 8-8 13-16 17M7 17l10-10M9 20l11-11',
 nerves:'M12 2v20M12 6l-7 5M12 10l7 5M12 15l-6 4',
 vascular:'M12 2v7m0 0-7 5v8m7-13 7 5v8M5 17l-3 3m17-3 3 3',
 organs:'M12 20S3 14 3 8a5 5 0 0 1 9-3 5 5 0 0 1 9 3c0 6-9 12-9 12z',
 quiz:'M8 3h8v3l3 2v13H5V8l3-2zM9 12l2 2 4-4M9 17h6',
 flash:'M6 3h14v16H6zM3 7v15h13M10 8h6M10 12h6',
 guides:'M3 4h7l2 2 2-2h7v16h-7l-2 2-2-2H3zM12 6v14',
 search:'M10 3a7 7 0 1 0 0 14 7 7 0 0 0 0-14M15 15l6 6'
};
const ico=(name)=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+iconPaths[name]+'"/></svg>';
const arrow=' <span aria-hidden="true">↗</span>';

export function prepareLanding(root, rawCanonical = process.env.SITE_CANONICAL || BASE, downloads = VERIFIED_DOWNLOADS) {
 const base=new URL(rawCanonical); if(!base.pathname.endsWith('/')) base.pathname+='/';
 const href=(p='')=>new URL(p,base).href;
 const app=href('app/');
 const cssFile=path.join(root,'landing.css');
 const cssVersion=fs.existsSync(cssFile)?createHash('sha256').update(fs.readFileSync(cssFile)).digest('hex').slice(0,12):'catalogue';
 const landingCss=href('landing.css')+'?v='+cssVersion;

 const iconPath=path.join(root,'icon-512.png');
 const webClipIcon=fs.existsSync(iconPath)?'<key>Icon</key><data>'+fs.readFileSync(iconPath).toString('base64')+'</data>':'';
 const webClip=`<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
<key>PayloadType</key><string>Configuration</string>
<key>PayloadVersion</key><integer>1</integer>
<key>PayloadIdentifier</key><string>be.anatavio.webclip</string>
<key>PayloadUUID</key><string>8A9AF25F-12C0-4D0A-9E2B-48B98C67F153</string>
<key>PayloadDisplayName</key><string>Anatavio</string>
<key>PayloadOrganization</key><string>Anatavio</string>
<key>PayloadRemovalDisallowed</key><false/>
<key>PayloadContent</key><array><dict>
<key>PayloadType</key><string>com.apple.webClip.managed</string>
<key>PayloadVersion</key><integer>1</integer>
<key>PayloadIdentifier</key><string>be.anatavio.webclip.atlas</string>
<key>PayloadUUID</key><string>30AFC8E7-783A-4C6B-9B72-3DBD245592D7</string>
<key>PayloadDisplayName</key><string>Anatavio</string>
<key>Label</key><string>Anatavio</string>
<key>URL</key><string>${esc(app)}</string>
<key>FullScreen</key><true/>
<key>IsRemovable</key><true/>
<key>Precomposed</key><true/>
${webClipIcon}
</dict></array></dict></plist>
`;
 fs.writeFileSync(path.join(root,'Anatavio.mobileconfig'),webClip,'utf8');

 const lumoraRoot='https://uselumora.pages.dev/';
 const course=app+'?start=flash&fc-mode=';
 const assets=path.join(root,'assets');
 const font=fs.existsSync(assets)?fs.readdirSync(assets).find(n=>/^inter-latin-wght-normal-[A-Za-z0-9_-]+\.woff2$/.test(n)):undefined;
 const fontHead=font?'<link rel="preload" as="font" type="font/woff2" crossorigin href="'+href('assets/'+font)+'"><style>@font-face{font-family:Inter;src:url("'+href('assets/'+font)+'") format("woff2");font-weight:100 900;font-display:swap;}</style>':'';
 const entry=path.join(root,'index.html'), appEntry=path.join(root,'app','index.html');
 let application=fs.readFileSync(fs.existsSync(appEntry)?appEntry:entry,'utf8');
 if(!application.includes('data-anatavio-app')){
   // The app remains at the same origin; base keeps all data, models, modules, SW and PWA assets at the old root.
   application=application.replace(/\s*<!-- anatavio-seo:start -->[\s\S]*?<!-- anatavio-seo:end -->/g,'').replace(/<title>[^<]*<\/title>/,'').replace(/base-uri 'none'/g,"base-uri 'self'");
   application=application.replace(/(<meta[^>]+http-equiv="Content-Security-Policy"[^>]*>)/i,'$1\n<base href="../" data-anatavio-app>');
   if(!application.includes('data-anatavio-app')) application=application.replace('<head>','<head><base href="../" data-anatavio-app>');
   application=application.replace('</head>','<title>Anatavio — Interactive 3D anatomy atlas</title><meta name="robots" content="noindex, follow"><link rel="canonical" href="'+esc(href())+'"></head>');
   fs.mkdirSync(path.dirname(appEntry),{recursive:true});fs.writeFileSync(appEntry,application);
 }
 const mf=path.join(root,'manifest.webmanifest');
 if(fs.existsSync(mf)){const manifest=JSON.parse(fs.readFileSync(mf,'utf8'));manifest.start_url='./app/';fs.writeFileSync(mf,JSON.stringify(manifest,null,2)+'\n');}

 for(const lang of ['en','nl']){
  const nl=lang==='nl', t=content[lang], url=href(nl?'nl/':'');
  const index=href(nl?'nl/anatomie/structuren/':'anatomy/structures/');
  const guide=href(nl?'nl/anatomie/':'learn/');

  const modelLabels = [
    ['skeleton','Skeleton','Skelet'],['muscles','Muscles and tendons','Spieren en pezen'],
    ['nerves','Nervous system','Zenuwstelsel'],['vessels','Blood vessels','Bloedvaten'],
    ['organs','Internal organs','Inwendige organen'],['joints','Joints','Gewrichten'],['ligaments','Ligaments','Ligamenten']
  ];
  const regionLabels = [
    ['caput','Head and skull','Hoofd en schedel'],['collum','Neck','Hals'],['thorax','Thorax','Borstkas'],
    ['abdomen','Abdomen','Buik'],['pelvis','Pelvis','Bekken'],['membrum-superius','Upper limb','Bovenste lidmaat'],
    ['membrum-inferius','Lower limb','Onderste lidmaat']
  ];
  const modelLink = (model, system, part, structure) => {
    const target = new URL(app);
    target.searchParams.set('model-set',model);
    if(system)target.searchParams.set('system',system);
    if(part)target.searchParams.set('part',part);
    if(structure)target.searchParams.set('structure',structure);
    return esc(target.href);
  };
  const atlasTile = (url, filename, label) => {
    const source = href('landing-art/atlas/'+filename+'.webp');
    return '<li><a href="'+url+'"><span class="atlas-plate"><img src="'+esc(source)+'" alt="" width="760" height="760" loading="lazy" decoding="async"></span><span class="atlas-plate-caption"><strong>'+esc(label)+'</strong><span class="plate-action">'+(nl?'Bekijk in 3D':'Explore in 3D')+' <span aria-hidden="true">↗</span></span></span></a></li>';
  };
  const anatomyPlates = [
    ['heart','Heart and great vessels','Hart en grote bloedvaten','vessels','thorax',null],
    ['brain','Brain','Hersenen','nerves','caput',null],
    ['lungs','Lungs','Longen','organs','thorax',null],
    ['liver','Liver','Lever','organs',null,'organs.liver'],
    ['stomach','Stomach','Maag','organs',null,'organs.stomach'],
    ['kidneys','Kidneys and ureters','Nieren en urineleiders','organs','abdomen',null],
  ];
  const musclePlates = [
    ['biceps','Biceps brachii','Biceps brachii','muscles',null,'muscles.long-head-of-biceps-brachii.dexter'],
    ['deltoid','Deltoid','Musculus deltoideus','muscles',null,'muscles.acromial-part-of-deltoid-muscle.dexter'],
    ['pectoralis-major','Pectoralis major','Musculus pectoralis major','muscles',null,'muscles.sternocostal-head-of-pectoralis-major-muscle.dexter'],
    ['triceps','Triceps brachii','Triceps brachii','muscles',null,'muscles.long-head-of-triceps-brachii.dexter'],
    ['gastrocnemius','Gastrocnemius','Musculus gastrocnemius','muscles',null,'muscles.medial-head-of-gastrocnemius.dexter'],
    ['masseter','Masseter','Musculus masseter','muscles',null,'muscles.superficial-part-of-masseter.dexter']
  ];
  const nervePlates = [
    ['brachial-plexus','Brachial plexus','Plexus brachialis','nerves',null,'nerves.roots-of-brachial-plexus.dexter'],
    ['sciatic-nerve','Sciatic nerve','Nervus ischiadicus','nerves',null,'nerves.sciatic-nerve.dexter']
  ];
  const osteologyPlates = [
    ['skull','Skull','Schedel','caput',null],
    ['mandible','Mandible','Onderkaak',null,'mandible'],
    ['atlas-c1','Atlas (C1)','Atlas (C1)',null,'atlas-c1'],
    ['axis-c2','Axis (C2)','Axis (C2)',null,'axis-c2'],
    ['lumbar-vertebra','Lumbar vertebra (L3)','Lendenwervel (L3)',null,'vertebra-l3'],
    ['clavicle','Clavicle','Sleutelbeen',null,'clavicle.dexter'],
    ['scapula','Scapula','Schouderblad',null,'scapula.dexter'],
    ['sternum','Body of sternum','Corpus sterni',null,'body-of-sternum'],
    ['rib','Sixth rib','Zesde rib',null,'sixth-rib.dexter'],
    ['humerus','Humerus','Opperarmbeen',null,'humerus.dexter'],
    ['radius','Radius','Spaakbeen',null,'radius.dexter'],
    ['ulna','Ulna','Ellepijp',null,'ulna.dexter'],
    ['hand','Hand bones','Handbeenderen','membrum-superius',null],
    ['hip-bone','Hip bone','Heupbeen',null,'hip-bone.dexter'],
    ['sacrum','Sacrum','Heiligbeen',null,'sacrum'],
    ['femur','Femur','Dijbeen',null,'femur.dexter'],
    ['patella','Patella','Knieschijf',null,'patella.dexter'],
    ['tibia','Tibia','Scheenbeen',null,'tibia.dexter'],
    ['fibula','Fibula','Kuitbeen',null,'fibula.dexter'],
    ['talus','Talus','Sprongbeen',null,'talus.dexter'],
    ['calcaneus','Calcaneus','Hielbeen',null,'calcaneus.dexter'],
    ['foot','Foot bones','Voetbeenderen','membrum-inferius',null]
  ].map(([name,en,nlName,part,id])=>[name,en,nlName,'skeleton',part,id?'skeleton.'+id:null]);
  const availablePlates = list=>list.filter(([name])=>fs.existsSync(path.join(root,'landing-art','atlas','detail-'+name+'.webp')));
  const plateLinks = list=>availablePlates(list).map(([name,en,nlName,system,part,structure])=>atlasTile(modelLink('z-anatomy',system,part,structure),'detail-'+name,nl?nlName:en)).join('');
  const groups = [
    [nl?'Organen en andere structuren':'Organs and other structures', anatomyPlates],
    [nl?'Spieren':'Muscles', musclePlates],
    [nl?'Zenuwen':'Nerves', nervePlates],
    [nl?'Osteologie':'Osteology', osteologyPlates]
  ];
  const allPlates = availablePlates(groups.flatMap(([,list])=>list));
  // One balanced preview row, everything else accessible through a native disclosure.
  const preferred = ['heart','brain','skull','deltoid','lungs','biceps'];
  const featured = preferred.map(name=>allPlates.find(p=>p[0]===name)).filter(Boolean);
  for(const plate of allPlates)if(featured.length<6&&!featured.includes(plate))featured.push(plate);
  const featuredNames=new Set(featured.map(p=>p[0]));
  const extraCount=allPlates.length-featured.length;
  const morePlates = groups.map(([title,list])=>{
    const others=availablePlates(list).filter(p=>!featuredNames.has(p[0]));
    return others.length?'<div class="atlas-index-group detail-plates"><h3>'+esc(title)+'</h3><ul>'+plateLinks(others)+'</ul></div>':'';
  }).join('');
  const collectionLinks = [['z-anatomy','Z-Anatomy','data'],['bodyparts3d','BodyParts3D','data-bp']].map(([model,label,folder])=>{
    let available;
    try { available = JSON.parse(fs.readFileSync(path.join(root,folder,'layers.json'),'utf8')).layers; } catch { return ''; }
    const ids = new Set(available.filter(layer=>layer.availability!=='unavailable'&&layer.modelFile).map(layer=>layer.id));
    const links = modelLabels.filter(([id])=>ids.has(id)).map(([id,en,nlName])=>'<li><a href="'+modelLink(model,id)+'">'+esc(nl?nlName:en)+'</a></li>').join('\n');
    return '<div class="system-directory"><h4>'+esc(label)+'</h4><ul class="system-link-list">'+links+'</ul></div>';
  }).join('');
  const regionalLinks = regionLabels.map(([part,en,nlName])=>'<li><a href="'+modelLink('z-anatomy','skeleton',part)+'">'+esc(nl?nlName:en)+'</a></li>').join('\n');
  const atlasDirectory = '<section class="wrap section atlas-index" id="atlas"><div class="section-head"><div><h2>'+(nl?'3D-modellen':'3D anatomy models')+'</h2><p>'+(nl?'Bekijk een anatomische structuur in de atlas.':'Explore an anatomical structure in the atlas.')+'</p></div><a class="text-link" href="'+app+'">'+esc(t.open)+'</a></div><div class="atlas-index-grid"><div class="atlas-index-group detail-plates"><ul>'+plateLinks(featured)+'</ul></div>'+(extraCount>0?'<details class="atlas-more"><summary><span>'+(nl?'Meer anatomische modellen':'More anatomy models')+' ('+extraCount+')</span><span class="disclosure-chevron" aria-hidden="true"></span></summary><div class="atlas-more-content">'+morePlates+'</div></details>':'')+'<details class="atlas-system-links"><summary><span>'+(nl?'Volledige stelsels en lichaamsregio’s':'Full systems and body regions')+'</span><span class="disclosure-chevron" aria-hidden="true"></span></summary>'+collectionLinks+'<div class="system-directory"><h4>'+(nl?'Osteologie per regio':'Regional osteology')+'</h4><ul class="system-link-list">'+regionalLinks+'</ul></div></details></div><p class="atlas-credits"><a href="'+href('landing-art/LICENSE.txt')+'">Z-Anatomy / BodyParts3D · '+(nl?'Beeldcredits':'Image credits')+'</a></p></section>';
  
  const regionGuide = region => href((nl?'nl/anatomie/regios/':'anatomy/regions/')+region+'/');
  const glossary = href(nl?'nl/anatomie/woordenboek/':'anatomy/glossary/');
  const anatomyNotes = nl ? [
    ['Schouder en arm', 'Draai de schouder in 3D en bekijk hoe de kop van het opperarmbeen in de kom van het schouderblad past. Volg daarna het verloop van een zenuw naar de hand.', 'Anatomie van het bovenste lidmaat', regionGuide('upper-limb')],
    ['Borstkas en buik', 'Begin bij de ribben en het borstbeen. Bekijk waar het hart en de longen liggen en hoe het middenrif de borstholte van de buikholte scheidt.', 'Anatomie van de romp', regionGuide('trunk')],
    ['Hoofd en hals', 'Bestudeer de schedel, de kaak, de halswervels en de spieren en zenuwen van het hoofd in de interactieve 3D-atlas.', 'Anatomie van hoofd en hals', regionGuide('head-neck')],
    ['Heup, knie en voet', 'Bekijk het dijbeen, scheenbeen, kuitbeen en de botten van de voet. Vergelijk de onderdelen van het kniegewricht en volg de spieren van het onderste lidmaat.', 'Anatomie van het onderste lidmaat', regionGuide('lower-limb')],
    ['Van Nederlandse naam naar Latijn', 'Zoek op dijbeen, femur of een andere term uit je cursus. Het anatomisch woordenboek brengt de Nederlandse, Latijnse en Engelse benamingen samen.', 'Anatomisch woordenboek', glossary]
  ] : [
    ['Shoulder and arm', 'Turn the shoulder joint to see where the head of the humerus meets the glenoid cavity. Then follow a peripheral nerve from the arm towards the hand.', 'Upper limb anatomy', regionGuide('upper-limb')],
    ['Chest and abdomen', 'Start with the ribs and sternum. Find the heart and lungs, then look at how the diaphragm separates the thoracic and abdominal cavities.', 'Thorax and abdomen anatomy', regionGuide('trunk')],
    ['Head and neck', 'Explore skull bones, the mandible, cervical vertebrae, neck muscles and cranial nerves in the interactive 3D anatomy atlas.', 'Head and neck anatomy', regionGuide('head-neck')],
    ['Hip, knee and foot', 'Inspect the femur, tibia, fibula and bones of the foot. Compare the structures around the knee joint and explore muscles of the lower limb.', 'Lower limb anatomy', regionGuide('lower-limb')],
    ['Look up an anatomy term', 'Search for thigh bone, femur or another term from your course. The anatomy glossary brings together English, Latin and Dutch names with links to the corresponding 3D structures.', 'Anatomy glossary', glossary]
  ];
  const anatomyReading = '<details class="reading-notes"><summary>'+(nl?'Voorbeelden en het woordenboek':'Examples and glossary')+'</summary><div class="reading-note-body">'+anatomyNotes.map(([heading,paragraph,label,link])=>
    '<h3>'+esc(heading)+'</h3><p>'+esc(paragraph)+' <a href="'+esc(link)+'" style="text-decoration:underline;text-underline-offset:.2em">'+esc(label)+'</a></p>').join('')+'</div></details>';

  const flash=href(nl?'nl/flashcards/':'flashcards/');
  const title=nl?'Gratis 3D-anatomieatlas van het menselijk lichaam | Anatavio':'Free 3D Anatomy – Interactive Human Anatomy Atlas | Anatavio';
  const desc=nl?'Gratis online 3D-atlas van het menselijk lichaam. Bestudeer skelet, spieren, zenuwen en organen. Oefen anatomie met quizzen en flashcards.':'Explore free 3D anatomy online with Anatavio’s interactive human anatomy atlas. Study the skeleton, muscles, nerves, joints and organs, with anatomy quizzes and flashcards.';
  const guidePaths=nl?['skelet/','spieren/','zenuwstelsel/','bloedvaten/','organen/']:['skeletal-system/','muscular-system/','nervous-system/','blood-vessels/','organs/'];
  const systems=t.systems.map((s,i)=>{const target=href((nl?'nl/anatomie/':'learn/')+guidePaths[i]);const final=fs.existsSync(path.join(root,new URL(target).pathname.slice(base.pathname.length),'index.html'))?target:app+'?system='+['skeleton','muscles','nerves','vessels','organs'][i];return '<a class="system-card" href="'+final+'"><span class="system-icon system-'+i+'">'+ico(['skeleton','muscles','nerves','vascular','organs'][i])+'</span><strong>'+esc(s[1])+'</strong><span>'+esc(s[2])+'</span><span class="card-arrow" aria-hidden="true">↗</span></a>';}).join('');
  const studies=t.study.map(([id,name,description])=>'<a class="study-card" href="'+(id==='guides'?index:id==='flash'?flash:id==='quiz'?lumoraRoot+'#/atlas-quiz':app+'?start='+id)+'"><span class="study-icon">'+ico(id)+'</span><h3>'+esc(name)+'</h3><p>'+esc(description)+'</p><span class="card-arrow" aria-hidden="true">↗</span></a>').join('');
  const schema={'@context':'https://schema.org','@type':'WebApplication',name:'Anatavio',url:href(),image:href('icon-512.png'),publisher:{'@type':'Organization',name:'Anatavio',url:href(),logo:href('icon-512.png')},description:content.en.lead,applicationCategory:'EducationalApplication',isAccessibleForFree:true,operatingSystem:'Web browser',offers:{'@type':'Offer',price:0,priceCurrency:'EUR'},inLanguage:['en','nl']};
  const page='<!doctype html><html lang="'+lang+'" data-anatavio-landing data-app="'+esc(app)+'"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>'+esc(title)+'</title><meta name="description" content="'+esc(desc)+'"><link rel="canonical" href="'+esc(url)+'"><link rel="alternate" hreflang="en" href="'+href()+'"><link rel="alternate" hreflang="nl" href="'+href('nl/')+'"><link rel="alternate" hreflang="x-default" href="'+href()+'"><meta name="robots" content="index, follow, max-image-preview:large"><meta property="og:type" content="website"><meta property="og:site_name" content="Anatavio"><meta property="og:title" content="'+esc(title)+'"><meta property="og:description" content="'+esc(desc)+'"><meta property="og:url" content="'+url+'"><meta property="og:image" content="'+href('icon-512.png')+'"><meta name="theme-color" content="#fafafb"><script src="'+href('landing-theme.js')+'"></script>'+fontHead+'<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Playball&amp;display=swap"><link rel="icon" type="image/png" sizes="512x512" href="'+href('icon-512.png')+'"><link rel="apple-touch-icon" href="'+href('icon-512.png')+'"><link rel="stylesheet" href="'+landingCss+'"><link rel="manifest" href="'+href('manifest.webmanifest')+'"><link rel="alternate" type="text/plain" title="Anatavio resource index" href="'+href('llms.txt')+'"><script type="application/ld+json">'+json(schema)+'</script><script type="application/ld+json">'+json({'@context':'https://schema.org','@type':'WebSite',name:'Anatavio',alternateName:'Anatavio 3D Anatomy Atlas',url:base.origin+'/'})+'</script><script src="'+href('landing.js')+'" defer></script></head><body>'+
  '<a class="skip" href="#main">'+(nl?'Naar inhoud':'Skip to content')+'</a><header class="site-header"><nav class="wrap site-nav classic-nav" aria-label="'+(nl?'Hoofdnavigatie':'Main navigation')+'"><a class="brand" href="'+url+'"><img src="'+href('favicon.svg')+'" width="35" height="35" alt=""><span>Anatavio</span></a><div class="nav-links"><a href="#atlas">3D Atlas</a>'+[...t.nav,nl?'Downloads':'Downloads'].map((label,i)=>'<a href="#'+['explore','study','how','downloads'][i]+'">'+esc(label)+'</a>').join('')+'</div><div class="nav-actions"><button type="button" class="theme-toggle" data-theme-toggle aria-label="'+(nl?'Thema wijzigen':'Change theme')+'"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path class="moon" d="M20 15.2A8.5 8.5 0 0 1 8.8 4 8.5 8.5 0 1 0 20 15.2z"/><path class="sun" d="M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10M12 2v2m0 16v2M2 12h2m16 0h2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4m0-14.2-1.4 1.4M6.3 17.7l-1.4 1.4"/></svg></button><a class="language" lang="'+(nl?'en':'nl')+'" href="'+href(nl?'':'nl/')+'">'+t.lang+'</a><a class="button small primary" href="'+app+'">'+esc(t.open)+arrow+'</a></div></nav></header>'+
  '<main id="main" class="classic-main"><div class="wrap classic-intro"><section class="hero"><div class="hero-copy"><h1>'+esc(t.h1)+'</h1><p class="lead">'+esc(t.lead)+'</p><div class="hero-actions"><a class="button primary" href="'+app+'">'+esc(t.cta)+arrow+'</a><a class="button secondary" href="#downloads"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4"/></svg>'+(nl?'Download Anatavio':'Download Anatavio')+'</a></div><p class="hero-note">'+(nl?'Gratis, in je browser. Geen account nodig.':'Free in your browser. No account needed.')+'</p></div></section></div>'+
  '<section class="wrap search-strip"><div><h2>'+esc(t.searchTitle)+'</h2></div><form action="'+app+'" method="get" role="search"><label class="sr-only" for="anatomy-search">'+esc(t.searchLabel)+'</label>'+ico('search')+'<input id="anatomy-search" type="search" name="q" placeholder="'+esc(t.searchPlaceholder)+'" required><button class="button primary" type="submit">'+esc(t.search)+'</button></form></section>'+
  atlasDirectory+
  '<section class="wrap section" id="explore"><div class="section-head"><div><h2>'+esc(t.exploreTitle)+'</h2><p>'+esc(t.exploreLead)+'</p></div><a class="text-link" href="'+index+'">'+esc(t.browse)+arrow+'</a></div><div class="system-grid">'+systems+'</div><div class="regions">'+t.regions.map((r,i)=>'<a href="'+href((nl?'nl/anatomie/regios/':'anatomy/regions/')+regionIds[i]+'/')+'">'+esc(r)+arrow+'</a>').join('')+'</div>'+anatomyReading+'</section>'+
  '<section class="study-section" id="study"><div class="wrap section study-layout"><div><h2>'+esc(t.studyTitle)+'</h2><p class="section-lead">'+esc(t.studyLead)+'</p><div class="study-grid">'+studies+'</div></div><details class="quiz-demo"><summary>'+esc(t.demoTitle)+'</summary><h3>'+esc(t.question)+'</h3><div class="demo-options" role="group" aria-label="'+esc(t.question)+'">'+t.options.map((o,i)=>'<button type="button" data-answer="'+(i===1?'correct':'incorrect')+'">'+esc(o)+'</button>').join('')+'</div><p id="demo-feedback" aria-live="polite" data-correct="'+esc(t.correct)+'" data-incorrect="'+esc(t.incorrect)+'"></p><a href="'+lumoraRoot+'#/atlas-quiz" class="text-link">'+esc(t.tryQuiz)+arrow+'</a></details></div></section>'+
  '<section class="wrap section" id="how"><h2>'+esc(t.howTitle)+'</h2><div class="steps">'+t.steps.map(([name,detail],i)=>'<article><h3>'+esc(name)+'</h3><p>'+esc(detail)+'</p></article>').join('')+'</div><details class="workspace"><summary>'+esc(t.toolsTitle)+'</summary><ul>'+t.tools.map(x=>'<li><span aria-hidden="true">✓</span>'+esc(x)+'</li>').join('')+'</ul></details></section>'+
  renderDownloads(lang,app,downloads)+
  '<section class="wrap section faq"><h2>'+esc(t.faqTitle)+'</h2><div>'+t.faqs.map(([q,a])=>'<details><summary>'+esc(q)+'</summary><p>'+esc(a)+'</p></details>').join('')+'</div></section>'+
  '</main>'+
  '<footer class="wrap site-footer"><a class="brand" href="'+url+'"><img src="'+href('favicon.svg')+'" width="30" height="30" alt=""> Anatavio</a><p>'+esc(t.credits)+' '+esc(t.footer)+'</p><div><a href="'+guide+'">'+esc(t.second)+'</a><a href="'+flash+'">Flashcards</a><a href="#downloads">Downloads</a><a href="'+app+'">'+esc(t.open)+'</a><a href="https://github.com/PwndAtomic/anatavio">GitHub ↗</a><a href="'+href(nl?'':'nl/')+'">'+esc(t.lang)+'</a></div></footer></body></html>';
  const file=path.join(root,nl?'nl/index.html':'index.html');fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,page);
  const flashTitle=nl?'Gratis interactieve 3D-flashcards anatomie | Anatavio':'Free interactive 3D anatomy flashcards | Anatavio';
  const flashLead=nl?'Leer botten, spieren, zenuwen en andere anatomische structuren met interactieve 3D-kaarten in Anatavio. Draai, zoom en verplaats het model, gebruik X-ray en kies zelf je moeilijkheid.':'Learn bones, muscles, nerves and other anatomical structures with interactive 3D cards in Anatavio. Rotate, zoom and pan the model, use X-ray and choose your difficulty.';
  const easy=course+'flip&fc-level=easy',hard=course+'flip&fc-level=hard';
  const enFlash=href('flashcards/'),nlFlash=href('nl/flashcards/');
  const flashSchema={'@context':'https://schema.org','@type':'LearningResource',name:flashTitle,description:flashLead,url:flash,inLanguage:lang,isAccessibleForFree:true,learningResourceType:'Flashcards',audience:{'@type':'EducationalAudience',educationalRole:'student'}};
  const flashPage='<!doctype html><html lang="'+lang+'"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>'+esc(flashTitle)+'</title><meta name="description" content="'+esc(flashLead)+'"><link rel="canonical" href="'+flash+'"><link rel="alternate" hreflang="en" href="'+enFlash+'"><link rel="alternate" hreflang="nl" href="'+nlFlash+'"><link rel="alternate" hreflang="x-default" href="'+enFlash+'"><meta name="robots" content="index, follow"><meta property="og:title" content="'+esc(flashTitle)+'"><meta property="og:description" content="'+esc(flashLead)+'"><meta property="og:url" content="'+flash+'"><meta property="og:image" content="'+href('icon-512.png')+'"><script src="'+href('landing-theme.js')+'"></script>'+fontHead+'<link rel="icon" href="'+href('favicon.svg')+'"><link rel="stylesheet" href="'+landingCss+'"><script type="application/ld+json">'+json(flashSchema)+'</script><script src="'+href('landing.js')+'" defer></script></head><body>'+
    '<a class="skip" href="#main">'+(nl?'Naar inhoud':'Skip to content')+'</a><header class="site-header"><nav class="wrap site-nav"><a class="brand" href="'+url+'"><img src="'+href('favicon.svg')+'" width="35" height="35" alt="">Anatavio</a><div class="nav-links"><a href="'+url+'">'+(nl?'Homepage':'Home')+'</a><a href="'+flash+'" aria-current="page">Flashcards</a><a href="'+guide+'">'+(nl?'Anatomiegidsen':'Anatomy guides')+'</a></div><div class="nav-actions"><a class="language" href="'+(nl?enFlash:nlFlash)+'">'+t.lang+'</a><a class="button small primary" href="'+app+'">'+esc(t.open)+arrow+'</a></div></nav></header>'+
    '<main id="main" class="wrap flash-landing"><section class="section"><p class="eyebrow">'+(nl?'Gratis anatomie oefenen':'Free anatomy practice')+'</p><h1>'+(nl?'Herken anatomie in 3D.':'Recognise anatomy in 3D.')+'</h1><p class="lead">'+esc(flashLead)+'</p><h2>'+(nl?'Volledige atlas':'Full atlas')+'</h2><div class="flash-levels"><article class="flash-level"><span class="study-icon">'+ico('flash')+'</span><h2>'+(nl?'Atlas-flashcards':'Atlas flashcards')+'</h2><p>'+(nl?'Alle beschikbare atlasstructuren, met filters op laag, regio en kaarttype.':'All available atlas structures, filter by layer, region and card type.')+'</p><a class="button primary" href="'+app+'?start=flash&fc-atlas=1">'+(nl?'Open atlas-flashcards':'Open atlas flashcards')+arrow+'</a></article><article class="flash-level"><span class="study-icon">'+ico('quiz')+'</span><h2>'+(nl?'3D-atlasquiz':'3D atlas quiz')+'</h2><p>'+(nl?'Duid onderdelen aan op het interactieve model of beantwoord een naamvraag.':'Select structures on the interactive model or identify them by name.')+'</p><a class="button primary" href="'+lumoraRoot+'#/atlas-quiz">'+(nl?'Start atlasquiz':'Start atlas quiz')+arrow+'</a></article></div><h2 style="margin-top:32px">'+(nl?'Cursushoofdstukken':'Course chapters')+'</h2><div class="flash-levels">'+
    [[easy,nl?'Makkelijk':'Easy',nl?'Vooral 3D-herkenning, met enkele tekstvragen.':'Mostly 3D recognition, with a few text questions.'],[hard,nl?'Moeilijk':'Hard',nl?'Alle 3D- en tekstvragen uit de hoofdstukken.':'All 3D and text questions from the chapters.']].map(([link,label,desc])=>'<article class="flash-level"><span class="study-icon">'+ico('flash')+'</span><h2>'+esc(label)+'</h2><p>'+esc(desc)+'</p><a class="button primary" href="'+link+'">'+(nl?'Open in Anatavio':'Open in Anatavio')+arrow+'</a><a class="text-link" href="'+link.replace('fc-mode=flip','fc-mode=quiz')+'">'+(nl?'Als quiz oefenen':'Practise as a quiz')+arrow+'</a></article>').join('')+'</div>'+
    '<p class="flash-note">'+(nl?'Kies een hoofdstuk of oefen ze allemaal. Je voortgang wordt op dit apparaat bewaard. Geen account nodig.':'Choose an individual chapter or practise them all. Your progress is saved on this device. No account needed.')+'</p><p class="flash-note">'+(nl?'Wil je ook tekstkaarten? Kies in Anatavio een deck en druk op ‘Importeer in Lumora’ voor een aparte set. ':'Want text flashcards too? Choose a deck in Anatavio and select “Import into Lumora” to add a separate set. ')+'<a href="'+lumoraRoot+'" target="_blank" rel="noopener">Lumora ↗</a></p></section></main>'+
    '<footer class="wrap site-footer"><a class="brand" href="'+url+'">Anatavio</a><p>'+esc(t.credits)+' '+esc(t.footer)+'</p><div><a href="'+app+'">'+esc(t.open)+'</a><a href="'+url+'">'+(nl?'Homepage':'Homepage')+'</a></div></footer></body></html>';
  const flashFile=path.join(root,nl?'nl/flashcards/index.html':'flashcards/index.html');
  fs.mkdirSync(path.dirname(flashFile),{recursive:true});fs.writeFileSync(flashFile,flashPage);

 }
}
