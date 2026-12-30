'use strict';
const altOrigin='https://vidsrc.io';
const samsung=()=>!!window.tizen?.application&&!window.desk62;
function providers(){
 if(samsung())return ['Auto','CineSrc','Smart UHD','BingeAPI',...(archive[show.movie]?['Archive','Auto + Archive']:[])];
 return ['Auto',...(macRift()?['VidRift','Smart HD + Binge','BingeAPI']:[]),'CineSrc','VidSrc','Auto + VidSrc',...(archive[show.movie]?['Archive','Auto + Archive']:[])];
}
function chooseProvider(value){
 if(providers().includes(value))save((macRift()?'settings.provider622.':'settings.provider.')+show.id,value);
}
function providerURL(origin){
 const ep=episodes[index];
 const path=show.movie?'movie/'+mapped(show):'tv/'+mapped(show)+'/'+ep[0]+'/'+ep[1];
 return new URL((origin==='https://embed.vidrift.net'?'/embed2/':'/embed/')+path,origin);
}
function altCommand(cmd,args){
 if(cmd==='rate')return frame.contentWindow.postMessage({player:true,action:'rate',value:args[0]},altOrigin);
 const action={play:'play',pause:'pause',setMuted:args[0]?'mute':'unmute',seek:'seek'+Math.round(args[0])}[cmd];
 if(action)frame.contentWindow.postMessage({player:true,action},altOrigin);
}
function translateAlt(m){
 if(m?.type!=='PLAYER_EVENT'||!m.data)return null;
 const {player_info:x,player_status:status,player_progress:t,player_duration:d}=m.data;
 if(!x||!(Number(x.tmdb)===mapped(show)||x.imdb&&x.imdb===show.externals?.imdb))return null;
 if(!show.movie&&(Number(x.season)!==episodes[index][0]||Number(x.episode)!==episodes[index][1]))return null;
 if(status==='completed')return confirmed&&!blocked?{type:'cinesrc:ended'}:null;
 if(!['playing','paused','seeked'].includes(status)||!Number.isFinite(t)||t<0||!Number.isFinite(d)||d<=0||t>d+1)return null;
 if(!ready){ready=true;hideLoading();command('setMuted',muted)}
 if(status!=='seeked'){
  playing=status==='playing';playerState(!playing);
  if(!playing)window.SeriesCloud?.sync();
 }
 return {type:'cinesrc:timeupdate',currentTime:t,duration:d};
}

// Mac keeps a separate automatic route. TV choices and provider pins are independent.
let riftSerial=0,route622=null;
const useOpera=()=>read('settings.externalPlayer652')==='opera';
const macRift=()=>!!window.desk62?.rift;
// TV policy: return a fresh list for ranking. Never import desktop pins or learned IDs.
// Auto can demote a recent failure. A pin allows quality recovery only on that server.
const tvSources=Object.freeze(['light','comet']);
const sourceOrder=()=>samsung()?tvSources.slice():['VidRift','thunder','light','VidSrc','comet'];
function sourceName(id){return id[0].toUpperCase()+id.slice(1)}
function lastTVSource(){
 if(!samsung()||avPref('memory')==='Off')return '';
 const stats=local('settings.route624.'+show.id,{});
 const latest=sourceOrder().filter(id=>{
  const entry=stats[id];
  return entry?.ok&&entry.ok>(entry.fail||0)&&Date.now()-entry.ok<7*dayMs;
 }).sort((a,b)=>stats[b].ok-stats[a].ok)[0];
 return latest?sourceName(latest):'';
}
function plan622(){
 const selected=provider(),key=(samsung()?'settings.route624.':'settings.route622.')+show.id;
 const pinned=samsung()&&read('server');
 if(selected==='Auto'&&pinned&&servers().includes(pinned))return {order:[pinned],key,at:0,selected:'CineSrc'};
 const mode=selected==='Auto'?avPref('routing66'):selected;
 if(['Smart UHD','Smart HD + Binge','BingeAPI'].includes(mode))return planBinge(mode,key);
 let order=sourceOrder();
 const stats=avPref('memory')==='Off'?{}:local(key,{}),now=Date.now();
 if(selected==='Auto'){
  const recent=id=>stats[id]?.ok&&now-stats[id].ok<7*dayMs&&!(stats[id].fail>=stats[id].ok);
  const recentFailure=id=>stats[id]?.fail&&now-stats[id].fail<3600000&&!recent(id);
  // Prefer the in-app Light player with English cues unless it recently failed.
  const weight=id=>recentFailure(id)?2:macRift()&&!useOpera()&&id==='light'?-1:!samsung()&&recent(id)?0:1;
  order.sort((a,b)=>weight(a)-weight(b));
 }else if(selected==='VidRift'||selected==='VidSrc')order=[selected];
 else if(selected==='CineSrc')order=[preferredSource()||(samsung()?'light':'thunder')];
 else return null;
 return {order,key,at:0,selected};
}
function outcome622(ok){
 if(!route622||!frame||frame.logged622&&ok||avPref('memory')==='Off')return;
 const key=route622.key,stats=local(key,{}),id=route622.order[route622.at];
 if(!['VidRift','thunder','light','VidSrc','comet'].includes(id))return;
 if(samsung()&&ok&&activeSource!==id)return;
 stats[id]={...stats[id],[ok?'ok':'fail']:Date.now()};
 frame.logged622=true;save(key,JSON.stringify(stats))
}
// VidRift accepts a live preference. CineSrc needs a fresh frame at the saved point.
function applyMacQuality(value){
 if(!macRift()||!route622||!frame||frame.alt||blocked||!qualities.includes(value))return;
 if(!frame.rift&&!playing){note('Resume playback before changing quality');return}
 quality=qualities.indexOf(value);
 save('quality',quality);save('settings.qualityChosen625','1');
 route622.hd=value==='Smart HD'?1080:0;route622.reduction='';
 if(frame.rift&&!frame.cine)return sendRiftQuality();
 const route=route622;
 if(confirmed)route.resume=Math.floor(time);
 closePlayer();launch(false,false,route);
}
function sendRiftQuality(){
 const label=route622.hd?route622.hd+'p':qualityLabel();
 frame.send({type:'vidrift:quality-preference',label});
 frame.send({type:'vidrift:get-state'});
}

function recoverHD(reason){
 if(!frame||blocked||!route622?.hd||frame.intentionalPause)return false;
 if(route622.bingeIds)return nextSource622();
 if(route622.hd===1080){
  const route=route622,restart=route.restart&&!confirmed;
  route.hd=720;route.reduction=reason;
  if(frame.rift&&!frame.cine){
   lastMove=started=Date.now();
   sendRiftQuality();
   return true;
  }
  if(confirmed&&time>0)route.resume=Math.floor(time);
  closePlayer();launch(restart,false,route);
  note('Smart HD   ·   Retrying at 720p',3500);
  return true;
 }
 return nextSource622();
}
function nextSource622(manual=false){
 if(!frame||!route622||blocked||!manual&&route622.selected!=='Auto')return false;
 const route=route622;
 if(route.bingeIds){
  if(!manual&&!canSwitch(Date.now(),route.lastSwitch,route.switches||0)){
   if((route.switches||0)>=MAX_SWITCHES_PER_SESSION)return false;
   route.pending=true;return true;
  }
  route.pending=false;route.lastSwitch=Date.now();
  if(frame.binge&&!manual)rememberBinge(true);
 }
 if(manual&&route.order.length===1&&!route.bingeIds){
  const first=route.order[0];
  route.order=[first,...sourceOrder().filter(v=>v!==first)];
 }
 if(!manual&&samsung())outcome622(false);
 if(route.at+1>=route.order.length){
  if(!manual)return false;
  closePlayer();note('No more sources · Choose a provider to retry');return true
 }
 if(!manual&&!samsung())outcome622(false);
 const restart=route.restart&&!confirmed;
 if(confirmed&&time>0)route.resume=Math.floor(time);
 if(route.bingeIds){
  if(confirmed&&duration>0)route.expectedDuration=duration;
  route.resume=confirmed?Math.max(0,Math.floor(time)-3):resumeAt;
  route.hd=route.at+1===route.order.length-1?720:1080;
  if(route.hd===720)route.reduction='HD sources exhausted';
 }
 route.switches=(route.switches||0)+1;
 route.lastChange=manual?'Manual switch':confirmed?'Playback interrupted':'Startup failed';
 route.at++;closePlayer();launch(restart,false,route);
 if(!samsung())note('Trying '+route.order[route.at]+' …',2500);
 return true
}
function startRift(pos,cineURL="",bingeURL=""){
 const session=++riftSerial,ep=episodes[index],next=episodes[index+1];
 const send=(action,data={})=>window.webkit.messageHandlers.seriesDesktop.postMessage({action,session,...data});
 activeSource=cineURL?'':'VidRift';frame={cine:!!cineURL,rift:session,opera:useOpera(),remove:()=>send('riftClose'),send:packet=>send('riftSend',{packet})};
 if(bingeURL){frame.binge={};frame.opera=false;activeSource=''}
 send('riftOpen',{cineURL,bingeURL,optimising:!!(route622.bingeIds&&route622.at),opera:frame.opera,path:providerURL('https://embed.vidrift.net').pathname,id:Number(mapped(show)),
  season:show.movie?0:ep[0],episode:show.movie?0:ep[1],position:Math.floor(pos),volume:window.desk62.volume(),
  muted,autonext:auto&&!window.desk62.work(),quality:route622.hd?String(route622.hd):qualities[quality],smart:!!route622.hd,next:next?{season:next[0],episode:next[1],name:next[2]}:null});
 monitor=setInterval(checkProgress,1000)
}
function riftCommand(cmd,args){
 const name={play:'play',pause:'pause',seek:'resume',setVolume:'set',setMuted:'set',rate:'set'}[cmd];
 if(!name)return;
 const key={seek:'currentTime',setVolume:'volume',setMuted:'muted',rate:'speed'}[cmd];
 frame.send({type:'vidrift:'+name,...(key?{[key]:args[0]}:{})})
}
function riftEvent(session,m){
 if(!frame?.rift||session!==frame.rift||!m)return;
 if(!frame.binge&&m.type==='local:quality')return applyMacQuality(m.value);
 if(m.type==='local:connected'){frame.connected=true;return}
 if(m.type==='local:prompt'&&!cue.hidden)return handleCue(13);
 if(m.type==='local:toggle')return window.desk62.toggle();
 if(m.type==='local:full')return window.webkit.messageHandlers.seriesDesktop.postMessage({action:'full'});
 if(m.type==='local:mini')return window.webkit.messageHandlers.seriesDesktop.postMessage({action:'mini'});
 if(m.type==='local:exit')return closePlayer();
 if(m.type==='local:report'&&frame.binge)return reportBinge();
 if(m.type==='local:switch')return nextSource622(true);
 if(frame.binge){
  if(m.type==='local:binge')handleBinge(m.packet);
  if(m.type==='local:error')failBinge();
  return;
 }
 if(frame.cine){
  if(m.type==='local:error'||m.type==='cinesrc:error'){
   const route=route622;
   route.inApp=true;
   route.resume=confirmed?Math.floor(time):resumeAt;
   closePlayer();launch(false,false,route);return;
  }
  if(m.type==='cinesrc:pause')frame.intentionalPause=confirmed;
  if(m.type==='cinesrc:play')frame.intentionalPause=false;
  if(m.type?.startsWith('cinesrc:'))handleCineEvent(m);
  return;
 }
 if(m.type==='local:error'){
  if(!nextSource622()){closePlayer();note('VidRift unavailable · Choose another provider')}
  return
 }
 const ep=episodes[index];
 if(m.id!==Number(mapped(show))||!show.movie&&(m.season!==ep[0]||m.episode!==ep[1]))return;
 if(m.type==='vidrift:nextup-play'){
  if(confirmed&&!blocked&&episodes[index+1])advanceEpisode();
  return
 }
 if(m.type==='vidrift:ended'){
  if(confirmed&&!blocked&&duration&&time>=duration*.9)episodeEnded();
  return
 }
 if(!['vidrift:state','vidrift:progress','vidrift:paused','vidrift:unpaused'].includes(m.type))return;
 const paused=m.type==='vidrift:paused'||m.type==='vidrift:state'&&m.paused;
 if(paused){playing=false;frame.intentionalPause=confirmed||m.type==='vidrift:paused'&&ready}
 if(m.type==='vidrift:unpaused'||m.type==='vidrift:state'&&!m.paused){
  if(!playing)lastMove=Date.now();
  frame.intentionalPause=false;playing=true;
 }
 const d=m.d||duration,t=m.t;
 if(!Number.isFinite(t)||!Number.isFinite(d)||t<0||d<5||t>d+1||blocked)return;
 const prior=Number(read('duration-'+idOf(ep)));
 if(resumeAt&&prior&&Math.abs(prior-d)>Math.min(90,prior*.05)){
  blocked=true;closePlayer();note('Different episode length · Saved progress kept. Choose Start over or another source.',6500);return
 }
 ready=true;duration=d;
 if(resumeAt&&t<resumeAt-8)return;
 const previous=frame.sample622;frame.sample622=t;
 if(previous!=null&&t-previous>=.25&&t-previous<=18&&!paused){
  playing=true;lastMove=Date.now();frame.intentionalPause=false;
  if(!confirmed){confirmed=true;resumeAt=0;save('last',idOf(ep));note('')}
 }
 if(!confirmed)return;
 if(t<1&&time>10&&m.type==='vidrift:state')return;
 time=t;recordActivity();
 if(!frame.logged622&&sessionSeconds>=15)outcome622(true);
 if(paused||Date.now()-lastWrite>=4000){persist();lastWrite=Date.now()}
 if(paused)window.SeriesCloud?.sync();
}

// BingeAPI tries its own server list inside one frame. Only cross the provider
// boundary after that frame fails, stalls or the viewer requests a switch.
function planBinge(mode,key){
 const mixed=mode!=='BingeAPI';
 const chain=buildSmartChain(samsung()?'smart-uhd':'smart-hd',mixed?'auto':'bingeapi',samsung()?'samsung':'mac');
 const ids=chain.filter(c=>c.provider==='bingeapi').map(c=>c.server);
 const history=avPref('memory')==='Off'?{}:local('settings.binge66.'+show.id,{});
 const pin=BINGE_SERVERS.find(s=>s.name===avPref('server66'))?.id;
 const now=Date.now();
 // Recent failures cool down even when the reported server was pinned.
 const rank=id=>history?.[id]?.failed&&now-history[id].at<3600000?2:id===pin?-2:
  history?.[id]?.failed===false&&now-history[id].at<7*dayMs?-1:0;
 ids.sort((a,b)=>rank(a)-rank(b)||(rank(a)===-1?history[b].at-history[a].at:0));
 return {key,selected:mixed?'Auto':'BingeAPI',at:0,bingeIds:ids,
  order:mixed?['binge','light','comet','light']:['binge']};
}
function rememberBinge(failed){
 const b=frame?.binge;
 if(!b?.server||avPref('memory')==='Off'||!failed&&b.saved)return;
 const key='settings.binge66.'+show.id,history=local(key,{});
 history[b.server.id]={at:Date.now(),failed};
 save(key,JSON.stringify(history));b.saved=true;
}
function reportBinge(){
 rememberBinge(true);
 if(route622.order.length===1)route622.order.push('light','comet','light');
 route622.selected='Auto';
 nextSource622(true);
}
function failBinge(exhausted=false){
 if(!exhausted&&nextSource622())return;
 rememberBinge(true);closePlayer();note('Playback unavailable · Try CineSrc or another server',6000);
}
function checkBinge(){
 const b=frame.binge,now=Date.now();
 if(b.errorAt&&now-b.errorAt>3500||!confirmed&&now-started>22000||
   confirmed&&now-lastMove>15000&&now-lastSeek>15000)failBinge();
}
function handleBinge(packet){
 const b=frame?.binge,m=parseBingeEvent(packet);
 if(!b||!m||blocked||route622.pending)return;
 const now=Date.now();
 switch(m.type){
 case 'binge:serverchange':{
  const server=BINGE_SERVERS.find(s=>s.name.toLowerCase()===m.server.toLowerCase());
  if((b.server||b.duration)&&server!==b.server){
   b.duration=0;b.saved=false;b.sample=null;b.seconds=0;
   if(confirmed){persist();resumeAt=Math.max(0,time-3)}
  }
  b.server=server;b.errorAt=0;activeSource=server?.name||'';
  if(frame.rift)frame.send({type:'local:bingeInfo',name:activeSource,quality:bingeQualityLabel(bingeQualityState(server?.id))});
  break;
 }
 case 'binge:duration':
  if(!Number.isFinite(m.duration)||m.duration<=0)return;
  if(!durationOk(duration||Number(read('duration-'+idOf(episodes[index]))),m.duration)||resumeAt>=m.duration){
   command('setMuted',true);return failBinge();
  }
  if(!b.duration){
   ready=true;command('setVolume',window.desk62?.volume()??1);command('setMuted',muted);
   if(resumeAt)command('seek',resumeAt);
   if(!frame.intentionalPause)command('play');
  }
  b.duration=m.duration;break;
 case 'binge:play':
  frame.intentionalPause=false;
  if(!playing)handleCineEvent({type:'cinesrc:play'});
  break;
 case 'binge:pause':
  if(confirmed&&!b.buffering&&!b.errorAt){
   frame.intentionalPause=true;handleCineEvent({type:'cinesrc:pause'});
  }
  break;
 case 'binge:timeupdate':{
  const t=m.currentTime;
  if(!b.duration||!Number.isFinite(t)||t<0||t>b.duration+1||resumeAt&&Math.abs(t-resumeAt)>8)return;
  const delta=t-b.sample,prior=b.sample;b.sample=t;
  if(prior==null||delta<=0||delta>5)return;
  b.seconds=(b.seconds||0)+delta;b.errorAt=0;b.buffering=false;
  if(b.seconds>=15)rememberBinge(false);
  if(!playing&&!frame.intentionalPause)handleCineEvent({type:'cinesrc:play'});
  handleCineEvent({type:'cinesrc:timeupdate',currentTime:t,duration:b.duration});
  break;
 }
 case 'binge:buffering':b.buffering=m.buffering;break;
 case 'binge:error':if(!b.errorAt)b.errorAt=now;break;
 case 'binge:ended':if(confirmed&&b.duration&&time>=b.duration-8)episodeEnded();break;
 }
}
