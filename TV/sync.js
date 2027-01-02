'use strict';
// Each revision contains viewing records only. Leave playback and device preferences local.
function mergeSeries(base,local,remote){
 const eq=(x,y)=>JSON.stringify(x)===JSON.stringify(y);
 function merge(b,l,r,depth){
  if(eq(l,b)||eq(l,r))return r;
  if(eq(r,b))return l;
  if(!depth||![b||{},l,r].every(x=>x&&typeof x==='object'&&!Array.isArray(x)))return r;
  const out=Object.create(null);
  for(const k of new Set([...Object.keys(l),...Object.keys(r)])){
   const v=merge(b?.[k],l[k],r[k],depth-1);
   if(v!==undefined)out[k]=v;
  }
  return out;
 }
 const result={};
 for(const k of new Set([...Object.keys(remote),...Object.keys(local)])){
  const depth=k==='library.v1'?2:['activity.v1','feedback.v1','netflix.v1','settings.taste62'].includes(k)?1:0;
  const parse=x=>depth&&x?JSON.parse(x):x;
  // Keep the original bytes for unchanged JSON maps. Reformatting looks like a new edit.
  if(local[k]===base[k]||local[k]===remote[k]){
   if(remote[k]!==undefined)result[k]=remote[k];
   continue;
  }
  if(remote[k]===base[k]){
   if(local[k]!==undefined)result[k]=local[k];
   continue;
  }
  const value=merge(parse(base[k]),parse(local[k]),parse(remote[k]),depth);
  if(value!==undefined)result[k]=depth?JSON.stringify(value):value;
 }
 // Resolve simultaneous edits to the same episode as one checkpoint.
 // A recent deliberate rewind must win over an older, larger position.
 if(local['library.v1']!==base['library.v1']&&remote['library.v1']!==base['library.v1']){
  const library=x=>JSON.parse(x['library.v1']||'{}');
  const before=library(base),here=library(local),there=library(remote),out=library(result);
  let changed=false;
  for(const id of Object.keys(here)){
   const a=here[id]?.checkpoint67,b=there[id]?.checkpoint67;
   if(!out[id]||!a||!b||a.episode!==b.episode||!/^\d+-\d+$/.test(a.episode)||
      !Number.isSafeInteger(a.at)||!Number.isSafeInteger(b.at)||a.at===b.at||
      eq(a,before[id]?.checkpoint67)||eq(b,before[id]?.checkpoint67))continue;
   const prefix='maze:'+id+':',pos=prefix+'position-'+a.episode;
   if(String(a.position)!==local[pos]||String(b.position)!==remote[pos])continue;
   const winner=a.at>b.at?local:remote,record=a.at>b.at?here[id]:there[id];
   for(const field of ['checkpoint67','played','next'])if(record[field]!==undefined)out[id][field]=record[field];
   for(const k of [pos,prefix+'duration-'+a.episode,prefix+'last'])if(winner[k]!==undefined)result[k]=winner[k];
   changed=true;
  }
  if(changed)result['library.v1']=JSON.stringify(out);
 }
 return result;
}
if(typeof module!=='undefined')module.exports=mergeSeries;
else window.SeriesCloud=(()=>{
 const endpoint='https://series.example.invalid/api';
 const store=localStorage,tokenKey='cloud.device',baseKey='cloud.baseline';
 const allowed=k=>k==='settings.taste62'||k!=='playback.v67'&&durable(k)&&! /^(migration|settings|quality|auto)/.test(k);
 const capture=()=>Object.fromEntries(Object.keys(store).filter(allowed).map(k=>[k,store.getItem(k)]));
 const same=(a,b)=>Object.keys(a).length===Object.keys(b).length&&Object.keys(a).every(k=>a[k]===b[k]);
 let status=store[tokenKey]?'Connecting':'Unpaired',running=false,again=false;
 async function request(body,token=store[tokenKey]){
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),12000);
  try{
   const r=await fetch(endpoint,{method:'POST',credentials:'omit',redirect:'error',signal:controller.signal,
    headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(body)});
   if(!r.ok)throw Error(r.status===401?'Access denied':r.status===413?'Library too large':r.status===400?'Invalid library':'Offline');
   return await r.json();
  }finally{clearTimeout(timer)}
 }
 async function pair(code){
  const res=await request({op:'pair'},code);
  if(!res.token)throw Error('Pairing failed');
  await request({op:'probe'},res.token);
  store.setItem(tokenKey,res.token);
  return sync();
 }
 function replace(old,next){
  if(!next['library.v1']||!Object.keys(next).every(k=>allowed(k)&&typeof next[k]==='string'))throw Error('Invalid library');
  for(const k of Object.keys(next))if(!k.startsWith('maze:'))JSON.parse(next[k]);
  for(const k of Object.keys(old))if(!(k in next))store.removeItem(k);
  for(const k of Object.keys(next))if(old[k]!==next[k])store.setItem(k,next[k]);
 }
 async function sync(manual=false){
  if(!store[tokenKey]){if(manual)note('Pair this device from Home Cinema on your Mac');return}
  if(running){again=true;return}
  running=true;
  try{
   const base=JSON.parse(store.getItem(baseKey)||'null'),local=capture();
   const dirty=base&&!same(base.data,local);
   // Read once on upgrade even if a legacy client already acknowledged this revision.
   const upgrade=base&&!base.taste;
   const res=await request({op:'sync',taste:true,rev:upgrade?0:base?.rev||0,data:dirty&&!upgrade?local:undefined});
   if(res.accepted)store.setItem(baseKey,JSON.stringify({rev:res.rev,data:local,taste:true}));
   else if(res.data){
    if(!base&&res.data['library.v1']==='{}'){status='Waiting for library';return}
    if(!base&&Object.keys(local).length&&!same(local,res.data)){
     status='Local library differs · backup required';return;
    }
    if(!same(local,capture())){again=true;return}
    const next=base?mergeSeries(base.data,local,res.data):res.data;
    const change=!same(next,local);
    if(change&&(frame||!['home','settings','nav'].includes(mode))){status='Pending · return Home';return}
    try{
     if(change)replace(local,next);
     store.setItem(baseKey,JSON.stringify({...res,taste:true}));
    }catch(err){if(change)replace(capture(),local);throw err}
    if(change){location.reload();return}
    if(!same(next,res.data))again=true;
   }
   status='Synced · '+res.rev;
  }catch(e){status=['Access denied','Library too large','Invalid library'].includes(e.message)?e.message:
    e.name==='QuotaExceededError'?'Storage full':'Offline · saved locally, sync pending'}
  finally{
   running=false;
   window.updateSyncBadge?.(status);
   if(manual){if(mode==='settings')settings(9);note('Cloud sync · '+status)}
   if(again){again=false;setTimeout(()=>sync(),600)}
  }
 }
 setInterval(()=>{if(!document.hidden||window.webkit?.messageHandlers?.seriesDesktop)sync()},15000);
 document.addEventListener('visibilitychange',()=>sync());
 for(const event of ['online','pagehide','focus'])window.addEventListener(event,()=>sync());
 setTimeout(()=>sync(),700);
 let pendingFeed,deferred=false;
 function applyFeed(){
  if(!pendingFeed||frame||document.hidden||mode!=='home'||searchResults!==null||genreFilter)return;
  const data=pendingFeed;
  pendingFeed=null;
  if(refresh62(data)){
   if(!window.desk62||window.desk62.canRefresh?.())browse();
   notifyEpisodes();
  }
 }
 async function refreshFeed(){
  if(frame||document.hidden){deferred=true;return}
  deferred=false;
  if(!store[tokenKey])return;
  try{
   const cached=await transact('catalogue62');
   const data=cached?.date===day62()?cached:await request({op:'catalogue'}).catch(()=>cached);
   if(!data)return;
   pendingFeed=data;
   if(data!==cached)await transact('catalogue62',data).catch(()=>{});
   applyFeed();
  }catch{}
 }
 function idle(){
  if(frame||document.hidden)return;
  if(deferred)refreshFeed();else applyFeed();
 }
 document.addEventListener('visibilitychange',idle);
 setInterval(()=>{if(deferred||pendingFeed)idle()},10000);
 setTimeout(refreshFeed,4500);setInterval(refreshFeed,21600000);
 return {get status(){return status},sync,pair,applyFeed};
})();
