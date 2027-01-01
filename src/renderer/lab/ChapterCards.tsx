import {useEffect,useMemo,useRef,useState} from 'react'
import {createPortal} from 'react-dom'
import type {Props} from './Flashcards'
import {chapters,recap} from './chapters'
import {extraRows} from './extraChapterCards'
import type {Bootstrap,Structure} from '../../shared/types'
import {review} from './srs'
import {downloadLumoraDeck,atlasModelSet,atlasCardReference,openLumoraAtlasDescriptor,type AnatavioDeck} from './lumoraLink'
import {StudyViewport,type StudyStatus} from './StudyViewport'
import './chapterCards.css'

type Config=Props & {advanced:()=>void}
type Run={order:string[],index:number,miss:string[],picked:string}
const decks=[{id:'all',title:'Alle hoofdstukken'},...chapters,{id:'14',title:'Herhalingsronde'}]
const title=(id:string)=> (id==='all'?'':'HC'+id+' · ')+decks.find(d=>d.id===id)?.title
function shuffle<T>(list:T[]){
 const a=list.slice()
 for(let i=a.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1))
  ;[a[i],a[j]]=[a[j],a[i]]
 }
 return a
}
// Normalize common anatomical abbreviations while preserving body-region distinctions.
const norm=(value:string)=>value.toLowerCase().replace(/^\s*(musculi|musculus|m\.|mm\.)\s+/,'').replace(/[^a-z0-9]/g,'')
const baseTerm=(term:string)=>term.replace(/\s*\([^)]*\)\s*$/,'')
const aliases:Record<string,string[]> = {
 'Musculus flexor carpi radialis':['Flexor radialis carpi'],
 'Musculus flexor carpi ulnaris':['Flexor ulnaris carpi'],
 'Musculus extensor carpi radialis longus':['Extensor radialis longus carpi'],
 'Musculus extensor carpi radialis brevis':['Extensor radialis brevis carpi'],
 'Musculus extensor carpi ulnaris':['Extensor ulnaris carpi'],
 'Articulatio humeri':['Articulatio glenohumeralis'],
 'Articulatio radiocarpalis':['Articulatio radiocarpea'],
 'Articulatio temporomandibularis':['Articulatio temporomandibularis'],
 'Musculus buccinator':['Bucinator'],
 'Musculus obturatorius internus':['Obturator internus'],
 'Musculus obturatorius externus':['Obturator externus'],
 'Musculi lumbricales (manus)':['Musculi lumbricales manus'],
 'Musculi lumbricales (pedis)':['Musculi lumbricales pedis'],
 'Musculi interossei dorsales (manus)':['Musculi interossei dorsales manus'],
 'Musculi interossei dorsales (pedis)':['Musculi interossei dorsales pedis'],
 'Nervus ophthalmicus':['Nervus ophtalmicus'],
 'Ligamentum cruciatum posterius':['Ligamentum cruciatum posterius'],
 'Radix posterior nervi spinalis':['Radix dorsalis'],
 'Radix anterior nervi spinalis':['Radix ventralis'],
}
const regionMatch=(s:Structure,term:string,hc:string)=>{
 const hand=term.endsWith('(manus)'),foot=term.endsWith('(pedis)')
 return !(hand||foot)||s.bodyPart===(hand?'membrum-superius':'membrum-inferius')||
 (hand?/hand|manus|carp/i:/foot|pedis|tars/i).test(s.region+' '+s.latin)||(!s.bodyPart&&hc===(hand?'4':'9'))
}
function restore(key:string,terms:string[]):Run|null{
 try{
  const r=JSON.parse(localStorage.getItem(key)||'null') as Run
  if(r && Array.isArray(r.order)&&r.order.length && r.order.every(t=>terms.includes(t)) &&
     Number.isInteger(r.index)&&r.index>=0&&r.index<=r.order.length&&Array.isArray(r.miss)&&
     r.miss.every(t=>r.order.includes(t))&&typeof r.picked==='string')return r
 }catch{/* Storage may be disabled */}
 return null
}
export function chapterCardsForAtlas(boot:Bootstrap){
  const structures=boot.layers.filter(l=>l.status==='ready').flatMap(l=>l.structures)
  const byLatin=new Map<string,Structure[]>();for(const item of structures){const k=norm(item.latin),list=byLatin.get(k)??[];list.push(item);byLatin.set(k,list);}
  const marksByParent=new Map<string,Bootstrap['landmarks']>();for(const m of boot.landmarks){const k=norm(m.structureLatin),list=marksByParent.get(k)??[];list.push(m);marksByParent.set(k,list);}
  const rows: {hc:string;term:string;clue:string;parent?:string}[]=chapters.flatMap(c=>c.terms.map(([term,clue])=>({term,clue,hc:c.id})))
  let section='3'
  for(const line of extraRows.trim().split('\n')){
   if(line.startsWith('@')){section=line.slice(1);continue}
   const [term,clue,parent]=line.split('|')
   if(term&&clue)rows.push({hc:section,term,clue,parent})
  }
  // Individually identify all metacarpals/metatarsals and phalanges.
  for(const [hc,part,latin] of [['3','hand','manus'],['8','voet','pedis']]){
   const digits=['primum','secundum','tertium','quartum','quintum']
   const romans=['I','II','III','IV','V']
   for(let i=0;i<5;i++){
    const s=structures.find(s=>s.layer==='skeleton'&&norm(s.latin)===norm('Os '+digits[i]+' '+(hc==='3'?'metacarpi':'metatarsi')))
    rows.push({hc,term:'Os '+(hc==='3'?'metacarpale ':'metatarsale ')+romans[i],clue:(part==='hand'?'Middenhandsbeen':'Middenvoetsbeen')+' van straal '+romans[i]+'.'})
    if(s)aliases[rows[rows.length-1].term]=[s.latin]
    for(const level of ['proximalis','media','distalis']){
     if(i===0&&level==='media')continue
     const term='Phalanx '+level+' '+romans[i]+' ('+latin+')'
     rows.push({hc,term,clue:(level==='proximalis'?'Basis':level==='media'?'Midden':'Eind')+'kootje van '+part+'straal '+romans[i]+'.'})
     aliases[term]=['Phalanx '+level+' '+digits[i]+' digitorum '+latin]
    }
   }
  }
  const seen=new Set<string>()
  return rows.filter(r=>{const key=r.hc+'|'+r.term;if(seen.has(key))return false;seen.add(key);return true}).map(r=>{
   const terms=[r.term,...(r.term.endsWith('(manus)')||r.term.endsWith('(pedis)')||r.parent?[baseTerm(r.term)]:[]),...(aliases[r.term]||[])].map(norm)
   // A real geometry match is preferred; landmarks may use only a stored anchor on their parent.
   const direct=terms.flatMap(term=>byLatin.get(term)??[]).find(s=>(!r.parent||norm(s.latin)===norm(r.term))&&regionMatch(s,r.term,r.hc))
   const matches=(r.parent?marksByParent.get(norm(r.parent))??[]:boot.landmarks).filter(l=>
    (terms.includes(norm(l.latin))||!!r.parent&&norm(l.latin).startsWith(norm(baseTerm(r.term)))))
   const m=matches.length===1?matches[0]:undefined
   const anchored=m?(byLatin.get(norm(m.structureLatin))??[]).find(s=>boot.landmarkAnchors[m.id+'@'+s.id]):undefined
   const s=anchored??direct
   return {...r,s,marker:m&&anchored?m.id+'@'+anchored.id:undefined}
  })
}
/** Same course selection for local study and Lumora's data-only transfer. */
export function selectChapterCards(all:ReturnType<typeof chapterCardsForAtlas>,rawHc:string){
 const hc=decks.some(d=>d.id===rawHc)?rawHc:'all';
 const selected=all.filter(c=>hc==='all'||(hc==='14'?(c.hc==='14'||recap.includes(c.term)||['Musculus pectoralis major','Nervus gluteus inferior','Arteria tibialis anterior','Radix posterior nervi spinalis','Ligamentum coracoacromiale','Plexus lumbalis','Nervus spinalis','Sinus transversus','Sinus sigmoideus','Extremitas sternalis'].includes(c.term)):hc===c.hc));
 return [...new Map(selected.slice().reverse().map(c=>[c.term,c])).values()].reverse();
}
/** Everyday study focuses on recognising visible structures by Latin name.
 * Keep a small number of unmodelled core terms per chapter, and preserve the
 * entire course in advanced mode. A chapter without geometry remains usable. */
function easyChapterTerms(boot:Bootstrap,deck:ReturnType<typeof chapterCardsForAtlas>):Set<string>{
 const visual=deck.filter(c=>atlasCardReference(boot,c.s,c.marker,'identify'));
 if(!visual.length)return new Set(deck.map(c=>c.term));
 const visualTerms=new Set(visual.map(c=>c.term));
 const coreTerms=new Set(chapters.flatMap(c=>c.terms.map(([term])=>term)));
 const priority=(c:typeof deck[number])=>coreTerms.has(c.term)?0:c.parent?1:2;
 const text=deck.filter(c=>!visualTerms.has(c.term)).sort((a,b)=>priority(a)-priority(b));
 return new Set([...visualTerms,...text.slice(0,Math.max(1,Math.floor(visual.length/4))).map(c=>c.term)]);
}
export function chapterDeckDescriptor(boot:Bootstrap,rawHc:string,hard:boolean){
 const hc=decks.some(d=>d.id===rawHc)?rawHc:'all';
 return new URLSearchParams({deck:'course','fc-hc':hc,'model-set':atlasModelSet(boot),'fc-level':hard?'hard':'easy'});
}
export function exportedChapterDeck(boot:Bootstrap,rawHc:string,hard:boolean,all=chapterCardsForAtlas(boot)):AnatavioDeck{
 const descriptor=chapterDeckDescriptor(boot,rawHc,hard),hc=descriptor.get('fc-hc')!,modelSet=atlasModelSet(boot);
 const link=new URLSearchParams({start:'flash','fc-hc':hc,'fc-level':hard?'hard':'easy','model-set':modelSet});
 // Keep the combined deck deduplicated by term, while retaining every chapter membership.
 // HC14 recap draws from earlier chapters and must not disappear when filtered in Lumora.
 const memberships=new Map<string,Set<string>>(),easy=new Set<string>();
 for(const section of decks.filter(d=>d.id!=='all')){
  const selected=selectChapterCards(all,section.id);
  if(hc==='all'||hc===section.id)for(const term of easyChapterTerms(boot,selected))easy.add(term);
  for(const card of selected){
  const ids=memberships.get(card.term)??new Set<string>();ids.add(section.id);memberships.set(card.term,ids);
  }
 }
 return {version:1,source:'anatavio',sourceId:'anatavio:'+modelSet+':course:'+hc,modelSet,defaultLevel:'easy',title:'Anatavio · '+(hc==='all'?'HC3–14 · Alle hoofdstukken':title(hc)),desc:'https://pwndatomic.github.io/anatavio/app/?'+link.toString(),cards:selectChapterCards(all,hc).map(c=>({t:c.term,d:c.clue,hc:c.hc,studyKind:'identify',studyLevel:easy.has(c.term)?'easy':'hard',chapters:[...(memberships.get(c.term)??new Set([c.hc]))].sort((a,b)=>Number(a)-Number(b)),atlas:atlasCardReference(boot,c.s,c.marker,'identify')}))};
}
export function ChapterCards(props:Config){
 const params=new URLSearchParams(location.search)
 const [hc,select]=useState(decks.find(d=>d.id===params.get('fc-hc'))?.id||'all')
 const [quiz,mode]=useState(params.get('fc-mode')==='quiz')
 const [hard,difficulty]=useState(params.get('fc-level')==='hard')
 return createPortal(<dialog className="ac-study" ref={activate} onCancel={e=>{e.preventDefault();props.onExit()}} aria-label="Anatavio studie">
 <Session key={hc+quiz+hard} {...props} {...{hc,select,quizMode:quiz,mode,hard,difficulty}}/>
 </dialog>,document.body)
}
function activate(el:HTMLDialogElement|null){if(el&&!el.open)el.showModal()}
function Session({boot,engine,advanced,updateQuiz,onExit,hc,select,quizMode,mode,hard,difficulty}:Config & {
 hc:string;select:(s:string)=>void;quizMode:boolean;mode:(b:boolean)=>void;hard:boolean;difficulty:(b:boolean)=>void
}){
 const all=useMemo(()=>chapterCardsForAtlas(boot),[boot])
 const deck=useMemo(()=>selectChapterCards(all,hc),[all,hc])
 const modelCards=useMemo(()=>deck.filter(c=>c.s&&boot.layers.some(l=>l.id===c.s?.layer&&l.status==='ready')),[deck,boot])
 const modelTerms=useMemo(()=>new Set(modelCards.map(c=>c.term)),[modelCards])
 const easyTerms=useMemo(()=>easyChapterTerms(boot,deck),[boot,deck])
 const terms=deck.map(c=>c.term)
 const key='anatavio.study.v1.'+hc+(quizMode?'.quiz':'.flip')+(hard?'':'.easy')
 const [run,save]=useState(()=>restore(key,terms))
 const [active,start]=useState(false),[shown,flip]=useState(false)
 const [note,notify]=useState(''),[exporting,setExporting]=useState(false)
 const [visual,setVisual]=useState<{key:string;status:StudyStatus}>({key:'',status:'loading'})
 const touch=useRef<number[]|null>(null)
 const current=active&&run?deck.find(c=>c.term===run.order[run.index]):undefined
 const s=current?.s
 const back=shown||!!run?.picked
 const marker=current?.marker
 const cardKey=current&&run?current.term+'@'+run.index:''
 const status=!current||!s?'text':visual.key===cardKey?visual.status:'loading'
 const isText=status==='text'
 const options=useMemo(()=>{
  if(!current)return []
  const candidates=all.filter(c=>c.hc===current.hc&&c.term!==current.term)
  const similar=shuffle([...new Set(candidates.filter(c=>current.s&&c.s?.layer===current.s.layer).map(c=>c.term))])
  const others=shuffle([...new Set(candidates.map(c=>c.term))])
  return shuffle([current.term,...[...new Set([...similar,...others])].slice(0,3)])
 },[current,all])
 function commit(r:Run){
  save(r)
  try{localStorage.setItem(key,JSON.stringify(r))}
  catch{notify('Opslaan lukt niet. Je voortgang blijft alleen in deze sessie.')}
 }
 function reset(){flip(false)}
 function begin(list:string[],fresh=false){
  reset()
  let order=shuffle(list)
  if(fresh&&!hard){
   const models=shuffle(list.filter(t=>modelTerms.has(t)))
   const texts=shuffle(list.filter(t=>!modelTerms.has(t)&&easyTerms.has(t)))
   if(models.length){order=[];for(let i=0;i<models.length;i++){order.push(models[i]);if(i%4===3&&texts.length)order.push(texts.pop()!)}order.push(...texts)}
   // If a chapter has no model coverage, retain all of its text cards.
  }
  commit({order,index:0,miss:[],picked:''});start(true)
 }
 function advance(){
  if(!run)return
  reset();commit({...run,index:run.index+1,picked:''})
 }
 function answer(term:string){
  if(!current||!run||run.picked)return
  const ok=term===current.term
  if(s){
   const id=marker?'fc.landmark.'+marker:s.id
   const now=Date.now()
   updateQuiz(d=>({...d,srs:{...d.srs,[id]:review(d.srs[id],ok?'good':'again',now)}}),true)
  }
  reset()
  commit({...run,miss:ok?run.miss:[...run.miss,current.term],index:run.index+(quizMode?0:1),picked:quizMode?term:''})
 }
 const link='https://pwndatomic.github.io/anatavio/app/?start=flash&fc-hc='+hc+'&fc-mode='+(quizMode?'quiz':'flip')+'&fc-level='+(hard?'hard':'easy')
 async function share(){
  try{
   if(navigator.share)await navigator.share({title:title(hc),url:link})
   else{await navigator.clipboard.writeText(link);notify('Link gekopieerd')}
  }catch(e){if((e as Error).name!=='AbortError')window.prompt('Kopieer deze link',link)}
 }
 function exportedDeck(){return exportedChapterDeck(boot,hc,hard,all)}
 function download(){downloadLumoraDeck(exportedDeck())}
 function sendToLumora(){
  setExporting(true);
  try{openLumoraAtlasDescriptor(chapterDeckDescriptor(boot,hc,hard));notify('Je set wordt rechtstreeks in Lumora geïmporteerd.')}
  finally{setExporting(false)}
 }
 const finished=run&&run.index===run.order.length
 return <div className="ac-wrap">
 <div className="ac-bar">
 <button onClick={()=>{if(active){start(false);reset()}else onExit()}}>‹ {active?'Hoofdstukken':'Atlas'}</button>
 <b>{active&&run?Math.min(run.index+1,run.order.length)+' / '+run.order.length:'Anatavio'}</b>
 <button onClick={share}>Delen ↗</button>
 </div>
 {note&&<small role="status">{note}</small>}
 {!active||!run||!current?<section className="ac-menu">
 <div className="ac-inner">
 <small>ANATOMIE &nbsp; / &nbsp; 3D</small>
 <h1>{finished&&run? (run.index-run.miss.length)+' van '+run.index+' goed':'Wat herken je?'}</h1>
 <select aria-label="Hoofdstuk" value={hc} onChange={e=>select(e.target.value)}>{decks.map(d=><option key={d.id} value={d.id}>{title(d.id)}</option>)}</select>
 <div className="ac-row">{['Flashcards','Quiz'].map((l,i)=><button key={l} aria-pressed={quizMode===!!i} onClick={()=>mode(!!i)}>{l}</button>)}</div>
 <div className="ac-row" role="group" aria-label="Moeilijkheid"><button aria-pressed={!hard} onClick={()=>difficulty(false)}>Makkelijk<br/><small>Vooral 3D-herkenning</small></button><button aria-pressed={hard} onClick={()=>difficulty(true)}>Moeilijk<br/><small>3D én alle tekstvragen</small></button></div>
 <p>{hard?deck.length:easyTerms.size} kaarten in deze ronde · {modelCards.length} gekoppeld aan atlas · {quizMode?'Kies de juiste Latijnse term uit vier opties.':'Zeg de naam hardop en draai de kaart om. Beoordeel daarna jezelf.'}</p>
 {run&&!finished&&<button className="ac-main" onClick={()=>start(true)}>Hervat bij kaart {run.index+1} van {run.order.length}</button>}
 {finished&&run&&run.miss.length>0&&<button className="ac-main" onClick={()=>begin(run.miss)}>Herhaal fouten ({run.miss.length})</button>}
 <button className={run?'':'ac-main'} onClick={()=>{if(!run||finished||confirm('Huidige ronde vervangen?'))begin(terms,true)}}>{run?'Nieuwe ronde':'Start'}</button>
 <div className="ac-row ac-export-row"><button onClick={advanced}>Atlasfilters</button><button onClick={sendToLumora} disabled={exporting||!deck.length}>{exporting?'Bezig…':'Importeer in Lumora ↗'}</button><button onClick={download}>JSON ↓</button></div>
 <small>Importeer rechtstreeks een aparte set in Lumora. De interactieve 3D-modellen blijven gehost door Anatavio.</small>
 </div></section>:
 <div className="ac-stage" onTouchStart={e=>{
 const p=e.touches[0];touch.current=e.touches.length===1&&!(e.target as HTMLElement).closest('button,.study-live')?[p.clientX,p.clientY]:null
 }} onTouchCancel={()=>touch.current=null} onTouchEnd={e=>{
 const from=touch.current;touch.current=null
 if(!from||quizMode)return
 const p=e.changedTouches[0],dx=p.clientX-from[0]
 if(Math.abs(dx)>Math.max(55,Math.abs(p.clientY-from[1])*1.5)){
 if(shown)answer(dx>0?current.term:'');else if(status!=='loading')flip(true)
 }
 }}>
 <section className={'ac-face ac-live-face'+(isText?' ac-text-mode':'')+(back?' ac-revealed':'')}>
 <progress aria-label="Voortgang" value={run.index} max={run.order.length}/>
 <small>{title(current.hc)} · {hard?'Moeilijk':'Makkelijk'}{back?' · '+(quizMode?run.picked===current.term?'✓ Juist':'✕ Onjuist':'Antwoord'):''}</small>
 {!isText&&<h2>{back?current.term:quizMode?'Welke term past?':'Benoem de rood gemarkeerde structuur'}</h2>}
 <div className={'ac-picture'+(isText?' ac-text-picture':'')}>
 <StudyViewport {...{boot,engine,structure:s,marker,cardKey,onStatus:setVisual}}/>
 {isText&&<div className="ac-text-content" key={cardKey+back} onClick={()=>{if(!quizMode&&!back)flip(true)}}>
 <span>{back?'ANTWOORD':'TEKSTKAART · BENOEM DE STRUCTUUR'}</span>
 <h2>{back?current.term:current.clue}</h2>{back&&<p>{current.clue}</p>}
 </div>}
 </div>
 {back&&quizMode&&run.picked!==current.term&&<div>Jouw keuze · {run.picked}</div>}
 {back&&!isText&&<p className="ac-answer-clue">{current.clue}</p>}
 {!back?(quizMode?<div className="ac-options">{options.map(t=><button key={t} lang="la" disabled={status==='loading'} onClick={()=>answer(t)}>{t}</button>)}</div>:
 <button className="ac-main" disabled={status==='loading'} onClick={()=>flip(true)}>Omdraaien</button>):
 quizMode?<button className="ac-main" onClick={advance}>Volgende →</button>:<div className="ac-row">
 <button onClick={()=>answer('')}>← Opnieuw</button><button className="ac-main" onClick={()=>answer(current.term)}>Goed →</button></div>}
 </section></div>}
 </div>
}
