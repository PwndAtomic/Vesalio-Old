// Lumora renders the quiz UI. This bridge owns the original Anatavio session,
// generator, exact 3D focus and raycast-based answer handling.
import {useEffect} from 'react';
import type {Bootstrap,LayerId,Structure} from '../../shared/types';
import {addSession,defaultQuizData,defaultQuizSettings,overall,sanitizeQuizData,sanitizeSettings,structureResults,QUIZ_LAYERS,type QuizData,type QuizSettings,type SessionResult} from '../../shared/quizModel';
import type {ViewerEngine} from '../viewer/engine';
import {t,type Key,type Lang} from '../i18n';
import {NameIndex} from './answerCheck';
import {attrValue,generateQuiz,mulberry32} from './generate';
import { buildQuizRegionGroups } from '../../shared/quizRegions';
import {promptName} from './names';
import {applyRecords,feedsSrs} from './practice';
import {play} from '../sound';
import {MAX_HINTS,QuizSession,type Feedback,type Lookup} from './session';
import {lumoraParentOrigin} from '../theme/lumora';

const ATTR_KEYS:Record<string,Key>={origin:'qOrigin',insertion:'qInsertion',action:'qAction',innervation:'qInnervation'};
type Phase='setup'|'loading'|'run'|'review';

export function AtlasQuizBridge({boot,engine,lang}:{boot:Bootstrap;engine:ViewerEngine;lang:Lang}){
 useEffect(()=>{
  if(window.parent===window)return;
  let origin=lumoraParentOrigin();const allowedOrigins=new Set(['https://pwndatomic.github.io','https://uselumora.pages.dev']);
  const structures=boot.layers.flatMap(l=>l.structures);
  const byId=new Map<string,Structure>(structures.map(s=>[s.id,s]));
  const names=new NameIndex(structures),lookup:Lookup={structure:id=>byId.get(id),names:s=>names.nameSetFor(s)};
  const layers=boot.layers.filter(l=>QUIZ_LAYERS.includes(l.id)).map(l=>({id:l.id,latin:l.latin,dutch:l.dutch,english:l.english,available:l.status==='ready'&&l.structures.length>0,count:l.structures.length}));
  const available=new Set<LayerId>(layers.filter(l=>l.available).map(l=>l.id));
  const regionGroups=buildQuizRegionGroups(boot,available);
  const legacyRegions=boot.regions.map(r=>({id:r.id,latin:r.latin,dutch:r.dutch,english:r.english,layerIds:[...new Set(structures.filter(s=>s.region===r.id&&available.has(s.layer)).map(s=>s.layer))]})).filter(r=>r.layerIds.length);
  const regions=[...regionGroups.flatMap(({children,...g})=>[g,...children]),...legacyRegions];
  const hasMuscleData=structures.some(s=>s.layer==='muscles'&&(attrValue(s,'origin')||attrValue(s,'innervation')));
  const send=(type:string,payload:Record<string,unknown>={})=>window.parent.postMessage({channel:'anatavio-atlas-v1',type,...payload},origin);
  let progress:QuizData=defaultQuizData(),session:QuizSession|null=null,feedback:Feedback|null=null,result:SessionResult|null=null;
  let phase:Phase='setup',hint:string|null=null,initialized=false,alive=true,request=0,deadline=0,revealTimer=0,xray=true,error:string|undefined;
  const ready=()=>{const payload={protocol:2,language:lang,layers,regions,regionGroups,defaultSettings:defaultQuizSettings(),hasMuscleData};send('ready',payload);if(!document.referrer&&!initialized&&origin!=='https://uselumora.pages.dev')window.parent.postMessage({channel:'anatavio-atlas-v1',type:'ready',...payload},'https://uselumora.pages.dev');};
  const config=()=>send('config',{settings:progress.lastSettings??defaultQuizSettings(),active:progress.active?{index:progress.active.index,total:progress.active.questions.length}:null,stats:overall(progress.sessions)});
  const save=(next:QuizData)=>{progress=next;send('progress',{progress});};
  const clearReveal=()=>{window.clearTimeout(revealTimer);revealTimer=0;};
  const modelSet=boot.layers.find(l=>l.id==='skeleton')?.modelFolder.includes('bodyparts')?'bodyparts3d':'z-anatomy';
  const state=()=>{
   if(phase==='review'){send('state',{phase,result});return;}
   if(phase==='loading'){send('state',{phase,message:t(lang,'loadingLayers')});return;}
   const q=session?.current,s=session?.currentStructure;
   if(phase!=='run'||!session||!q||!s){send('state',{phase:'setup',...(error?{error}:{}),xray});return;}
   const record=session.records[session.records.length-1],resolved=session.resolved;
   const question={kind:q.kind,prompt:q.kind==='type'?t(lang,'typePrompt'):q.kind==='click'?t(lang,'clickPrompt'):q.attr?t(lang,ATTR_KEYS[q.attr]):t(lang,'typePrompt'),...(q.kind!=='type'?{name:promptName(s,session.settings.lang,lang)}:{}),...(q.attr?{attr:q.attr}:{}),...(q.kind==='choice'?{options:q.options??[]}:{}),maxAttempts:session.maxAttempts};
   const actualFeedback=feedback?{status:feedback.status,attemptsLeft:feedback.attemptsLeft,points:feedback.points,...(resolved?{
    correctAnswer:feedback.correctAnswer,preferredDutch:s.dutch,accepted:s.dutchSynonyms.filter(x=>x.toLowerCase()!==s.dutch.toLowerCase()),outcome:record?.outcome,
    clickedName:record?.kind==='click'&&record.given?byId.get(record.given)?.latin:undefined,typo:feedback.check?.typo===true,
    structureId:s.id,structureLatin:s.latin,side:s.side,
    atlasUrl:'https://pwndatomic.github.io/anatavio/app/?'+new URLSearchParams({structure:s.id,q:s.latin,study:'1',detail:'1',xray:'1','model-set':modelSet}).toString()
   }:{} )}:null;
   send('state',{phase,index:session.index,total:session.total,question,points:session.records.reduce((n,r)=>n+r.points,0),streak:session.streak,resolved,attempts:session.attempts,hints:session.hints,maxHints:MAX_HINTS,hint,timed:session.settings.timed,seconds:session.settings.seconds,feedback:actualFeedback,xray});
  };
  const timerState=()=>{if(phase==='run'&&session?.settings.timed&&!session.resolved)send('timer',{remainingMs:Math.max(0,deadline-Date.now()),totalMs:session.settings.seconds*1000});};
  const updateSnapshot=()=>{if(session)save({...progress,active:session.snapshot()});};
  const resolveVisuals=(f:Feedback,clickedId:string|null)=>{
   const target=session?.current?.structureId;if(!target)return;
   clearReveal();play(f.status==='correct'?'good':'bad');
   if(f.status==='correct')engine.quizFeedback(target,'good');
   else if(f.status==='wrong'){
    if(clickedId&&clickedId!==target)engine.quizFeedback(clickedId,'bad');
    const captured=session,index=session?.index;
    revealTimer=window.setTimeout(()=>{if(alive&&session===captured&&session?.index===index&&session?.resolved)engine.quizReveal(target)},clickedId&&clickedId!==target?650:0);
   }
  };
  const handle=(f:Feedback,clickedId:string|null=null)=>{
   if(!session)return;feedback=f;
   if(f.status==='retry'){play('bad');state();return;}
   resolveVisuals(f,clickedId);updateSnapshot();state();
  };
  let lastTyped='',lastTypedAt=0;
  const showQuestion=()=>{
   lastTyped='';lastTypedAt=0;clearReveal();feedback=null;hint=null;const cur=session?.current;if(!session||!cur)return;
   deadline=Date.now()+session.settings.seconds*1000;
   if(cur.kind==='click'){
    engine.quizShow({region:session.settings.region});
    engine.setQuizClickHandler(id=>{if(phase==='run'&&session?.current?.kind==='click'&&!session.resolved&&id)handle(session.submitClick(id,Date.now()),id)});
   }else{engine.quizShow({highlight:cur.structureId});engine.setQuizClickHandler(null);}
   state();timerState();
  };
  const finish=()=>{
   if(!session)return;
   clearReveal();engine.setQuizClickHandler(null);
   const now=Date.now();result=session.result(now,'S'+now.toString(36));
   const next=addSession(progress,result);save({...next,active:null,...(feedsSrs()?{srs:applyRecords(next.srs,result.records,now)}:{})});
   session=null;phase='review';engine.quizShow({});config();state();
  };
  const loadLayers=async(selected:LayerId[])=>{for(const layer of boot.layers)if(layer.id!=='skeleton'&&!selected.includes(layer.id))engine.setLayerVisible(layer.id,false);engine.setLayerVisible('skeleton',true);for(const id of selected){engine.setLayerVisible(id,true);await engine.ensureLayer(id);}};
  const normalize=(raw:unknown):QuizSettings=>{
   const s=sanitizeSettings(raw);
   const selected=s.layers.filter(l=>available.has(l));
   const fallback=available.has('skeleton')?'skeleton':[...available][0];
   const layerIds=selected.length?selected:fallback?[fallback]:[];
   return {...s,layers:layerIds,region:regions.some(r=>r.id===s.region&&r.layerIds.some(l=>layerIds.includes(l)))?s.region:'all',types:{...s.types,attributes:s.types.attributes&&layerIds.includes('muscles')&&hasMuscleData}};
  };
  const begin=async(raw:unknown,resume=false)=>{
   if(!initialized||phase==='loading')return;
   const id=++request;clearReveal();engine.setQuizClickHandler(null);phase='loading';error=undefined;feedback=null;hint=null;result=null;state();
   try{
    const active=resume?progress.active:null;if(resume&&!active)throw Error(lang==='nl'?'Geen opgeslagen quiz.':'No saved quiz.');
    const settings=normalize(active?.settings??raw);
    if(!settings.layers.length||(!settings.types.type&&!settings.types.click&&!settings.types.attributes))throw Error(t(lang,'noPoolText'));
    await loadLayers(settings.layers);if(!alive||request!==id)return;
    const questions=active?.questions??generateQuiz(settings,structures,engine.availableIds(),structureResults(progress.sessions,settings.lang),mulberry32((Date.now()^(Math.random()*1e9))>>>0));
    if(!questions.length)throw Error(t(lang,'noPoolText'));
    const modelIds=engine.availableIds();
    if(active&&questions.some(q=>!byId.has(q.structureId)||(q.kind!=='choice'&&!modelIds.has(q.structureId))))throw Error(lang==='nl'?'De opgeslagen quiz gebruikt een ander anatomiemodel. Start een nieuwe quiz.':'The saved quiz uses a different anatomy model. Start a new quiz.');
    session=new QuizSession(settings,[...questions],lookup,Date.now(),active??undefined);phase='run';
    if(session.finished){finish();return;}
    save({...progress,lastSettings:settings,active:session.snapshot()});showQuestion();
   }catch(e){if(!alive||request!==id)return;session=null;phase='setup';error=e instanceof Error?e.message:String(e);config();state();}
  };
  const quit=()=>{
   ++request;clearReveal();engine.setQuizClickHandler(null);
   if(session&&!session.finished)updateSnapshot();
   session=null;feedback=null;hint=null;result=null;error=undefined;phase='setup';engine.quizShow({});config();state();
  };
  const exit=()=>{if(session&&!session.finished)updateSnapshot();send('exit');};
  const cameraActions=['zoom-in','zoom-out','pan-left','pan-right','pan-up','pan-down','orbit-left','orbit-right','orbit-up','orbit-down'] as const;
  type CameraAction=typeof cameraActions[number];
  const navigate=(a:unknown)=>{if(typeof a==='string'&&(cameraActions as readonly string[]).includes(a))engine.quizNavigate(a as CameraAction);};
  let lastActivity=0;
  const activity=()=>{const t=Date.now();if(initialized&&t-lastActivity>650){lastActivity=t;send('activity');}};
  const keys=(event:KeyboardEvent)=>{if(!initialized||event.altKey||event.ctrlKey||event.metaKey||((event.target as HTMLElement|null)?.closest?.('input,textarea,select,button,[contenteditable=true]')))return;const directions:Record<string,string>={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down'};const a=event.key==='+'||event.key==='='?'zoom-in':event.key==='-'||event.key==='_'?'zoom-out':directions[event.key]?(event.shiftKey?'orbit-':'pan-')+directions[event.key]:null;if(a){event.preventDefault();event.stopImmediatePropagation();navigate(a);activity();}};
  const onMessage=(e:MessageEvent)=>{
   if(!allowedOrigins.has(e.origin)||e.source!==window.parent||e.data?.channel!=='lumora-atlas-v1'||(initialized&&e.origin!==origin))return;
   const m=e.data;if(m.type==='init'){
    if(!initialized){origin=e.origin;progress=sanitizeQuizData(m.progress)??defaultQuizData();initialized=true;}
    config();state();return;
   }
   if(m.type==='get-state'){if(!initialized)ready();else{config();state();timerState();}return;}
   if(!initialized)return;
   if(m.type==='navigate'){navigate(m.action);return;}
   if(m.type==='start'){void begin(m.settings);return;}
   if(m.type==='resume'){void begin(progress.active?.settings,true);return;}
   if(m.type==='quit'||m.type==='restart'){quit();return;}
   if(m.type==='exit'){exit();return;}
   if(m.type==='xray'||(m.type==='tool'&&m.name==='xray')){xray=typeof m.enabled==='boolean'?m.enabled:!xray;engine.setTools({xray});send('tools',{xray});return;}
   if(m.type==='frame'||(m.type==='tool'&&m.name==='frame')){engine.quizFrame();return;}
   if(m.type==='tool'&&m.name==='full-body'){engine.frameStructures([],true);return;}
   if(phase!=='run'||!session||!session.current)return;
   if(m.type==='next'&&session.resolved){clearReveal();if(session.next(Date.now())){updateSnapshot();showQuestion();}else finish();return;}
   if(session.resolved)return;
   if(m.type==='hint'){const h=session.hint();if(h){hint=h.text;state();}return;}
   if(m.type==='skip'){handle(session.skip(Date.now()));return;}
   const q=session.current;
   if((m.type==='type'||m.type==='answer')&&q.kind==='type'&&typeof m.text==='string'&&m.text.trim()){const answer=m.text.trim().slice(0,200),now=Date.now();if(answer===lastTyped&&now-lastTypedAt<300)return;lastTyped=answer;lastTypedAt=now;handle(session.submitType(answer,now));}
   else if((m.type==='choice'||m.type==='answer')&&q.kind==='choice'&&Number.isInteger(m.index)&&m.index>=0&&m.index<(q.options?.length??0))handle(session.submitChoice(m.index,Date.now()));
  };
  engine.setQuizMode(true);engine.setTools({detailMode:'full',xray});engine.setQuality('high');
  window.addEventListener('message',onMessage);
  window.addEventListener('keydown',keys,true);
  window.addEventListener('pointermove',activity,{passive:true});window.addEventListener('pointerdown',activity,{passive:true});window.addEventListener('wheel',activity,{passive:true});
  const timer=window.setInterval(()=>{if(phase==='run'&&session?.settings.timed&&!session.resolved){timerState();if(Date.now()>=deadline)handle(session.timeout(Date.now()));}},200);
  ready();
  return()=>{alive=false;++request;window.clearInterval(timer);clearReveal();engine.setQuizClickHandler(null);window.removeEventListener('message',onMessage);window.removeEventListener('keydown',keys,true);window.removeEventListener('pointermove',activity);window.removeEventListener('pointerdown',activity);window.removeEventListener('wheel',activity);};
 },[boot,engine,lang]);
 return null;
}
