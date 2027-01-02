'use strict';
const {app,BrowserWindow,session,powerSaveBlocker}=require('electron');
const {createInterface}=require('node:readline');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
app.dock.hide();
app.commandLine.appendSwitch('force-device-scale-factor','1');
app.commandLine.appendSwitch('autoplay-policy','no-user-gesture-required');
app.commandLine.appendSwitch('disable-features','HardwareMediaKeyHandling');
const input=createInterface({input:process.stdin});
input.once('close',()=>app.quit());
let player;
app.whenReady().then(()=>{
 const profile=session.fromPartition('cinema');
 profile.setPermissionRequestHandler((wc,p,reply)=>reply(false));
 profile.setPermissionCheckHandler(()=>false);
 const page=pathToFileURL(path.resolve(process.argv.at(-1))).href;
 player=new BrowserWindow({width:1920,height:1080,show:false,frame:false,webPreferences:{
  session:profile,offscreen:true,sandbox:true,nodeIntegration:false,contextIsolation:true,
  backgroundThrottling:false,devTools:false,webSecurity:true
 }});
 const web=player.webContents;
 let blocker;
 const release=()=>{if(blocker!=null){powerSaveBlocker.stop(blocker);blocker=null}};
 web.on('media-started-playing',()=>{if(blocker==null)blocker=powerSaveBlocker.start('prevent-display-sleep')});
 web.on('media-paused',release);
 web.once('destroyed',release);
 web.setWindowOpenHandler(()=>({action:'deny'}));
 // Observe explicit provider rate limits without collecting request URLs.
 profile.webRequest.onCompleted({urls:['https://bingeapi.st/*','https://*.bingeapi.st/*']},e=>{
  if(e.statusCode!==429||!['xhr','subFrame'].includes(e.resourceType)||web.isDestroyed()||web.getURL()!==page)return;
  const header=Object.entries(e.responseHeaders||{}).find(([name])=>name.toLowerCase()==='retry-after')?.[1]?.[0];
  const delay=Number(header)||Math.ceil((Date.parse(header)-Date.now())/1000);
  const seconds=Number.isFinite(delay)&&delay>0?Math.min(86400,Math.ceil(delay)):120;
  web.executeJavaScript('limited67('+seconds+')').catch(()=>{});
 });
 // Only numeric playback observations leave the selected provider frame.
 // No media URLs, text, cookies or changes to the provider's player.
 let sampling=false;
 const sampler=setInterval(async()=>{
  if(sampling||web.isDestroyed()||web.getURL()!==page)return;
  sampling=true;
  try{
   const child=web.mainFrame.frames.find(f=>/^https:\/\/(bingeapi\.st|cinesrc\.st|embed\.vidrift\.net)\/embed2?\//.test(f.url));
   if(!child)return;
   const sample=await child.executeJavaScript(`(()=>{
    const v=document.querySelector('video');
    if(!v||!v.videoWidth||!v.videoHeight||v.readyState<2)return null;
    const q=v.getVideoPlaybackQuality?.();
    const en=t=>/^(en|eng)([-_]|$)/i.test(t.language);
    const audio=Array.from(v.audioTracks||[]).find(t=>t.enabled);
    const subs=Array.from(v.textTracks||[]).filter(t=>/^(captions|subtitles)$/.test(t.kind));
    const sub=subs.find(t=>t.mode==='showing');
    const lang=t=>!t?.language||/^(und|unknown)$/i.test(t.language)?0:en(t)?1:2;
    return [v.videoWidth,v.videoHeight,q?.totalVideoFrames||0,q?.droppedVideoFrames||0,
     Math.floor(v.currentTime),Number(v.paused||v.seeking),lang(audio),lang(sub),
     Number(!!(sub&&en(sub)&&sub.activeCues?.length)),Number(subs.some(en)),
     Number.isInteger(audio?.channels)&&audio.channels<=32?audio.channels:0];
   })()`);
   if(!Array.isArray(sample)||sample.length!==11||!sample.every(n=>Number.isSafeInteger(n)&&n>=0&&n<=2147483647))return;
   if(!web.isDestroyed()&&web.getURL()===page&&child.parent===web.mainFrame)
    await web.executeJavaScript('sample67('+JSON.stringify(sample)+')');
  }catch{}finally{sampling=false}
 },2000);
 web.once('destroyed',()=>clearInterval(sampler));
 web.on('will-navigate',e=>e.preventDefault());
 web.on('will-attach-webview',e=>e.preventDefault());
 web.on('render-process-gone',()=>app.quit());
 // Sample at display cadence so 24/25 fps video needn't fit a 30 Hz grid.
 // Keep only the newest pending image if the previous write runs long.
 web.setFrameRate(60);
 let busy=false,pending=null;
 function present(image){
  if(image.isEmpty())return;
  if(busy){pending=image;return}
  const pixels=image.toBitmap();
  if(pixels.length!==1920*1080*4)return;
  busy=true;
  process.stdout.write(pixels,()=>{
   busy=false;
   const next=pending;
   pending=null;
   if(next&&!web.isDestroyed())present(next);
  });
 }
 web.on('paint',(_,dirty,image)=>present(image));
 input.on('line',line=>{
  try{
   const m=JSON.parse(line);
   if(m.type==='quit')return app.quit();
   if(['mouseUp','mouseMove','mouseDown'].includes(m.type))web.sendInputEvent(m);
  }catch{}
 });
 web.loadURL(page).catch(()=>app.quit());
});
