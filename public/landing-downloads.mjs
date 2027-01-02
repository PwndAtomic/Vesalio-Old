// Download metadata comes from the official public release repository at publish time.
const REPO='https://github.com/PwndAtomic/anatavio';
const API='https://api.github.com/repos/PwndAtomic/anatavio/releases?per_page=20';
export const VERIFIED_DOWNLOADS={};
function kind(name){
 if(/\.exe$/i.test(name)&&/portable/i.test(name))return 'portable';
 if(/\.exe$/i.test(name)&&/setup|installer/i.test(name))return 'setup';
 if(/\.apk$/i.test(name))return 'apk';
 if(/\.ipa$/i.test(name))return 'ipa';
 if(/\.dmg$/i.test(name))return /arm64|aarch64/i.test(name)?'macArm':'macIntel';
 if(/\.appimage$/i.test(name))return 'linux';
 return null;
}
function officialUrl(value, path){
 try {const u=new URL(value);return u.protocol==='https:'&&u.hostname==='github.com'&&u.pathname.toLowerCase().startsWith('/pwndatomic/anatavio/releases/'+path+'/')&&!u.username&&!u.password?u.href:null;}catch{return null;}
}
export async function getLatestDownloads(){
 try{
  const response=await fetch(API,{headers:{Accept:'application/vnd.github+json','User-Agent':'Anatavio-site-build'},signal:AbortSignal.timeout(8000)});
  if(!response.ok)throw Error('GitHub API '+response.status);
  const releases=await response.json();
  if(!Array.isArray(releases))throw Error('Invalid release metadata');
  const found={};
  for(const r of releases){
   if(r.draft||r.prerelease||!Array.isArray(r.assets)||typeof r.tag_name!=='string')continue;
   const release=officialUrl(r.html_url,'tag');if(!release)continue;
   for(const a of r.assets){
    if(typeof a.name!=='string')continue;
    const k=kind(a.name),url=officialUrl(a.browser_download_url,'download');
    if(!k||found[k]||!url||!Number.isFinite(a.size)||a.size<=0)continue;
    found[k]={name:a.name,size:a.size,tag:r.tag_name,url,release};
   }
  }
  console.log('Official Anatavio download assets refreshed: '+Object.keys(found).join(', '));
  return {...VERIFIED_DOWNLOADS,...found};
 }catch(e){console.log('Download metadata: using verified release fallback ('+String(e)+')');return VERIFIED_DOWNLOADS;}
}
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const svg=(d)=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+d+'"/></svg>';
const icons={
 windows:svg('M3 4l8-1v9H3zm10-1l8-1v10h-8zM3 14h8v9l-8-1zm10 0h8v10l-8-1z'),
 android:svg('M5 10a7 7 0 0 1 14 0v7H5zM7 4 5 2m12 2 2-2M9 8h.01M15 8h.01M8 17v4m8-4v4'),
 apple:svg('M16 3H8a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2zM10 6h4M11 18h2'),
 mac:svg('M3 4h18v13H3zM8 21h8m-4-4v4'),
 linux:svg('M4 5h16v14H4zM7 9l4 3-4 3m6 0h4'),
 web:svg('M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM2 12h20M12 2c5 5 5 15 0 20-5-5-5-15 0-20z'),
 down:svg('M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4')
};
const formatSize=(n,lang)=>new Intl.NumberFormat(lang,{maximumFractionDigits:0}).format(n/1048576)+' MiB';
export function renderDownloads(lang,app,downloads=VERIFIED_DOWNLOADS){
 const nl=lang==='nl',T=(a,b)=>nl?a:b;
 const asset=(key,label)=>{
  const d=downloads[key];
  if(!d)return '<span class="download-unavailable">'+esc(label)+' · '+T('Nog niet beschikbaar','Not yet available')+'</span>';
  return '<a data-asset="'+key+'" class="download-asset" href="'+esc(d.url)+'"><span>'+icons.down+'<strong>'+esc(label)+'</strong><small>'+esc(d.tag)+' · '+esc(formatSize(d.size,lang))+'</small></span><span aria-hidden="true">↓</span></a>';
 };
 const link=(url,label)=>'<a class="download-asset" href="'+esc(url)+'"><span>'+icons.down+'<strong>'+esc(label)+'</strong></span><span aria-hidden="true">↓</span></a>';
 const card=(platform,name,caption,body)=>'<article class="download-card" data-platform="'+platform+'"><div class="download-card-head"><span class="download-icon">'+icons[platform]+'</span><div><h3>'+esc(name)+'</h3><p>'+esc(caption)+'</p></div></div><div class="download-card-actions">'+body+'</div></article>';
 return '<section class="wrap section downloads" id="downloads"><div class="section-head"><h2>'+T('Downloads','Downloads')+'</h2><a class="text-link" href="'+REPO+'/releases">'+T('Alle releases','All releases')+' ↗</a></div><div class="download-grid">'+
 card('windows','Windows','x64',asset('setup','Installer (.exe)')+asset('portable','Portable (.exe)'))+
 card('android','Android',T('Telefoon en tablet','Phone and tablet'),asset('apk','APK'))+
 card('apple','iPhone & iPad','iOS / iPadOS',asset('ipa',T('IPA (zelf ondertekenen)','IPA (unsigned)'))+link(new URL('../Anatavio.mobileconfig',app).href,'Web Clip (.mobileconfig)'))+
 card('mac','macOS','Intel / Apple silicon',asset('macArm','Apple silicon (.dmg)')+asset('macIntel','Intel (.dmg)'))+
 card('linux','Linux','x64',asset('linux','AppImage'))+
 card('web',T('Webapp','Web app'),'ChromeOS / '+T('alle apparaten','all devices'),'<a class="button primary" href="'+app+'">'+T('Open in browser','Open in browser')+'</a><button type="button" class="button secondary install-pwa" hidden>'+T('Installeer webapp','Install web app')+'</button>')+
 '</div><details class="install-help"><summary>'+T('Installatie-instructies','Installation instructions')+'</summary><div class="install-grid"><div><strong>iOS / iPadOS</strong><p>'+T('Open het Web Clip-profiel in Safari en installeer het via Instellingen. De IPA moet eerst ondertekend worden.','Open the Web Clip profile in Safari and install it in Settings. The IPA requires signing first.')+'</p></div><div><strong>Android</strong><p>'+T('Open de APK om de app te installeren.','Open the APK to install the app.')+'</p></div><div><strong>PC / Mac / Linux</strong><p>'+T('Open het installatiebestand voor je platform. De Linux AppImage moet uitvoerbaar zijn.','Open the installer for your platform. Make the Linux AppImage executable.')+'</p></div></div></details></section>';
}
