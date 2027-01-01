const ROOT='https://pwndatomic.github.io/lumora-flash-7k2q/';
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
