// Metadata-only deck transfer for Lumora. Never mounts a ViewerEngine or requests model geometry.
import {exportedChapterDeck} from './ChapterCards';
import {atlasFiltersFromDescriptor,exportedAtlasDeck,filterAtlasCards,makeCards} from './Flashcards';
import {loadWikidata,loadNerves} from '../wikidata';
import type {Lang} from '../i18n';
import type {AnatavioDeck} from './lumoraLink';
import {lumoraParentOrigin} from '../theme/lumora';
const ALLOWED=new Set(['https://pwndatomic.github.io','https://uselumora.pages.dev']);
export function startDeckExport(params:URLSearchParams):void{
 if(window.parent===window)return;
 let origin=lumoraParentOrigin(),promise:Promise<AnatavioDeck>|null=null;
 const send=(type:string,payload:Record<string,unknown>={})=>window.parent.postMessage({channel:'anatavio-deck-v1',type,...payload},origin);
 const make=async()=>{
  // The shim reads data JSON and the model manifest only. With no React App/engine mounted,
  // there is no geometry loader, GPU context, or model preload.
  const boot=await window.osteo.bootstrap();
  let deck:AnatavioDeck;
  if(params.get('deck')==='course')deck=exportedChapterDeck(boot,params.get('fc-hc')||'all',params.get('fc-level')==='hard');
  else if(params.get('deck')==='atlas'){
   const lang:Lang=params.get('lang')==='en'?'en':'nl',filters=atlasFiltersFromDescriptor(boot,params);
   const [wd,nerves]=await Promise.all([loadWikidata().catch(()=>null),loadNerves().catch(()=>null)]);
   const cards=filterAtlasCards(makeCards(boot,lang,wd,nerves),filters);
   if(cards.length>10000)throw Error('Choose a layer, region or card type in Anatavio. Lumora supports at most 10,000 cards per set.');
   deck=exportedAtlasDeck(boot,lang,filters,cards);
  }else throw Error('Choose a valid Anatavio deck.');
  if(!deck.cards.length)throw Error('This selection has no cards.');
  if(deck.cards.length>10000)throw Error('This deck exceeds 10,000 cards.');
  return deck;
 };
 const ready=()=>{send('ready',{protocol:1});if(!document.referrer&&origin!=='https://uselumora.pages.dev')window.parent.postMessage({channel:'anatavio-deck-v1',type:'ready',protocol:1},'https://uselumora.pages.dev');};
 const onMessage=(e:MessageEvent)=>{
  if(e.source!==window.parent||!ALLOWED.has(e.origin)||e.data?.channel!=='lumora-deck-v1')return;
  if(e.data.type==='hello'){origin=e.origin;ready();return;}
  if(e.data.type!=='export'||typeof e.data.request!=='string'||e.data.request.length>128)return;
  origin=e.origin;const request=e.data.request;
  if(!promise)promise=make().catch(err=>{promise=null;throw err});
  void promise.then(deck=>send('deck',{request,deck}),err=>send('error',{request,message:err instanceof Error?err.message:String(err)}));
 };
 window.addEventListener('message',onMessage);ready();
}
