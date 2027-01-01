import {useEffect,useMemo,useState} from 'react';
import {createPortal} from 'react-dom';
import type {Bootstrap,Structure} from '../../shared/types';
import type {ViewerEngine} from '../viewer/engine';
import {chapterCardsForAtlas} from './ChapterCards';
import {StudyViewport,type StudyStatus} from './StudyViewport';

import {lumoraParentOrigin} from '../theme/lumora';
type Request={key:string;request:string;structure?:Structure;marker?:string};
export function StudyEmbed({boot,engine}:{boot:Bootstrap;engine:ViewerEngine}){
 const ORIGIN=lumoraParentOrigin();
 const cards=useMemo(()=>chapterCardsForAtlas(boot),[boot]);
 const map=useMemo(()=>new Map(cards.map(c=>[c.hc+'|'+c.term,c])),[cards]);
 const [current,setCurrent]=useState<Request>({key:'',request:''});
 const send=(data:Record<string,unknown>)=>window.parent.postMessage({channel:'anatavio-study-v1',...data},ORIGIN);
 useEffect(()=>{
  if(window.parent===window)return;
  engine.setQuizMode(true);
  const ready=()=>send({type:'ready',modelSet:boot.layers.find(l=>l.id==='skeleton')?.modelFolder.includes('bodyparts')?'bodyparts3d':'z-anatomy',cards:cards.map(c=>({id:c.hc+'|'+c.term,hc:c.hc,term:c.term,clue:c.clue,parent:c.parent})),models:cards.filter(c=>c.s&&boot.layers.some(l=>l.id===c.s?.layer&&l.status==='ready')).map(c=>({key:c.hc+'|'+c.term,structure:c.s!.id,marker:c.marker,layer:c.s!.layer,region:c.s!.region,bodyPart:c.s!.bodyPart,side:c.s!.side}))});
  const message=(e:MessageEvent)=>{
   if(e.origin!==ORIGIN||e.source!==window.parent||e.data?.channel!=='lumora-study-v1')return;
   if(e.data.type==='hello'){ready();return;}
   if(e.data.type==='clear'){setCurrent({key:'',request:''});return;}
   if(e.data.type!=='card'||typeof e.data.key!=='string'||typeof e.data.request!=='string')return;
   const key=e.data.key,request=e.data.request,c=map.get(key);
   const custom=key.startsWith('atlas:')?boot.layers.flatMap(l=>l.structures).find(s=>s.id===key.slice(6)):undefined;
   setCurrent({key,request,structure:c?.s??custom,marker:c?.marker});
  };
  window.addEventListener('message',message);ready();
  return()=>{window.removeEventListener('message',message);engine.setQuizMode(false);};
 },[cards,map,boot,engine]);
 const onStatus=({key,status}:{key:string;status:StudyStatus})=>{
  if(key!==current.request||!key)return;
  send({type:'status',request:key,status,structure:current.structure?.id,marker:current.marker});
 };
 return createPortal(<div style={{position:'fixed',inset:0,zIndex:2147483647,background:'var(--scene)',overflow:'hidden'}} aria-label="Anatavio 3D">
 <StudyViewport {...{boot,engine,structure:current.structure,marker:current.marker,cardKey:current.request,onStatus}}/>
 </div>,document.body);
}
