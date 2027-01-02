'use strict';
// Run only in a disposable copy of the bundled Electron helper. No app profile,
// sync bridge, playback log or title history. One muted frame at a time.
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const fs=require('node:fs');
const os=require('node:os');
const origins={
 VidSpark:'https://vidspark.to',VidCore:'https://vidcore.org',
 ScreenScape:'https://flix.screenscape.me',VidLink:'https://vidlink.pro',
 EmbedWave:'https://embedwave.cc'
};
function candidate(name,id,season,episode,start=0){
 const tv=season!=null;
 if(!Object.hasOwn(origins,name)||![id,...(tv?[season,episode]:[])].every(n=>Number.isSafeInteger(n)&&n>0)||
    tv!==(episode!=null)||!Number.isSafeInteger(start)||start<0)throw Error('Invalid test case');
 const type=tv?'tv':'movie';
 const part=tv?'tv/'+id+'/'+season+'/'+episode:'movie/'+id;
 const prefix=['EmbedWave','VidCore'].includes(name)?'/embed/':'/';
 const url=new URL(name==='ScreenScape'?'/embed':prefix+part,origins[name]);
 if(name==='ScreenScape')url.search=new URLSearchParams({tmdb:id,type,lan:'eng',...(tv?{s:season,e:episode}:{})});
 if(name==='VidCore')url.searchParams.set('lang','en');
 if(name==='EmbedWave')url.searchParams.set('server','videasy');
 if(['VidSpark','VidCore','VidLink'].includes(name))url.searchParams.set('startAt',start);
 if(['VidLink','VidCore'].includes(name))url.searchParams.set('autoplay','true');
 return url;
}
module.exports={candidate,origins};
if(require.main===module){
 const {app,BrowserWindow,session}=require('electron');
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'hc-lab-'));
 app.setPath('userData',dir);
 app.commandLine.appendSwitch('autoplay-policy','no-user-gesture-required');
 app.whenReady().then(async()=>{
  app.dock?.hide();
  app.on("window-all-closed",()=>{});
  for(const name of Object.keys(origins)){
   // Fixed public-domain fixtures. Never accept profile records or arbitrary URLs.
   const film=process.argv.includes('--night')?10331:3085;
   const url=candidate(name,film);
   const profile=session.fromPartition('lab-'+name);
   profile.setPermissionCheckHandler(()=>false);
   profile.setPermissionRequestHandler((w,p,done)=>done(false));
   profile.on('will-download',e=>e.preventDefault());
   const win=new BrowserWindow({show:false,width:1920,height:1080,webPreferences:{
    session:profile,sandbox:true,contextIsolation:true,nodeIntegration:false,webSecurity:true,backgroundThrottling:false
   }});
   const web=win.webContents;
   web.setAudioMuted(true);
   const result={name,film,status:0,popups:0,progress:false,video:false,englishCC:false};
   web.setWindowOpenHandler(()=>{result.popups++;return {action:'deny'}});
   web.on('will-navigate',e=>e.preventDefault());
   web.on('will-attach-webview',e=>e.preventDefault());
   profile.webRequest.onCompleted(e=>{if(e.resourceType==='subFrame'&&e.url===url.href)result.status=e.statusCode});
   const html=path.join(dir,name+'.html');
   fs.writeFileSync(html,'<!doctype html><meta http-equiv="Content-Security-Policy" content="default-src \'none\';frame-src '+url.origin+'"><iframe sandbox="allow-scripts allow-same-origin allow-presentation" allow="autoplay; fullscreen; picture-in-picture; encrypted-media" width="1880" height="1040"></iframe>');
   await win.loadURL(pathToFileURL(html).href);
   profile.webRequest.onErrorOccurred(e=>{if(e.resourceType==="subFrame"&&e.url===url.href)result.network=String(e.error).match(/ERR_[A-Z_]+/)?.[0]});
   const begin=Date.now();
   await web.executeJavaScript(`(()=>{
    const f=document.querySelector('iframe'),u=new URL(${JSON.stringify(url.href)});
    window.progress68=false;
    addEventListener('message',e=>{
     if(e.origin!==u.origin||e.source!==f.contentWindow)return;
     let m=e.data;
     if(typeof m==='string'&&m.length<4096)try{m=JSON.parse(m)}catch{return}
     const p=m?.data||m;
     if(Number.isFinite(p?.currentTime)&&p.currentTime>0&&Number.isFinite(p.duration)&&p.duration>p.currentTime)window.progress68=true;
    });
    f.src=u.href;
   })()`);
   for(let i=0;i<15;i++){
    await new Promise(resolve=>setTimeout(resolve,1000));
    if(web.isDestroyed()||result.status>=400||result.popups)break;
    result.progress=await web.executeJavaScript('window.progress68===true');
    const child=web.mainFrame.frames.find(f=>f.url.startsWith(url.origin+'/'));
    if(!child)continue;
    result.loaded=true;
    const sample=await Promise.race([child.executeJavaScript(`(()=>{
     const v=document.querySelector('video');
     if(!v||v.paused||!v.videoWidth||v.currentTime<=0)return null;
     return [v.videoWidth,v.videoHeight,Array.from(v.textTracks).some(t=>t.mode==='showing'&&/^en(g)?(-|$)/i.test(t.language))];
    })()`).catch(()=>null),new Promise(resolve=>setTimeout(()=>resolve(null),500))]);
    if(Array.isArray(sample)&&sample.length===3&&sample.slice(0,2).every(n=>Number.isInteger(n)&&n>0&&n<=16384)){
     result.video=true;result.size=sample.slice(0,2);result.englishCC=sample[2]===true;
     result.firstMs??=Date.now()-begin;
     if(result.progress&&result.englishCC)break;
    }
   }
   win.destroy();
   console.log(JSON.stringify(result));
  }
  app.quit();
 }).catch(()=>{console.error('Lab interrupted');app.exit(1)});
}
