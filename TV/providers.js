'use strict';
const altOrigin='https://vidsrc.io';
const samsung=()=>!!window.tizen?.application&&!window.desk62;
function providers(){
 if(samsung())return ['Auto','CineSrc','Smart UHD','BingeAPI','Binge HD + CineSrc',...(archive[show.movie]?['Archive','Auto + Archive']:[])];
 return ['Auto',...(macRift()?['VidRift','Smart HD + Binge','BingeAPI','Binge HD + CineSrc']:[]),'CineSrc','VidSrc','Auto + VidSrc',...(archive[show.movie]?['Archive','Auto + Archive']:[])];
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
 const policy=avPref('target67');
 const mode=selected==='Auto'&&avPref('routing66')==='Default'&&policy==='Smart UHD'&&samsung()?'Smart UHD':
  selected==='Auto'?avPref('routing66'):selected;
 // Optional title override. Request 1080p on both backups and skip the
 // standard 720p retry. BingeAPI controls its own stream resolution.
 if(['Binge HD + CineSrc','Smart UHD','Smart HD + Binge','BingeAPI'].includes(mode))return planBinge(mode,key);
 if(['Smart','Maximum quality','Fast start','Manual'].includes(mode))return plan68(mode,key);
 let order=sourceOrder();
 const stats=avPref('memory')==='Off'?{}:local(key,{}),now=Date.now();
 if(selected==='Auto'){
  const recent=id=>stats[id]?.ok&&now-stats[id].ok<7*dayMs&&!(stats[id].fail>=stats[id].ok);
  const recentFailure=id=>stats[id]?.fail&&now-stats[id].fail<3600000&&!recent(id);
  // Prefer the in-app Light player with English cues unless it recently failed.
  const weight=id=>recentFailure(id)?2:macRift()&&!useOpera()&&id==='light'?-1:!samsung()&&recent(id)?0:1;
  const recentRows=avPref('memory')==='Off'?[]:sessions67();
  order.sort((a,b)=>weight(a)-weight(b)||score67(b,recentRows)-score67(a,recentRows));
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
 if(!frame||blocked||!route622?.hd||frame.intentionalPause||route622.manual68)return false;
 if(route622.bingeIds||route622.fullHD)return nextSource622();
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
  if(frame.binge&&!manual&&!route.throttled67)rememberBinge(true);
  // A connected stream can stall without the provider ever trying the
  // second member of the HD pair. Allow one alternate, then leave Binge.
  if(!manual&&confirmed&&frame.binge?.server&&route.pair67&&!route.alternate67&&!route.throttled67){
   const alternate=route.bingeIds.find(id=>id!==frame.binge.server.id&&!route.tried67?.includes(id));
   if(alternate){
    route.alternate67=true;route.bingeIds=[alternate];
    route.order.splice(route.at+1,0,'binge');
   }
  }
 }
 if(route.manual68){note('Manual source · Change Preferred server in Audio & Video');return false}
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
 if(route.bingeIds||route.fullHD){
  if(confirmed&&duration>0)route.expectedDuration=duration;
  route.resume=confirmed?Math.max(0,Math.floor(time)-3):resumeAt;
  route.hd=!route.throttled67&&!route.fullHD&&route.at+1===route.order.length-1?720:1080;
  if(route.hd===720)route.reduction='HD sources exhausted';
 }
 record67(manual?'Switched':'Failed');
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
 if(m.type==='local:limited67'&&frame.binge&&Number.isSafeInteger(m.seconds)&&m.seconds>0){
  const until=Date.now()+Math.min(m.seconds,86400)*1000;
  save('playback.limit67',String(until));route622.throttled67=true;
  if(!confirmed){
   record67('Rate limited');
   if(!nextSource622()){closePlayer();note('BingeAPI rate limited · Try again later',6000)}
  }
  return;
 }
 if(m.type==='local:sample67')return samplePlayback67(m.values);
 if(!frame.binge&&m.type==='local:quality')return applyMacQuality(m.value);
 if(m.type==='local:connected'){frame.connected=true;return}
 if(m.type==='local:cancelNext'&&!cue.hidden)return handleCue(27);
 if(m.type==='local:prompt'&&!cue.hidden)return handleCue(13);
 if(m.type==='local:toggle')return window.desk62.toggle();
 if(m.type==='local:full')return window.webkit.messageHandlers.seriesDesktop.postMessage({action:'full'});
 if(m.type==='local:mini')return window.webkit.messageHandlers.seriesDesktop.postMessage({action:'mini'});
 if(m.type==='local:exit')return closePlayer();
 if(m.type==='local:report')return issues67.includes(m.issue)?report67(m.issue):reportBinge();
 if(m.type==='local:switch')return nextSource622(true);
 if(frame.binge){
  if(m.type==='local:binge')handleBinge(m.packet);
  if(m.type==='local:error')failBinge();
  return;
 }
 if(frame.cine){
  if(m.type==='local:error'||m.type==='cinesrc:error'){
   const route=route622;
   if(route.bingeIds||route.manual68){
    if(!nextSource622())unavailable67()
    return;
   }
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
 const pair=mode==='Binge HD + CineSrc';
 const ids=pair?[85,87]:chain.filter(c=>c.provider==='bingeapi').map(c=>c.server);
 const history=avPref('memory')==='Off'?{}:local('settings.binge66.'+show.id,{});
 const pin=BINGE_SERVERS.find(s=>s.name===avPref('server66'))?.id;
 const now=Date.now();
 // Recent failures cool down even when the reported server was pinned.
 const rank=id=>history?.[id]?.failed&&now-history[id].at<3600000?2:id===pin?-2:
  history?.[id]?.failed===false&&now-history[id].at<7*dayMs?-1:0;
 const memory=avPref('memory')!=='Off';
 const rows=memory?sessions67():[];
 const saved=memory&&vault[show.id]?.checkpoint67;
 const same=saved&&saved.episode===idOf(episodes[index])&&saved.position>0&&
  Number(read('position-'+saved.episode))===saved.position&&durationOk(Number(read('duration-'+saved.episode)),saved.duration);
 const scores=new Map(ids.map(id=>[id,score67(id,rows)+(same&&saved.server===id?30:0)]));
 ids.sort((a,b)=>rank(a)-rank(b)||scores.get(b)-scores.get(a)||(rank(a)===-1?history[b].at-history[a].at:0));
 const fullHD=pair||targetHD67();
 const cooling=mixed&&Number(read('playback.limit67'))>Date.now();
 if(cooling)return {key,selected:'Auto',fullHD,at:0,hd:1080,bingeIds:[],order:['light','comet'],throttled67:true};
 return {key,fullHD,pair67:pair,selected:mixed?'Auto':'BingeAPI',at:0,bingeIds:ids,
  order:mixed?(fullHD?['binge','light','comet']:['binge','light','comet','light']):['binge']};
}
function rememberBinge(failed){
 const b=frame?.binge;
 if(!b?.server||avPref('memory')==='Off'||!failed&&b.saved)return;
 const key='settings.binge66.'+show.id,history=local(key,{});
 history[b.server.id]={at:Date.now(),failed};
 save(key,JSON.stringify(history));b.saved=true;
}
function unavailable67(){
 const limited=route622?.throttled67;
 record67('Failed');closePlayer();
 note(limited?'BingeAPI rate limited · CineSrc unavailable · Please retry later':
  'No response from the available sources · Please retry later',8000);
}
function reportBinge(){
 if(route622.manual68){rememberBinge(true);closePlayer();return note('Reported · Choose another preferred server')}
 rememberBinge(true);
 if(route622.order.length===1)route622.order.push(...(route622.fullHD?['light','comet']:['light','comet','light']));
 route622.selected='Auto';
 nextSource622(true);
}
function failBinge(exhausted=false){
 record67('Failed');
 if(!exhausted&&nextSource622())return;
 if(!route622.throttled67)rememberBinge(true);closePlayer();note('Playback unavailable · Try CineSrc or another server',6000);
}
function checkBinge(){
 const b=frame.binge,now=Date.now();
 const timeout=ready||playing||b.buffering?20000:b.server?15000:route622.silent68||9000;
 if(b.errorAt&&now-b.errorAt>3500||!confirmed&&now-started>timeout||
   confirmed&&now-lastMove>(b.buffering?10000:15000)&&now-lastSeek>10000)failBinge();
}
function handleBinge(packet){
 const b=frame?.binge,m=parseBingeEvent(packet);
 if(!b||!m||blocked||route622.pending)return;
 const now=Date.now();
 switch(m.type){
 case 'binge:serverchange':{
  const server=BINGE_SERVERS.find(s=>s.name.toLowerCase()===m.server.toLowerCase());
  if(route622.manual68&&server?.id!==route622.bingeIds[0]){
   command('setMuted',true);return failBinge();
  }
  if((b.server||b.duration)&&server!==b.server){
   if(b.errorAt&&!route622.throttled67){rememberBinge(true);record67('Failed');frame.logged67=false}
   frame.media67=null;frame.low68=frame.language67=frame.frozen67=0;frame.last67=null;frame.waits67=[];frame.waitMs67=frame.stalls65=0;
   b.duration=0;b.saved=false;b.sample=null;b.seconds=0;
   if(confirmed){persist();resumeAt=Math.max(0,time-3)}
  }
  if(server&&route622?.pair67){
   route622.tried67=route622.tried67||[];
   if(!route622.tried67.includes(server.id))route622.tried67.push(server.id);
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

// Device-local measurements. Never persist URLs, free text or provider packets.
const recentKey67='playback.v67';
const issues67=['Buffering','Picture','Audio','Language','Subtitles','Sync','Wrong episode','Quality'];
function sessions67(){
 const rows=local(recentKey67,[]);
 return Array.isArray(rows)?rows.filter(r=>r&&typeof r==='object').slice(0,20):[];
}
function source67(){
 return frame?.binge?frame.binge.server?.id||'BingeAPI':native()?'Direct':route622?.order[route622.at]||'Other';
}
function record67(reason){
 if(!frame||frame.logged67||avPref('memory')==='Off')return;
 frame.logged67=true;
 const now=Date.now(),id=source67();
 const row={title:show.id,episode:idOf(episodes[index]),id,at:now,reason,
  startup:frame.firstMotion?Math.max(0,frame.firstMotion-started):0,
  waits:frame.stalls65||0,waitMs:frame.waitMs67||0,duration:Math.round(duration||0),
  seconds:Math.floor(time||0),switches:route622?.switches||0};
 if(frame.media67){
  const [width,height,total,dropped,,,audio,cc]=frame.media67;
  Object.assign(row,{width,height,total,dropped,audio,cc});
 }
 if(native()){
  row.height=frame.av?frame.av.videoHeight?.():frame.videoHeight;
  row.dropped=frame.getVideoPlaybackQuality?.().droppedVideoFrames;
 }
 try{localStorage.setItem(recentKey67,JSON.stringify([row,...sessions67()].slice(0,20)))}catch{}
}
function summary67(){
 return sessions67().map(r=>{
  const name=BINGE_SERVERS.find(s=>s.id===r.id)?.name||r.id;
  const title=vault[r.title]?.show?.name||'Playback';
  return title.slice(0,30)+' · '+r.episode+' · '+name+' · '+r.reason+' · '+(r.startup?(r.startup/1000).toFixed(1)+'s':'—')+' · '+r.waits+' waits'+(r.height?' · '+r.height+'p':'')+(r.dropped?' · '+r.dropped+' dropped':'');
 });
}
function score67(id,rows){
 const recent=rows.filter(r=>r.id===id&&r.title===show.id&&Date.now()-r.at<7*dayMs).slice(0,4);
 if(!recent.length)return 0;
 const prior=Number(read('duration-'+idOf(episodes[index])));
 if(recent.some(r=>r.episode===idOf(episodes[index])&&prior&&r.duration&&!durationOk(prior,r.duration)))return -100;
 return recent.reduce((sum,r,i)=>{
  const failed=issues67.includes(r.reason)||r.reason==='Failed';
  const video=r.height>=1080?20:r.height?-20:0;
  const tracks=(r.audio===1?10:r.audio===2?-20:0)+(r.cc===1?10:r.cc===2?-15:0);
  const score=failed?-60:r.startup&&r.reason==='Played'?25+video+tracks-Math.min(15,r.startup/1000)-Math.min(25,r.waitMs/500):0;
  return sum+score/(i+1);
 },0);
}
function monitor67(now){
 if(!frame)return false;
 const f=frame;
 if(confirmed&&playing&&time>0&&!f.firstMotion)f.firstMotion=now;
 if(!confirmed||!playing||f.intentionalPause||now-lastSeek<3000||now<f.seekingUntil||document.hidden||navigator.onLine===false){
  f.last67=null;return false;
 }
 const prev=f.last67;
 f.last67={now,time};
 if(!prev||now-prev.now>2500||time!==prev.time)return false;
 const delay=now-prev.now+(prev.delay||0);
 f.last67.delay=delay;
 // A coarse timeupdate is not a stall. Count only sustained gaps.
 if(delay<3000)return false;
 const first=(prev.delay||0)<3000;
 if(first)f.stalls65=(f.stalls65||0)+1;
 const ms=first?delay:now-prev.now;
 f.waitMs67=(f.waitMs67||0)+ms;
 const waits=f.waits67=(f.waits67||[]).filter(w=>now-w.at<60000);
 waits.push({at:now,ms,first});
 return waits.filter(w=>w.first).length>=3||waits.reduce((n,w)=>n+w.ms,0)>=10500;
}
function report67(issue){
 if(!frame||!issues67.includes(issue))return;
 record67(issue);
 if(issue==='Wrong episode'){if(frame.binge)rememberBinge(true);else outcome622(false);confirmed=false;command('pause');closePlayer();return note('Stopped · Check the episode before resuming')}
 if(frame.binge)return reportBinge();
 outcome622(false);
 if(!nextSource622(true))note('Choose a different source');
}
// Confirm a picture freeze with an advancing media clock and a stationary
// decoded-frame counter. Ignore missing counters, pauses, seeks and resets.
function samplePlayback67(values){
 if(!Array.isArray(values)||values.length!==8||!values.every(n=>Number.isSafeInteger(n)&&n>=0&&n<=2147483647))return;
 const [width,height,total,,clock,paused,audio,cc]=values;
 if(!width||!height||width>16384||height>16384||audio>2||cc>2)return;
 const prev=frame.media67;
 frame.media67=values;
 if(!playing||!confirmed||blocked||paused||frame.intentionalPause||Date.now()-lastSeek<4000||document.hidden){
  frame.frozen67=frame.language67=frame.low68=0;return;
 }
 frame.frozen67=prev&&total&&prev[2]===total&&clock>prev[4]&&clock-prev[4]<=4?(frame.frozen67||0)+1:0;
 frame.language67=audio===2||cc===2?(frame.language67||0)+1:0;
 if(route622?.selected!=='Auto'||route622.pending||route622.at+1>=route622.order.length)return;
 // Allow ABR to settle. A wide 1920px cinematic crop can be shorter than 1080.
 frame.low68=route622.mode68&&width<1920&&height<1080&&frame.firstMotion&&
  Date.now()-frame.firstMotion>20000?(frame.low68||0)+1:0;
 if(frame.low68>=5){
  record67('Quality');nextSource622();return;
 }
 if(frame.frozen67>=4||frame.language67>=3){
  record67(frame.frozen67>=4?'Picture':audio===2?'Language':'Subtitles');
  nextSource622();
 }
}

// Compare recent attempts for this device and title only. A blocked cut or
// wrong track is stronger evidence than any speed or resolution advantage.
function rank68(id,rows,mode){
 const prior=Number(read('duration-'+idOf(episodes[index])));
 const recent=rows.filter(r=>r.id===id&&r.title===show.id&&Date.now()-r.at<7*dayMs&&
  (['Played','Failed','Blocked'].includes(r.reason)||issues67.includes(r.reason))).slice(0,4);
 if(!recent.length)return 0;
 let total=0,weights=0;
 for(const [i,r] of recent.entries()){
  const w=1/(1+i);
  if(!i&&(r.audio===2||r.cc===2||['Wrong episode','Language','Subtitles'].includes(r.reason)||
    r.episode===idOf(episodes[index])&&prior&&r.duration&&!durationOk(prior,r.duration)))return -200;
  const speed=r.startup>0?Math.max(0,1-r.startup/12000):0;
  const quality=r.height>=2160||r.width>=3840?1:r.height>=1080||r.width>=1920 ? 0.65:r.height>0?-1:0;
  const stable=1-Math.min(1,(r.waitMs||0)/10000);
  const tracks=(r.audio===1?5:0)+(r.cc===1?5:0);
  const fast=mode==='Fast start',max=mode==='Maximum quality';
  const score=r.reason==='Played'?30+(fast?10:max?40:25)*quality+
   (fast?35:max?5:20)*speed+15*stable+tracks:-100;
  total+=w*score;weights+=w;
 }
 return total/weights;
}
function plan68(mode,key){
 const pin=avPref('server66');
 const cine=pin==='Comet'?'comet':'light';
 const id=BINGE_SERVERS.find(s=>s.name===pin&&(samsung()||s.quality==='hd'))?.id;
 if(mode==='Manual')return {key,mode68:mode,manual68:true,at:0,selected:id?'BingeAPI':'CineSrc',
  order:[id?'binge':cine],...(id?{bingeIds:[id]}:{})};
 // Preserve platform lists, throttling, cut checks and recovery debounce.
 const route=planBinge(samsung()?'Smart UHD':'Smart HD + Binge',key);
 const memory=avPref('memory')!=='Off';
 const rows=memory?sessions67():[];
 const history=memory?local('settings.binge66.'+show.id,{}):{};
 const cooled=n=>history[n]?.failed&&Date.now()-history[n].at<3600000;
 const score=n=>rank68(n,rows,mode);
 const priority=n=>cooled(n)?-500:n===id?500:score(n);
 route.bingeIds.sort((a,b)=>priority(b)-priority(a));
 const first=route.bingeIds[0];
 const rank=n=>{
  if(n==='binge')return Math.min(priority(first),score('BingeAPI')<0?-100:500);
  return pin===sourceName(n)?500:score(n);
 };
 route.mode68=mode;
 route.fullHD=true;
 // On a cold Mac keep Light first for fast startup. An explicit choice,
 // measured improvement or cooldown takes priority over that tie-break.
 const tie=n=>mode==='Fast start'&&!samsung()&&n==='light'?1:0;
 route.order=Array.from(new Set(route.order)).sort((a,b)=>rank(b)-rank(a)||tie(b)-tie(a));
 return route;
}
function deadline68(route){
 const mode=route.mode68;
 const id=route.order[route.at];
 const leading=id==='binge'?route.bingeIds[0]:id;
 const rows=avPref('memory')==='Off'?[]:sessions67();
 const samples=rows.filter(r=>r.id===leading&&r.title===show.id&&r.reason==='Played'&&
  Date.now()-r.at<7*dayMs&&r.startup>0).map(r=>r.startup).sort((a,b)=>a-b);
 const baseline=mode==='Fast start'?6000:mode==='Maximum quality'?10000:8500;
 return samples.length?Math.min(12000,Math.max(6000,samples[Math.floor(samples.length/2)]+3000)):baseline;
}
