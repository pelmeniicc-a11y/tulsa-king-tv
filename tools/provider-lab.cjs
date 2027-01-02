'use strict';
// Run only in a disposable copy of the bundled Electron helper. No app profile,
// sync bridge, playback log or title history. One muted frame at a time.
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const fs=require('node:fs');
const os=require('node:os');
const origins=Object.freeze({
 Gembed:'https://embed.gibox.live',Vidora:'https://vidora.ac',FMOV:'https://fmov.my',
 Stellar:'https://stellar.rip',Mapple:'https://mapple.fun',Chillflix:'https://www.chillflix.pw',
 VidZee:'https://player.vidzee.wtf',VixSrc:'https://vixsrc.to',AutoEmbed:'https://autoembed.me',
 VidKing:'https://www.vidking.net',Videasy:'https://player.videasy.ws',
 VidFast:'https://vidfast.to',VidRock:'https://vidrock.net',VidNest:'https://vidnest.fun'
});
function candidate(name,id,season,episode,start=0){
 const tv=season!=null;
 if(!Object.hasOwn(origins,name)||![id,...(tv?[season,episode]:[])].every(n=>Number.isSafeInteger(n)&&n>0)||
    tv!==(episode!=null)||!Number.isSafeInteger(start)||start<0)throw Error('Invalid test case');
 if(name==='AutoEmbed'){
  const url=new URL(tv?'/tv/tmdb/'+id+'-'+season+'-'+episode:'/movie/tmdb/'+id,origins[name]);
  url.search=new URLSearchParams({ds_lang:'en',autoplay:'1'});
  return url;
 }
 const part=tv?'tv/'+id+'/'+season+'/'+episode:'movie/'+id;
 if(name==='Stellar'||name==='Mapple'){
  const base=name==='Stellar'?'/en/watch/embed/':'/watch/';
  const url=new URL(base+(tv?'tv/'+id+'-'+season+'-'+episode:part),origins[name]);
  url.search=new URLSearchParams({autoPlay:'true',startAt:start,...(tv?{autoNext:'false'}:{})});
  return url;
 }
 const prefix=['VidRock','VidNest','VixSrc','Vidora'].includes(name)?'/':'/embed/';
 const url=new URL(prefix+(tv&&name==='FMOV'?part.replace('tv/','series/'):part),origins[name]);
 if(name==='Gembed')url.search=new URLSearchParams({autoplay:'1',lang:'en',progress:start,autonext:'0'});
 if(name==='Vidora')url.search=new URLSearchParams({autoplay:'true',startAt:start,nextbutton:'false'});
 if(name==='FMOV')url.searchParams.set('autoplay','1');
 if(name==='Chillflix')url.search=new URLSearchParams({autoplay:'true',watchparty:'false',prefer4k:'1',startAt:start});
 if(name==='VixSrc')url.search=new URLSearchParams({lang:'en',autoplay:'true',startAt:start});
 if(name==='VidKing')url.search=new URLSearchParams({autoPlay:'true',progress:start});
 if(name==='Videasy')url.search=new URLSearchParams({autoplay:'1',autonext:'0',ds_lang:'en',startAt:start});
 if(name==='VidNest'&&start)url.searchParams.set('startAt',start);
 return url;
}
// Two different episode failures remove a candidate from routine probes.
// An explicit retest remains available on another network or after an outage.
const retired=Object.freeze({
 Gembed:'HTTP 404',FMOV:'HTTP 404',Stellar:'HTTP 403',
 Vidora:'Sandbox notice without video',Mapple:'Frame refusal and sandbox notice',Chillflix:'Frame refused',
 VidKing:'DNS failure',Videasy:'Sandbox notice',VidFast:'Certificate failure',
 VidRock:'Frame refused',VidNest:'Frame refused',VidZee:'HTTP 520 or frame refused',
 VixSrc:'HTTP 403',AutoEmbed:'Frame refused'
});
function selection(args){
 const flags=args.filter(a=>a.startsWith('--provider='));
 if(!flags.length)return Object.keys(origins).filter(name=>!Object.hasOwn(retired,name));
 const name=flags[0].slice('--provider='.length);
 if(flags.length!==1||!Object.hasOwn(origins,name))throw Error('Choose one known provider');
 return [name];
}
function fixture(args){
 const flags=args.filter(a=>a.startsWith('--episode=')||a.startsWith('--movie='));
 if(flags[0]?.startsWith('--movie=')){
  const value=flags[0].slice('--movie='.length);
  if(flags.length!==1||args.includes('--night')||!/^\d+$/.test(value)||!Number.isSafeInteger(+value)||+value<1)throw Error('Invalid movie');
  return [+value];
 }
 if(!flags.length)return [args.includes('--night')?10331:3085];
 const value=flags[0].slice('--episode='.length);
 if(args.includes('--night')||flags.length!==1||!/^\d+:\d+:\d+$/.test(value))throw Error('Invalid episode');
 const ids=value.split(':').map(Number);
 if(!ids.every(n=>Number.isSafeInteger(n)&&n>0))throw Error('Invalid episode');
 return ids;
}
function moving(a,b){
 return !!(a&&b&&b[0]>0&&b[1]>0&&b[2]>a[2]&&b[2]-a[2]<=4&&b[3]>a[3]);
}
module.exports={candidate,origins,selection,fixture,moving,retired};
if(require.main===module){
 const names=selection(process.argv),ids=fixture(process.argv);
 if(!names.length){
  console.log('No active candidates. Explicit retests only:',Object.keys(retired).join(', '));
  process.exit(0);
 }
 const {app,BrowserWindow,session}=require('electron');
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'hc-lab-'));
 app.setPath('userData',dir);
 app.commandLine.appendSwitch('autoplay-policy','no-user-gesture-required');
 app.whenReady().then(async()=>{
  app.dock?.hide();
  app.on("window-all-closed",()=>{});
  for(const name of names){
   const url=candidate(name,...ids);
   const profile=session.fromPartition('lab-'+name);
   profile.setPermissionCheckHandler(()=>false);
   profile.setPermissionRequestHandler((w,p,done)=>done(false));
   profile.on('will-download',e=>e.preventDefault());
   const win=new BrowserWindow({show:false,width:1920,height:1080,webPreferences:{
    offscreen:true,session:profile,sandbox:true,contextIsolation:true,nodeIntegration:false,webSecurity:true,backgroundThrottling:false
   }});
   const web=win.webContents;
   web.setAudioMuted(true);
   const result={name,status:0,popups:0,progress:false,video:false,englishCC:false};
   web.on('media-started-playing',()=>result.mediaStarted=true);
   web.on('console-message',event=>{
    if(/refused to frame|framing .*violates|frame-ancestors/i.test(event.message||''))result.frameRefused=true;
   });
   web.setWindowOpenHandler(()=>{result.popups++;return {action:'deny'}});
   web.on('will-navigate',e=>{result.navigation=true;e.preventDefault()});
   web.on('will-attach-webview',e=>e.preventDefault());
   profile.webRequest.onCompleted(e=>{if(e.resourceType==='subFrame'&&e.url===url.href)result.status=e.statusCode});
   const html=path.join(dir,name+'.html');
   fs.writeFileSync(html,'<!doctype html><meta http-equiv="Content-Security-Policy" content="default-src \'none\';frame-src '+url.origin+'"><iframe sandbox="allow-scripts allow-same-origin allow-presentation" allow="autoplay; fullscreen; picture-in-picture; encrypted-media" width="1880" height="1040"></iframe>');
   await win.loadURL(pathToFileURL(html).href);
   profile.webRequest.onErrorOccurred(e=>{if(e.resourceType==="subFrame"&&e.url===url.href)result.network=String(e.error).match(/ERR_[A-Z_]+/)?.[0]});
   const begin=Date.now();
   await web.executeJavaScript(`(()=>{
    const f=document.querySelector('iframe'),u=new URL(${JSON.stringify(url.href)});
    window.progress68=false;let lastTime=null;
    addEventListener('message',e=>{
     if(e.origin!==u.origin||e.source!==f.contentWindow)return;
     let m=e.data;
     if(typeof m==='string'&&m.length<4096)try{m=JSON.parse(m)}catch{return}
     const p=m?.data||m;
     if(Number.isFinite(p?.currentTime)&&p.currentTime>=0&&Number.isFinite(p.duration)&&p.duration>p.currentTime){
      if(lastTime!==null&&p.currentTime>lastTime&&p.currentTime-lastTime<=10)window.progress68=true;
      lastTime=p.currentTime;
     }
    });
    f.src=u.href;
   })()`);
   const previous=new Map();
   let last=null;
   result.pictureChanges=0;
   for(let i=0;i<25;i++){
    await new Promise(resolve=>setTimeout(resolve,1000));
    if(web.isDestroyed()||result.network||result.status>=400||result.popups)break;
    result.progress=await web.executeJavaScript('window.progress68===true');
    // A provider clock can advance underneath a static restriction page.
    if(result.mediaStarted){
     const pic=await web.capturePage();
     if(!pic.isEmpty()){
      const pixels=pic.resize({width:64,height:36}).toBitmap();
      if(last){
       let count=0;
       for(let j=1;j<pixels.length;j+=4)if(Math.abs(pixels[j]-last[j])>15)count++;
       if(count>pixels.length/40)result.pictureChanges++;
      }
      last=pixels;
     }
    }
    const root=web.mainFrame.frames.find(f=>f.url.startsWith(url.origin+'/'));
    if(!root)continue;
    for(const child of root.framesInSubtree.slice(0,8)){
     const sample=await Promise.race([child.executeJavaScript(`(()=>{
      const v=document.querySelector('video');
      const text=(document.body?.innerText||'').slice(0,2000);
      const warning=Number(/sandbox/i.test(text))+2*Number(/referr?er/i.test(text));
      if(!v||v.paused)return [0,0,0,0,0,0,warning,0];
      const cc=Array.from(v.textTracks).find(t=>t.mode==='showing'&&/^(en|eng)(-|$)/i.test(t.language));
      return [v.videoWidth,v.videoHeight,Math.floor(v.currentTime),v.getVideoPlaybackQuality?.().totalVideoFrames||0,
       Number(!!cc),Number(!!cc?.activeCues?.length),warning,
       Number(Array.from(v.audioTracks||[]).some(t=>t.enabled&&/^(en|eng)(-|$)/i.test(t.language)))];
     })()`).catch(()=>null),new Promise(resolve=>setTimeout(()=>resolve(null),200))]);
     if(!Array.isArray(sample)||sample.length!==8||!sample.every(n=>Number.isSafeInteger(n)&&n>=0&&n<=2147483647))continue;
     if(sample[6]&1)result.sandboxNotice=true;
     if(sample[6]&2)result.referrerNotice=true;
     if(moving(previous.get(child),sample)){
      result.video=true;result.size=sample.slice(0,2);
      result.englishCC||=sample[4]===1;
      result.englishCue||=sample[5]===1;
      result.englishAudioTag||=sample[7]===1;
      result.firstMs??=Date.now()-begin;
     }
     previous.set(child,sample);
    }
    if(result.navigation)break;
    if(result.progress&&result.englishCue&&result.englishAudioTag&&result.pictureChanges>=2)break;
   }
   result.elapsedMs=Date.now()-begin;
   win.destroy();
   console.log(JSON.stringify(result));
  }
  app.quit();
 }).catch(()=>{console.error('Lab interrupted');app.exit(1)});
}
