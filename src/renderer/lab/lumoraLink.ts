import type {Bootstrap,Structure} from '../../shared/types';
const ROOT='https://uselumora.pages.dev/';
export function lumoraUrl(mode:'quiz'|'flip',params?:URLSearchParams,selection?:{id:string;latin:string;dutch?:string}){
 const query=new URLSearchParams();
 for(const key of ['fc-hc','fc-level','fc-detail']){const value=params?.get(key);if(value)query.set(key,value);}
 const course=!selection&&!!(params?.has('fc-hc')||params?.has('fc-mode')||params?.get('fc-course')==='1');
 if(course){query.set('fc-mode',mode);return ROOT+'#/anatomy?'+query.toString();}
 if(selection){query.set('fc-structure',selection.id);query.set('fc-term',selection.latin);if(selection.dutch)query.set('fc-clue',selection.dutch);}
 return ROOT+(mode==='quiz'?'#/atlas-quiz':'#/atlas-flash')+(query.toString()?'?'+query.toString():'');
}
export function openLumora(mode:'quiz'|'flip',params?:URLSearchParams,selection?:{id:string;latin:string;dutch?:string}){
 const url=lumoraUrl(mode,params,selection);
 if(location.protocol==='https:'&&location.hostname==='pwndatomic.github.io')location.assign(url);
 else window.open(url,'_blank','noopener,noreferrer');
}


export type AtlasModelSet='z-anatomy'|'bodyparts3d';
export interface AtlasCardReference {structureId:string;landmarkId?:string;modelSet:AtlasModelSet;region?:string;kind:'identify'|'fact'}
export interface LumoraDeck {title:string;desc:string;defaultLevel?:'easy'|'hard';cards:{t:string;d:string;hc?:string;chapters?:string[];studyLevel?:'easy'|'hard';studyKind?:'identify'|'fact';atlas?:AtlasCardReference}[]}
export interface AnatavioDeck extends LumoraDeck {version:1;source:'anatavio';sourceId:string;modelSet:AtlasModelSet}
export const atlasModelSet=(boot:Bootstrap):AtlasModelSet=>boot.layers.find(l=>l.id==='skeleton')?.modelFolder.includes('bodyparts')?'bodyparts3d':'z-anatomy';
export function atlasCardReference(boot:Bootstrap,s:Structure|undefined,marker:string|undefined,kind:AtlasCardReference['kind']):AtlasCardReference|undefined{
 if(!s||!boot.layers.some(l=>l.id===s.layer&&l.status==='ready')||(marker&&(!marker.endsWith('@'+s.id)||!boot.landmarkAnchors[marker])))return undefined;
 return {structureId:s.id,...(marker?{landmarkId:marker}:{}),modelSet:atlasModelSet(boot),region:s.region,kind};
}
export function atlasFilterSourceId(modelSet:AtlasModelSet,descriptor:URLSearchParams):string{
 const ordered=[...descriptor.entries()].filter(([k])=>k!=='v').sort(([a],[b])=>a.localeCompare(b)).map(([k,v])=>k+'='+v).join('&');
 let a=2166136261,b=3335557771;for(let i=0;i<ordered.length;i++){a=Math.imul(a^ordered.charCodeAt(i),16777619);b=Math.imul(b^ordered.charCodeAt(i),2246822519);}
 return 'anatavio:'+modelSet+':atlas:'+(a>>>0).toString(36)+(b>>>0).toString(36);
}
/** An explicit click opens a short deck descriptor, not a file or model payload. */
export function openLumoraAtlasDescriptor(descriptor:URLSearchParams):void{
 const url=ROOT+'#/atlas-import?'+descriptor.toString();
 if(location.protocol==='https:'&&location.hostname==='pwndatomic.github.io')location.assign(url);else window.open(url,'_blank','noopener,noreferrer');
}
export function downloadLumoraDeck(deck:LumoraDeck):void{
 const a=document.createElement('a');
 a.href=URL.createObjectURL(new Blob([JSON.stringify(deck)],{type:'application/json'}));
 a.download=(deck.title.replace(/[^\p{L}\p{N} _-]+/gu,'').trim().slice(0,100)||'Anatavio')+'.json';
 document.body.appendChild(a);a.click();a.remove();
 window.setTimeout(()=>URL.revokeObjectURL(a.href),3000);
}

/** User-initiated deck export; only the selected card pairs travel in the URL fragment.
 * The receiver confirms the import. Large decks and unsupported browsers use a JSON file. */
export async function importLumoraDeck(deck:LumoraDeck):Promise<'opened'|'downloaded'>{
 if(!deck.cards.length||typeof CompressionStream==='undefined'){downloadLumoraDeck(deck);return 'downloaded';}
 let popup:Window|null=null;
 if(location.protocol==='https:'||location.protocol==='http:'){
  // Reserve the new tab while the user's click is still active; detach its opener.
  try{popup=window.open('about:blank','_blank');if(popup)popup.opener=null;}catch{/* browser may block popups */}
 }
 try{
  const payload=JSON.stringify({t:deck.title,d:deck.desc,c:deck.cards.map(({t,d})=>[t,d])});
  const compressed=new Uint8Array(await new Response(new Blob([payload]).stream().pipeThrough(new CompressionStream('deflate-raw' as CompressionFormat))).arrayBuffer());
  let binary='';for(let i=0;i<compressed.length;i+=0x8000)binary+=String.fromCharCode(...compressed.subarray(i,i+0x8000));
  const token=btoa(binary).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/g,'');
  const url=ROOT+'#/import/'+token;
  // Do not hand enormous fragments to the browser or mobile OS.
  if(url.length>32000)throw new Error('Deck too large for a share link');
  if(popup&&!popup.closed)popup.location.replace(url);
  else if(location.protocol==='https:'||location.protocol==='http:')location.assign(url);
  else window.open(url,'_blank','noopener,noreferrer');
  return 'opened';
 }catch{
  try{popup?.close();}catch{/* ignored */}
  downloadLumoraDeck(deck);return 'downloaded';
 }
}

/** The native Atlas quiz UI lives in Lumora; preserve this Atlas's model set. */
export function atlasQuizLumoraUrl(model?:string):string{
 const selected=model==='bodyparts3d'?'bodyparts3d':'z-anatomy';
 return ROOT+'#/atlas-quiz?model-set='+selected;
}
export function openAtlasQuizLumora(model?:string):void{
 const url=atlasQuizLumoraUrl(model);
 if(location.protocol==='https:'&&location.hostname==='pwndatomic.github.io')location.assign(url);
 else window.open(url,'_blank','noopener,noreferrer');
}
