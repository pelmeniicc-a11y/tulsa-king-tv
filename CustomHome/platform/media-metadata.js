/* Read-only public-API probe. No playback commands, private files, or network calls. */
(function(root){
 'use strict';
 function text(v){return typeof v==='string'?v.trim().slice(0,300):'';}
 function entry(server){
  if(!server)return null;
  const info=server.playbackInfo||{},m=info.metadata||{};
  return {appId:text(server.name),state:text(info.state),title:text(m.title),artist:text(m.artist),album:text(m.album),hasArtwork:!!text(m.picture),observedAt:new Date().toISOString(),classification:'observed media metadata; not verified viewing history'};
 }
 async function probe(tizen,timeoutMs=2000){
  const queryStartedAt=new Date().toISOString();
  if(!tizen||!tizen.mediacontroller||typeof tizen.mediacontroller.getClient!=='function')return {status:'unsupported',latest:null,servers:[]};
  try{
   const client=tizen.mediacontroller.getClient();
   let latest=null,latestError='';
   try{latest=entry(client.getLatestServerInfo());}catch(e){latestError=e.name||'UnknownError';}
   const discovery=await new Promise(resolve=>{
    let done=false;const timer=setTimeout(()=>finish({status:'timeout',servers:[]}),timeoutMs);
    function finish(result){if(done)return;done=true;clearTimeout(timer);resolve(result);}
    try{client.findServers(servers=>{try{finish({status:'ok',servers:servers.map(entry).filter(Boolean)});}catch(e){finish({status:'error',error:e.name||'UnknownError',servers:[]});}},e=>finish({status:'error',error:e.name||'UnknownError',servers:[]}));}catch(e){finish({status:'error',error:e.name||'UnknownError',servers:[]});}
   });
   return {status:'read-only',queryStartedAt,queryCompletedAt:new Date().toISOString(),latest,latestError,discovery};
  }catch(e){return {status:e.name==='SecurityError'?'permission-denied':e.name==='NotSupportedError'?'unsupported':'error',error:e.name||'UnknownError',latest:null,servers:[]};}
 }
 function monitor(tizen,env={}){
  const now=env.now||Date.now, schedule=env.setTimeout||setTimeout, cancel=env.clearTimeout||clearTimeout;
  const hidden=env.isHidden||(()=>!!root.document?.hidden), log=[],subscriptions=new Map();
  let running=false,timer=null,deadline=0,generation=0,lastTick=null;
  function record(type,data={}){log.push({time:new Date(now()).toISOString(),hidden:hidden(),type,...data});if(log.length>60)log.shift();if(env.onChange)env.onChange(log.slice());}
  function active(){if(!running)return false;if(now()>=deadline){record('window-ended');stop();return false;}return true;}
  function attach(server){
   if(!server||subscriptions.has(text(server.name)))return;
   const appId=text(server.name),handles=[];subscriptions.set(appId,{server,handles});
   try{if(typeof server.addPlaybackInfoChangeListener==='function')handles.push(['removePlaybackInfoChangeListener',server.addPlaybackInfoChangeListener({
    onplaybackchanged(state){if(active())record('playback-event',{appId,state:text(state)});},
    onmetadatachanged(metadata){if(active())record('metadata-event',{...entry({name:appId,playbackInfo:{metadata}})});},
    onshufflemodechanged(){},onrepeatstatechanged(){},onrepeatmodechanged(){}
   })]);else record('listener-unavailable',{appId});
   if(typeof server.addServerStatusChangeListener==='function')handles.push(['removeServerStatusChangeListener',server.addServerStatusChangeListener(status=>{if(active())record('server-status',{appId,status:text(status)});})]);
   record('listener-registered',{appId});
   }catch(e){record('listener-error',{appId,error:e.name||'UnknownError'});}
  }
  function stop(){running=false;generation++;if(timer!==null)cancel(timer);timer=null;subscriptions.forEach(({server,handles})=>handles.forEach(([method,id])=>{try{server[method](id);}catch(e){record('cleanup-error',{error:e.name||'UnknownError'});}}));subscriptions.clear();record('stopped');}
  function tick(token){
   if(!running||token!==generation)return;if(now()>=deadline){record('window-ended');stop();return;}
   const current=now();record('heartbeat',{gapMs:lastTick!==null?current-lastTick:0});lastTick=current;
   try{const client=tizen.mediacontroller.getClient();attach(client.getLatestServerInfo());client.findServers(servers=>{if(running&&token===generation){record('discovery',{count:servers.length});servers.forEach(attach);}},e=>{if(running&&token===generation)record('discovery-error',{error:e.name||'UnknownError'});});}catch(e){record('api-error',{error:e.name||'UnknownError'});}
   timer=schedule(()=>tick(token),5000);
  }
  function start(){if(running)return;log.length=0;running=true;deadline=now()+180000;lastTick=null;const token=++generation;record('started');tick(token);}
  function visibility(){if(!running)return;record('visibility');if(now()>=deadline){record('window-ended');stop();}}
  return {start,stop,clear(){stop();log.length=0;},visibility,get running(){return running;},get events(){return log.slice();}};
 }
 root.CustomHomeMediaProbe={probe,monitor};
})(typeof window==='undefined'?globalThis:window);
