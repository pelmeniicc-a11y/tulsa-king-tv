'use strict';
const originURL='https://cinesrc.st';
const $=id=>document.getElementById(id);
const main=document.querySelector('main'),qualities=['Auto','1080','720'],loading=$('playerLoading');
let show=starter[0],episodes=tulsaEpisodes;
const storageKey=k=>/^(position-|watched-|duration-|last$|servers$|server$)/.test(k)?'maze:'+show.id+':'+k:k;
const read=k=>{try{return localStorage.getItem(storageKey(k))}catch{return null}};
function save(k,v){try{localStorage.setItem(storageKey(k),v);return true}catch{note("Storage full · Changes could not be saved",0);return false}}
let index=Number(read('last'))||0,quality=Number(read('quality'))||0,auto=read('auto')!=='false';
if(!episodes[index])index=0;
// Keep existing numeric preferences compatible. Only legacy Auto upgrades to Smart HD.
if(window.tizen?.application||window.webkit?.messageHandlers?.seriesDesktop){
 qualities.push('Smart HD','480');
 if(!quality&&!read('settings.qualityChosen625'))quality=3;
}
if(!qualities[quality])quality=0;
function qualityLabel(){return /^\d+$/.test(qualities[quality])?qualities[quality]+'p':qualities[quality]}
function cycleQuality(step=1){
 quality=(quality+step+qualities.length)%qualities.length;
 save('quality',quality);
 if(qualities.length>3)save('settings.qualityChosen625','1');
}
let frame=null,playing=false,time=0,duration=0,timeout,watchdog,lastWrite=0,ready=false,loadingTimer=0;
const key=()=> 'position-'+episodes[index].slice(0,2).join('-');
const clock=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
function note(msg,ms=3500){
 clearTimeout(timeout);$('notice').textContent=msg;
 if(ms)timeout=setTimeout(()=>$('notice').textContent='',ms);
}
const idOf=ep=>ep[0]+'-'+ep[1];
const done=ep=>read('watched-'+idOf(ep))==='1';
const position=ep=>Math.max(0,Number(read('position-'+idOf(ep)))||0);
const lengthOf=ep=>Number(read('duration-'+idOf(ep)))||ep[3]*60;
const percent=ep=>position(ep)?Math.min(99,100*position(ep)/lengthOf(ep)):done(ep)?100:0;
const label=ep=>'S'+ep[0]+' E'+String(ep[1]).padStart(2,'0');
// Imported observations never override TV history or count as completed.
function viewed(ep){return imported[show.id]?.views?.[idOf(ep)]}
function recommendation(){
 if(read('last')===null&&imported[show.id]){
  const n=episodes.findIndex(e=>idOf(e)===imported[show.id].latest);
  if(n>=0&&!done(episodes[n]))return n;
 }
 const last=Math.max(0,episodes.findIndex(e=>idOf(e)===read('last')));
 const ep=episodes[last]||episodes[0];
 if(position(ep)||!done(ep))return episodes.indexOf(ep);
 const next=episodes.findIndex((e,i)=>i>last&&!done(e));
 if(next>=0)return next;
 const remaining=episodes.findIndex(e=>!done(e));
 return remaining<0?last:remaining;
}
function suggestion(){
 const ep=episodes[recommendation()],t=position(ep);
 return {key:idOf(ep),length:lengthOf(ep),series:show.name,total:episodes.length,art:show.id===59344?'':photo(ep[4]),action:t?'Continue watching':done(ep)?'Watch again':read('last')===null?(viewed(ep)?'Last viewed':'Start watching'):'Up next',
         where:(show.movie?'Film':label(ep))+(t?'  ·  '+clock(t):''),title:ep[2],count:episodes.filter(done).length};
}
function shareProgress(){
 try{
  const port=tizen.messageport.requestTrustedRemoteMessagePort('PelmHome01.CustomHome','TulsaProgress');
  port.sendMessage([{key:'progress',value:JSON.stringify(suggestion())}]);
 }catch{} // The standalone player also runs without Custom Home.
}
function mark(){
 const ep=episodes[index],was=done(ep);
 if(!save('watched-'+idOf(ep),was?0:1))return;
 if(!was)save(key(),0);
 if(!was&&read('last')===null)save('last',idOf(episodes[index]));
 if(remember())acknowledge(was?"Marked unwatched":"Marked watched");shareProgress();menu();
}
// Keys sent into a cross-origin frame cannot bubble to the TV app.
const remote=document.createElement('div');
remote.tabIndex=0;
remote.setAttribute('aria-label','Playback controls');
remote.style.cssText='position:fixed;inset:0;outline:none;z-index:1;pointer-events:none';
remote.hidden=true;
document.body.appendChild(remote);
let activeSource='';
let focusTimer,barIndex=-1,barTimer,lastBack=-1000;
function focusRemote(){
 if(window.desk62)return;
 if(!window.desk62&&frame&&!document.hidden&&document.activeElement!==remote)remote.focus();
}
window.addEventListener('blur',()=>{if(frame)setTimeout(focusRemote,0)});
function hideBar(){
 clearTimeout(barTimer);
 barIndex=-1;
 remote.textContent='';refreshHUD();
}
function showBar(i){
  const labels=['−'+pref('jump')+' s',playing?'Pause':'Play','+'+pref('jump')+' s',show.movie?'Film':'Episodes',muted?'Unmute':'Mute','CC',native()?'Audio':'Try other audio'];
  if(!show.movie&&confirmed&&!blocked){
   if(episodes[index+1])labels.push('Next episode');
   if(episodeCues().intro)labels.push('Skip intro');
  }
  if(frame.binge)labels[6]='Report a problem';
  else if(route622&&!native()&&!frame.alt)labels.push('Report a problem');
  if(route622)labels.push('Switch source');
  if(samsung()||avPref('info')==='On')labels.push('Info');
  if(avPref('info')==='On')labels.push('Denon');
  barIndex=(i+labels.length)%labels.length;
  remote.textContent='';
  const bar=document.createElement('div');
  bar.className='control-bar';
  labels.forEach((text,n)=>{
   const item=document.createElement('span');
   item.textContent=text;
   item.className='control-item'+(n===barIndex?' active':'');
   accessible(item,n===5?'Captions':text,n===barIndex);bar.appendChild(item);
  });
  remote.appendChild(bar);
  clearTimeout(barTimer);
  barTimer=setTimeout(hideBar,pref('hide')*1000);refreshHUD();
}
function command(command,...args){
 if(frame&&route622&&(!frame.rift||frame.cine||frame.binge)){
  if(command==='pause'||command==='play')frame.intentionalPause=command==='pause';
  if(command==='seek'||command==='pause'||command==='play'){
   frame.flow=null;frame.last67=null;
   if(command==='seek'){frame.seekingUntil=Date.now()+3000;frame.count67=null}
  }
 }
 if(frame?.binge){
  if(!frame.rift)return sendBingeCommand(frame,command,...args);
  const packet=bingeCommand(command,...args);
  if(packet)frame.send({type:'local:bingeCommand',packet});
  return;
 }
 if(frame?.cine)return frame.send({type:'cinesrc:command',command,args});
 if(frame?.rift)return riftCommand(command,args);if(frame?.alt)return altCommand(command,args);if(native())return mediaCommand(command,args);if(frame)frame.contentWindow.postMessage({type:'cinesrc:command',command,args},originURL)}
function persist(){
 if(!confirmed||blocked||time<=1)return;
 const id=idOf(episodes[index]);
 if(Number.isFinite(duration)&&duration>0)save('duration-'+id,Math.round(duration));
 const finished=duration>0&&time>=duration*0.95;
 if(finished)save('watched-'+id,1);
 save(key(),finished?0:Math.floor(time));
 remember();if(Date.now()-lastShare>15000){shareProgress();lastShare=Date.now()}
}
let lastShare=0;
function loadingText(waiting=false){
 if(!route622||frame?.alt)return waiting?'Still waiting for playback…':'Preparing playback…';
 if(frame?.binge)return 'Starting BingeAPI…';
 const source=sourceName(route622.order[route622.at]);
 const target=route622.hd?route622.hd+'p':qualityLabel();
 if(route622.bingeIds&&route622.at)return 'Optimising playback…   ·   '+source+'   ·   '+target;
 const action=waiting?'Still waiting for':route622.at?'Trying':route622.reduction?'Retrying':'Starting';
 return action+' '+source+'   ·   '+target+(route622.hd?'   ·   Smart HD':'')+'…';
}
function showLoading(){
 if(!loading)return;
 loading.classList?.toggle('optimising',!!(route622?.bingeIds&&route622.at));
 loading.hidden=false;
 const label=loading.querySelector('span');
 if(label)label.textContent=loadingText();
 clearTimeout(loadingTimer);
 loadingTimer=setTimeout(()=>{if(!playing&&!ready){const l=loading.querySelector('span');if(l)l.textContent=loadingText(true)}},12000);
}
function hideLoading(){
 clearTimeout(loadingTimer);
 if(loading)loading.hidden=true;
}
function closePlayer(){
 issueIndex67=-1;document.body.classList?.remove('watch67');
 if(frame)record67(blocked?'Blocked':confirmed?'Played':'Stopped');
 hidePlaybackInfo();
 if(native()&&confirmed&&!blocked)rememberFormat();
 flushActivity();clearInterval(focusTimer);hideBar();resetHUD();remote.hidden=true;
 clearTimeout(watchdog);hideLoading();persist();if(confirmed)shareProgress();window.SeriesCloud?.sync();clearInterval(monitor);confirmed=false;if(frame?.av)frame.av.release();else if(native()){frame.pause();frame.removeAttribute('src');frame.load()}if(frame)frame.remove();frame=null;playing=ready=false;time=duration=0;note('');window.focus();menu();
}
function launch(restart=false,alternate=false,route=null){
 stopPreview();stopCountdown();resetHUD();
 hideLoading();
 if(frame)closePlayer();
 route622=(samsung()||macRift())?(route||plan622()):null;
 if(route622){
  if(targetHD67()||route622.mode68&&route622.fullHD){route622.fullHD=true;route622.hd=1080}
  if(avPref('target67')==='Data Saver'&&provider()==='Auto'&&!route622.bingeIds)route622.hd=720;
  if(route622.mode68&&!route622.manual68)route622.silent68=deadline68(route622);
  route622.restart=restart;
  if(qualities[quality]==='Smart HD'&&!route622.hd)route622.hd=1080;
 }
 const source=route622?.order[route622.at];
 beginActivity();
 if(show.movie){$('sheet').hidden=true;mode='guide'}
 if(!mapped(show))return note('No verified playback ID for this series');
 blocked=false;confirmed=false;lastWrite=0;lastShare=0;
 const [s,e]=episodes[index],pos=restart?0:route622?.resume??position(episodes[index]);
 if(route622)delete route622.resume;
 document.body.classList?.add('watch67');
 resumeAt=pos;started=Date.now();lastMove=started;
 if(avPref('target67')==='Strict Full HD'&&!(archive[show.movie]&&(provider()==='Archive'||alternate))){
  document.body.classList?.remove('watch67');note('Resolution unverified · Choose a direct source or Smart Full HD',6000);return;
 }
 if(source==='binge'&&Number(read('playback.limit67'))>Date.now()){
  document.body.classList?.remove('watch67');note('BingeAPI rate limited · Choose CineSrc or retry later',6000);return;
 }
 if(source==='binge'){
  route622.hd=0;activeSource='';
  $('browse').hidden=true;main.hidden=true;
  const src=buildBingeURL(mapped(show),show.movie?null:s,show.movie?null:e,{servers:route622.bingeIds});
  if(macRift())return startRift(pos,'',src);
  frame=document.createElement('iframe');frame.binge={};
  attachEmbed(src,s,e);return;
 }
 if(!samsung()&&source==='VidRift')return startRift(pos);
 if(archive[show.movie]&&(provider()==='Archive'||alternate)){hideLoading();return direct(pos)}
 let url=new URL(originURL+(show.movie?'/embed/movie/':'/embed/tv/')+mapped(show));
 const params={s,e,autoplay:true,autonext:false,continueprompt:false,back:'close',seek:pref("jump")};
 // Best effort only. CineSrc does not document a caption-selection guarantee.
 if(route622)params.sub_lang='en';
 if(show.movie){delete params.s;delete params.e;delete params.autonext}
 activeSource='';
 const preferred=source||preferredSource();
 if(samsung()||show.movie||muted)params.muted=true;
 if(preferred&&servers().includes(preferred)){params.lastserver=preferred;params.prioritize=true}
 if(pos)params.t=pos;
 if(route622?.hd)params.quality=String(route622.hd);
 else if(quality&&qualities[quality]!=='Smart HD')params.quality=qualities[quality];
 Object.entries(params).forEach(([k,v])=>url.searchParams.set(k,v));
 $('browse').hidden=true;main.hidden=true;if(macRift()&&(source==='light'||source==='comet'&&(route622.bingeIds||route622.manual68))&&!route622.inApp)return startRift(pos,url.href);
 frame=document.createElement('iframe');
 if(!samsung()&&(source==='VidSrc'||provider()==='VidSrc'||provider()==='Auto + VidSrc'&&retries)){
  url=providerURL(altOrigin);url.search=new URLSearchParams({ds_lang:'en',autoplay:'1',autonext:'0',startAt:String(Math.floor(pos))});
  frame.alt=true;activeSource='VidSrc';
 }
 attachEmbed(url.href,s,e);
}
function attachEmbed(src,s,e){
 frame.style.pointerEvents='none';
 frame.allow='autoplay; fullscreen; picture-in-picture; encrypted-media';frame.tabIndex=-1;
 frame.setAttribute('sandbox','allow-scripts allow-same-origin allow-presentation');
 frame.src=src;document.body.insertBefore(frame,$('notice'));
 showLoading();
 remote.hidden=false;focusRemote();
 frame.addEventListener('load',focusRemote);
 focusTimer=setInterval(focusRemote,400);
 note(show.movie?show.name+' …':'Season '+s+'   ·   Episode '+e+'     '+episodes[index][2]+'   …',0);
 monitor=setInterval(checkProgress,1000);
 // checkProgress owns routed startup recovery. An earlier timer must not skip 720p.
 const owner=frame;
 watchdog=setTimeout(()=>{
  if(frame!==owner||playing||confirmed||blocked||owner.intentionalPause||document.hidden)return;
  if(route622&&(route622.hd||route622.selected==='Auto'&&samsung()))return;
  hideLoading();
  if(!route622&&provider()==='Auto + Archive'&&navigator.onLine&&retryServer())return;
  note('Press OK to play. If unavailable, press Back and choose another episode.',0);
 },17000);
}
window.addEventListener('message',ev=>{
 if(frame?.binge){
  if(!frame.rift&&ev.source===frame.contentWindow&&ev.origin===BINGE_ORIGIN)handleBinge(ev.data);
  return;
 }
 if(!frame||frame.rift||native()||ev.source!==frame.contentWindow||ev.origin!==(frame.alt?altOrigin:originURL)||!ev.data)return;
 const m=frame.alt?translateAlt(ev.data):ev.data;if(m)handleCineEvent(m);
});
function handleCineEvent(m){
 if(frame?.rejected68)return;
 switch(m.type){
 case 'cinesrc:seeking':frame.flow=null;frame.seekingUntil=Date.now()+8000;break;
 case 'cinesrc:seeked':frame.flow=null;frame.seekingUntil=Date.now()+1500;break;
 case 'cinesrc:sourceused':
 if(route622?.manual68&&String(m.sourceId).toLowerCase()!==route622.order[0]){
  command('setMuted',true);closePlayer();note('Preferred server unavailable · Choose a different server',6000);return;
 }
 if(samsung()&&!sourceOrder().includes(String(m.sourceId).toLowerCase())){
  command('setMuted',true);
  if(!nextSource622()){closePlayer();note('Unavailable on Light or Comet · Choose another source',6000)}
  return;
 }
 if(route622?.mode68&&!route622.manual68&&!tvSources.includes(String(m.sourceId).toLowerCase())){
  // Reject unexpected redirects before they can unmute or write a checkpoint.
  command('setMuted',true);frame.rejected68=true;
  record67('Failed');
  if(!nextSource622())unavailable67();
  return;
 }
 if(show.movie&&String(m.sourceId).toLowerCase()==='nebula'){
  // This fallback can serve a Russian dub as the only audio track.
  command('setMuted',true);closePlayer();
  note('Movie source unavailable in English · Choose another server in More',6000);return;
 }
 activeSource=samsung()?String(m.sourceId).toLowerCase():String(m.sourceId);
 if((samsung()||show.movie)&&ready)command('setMuted',muted);
 if(/^[a-zA-Z0-9_-]{1,48}$/.test(String(m.sourceId))&&['string','number'].includes(typeof m.sourceId))save('servers',JSON.stringify([...new Set([...servers(),String(m.sourceId)])].slice(-10)));
 break;
 case 'cinesrc:ready':ready=true;focusRemote();command('setMuted',muted||((samsung()||!!show.movie)&&!activeSource));command('setVolume',window.desk62?.volume()??1);command('play');break;
 case 'cinesrc:play':playing=true;lastMove=Date.now();focusRemote();clearTimeout(watchdog);hideLoading();note('');playerState(false);break;
 case 'cinesrc:pause':frame.flow=null;frame.advancing=0;playing=false;if(confirmed&&!blocked)playerState(true);persist();if(confirmed)shareProgress();window.SeriesCloud?.sync();break;
 case 'cinesrc:timeupdate':
 if(Number.isFinite(m.currentTime)&&m.currentTime>=0){
 if(m.currentTime>0)hideLoading();
 if(blocked)break;
 // Some embeds advance their clock without a play event. Ignore isolated seeks.
 if(window.desk62&&!frame.alt&&!playing){
  const step=m.currentTime-time;
  frame.advancing=step>0&&step<5?(frame.advancing||0)+1:0;
  if(frame.advancing>=2){
   playing=true;clearTimeout(watchdog);note('');playerState(false);
  }
 }
 const prior=Number(read('duration-'+idOf(episodes[index])));
 const expected=route622?.expectedDuration||(resumeAt?prior:0);
 if((route622?.bingeIds||route622?.fullHD)&&expected&&(!Number.isFinite(m.duration)||m.duration<=0))break;
 if(expected&&m.duration>0&&!durationOk(expected,m.duration)){
  blocked=true;command('pause');note('Different episode length · Back, then Start over to use this version',0);break
 }
 if(resumeAt&&m.currentTime<resumeAt-8){if(Date.now()-started>12000)note('Resume unavailable · Back keeps your saved position',0);break}
 if(m.currentTime>time&&m.currentTime>1){
  lastMove=Date.now();
  if(!frame.firstMotion&&m.currentTime>time&&time>0&&m.currentTime-time<5)frame.firstMotion=lastMove;
  if(!confirmed){if(!frame.alt&&!frame.binge)logServer(true);confirmed=true;resumeAt=0;save('last',idOf(episodes[index]))}
 }
 time=m.currentTime;duration=Number(m.duration)||0;recordActivity();
 if(route622&&!samsung()&&sessionSeconds>=15)outcome622(true);
 refreshHUD();if(Date.now()-lastWrite>4000){persist();lastWrite=Date.now()}}
 break;
 case 'cinesrc:nextepisode':{
 if(m.internalNavigation)closePlayer();break}
 case 'cinesrc:ended':if(!route622?.bingeIds||confirmed&&!blocked&&!route622.pending)episodeEnded();break;
 case 'cinesrc:close':closePlayer();break;
 case 'cinesrc:error':if(retryServer())return;logServer(false);clearInterval(monitor);hideLoading();note('CineSrc playback error. Press Back to choose another episode.',0);break;
 }
}
let issueIndex67=-1;
function issueKey67(k){
 if([27,10009].includes(k)){issueIndex67=-1;note('');return}
 if(k===13){const issue=issues67[issueIndex67];issueIndex67=-1;note('');return report67(issue)}
 const step=[37,38].includes(k)?-1:[39,40].includes(k)?1:0;
 issueIndex67=(issueIndex67+step+issues67.length)%issues67.length;
 note('Report   ‹   '+issues67[issueIndex67]+'   ›   OK to confirm · Back to cancel',0);
}
function handle(k,repeat=false){
 if(frame&&issueIndex67>=0)return issueKey67(k);
 if(infoPanel){
  hidePlaybackInfo();
  if([13,27,10009,38].includes(k))return;
 }
 if(frame&&samsung()&&k===38&&barIndex<0){reveal(3500);showPlaybackInfo();return}
 if(mode==='countdown'){nextKey(k);return}
 if(handleCue(k))return;
 if(k===13)press();
 if(!frame&&routeKey(k))return;

 if(k===10009||k===27){
  const now=performance.now();
  if(now-lastBack<350)return;
  lastBack=now;
  if(frame){if(barIndex>=0)hideBar();else closePlayer()}else {guideMemory.set(show.id,idOf(episodes[index]));browse()}
  return;
 }
 if(frame){
  if(k===40){if(barIndex<0)showBar(1);else hideBar();return}
  if(barIndex>=0){
   if(k===37||k===39){showBar(barIndex+(k===37?-1:1));return}
   if(k===38){hideBar();return}
   if(k===13){
    const choice=barIndex,action=remote.querySelector('.control-item.active')?.textContent;hideBar();
    if(action==='Report a problem'){issueIndex67=0;return issueKey67(0)}
    if(action==='Switch source')return nextSource622(true);
    if(action==='Denon')return readReceiver();
    if(action==='Info'){if(samsung())showPlaybackInfo();else note(currentAudio(),6500);return}
    if(choice===3){closePlayer();return}
    if(choice>=7){
     if(choice===7&&episodes[index+1])advanceEpisode();
     else skipOpening(episodeCues().intro);
     return;
    }
    if(choice>=4){trackControl(choice);return}
    k=[37,13,39][choice];
   }
  }
  if(k===406){trackControl(5);return}
  if(k===13||k===10252)command(playing?'pause':'play');
  if(k===415)command('play');if(k===19)command('pause');
  if(k===37||k===39)jump(k===37?-1:1,repeat);
  if(k===38)reveal(3500);
  return;
 }
 guideKey(k);
}
window.addEventListener('keydown',e=>{
 if(window.desk62?.key(e))return;
 const k=e.keyCode||({ArrowUp:38,ArrowDown:40,ArrowLeft:37,ArrowRight:39,Enter:13,Back:10009,Escape:27})[e.key];
 if(![13,19,27,37,38,39,40,403,404,405,406,415,10009,10252].includes(k))return;
 e.preventDefault();
 if(!e.repeat||[37,38,39,40].includes(k))handle(k,e.repeat);
},true);
document.addEventListener('tizenhwkey',e=>{
 if(e.keyName==='back'&&performance.now()-lastBack>=350)handle(10009)
});
for(const name of ['ColorF0Red','ColorF1Green','ColorF2Yellow','ColorF3Blue','MediaPlayPause','MediaPlay','MediaPause']){try{tizen.tvinputdevice.registerKey(name)}catch{}}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&!frame?.opera){stopCountdown();if(frame){if(window.desk62)window.desk62.pause();else closePlayer()}}});
