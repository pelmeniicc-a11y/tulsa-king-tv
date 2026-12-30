'use strict';
const {app,BrowserWindow,session}=require('electron');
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
 web.setWindowOpenHandler(()=>({action:'deny'}));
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
