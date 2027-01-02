'use strict';
// AVPlay owns one hardware plane. Never open a second player before releasing it.
function samsungDirect(pos){
 const api=window.webapis?.avplay;
 // Keep the sidecar VTT on the HTML path.
 if(!api||avPref('engine')==='HTML video'||show.movie===10331)return false;
 const plane=document.createElement('object');
 plane.type='application/avplayer';
 plane.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none';
 const caption=el(document.body,'div','','avSubtitle');caption.hidden=true;
 panel.hidden=main.hidden=true;
 document.body.insertBefore(plane,$('notice'));frame=plane;
 document.body.classList.add('avPlaying');
 let closed=false,timer,subtitleTimer,seekTimer,seeking=false,tracks=[],textTrack,armed=false;
 const live=()=>!closed&&frame===plane;
 function release(){
  if(closed)return;
  closed=true;clearTimeout(timer);clearTimeout(subtitleTimer);clearTimeout(seekTimer);
  clearInterval(monitor);clearInterval(focusTimer);
  try{api.stop()}catch{}
  try{api.close()}catch{}
  caption.remove();plane.remove();document.body.classList.remove('avPlaying');
 }
 function fallback(){
  if(!live())return;
  const resume=confirmed?time:pos;
  release();frame=null;playing=ready=false;hideBar();time=0;confirmed=false;started=lastMove=Date.now();
  direct(resume,true);
 }
 function info(t){
  let x={};try{x=JSON.parse(t.extra_info)}catch{}
  return {...x,id:t.index,language:x.language||x.track_lang||'',codec:x.fourCC};
 }
 function current(){
  try{const a=api.getCurrentStreamInfo().find(t=>t.type==='AUDIO');return a&&info(a)}catch{return null}
 }
 function captions(){
  caption.hidden=true;
  if(textTrack&&avPref('captions')==='English'){
   try{api.setSelectTrack('TEXT',textTrack.index);plane.captionRequested=true;return true}catch{}
  }
  return false;
 }
 function seek(sec,after){
  if(seeking)return;
  seeking=true;caption.hidden=true;
  seekTimer=setTimeout(fallback,10000);
  api.seekTo(Math.round(Math.max(0,sec)*1000),()=>{
   if(!live())return;
   clearTimeout(seekTimer);seeking=false;captions();if(after)after();
  },fallback);
 }
 function send(cmd,args){
  if(!live()||!ready)return;
  try{
   if(cmd==='play'){api.play();playing=true;lastMove=Date.now();playerState(false)}
   if(cmd==='pause'){api.pause();playing=false;playerState(true);persist();window.SeriesCloud?.sync()}
   if(cmd==='seek')seek(args[0]);
   if(cmd==='setMuted')args[0]?api.disableAudioStream():api.enableAudioStream();
  }catch{fallback()}
 }
 function videoHeight(){
  try{
   const video=api.getCurrentStreamInfo().find(t=>t.type==='VIDEO');
   return video?Number(info(video).Height||info(video).height)||0:0;
  }catch{return 0}
 }
 function videoFormat(){
  try{
   const track=api.getCurrentStreamInfo().find(t=>t.type==='VIDEO');
   if(!track)return '';
   const v=info(track),codec=String(v.codec||'').toUpperCase();
   return [v.Width||v.width?Number(v.Width||v.width)+' × '+videoHeight():'',
    /^[A-Z0-9.-]{2,16}$/.test(codec)?codec:''].filter(Boolean).join(' · ');
  }catch{return ''}
 }
 plane.av={release,send,current,captions,videoHeight,videoFormat,get tracks(){return tracks},select:t=>api.setSelectTrack('AUDIO',t.id)};
 function begin(){
  if(!live())return;
  try{
   if(avPref('target67')==='Strict Full HD'&&!(videoHeight()>=1080))return fallback();
   const total=api.getTotalTrackInfo();
   tracks=total.filter(t=>t.type==='AUDIO').map(info);
   textTrack=englishCaption67(total.filter(t=>t.type==='TEXT'),info);
   const selected=pickAudio(tracks);
   if(!selected&&!(tracks.length===1&&!tracks[0].language&&
       !(Number(tracks[0].channels)<=2&&avPref('stereo')==='Off')))return fallback();
   if(total.some(t=>t.type==='TEXT'))api.setSilentSubtitle(true);
   api.play();
   if(selected&&current()?.id!==selected.id)api.setSelectTrack('AUDIO',selected.id);
   captions();
   let attempts=0;
   function verify(){
    if(!live())return;
    const active=current();
    if(selected&&(!active||active.id!==selected.id||active.language&&!englishTrack(active))){
     if(++attempts>2)return fallback();
     try{api.setSelectTrack('AUDIO',selected.id)}catch{return fallback()}
     return setTimeout(verify,450);
    }
    try{if(!muted)api.enableAudioStream()}catch{return fallback()}
    armed=true;ready=true;playing=true;lastMove=Date.now();note('');playerState(false);
   }
   setTimeout(verify,300);
  }catch{fallback()}
 }
 try{
  api.open('https://archive.org/download/'+archive[show.movie]);
  api.disableAudioStream();
  api.setDisplayRect(0,0,1920,1080);
  api.setListener({
   onerror:fallback,
   onsubtitlechange(ms,text){
    if(!live()||!textTrack||avPref('captions')!=='English')return;
    plane.captionSeen=true;caption.textContent=String(text).replace(/<[^>]*>/g,'');caption.hidden=false;
    clearTimeout(subtitleTimer);subtitleTimer=setTimeout(()=>caption.hidden=true,ms);
   },
   oncurrentplaytime(ms){
    if(!live()||!armed||seeking||!playing||!Number.isFinite(ms)||ms<0)return;
    const t=ms/1000;
    if(!confirmed&&pos&&t<pos-5)return;
    clearTimeout(timer);
    if(t>time){lastMove=Date.now();if(t>1&&!confirmed){confirmed=true;save('last','1-1')}}
    time=t;recordActivity();refreshHUD();
    if(Date.now()-lastWrite>4000){persist();lastWrite=Date.now()}
   },
   onstreamcompleted(){
    if(!live())return;
    if(confirmed&&!seeking){save('watched-1-1',1);save(key(),0);time=0;remember()}
    closePlayer();
   }
  });
  remote.hidden=false;focusRemote();focusTimer=setInterval(focusRemote,400);
  timer=setTimeout(fallback,18000);
  monitor=setInterval(()=>{if(playing&&Date.now()-lastMove>25000)fallback()},1000);
  note('Opening Samsung player …',0);
  api.prepareAsync(()=>{
   if(!live())return;
   try{
    duration=api.getDuration()/1000;
    const prior=Number(read('duration-1-1'));
    if(!(duration>0)||pos&&prior&&Math.abs(duration-prior)>Math.min(90,prior*.05))return fallback();
    if(pos)seek(pos,begin);else begin();
   }catch{fallback()}
  },fallback);
 }catch{fallback()}
 return true;
}
