import {useEffect,useMemo,useState} from 'react';
import {createPortal} from 'react-dom';
import type {Bootstrap,Structure} from '../../shared/types';
import type {ViewerEngine} from '../viewer/engine';
import {StudyViewport,type StudyStatus} from './StudyViewport';
import {lumoraParentOrigin,applyLumoraTheme} from '../theme/lumora';
const ALLOWED=new Set(['https://pwndatomic.github.io','https://uselumora.pages.dev']);
type Request={structureId:string;landmarkId?:string;request:string};
export function CardRenderEmbed({boot,engine}:{boot:Bootstrap;engine:ViewerEngine}){
 const params=new URLSearchParams(location.search);
 const preview=params.get('fc-preview')==='1';
 const byId=useMemo(()=>new Map<string,Structure>(boot.layers.flatMap(l=>l.structures).map(s=>[s.id,s])),[boot]);
 const [current,setCurrent]=useState<Request>(()=>({structureId:params.get('structure')||'',landmarkId:params.get('landmark')||undefined,request:'initial'}));
 const [origin,setOrigin]=useState(lumoraParentOrigin);
 const [motion,setMotion]=useState(()=>preview&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches);
 const [visible,setVisible]=useState(true),[theme,setTheme]=useState<'light'|'dark'>(()=>params.get('theme')==='dark'?'dark':params.get('theme')==='light'?'light':document.documentElement.dataset.theme==='dark'?'dark':'light');
 useEffect(()=>applyLumoraTheme(document.documentElement,theme),[theme]);
 const send=(type:string,payload:Record<string,unknown>={})=>window.parent.postMessage({channel:'anatavio-card-v1',type,...payload},origin);
 const structure=byId.get(current.structureId),validMarker=!current.landmarkId||(current.landmarkId.endsWith('@'+current.structureId)&&!!boot.landmarkAnchors[current.landmarkId]);
 const mapped=validMarker&&structure&&boot.layers.some(l=>l.id===structure.layer&&l.status==='ready')?structure:undefined;
 useEffect(()=>{
  if(window.parent===window)return;
  engine.setQuizMode(true);
  const onMessage=(e:MessageEvent)=>{
   if(e.source!==window.parent||!ALLOWED.has(e.origin)||e.data?.channel!=='lumora-card-v1')return;
   if(e.data.type==='hello'){setOrigin(e.origin);window.parent.postMessage({channel:'anatavio-card-v1',type:'ready',protocol:1},e.origin);return;}
   if(e.data.type==='visibility'&&typeof e.data.visible==='boolean'){setVisible(e.data.visible);return;}
   if(preview&&e.data.type==='motion'&&typeof e.data.enabled==='boolean'){setMotion(e.data.enabled);return;}
   if(e.data.type==='theme'&&(e.data.theme==='light'||e.data.theme==='dark')){setTheme(e.data.theme);return;}
   if(e.data.type!=='show'||typeof e.data.structureId!=='string'||e.data.structureId.length>400||typeof e.data.request!=='string'||e.data.request.length>128)return;
   setOrigin(e.origin);
   setCurrent({structureId:e.data.structureId,landmarkId:typeof e.data.landmarkId==='string'&&e.data.landmarkId.length<500?e.data.landmarkId:undefined,request:e.data.request});
  };
  window.addEventListener('message',onMessage);send('ready',{protocol:1});
  if(!document.referrer&&origin!=='https://uselumora.pages.dev')window.parent.postMessage({channel:'anatavio-card-v1',type:'ready',protocol:1},'https://uselumora.pages.dev');
  return()=>{window.removeEventListener('message',onMessage);engine.setQuizMode(false)};
 },[boot,engine,preview]);
 const onStatus=({key,status}:{key:string;status:StudyStatus})=>{if(key===current.request)send('status',{request:key,status});};
 return createPortal(<div className="atlas-card-render" aria-label="Anatavio 3D">
 <StudyViewport boot={boot} engine={engine} structure={mapped} marker={validMarker?current.landmarkId:undefined} cardKey={current.request} onStatus={onStatus} controls={false} visible={visible} theme={theme} preview={preview} motion={motion}/>
 </div>,document.body);
}
