import type {ThemeMode} from './theme';

/** Same visual system and explicit parent origins for the Lumora study embeds. */
const PARENTS=new Set(['https://pwndatomic.github.io','https://uselumora.pages.dev']);
export function isLumoraEmbed():boolean{
 return window.parent!==window&&['lumora','atlas-quiz','atlas-flash','card','deck'].includes(new URLSearchParams(location.search).get('fc-view')||'');
}
export function lumoraParentOrigin():string{
 try {const origin=new URL(document.referrer).origin;if(PARENTS.has(origin))return origin;}catch{/* no referrer */}
 return 'https://pwndatomic.github.io';
}
export function requestedLumoraTheme():ThemeMode|null{
 const value=new URLSearchParams(location.search).get('theme');
 return isLumoraEmbed()&&(value==='dark'||value==='light')?value:null;
}
export function studySceneColor(theme:ThemeMode):number{
 return isLumoraEmbed()?(theme==='dark'?0x242633:0xe9ecf3):(theme==='dark'?0x1a1d22:0xe8eaed);
}
export function applyLumoraTheme(root:HTMLElement,mode:ThemeMode):void{
 const dark=mode==='dark';
 const panel=dark?'#161823':'#ffffff',page=dark?'#0c0d14':'#f6f7fb',fill=dark?'#202330':'#f2f3f8';
 const text=dark?'#f2f3f9':'#14161f',muted=dark?'#a2a8bc':'#646b7e',line=dark?'#303344':'#e2e5ef';
 const scene=dark?'#242633':'#e9ecf3',accent='#6c5ce7';
 const tokens:Record<string,string>={
  '--bg':panel,'--surface':panel,'--fill':fill,'--study-page':page,'--study-canvas':scene,
  '--text':text,'--ink':text,'--muted':muted,'--line':line,'--brand':accent,'--accent':accent,
  '--on-accent':'#ffffff','--accent-soft':dark?'#6c5ce744':'#6c5ce71f',
  '--scene':scene,'--stage-1':scene,'--stage-2':scene,'--glass':panel,'--glass-mica':panel,
  '--highlight':'transparent','--good':dark?'#38cf9b':'#087b51','--bad':dark?'#ff8b9b':'#bd2448',
  '--shadow':dark?'#00000066':'#1e1e5020','--vs-radius-sm':'8px','--vs-radius-md':'10px','--vs-radius-lg':'12px','--vs-radius-xl':'16px',
 };
 root.classList.add('lumora-embedded');root.classList.remove('oled','vs-warm','mica');
 for(const [name,value] of Object.entries(tokens))root.style.setProperty(name,value);
 root.dataset.theme=mode;
}
