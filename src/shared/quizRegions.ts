// Stable quiz-only anatomical groups. IDs are accepted by the existing settings
// and session sanitizer. They never replace source region IDs in the dataset.
import type { Bootstrap, LayerId, Structure } from './types';
import { BODY_PARTS } from './bodyParts';

type Label = { id: string; latin: string; dutch: string; english: string };
export type QuizRegion = Label & { layerIds: LayerId[]; parentId?: string };
export type QuizRegionGroup = QuizRegion & { children: QuizRegion[] };
const area = (id: string) => 'quiz-area-' + id;
const sub = (major: string, id: string) => 'quiz-sub-' + major + '--' + id;
const spine: Label = {id:'spine',latin:'Columna vertebralis',dutch:'Wervelkolom',english:'Vertebral column'};
const other: Label = {id:'other',latin:'Aliae regiones',dutch:'Overige regio’s',english:'Other regions'};
const labels: Label[] = [
  {...BODY_PARTS.find(p=>p.id==='membrum-superius')!,dutch:'Bovenste lidmaat'},
  BODY_PARTS.find(p=>p.id==='thorax')!,
  BODY_PARTS.find(p=>p.id==='collum')!,
  spine,
  BODY_PARTS.find(p=>p.id==='pelvis')!,
  {...BODY_PARTS.find(p=>p.id==='membrum-inferius')!,dutch:'Onderste lidmaat'},
  BODY_PARTS.find(p=>p.id==='caput')!,
  BODY_PARTS.find(p=>p.id==='abdomen')!, other
];
const subdivisions: Record<string, Label> = Object.fromEntries([
  ['girdle','Cingulum membri superioris','Schoudergordel','Shoulder girdle'],
  ['arm','Brachium','Bovenarm','Upper arm'],
  ['forearm','Antebrachium','Onderarm','Forearm'],
  ['wrist','Carpus','Pols','Wrist'],
  ['hand','Metacarpus','Middenhand','Metacarpus'],
  ['fingers','Digiti manus','Vingers','Fingers'],
  ['thigh','Femur','Bovenbeen','Thigh'],
  ['knee','Patella','Knie','Knee'],
  ['leg','Crus','Onderbeen','Lower leg'],
  ['ankle','Tarsus','Voetwortel','Tarsus'],
  ['midfoot','Metatarsus','Middenvoet','Metatarsus'],
  ['toes','Digiti pedis','Tenen','Toes'],
  ['cervical','Vertebrae cervicales','Halswervels','Cervical vertebrae'],
  ['thoracic','Vertebrae thoracicae','Borstwervels','Thoracic vertebrae'],
  ['lumbar','Vertebrae lumbales','Lendenwervels','Lumbar vertebrae'],
  ['sacral','Os sacrum et coccygis','Heiligbeen en stuit','Sacrum and coccyx'],
  ['sternum','Sternum','Borstbeen','Sternum'],
  ['ribs','Costae','Ribben','Ribs'],
  ['costal','Cartilagines costales','Ribkraakbeen','Costal cartilage'],
  ['hip','Ossa coxae','Heupbeenderen','Hip bones'],
  ['skull','Cranium','Schedel','Skull'],
  ['teeth','Dentes','Gebit','Teeth'],
  ['ear','Ossicula auditus','Gehoorbeentjes','Auditory ossicles'],
  ['hyoid','Os hyoideum','Tongbeen','Hyoid bone'],
  ['larynx','Cartilagines laryngis','Strottenhoofdkraakbeen','Laryngeal cartilage'],
  ['facial-cartilage','Cartilagines nasi','Neuskraakbeen','Nasal cartilage'],
].map(([id,latin,dutch,english])=>[id,{id,latin,dutch,english}]));

function identity(s: Structure): string {
  return [s.id,s.latin,s.category,s.region,...(s.dutchSynonyms??[])].join(' ').toLowerCase();
}

/** Spine is a cross-region group. Cervical/thoracic/sacral bones remain accessible
 * under neck/thorax/pelvis as well, so context questions can include them. */
function spinePart(s: Structure): string | null {
  if(s.layer!=='skeleton')return null;
  const n=identity(s);
  if(/cervical-vertebra|vertebra-c[1-7]\b|vertebrae? cervical|\batlas\b|\baxis\b/.test(n))return 'cervical';
  if(/thoracic-vertebra|vertebra-t(?:1[0-2]|[1-9])\b|vertebrae? thoracic|vertebra thoracis/.test(n))return 'thoracic';
  if(/lumbar-vertebra|vertebra-l[1-5]\b|vertebrae? lumb|vertebra lumborum/.test(n))return 'lumbar';
  if(/\bsacrum\b|\bcoccyx\b|\bcoccygis\b/.test(n))return 'sacral';
  return null;
}
function bodyArea(s: Structure): string {
  if(s.bodyPart && BODY_PARTS.some(p=>p.id===s.bodyPart))return s.bodyPart;
  // Older imported models may lack bodyPart. Use their source region, not
  // a guessed geometry or location.
  const r=s.region.toLowerCase(),n=identity(s);
  if(/upper-limb|upper-arm|forearm|carpal|metacarp|of-hand/.test(r))return 'membrum-superius';
  if(/lower-limb|lower-leg|thigh|tarsal|metatars|of-foot/.test(r))return 'membrum-inferius';
  if(/pelvis|pelvic|hip/.test(r))return 'pelvis';
  if(/cervical|neck|laryng/.test(r))return 'collum';
  if(/thorac|costal|ribs|sternum/.test(r))return 'thorax';
  if(/cran|head|face|teeth|auditory/.test(r))return 'caput';
  if(/abdom|lumbar/.test(r))return 'abdomen';
  if(s.layer==='skeleton'){
    if(/humerus|radius|ulna|clavicle|scapula/.test(n))return 'membrum-superius';
    if(/hip-bone|os coxae|sacrum|coccyx/.test(n))return 'pelvis';
    if(/femur|fibula|tibia|patella/.test(n))return 'membrum-inferius';
  }
  return 'other';
}

function skeletonSubdivision(s: Structure, group: string): string | null {
  if(s.layer!=='skeleton')return null;
  const n=identity(s),sp=spinePart(s);
  if(sp)return sp;
  switch(group){
    case 'membrum-superius':
      if(/scapula|clavicle|clavicula|bones-of-upper-limb/.test(n))return 'girdle';
      if(/\bhumerus\b/.test(n))return 'arm';
      if(/\bradius\b|\bulna\b/.test(n))return 'forearm';
      if(/phalanx|phalanges|finger/.test(n))return 'fingers';
      if(/metacarp|metarcapi/.test(n))return 'hand';
      if(/carpal|capitate|hamate|lunate|pisiform|scaphoid|trapezi|triquetr/.test(n))return 'wrist';
      break;
    case 'membrum-inferius':
      if(/\bfemur\b|os femoris/.test(n))return 'thigh';
      if(/\bpatella\b/.test(n))return 'knee';
      if(/\btibia\b|\bfibula\b/.test(n))return 'leg';
      if(/phalanx|phalanges|toe|finger-of-foot/.test(n))return 'toes';
      if(/metatars/.test(n))return 'midfoot';
      if(/tarsal|calcane|cuboide|cuneiform|navicular|\btalus\b|tali/.test(n))return 'ankle';
      break;
    case 'thorax':
      if(/costal-cartilage|cartilagines costales/.test(n))return 'costal';
      if(/sternum|sterni|xiphoid/.test(n))return 'sternum';
      if(/\brib\b|\bribs\b|costa/.test(n))return 'ribs';
      break;
    case 'collum':
      if(/hyoid|hyoideum/.test(n))return 'hyoid';
      if(/laryngeal-cartilages|cartilagines laryngis/.test(n))return 'larynx';
      break;
    case 'pelvis':
      if(/hip-bone|os coxae/.test(n))return 'hip';
      break;
    case 'caput':
      if(/tooth|teeth|dentes|dens /.test(n))return 'teeth';
      if(/auditory-ossicles|ossicula auditus|\bincus\b|\bmalleus\b|\bstapes\b/.test(n))return 'ear';
      if(/nasal.*cartilage|alar-cartilage|cartilago/.test(n))return 'facial-cartilage';
      if(s.region==='bones-of-cranium'||/mandib|cranii/.test(n))return 'skull';
      break;
  }
  return null;
}

function membership(s: Structure): {major: string; child: string; custom: boolean}[] {
  const b=bodyArea(s), majors=[b];
  if(spinePart(s))majors.push('spine');
  return majors.map(major=>{
    const child=skeletonSubdivision(s,major);
    return {major,child:child??('source-'+s.region),custom:!!child};
  });
}
export function quizRegionMatches(s: Structure, region: string): boolean {
  if(region==='all'||s.region===region)return true;
  if(!region.startsWith('quiz-area-')&&!region.startsWith('quiz-sub-'))return false;
  return membership(s).some(m=>region===area(m.major)||region===sub(m.major,m.child));
}

export function buildQuizRegionGroups(boot: Pick<Bootstrap,'regions'|'layers'>, allowed?: ReadonlySet<LayerId>): QuizRegionGroup[] {
  const byId = new Map(boot.regions.map(r=>[r.id,r]));
  const result = new Map<string,QuizRegionGroup>(), children = new Map<string,QuizRegion>();
  const addLayer=(r:QuizRegion,layer:LayerId)=>{if(!r.layerIds.includes(layer))r.layerIds.push(layer)};
  for(const l of boot.layers){
    if(allowed&&!allowed.has(l.id))continue;
    if(l.status==='not-available')continue;
    for(const s of l.structures){
      if(s.members)continue;
      for(const m of membership(s)){
        const label=labels.find(g=>g.id===m.major)??other;
        const id=area(label.id);
        let g=result.get(id);
        if(!g){g={...label,id,layerIds:[],children:[]};result.set(id,g)}
        addLayer(g,s.layer);
        const childId=sub(m.major,m.child);
        let c=children.get(childId);
        if(!c){
          const name=m.custom?subdivisions[m.child]:byId.get(s.region);
          c={id:childId,latin:name?.latin??s.region,dutch:name?.dutch??s.region,english:name?.english??s.region,parentId:id,layerIds:[]};
          children.set(childId,c);g.children.push(c);
        }
        addLayer(c,s.layer);
      }
    }
  }
  const order=Object.keys(subdivisions);
  for(const g of result.values()){
    const rank=(r:QuizRegion)=>{const i=order.indexOf(r.id.slice(r.id.indexOf('--')+2));return i<0?order.length:i};
    g.children.sort((a,b)=>rank(a)-rank(b)||a.latin.localeCompare(b.latin));
  }
  return labels.flatMap(l=>{const g=result.get(area(l.id));return g?[g]:[]});
}
