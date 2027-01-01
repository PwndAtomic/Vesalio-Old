const ROOT='https://pwndatomic.github.io/lumora-flash-7k2q/';
export function lumoraUrl(mode:'quiz'|'flip',params?:URLSearchParams,selection?:{id:string;latin:string;dutch?:string}){
 const query=new URLSearchParams();
 for(const key of ['fc-hc','fc-level']){const value=params?.get(key);if(value)query.set(key,value);}
 query.set('fc-mode',mode);
 if(selection){query.set('fc-structure',selection.id);query.set('fc-term',selection.latin);if(selection.dutch)query.set('fc-clue',selection.dutch);}
 return ROOT+'#/anatomy?'+query.toString();
}
export function openLumora(mode:'quiz'|'flip',params?:URLSearchParams,selection?:{id:string;latin:string;dutch?:string}){
 const url=lumoraUrl(mode,params,selection);
 if(location.protocol==='https:'&&location.hostname==='pwndatomic.github.io')location.assign(url);
 else window.open(url,'_blank','noopener,noreferrer');
}
