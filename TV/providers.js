'use strict';
const altOrigin='https://vidsrc.io';
const samsung=()=>!!window.tizen?.application&&!window.desk62;
function providers(){
 if(samsung())return ['Auto','CineSrc',...(archive[show.movie]?['Archive','Auto + Archive']:[])];
 return ['Auto',...(macRift()?['VidRift']:[]),'CineSrc','VidSrc','Auto + VidSrc',...(archive[show.movie]?['Archive','Auto + Archive']:[])];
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
const useOpera=()=>read('settings.riftWindow')!=='internal';
const macRift=()=>!!window.desk62?.rift;
const sourceOrder=()=>samsung()?['light','comet']:['VidRift','thunder','light','VidSrc','comet'];
function plan622(){
 const selected=provider(),key=(samsung()?'settings.route624.':'settings.route622.')+show.id;
 const pinned=samsung()&&read('server');
 if(selected==='Auto'&&pinned&&servers().includes(pinned))return {order:[pinned],key,at:0,selected:'CineSrc'};
 let order=sourceOrder();
 const stats=local(key,{}),now=Date.now();
 if(selected==='Auto'){
  const recent=id=>stats[id]?.ok&&now-stats[id].ok<7*dayMs&&!(stats[id].fail>=stats[id].ok);
  const recentFailure=id=>stats[id]?.fail&&now-stats[id].fail<3600000&&!recent(id);
  const weight=id=>recentFailure(id)?2:!samsung()&&recent(id)?0:1;
  order.sort((a,b)=>weight(a)-weight(b));
 }else if(selected==='VidRift'||selected==='VidSrc')order=[selected];
 else if(selected==='CineSrc')order=[preferredSource()||(samsung()?'light':'thunder')];
 else return null;
 return {order,key,at:0,selected};
}
function outcome622(ok){
 if(!route622||!frame||frame.logged622&&ok)return;
 const key=route622.key,stats=local(key,{}),id=route622.order[route622.at];
 if(!['VidRift','thunder','light','VidSrc','comet'].includes(id))return;
 if(samsung()&&ok&&activeSource&&activeSource!==id)return;
 stats[id]={...stats[id],[ok?'ok':'fail']:Date.now()};
 frame.logged622=true;save(key,JSON.stringify(stats))
}
// The embed accepts quality at launch only. One downshift per playback, never per retry.
function recoverHD(reason){
 if(!frame||blocked||!route622?.hd||frame.intentionalPause)return false;
 if(route622.hd===1080){
  const route=route622,restart=route.restart&&!confirmed;
  route.hd=720;route.reduction=reason;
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
 if(manual&&route.order.length===1){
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
 if(samsung()&&confirmed&&time>0)route.resume=Math.floor(time);
 route.at++;closePlayer();launch(restart,false,route);
 note('Trying '+route.order[route.at]+' …',2500);
 return true
}
function startRift(pos){
 const session=++riftSerial,ep=episodes[index],next=episodes[index+1];
 const send=(action,data={})=>window.webkit.messageHandlers.seriesDesktop.postMessage({action,session,...data});
 activeSource='VidRift';frame={rift:session,opera:useOpera(),remove:()=>send('riftClose'),send:packet=>send('riftSend',{packet})};
 send('riftOpen',{opera:frame.opera,path:providerURL('https://embed.vidrift.net').pathname,id:Number(mapped(show)),
  season:show.movie?0:ep[0],episode:show.movie?0:ep[1],position:Math.floor(pos),volume:window.desk62.volume(),
  muted,autonext:auto&&!window.desk62.work(),quality:qualities[quality],next:next?{season:next[0],episode:next[1],name:next[2]}:null});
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
 if(m.type==='local:connected'){frame.connected=true;return}
 if(m.type==='local:exit')return closePlayer();
 if(m.type==='local:switch')return nextSource622(true);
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
