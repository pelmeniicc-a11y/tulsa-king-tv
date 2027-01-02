'use strict';
let blocked=false,confirmed=false,monitor,started,lastMove,resumeAt,retries=0;
const json=(k,f)=>{try{return JSON.parse(read(k))??f}catch{return f}};
// The embed exposes server IDs, but not the language of its media tracks.
const englishSources=samsung()?sourceOrder():['thunder','comet','light'];
function servers(){
 if(samsung())return sourceOrder();
 return [...new Set([...englishSources,...json('servers',[])])].filter(id=>!(show.movie&&id==='nebula'));
}
function preferredSource(){
 const id=read('server');
 return id&&servers().includes(id)?id:autoSource();
}
function retryAudio(){
 const ids=englishSources,at=ids.indexOf(activeSource||preferredSource());
 const next=ids[(at+1)%ids.length];
 closePlayer();
 if(!save('server',next))return;
 retries=0;launch();note('Trying '+next+' · English audio and captions depend on the source');
}
const photo=url=>/^https:\/\/static\.tvmaze\.com\/uploads\//.test(url)?url:'icon.png';
const mapped=s=>s.movie|| (Number.isSafeInteger(mappings[s.externals?.imdb])?mappings[s.externals.imdb]:0);
const vault=json('library.v1',{});
const imported=json('netflix.v1',{});
const historyShows=Object.values(imported).sort((a,b)=>a.order-b.order);
const saved=id=>vault[id]?.saved;
const compact=s=>s.movie||s.historyOnly?s:Object.fromEntries(['name','id','country','image','externals','genres','language','premiered','rating','averageRuntime','summary'].map(k=>[k,s[k]]));
function remember(toggle=false){
 const id=show.id,old=vault[id]||{};
 vault[id]={...old,show:compact(show),...(toggle?{saved:!old.saved}:{played:Date.now(),dismissed:false,next:suggestion()})};
 // The cloud already carries this title record. Share cut identity and
 // confirmed position only, never device health, preferences or provider URLs.
 if(!toggle&&frame&&confirmed&&!blocked&&duration>0){
  const source=source67();
  vault[id].checkpoint67={episode:idOf(episodes[index]),at:vault[id].played,
   position:Number(read(key()))||0,duration:Math.round(duration),
   server:typeof source==='number'?source:null};
 }
 if(!save('library.v1',JSON.stringify(vault))){vault[id]=old;return false}
 // A timestamp update changes recency, not the set of recommendations.
 const current=vault[id],next=current.next;
 if(!toggle&&old.played&&!old.dismissed&&old.next?.key===next.key&&
    old.next.count===next.count&&old.next.total===next.total&&
    old.next.action!=='Watch again'&&next.action!=='Watch again'&&
    Date.now()-old.played<dayMs){
  bumpProgressRows(current.show);
 }else invalidate();
 if(toggle)acknowledge(vault[id].saved?'Saved to My List':'Removed from My List');
 return true;
}
function migrate(){
 if(read('migration.v1'))return true;
 const copy=(k,v)=>v===null||read(k)!==null||(save(k,v)&&read(k)===String(v));
 for(const ep of tulsaEpisodes)for(const key of ['position-','duration-','watched-']){
  const k=key+idOf(ep);
  if(!copy(k,localStorage.getItem(k)))return false;
 }
 const old=localStorage.getItem('last');
 if(old!==null&&!copy('last',idOf(tulsaEpisodes[Number(old)]||episodes[0])))return false;
 if((old!==null||episodes.some(e=>position(e)||done(e)))&&!remember())return false;
 return save('migration.v1','1');
}
// Measure elapsed playback, excluding pauses, seeks and delayed timer callbacks.
function checkTVFlow(now){
 if(!playing||!confirmed||now-lastSeek<3000||now<frame.seekingUntil){frame.flow=null;return false}
 let flow=frame.flow;
 if(!flow||now-flow.tick>3500||time<flow.pos||time-flow.pos>5){
  frame.flow={tick:now,pos:time,loss:0,steady:0};return false;
 }
 const delta=now-flow.tick,advanced=(time-flow.pos)*1000;
 flow.tick=now;flow.pos=time;
 // Let brief interruptions decay during smooth playback.
 flow.loss=Math.max(0,flow.loss+delta-advanced*1.1);
 flow.steady=flow.loss>2000?0:flow.steady+advanced;
 if(flow.steady>=30000&&!frame.logged622)outcome622(true);
 return flow.loss>=8000;
}
// Count sustained interruptions only during active playback on this source.
function measureSession(now){return monitor67(now)}
function checkProgress(){
 if(!frame||document.hidden&&!frame.opera||!navigator.onLine||blocked)return;
 const repeated=measureSession(Date.now());
 if(repeated&&route622?.selected==='Auto'&&!frame.exhausted&&!route622.pending&&route622.at+1<route622.order.length){
  if(nextSource622())return;
 }
 if(frame.intentionalPause)return;
 if(route622?.pending){
  if(canSwitch(Date.now(),route622.lastSwitch,route622.switches||0)&&!nextSource622())failBinge(true);
  return;
 }
 if(frame.binge)return checkBinge();
 const autoTV=route622?.selected==='Auto'&&samsung();
 const smart=!!route622?.hd&&!frame.alt;
 // A silent embed has not even selected a server. Give real buffering and
 // explicit server pins their normal window. Never restart a silent mixed
 // route in WebKit after the same server has already timed out in Chromium.
 const mixed=!!route622?.bingeIds;
 if((mixed||autoTV&&(!smart||route622.fullHD))&&!confirmed&&!playing&&!ready&&!activeSource&&
    !frame.alt&&Date.now()-started>=(route622.silent68||8500)){
  if(!nextSource622())unavailable67();
  return;
 }
 // Opera can emit coarse progress samples. Do not treat gaps between samples as stalls.
 if(smart&&frame.rift){
  if(confirmed&&playing&&Date.now()-lastMove>=15000&&route622.hd===1080){
   if(recoverHD('Buffering'))return;
   closePlayer();note('Playback stalled · Try another source',6000);return;
  }
  if(!confirmed&&Date.now()-started>=25000&&route622.hd===1080&&(ready||frame.connected)){
   if(recoverHD('Slow startup'))return;
   unavailable67();return;
  }
 }
 if(!frame.rift&&(autoTV||smart)&&!frame.exhausted&&checkTVFlow(Date.now())){
  if(smart?recoverHD('Buffering'):nextSource622())return;
  frame.exhausted=true;
  frame.flow=null;note('Buffering · No other automatic servers available');return;
 }
 if(!confirmed&&Date.now()-started>=(frame.rift?frame.cine?22000:45000:autoTV||smart?20000:35000)){
  if(route622?.fullHD&&route622.selected==='Auto'){
   if(!nextSource622())unavailable67();
   return;
  }
  if(smart&&!frame.rift&&recoverHD('Slow startup'))return;
  if(frame.cine)return riftEvent(frame.rift,{type:'local:error'});
  if(frame.rift&&!blocked){if(!nextSource622()){closePlayer();note('VidRift did not start · Try another source')}return}
  clearInterval(monitor);if(retryServer())return;note('Playback has not started · Back for episode options',0);
 }else if(confirmed&&playing&&Date.now()-lastMove>25000){
  if(smart&&recoverHD('Playback stalled'))return;
  clearInterval(monitor);
  if(!retryServer()){if(frame?.rift)closePlayer();note('Playback stalled · Back for episode options',0)}
 }
}
// Episode data is disposable. Never evict history, settings or saved titles.
function cache(id,rows){
 try{
  const k='cache:'+id,raw=JSON.stringify({date:Date.now(),rows});
  if(raw.length>450000)return;
  const keys=Object.keys(localStorage).filter(x=>x.startsWith('cache:')&&x!==k).sort((a,b)=>json(a,{}).date-json(b,{}).date);
  let size=keys.reduce((n,x)=>n+read(x).length,raw.length);
  while(keys.length&&(size>1200000||keys.length>=25)){
   const first=keys.shift();size-=read(first).length;localStorage.removeItem(first);
  }
  localStorage.setItem(k,raw);
 }catch{}
}
let waitUntil=0;
async function request(path,background=false){
 if(Date.now()<waitUntil)throw Error('Rate limited');
 const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),12000);
 try{
  const r=await fetch('https://api.tvmaze.com/'+path,{signal:ctl.signal,credentials:'omit'});
  if(r.status===429){
   const retry=r.headers?.get('Retry-After');
   const delay=Number(retry)*1000||Date.parse(retry)-Date.now()||0;
   waitUntil=Math.max(waitUntil,Date.now()+Math.max(30000,delay));
  }
  if(!r.ok)throw Object.assign(Error('TVmaze unavailable'),{status:r.status});
  const data=await r.json();
  if(!background)setApiOffline(false);
  return data;
 }catch(error){
  if(!background&&temporaryFailure(error))setApiOffline(true);
  throw error;
 }finally{clearTimeout(timer)}
}
let mode='home',row=0,col=0,shelves=[],query='',cursor=0,generation=0,searchResults=null,genreFilter=null;
const panel=$('browse'),sheet=$('sheet');
const byTitle=(a,b)=>a.name.localeCompare(b.name);
const unique=items=>Array.from(new Map(items.map(s=>[s.id,s])).values());
function el(p,tag,txt,cls=''){
 const e=document.createElement(tag);e.className=cls;e.textContent=txt;p.appendChild(e);return e;
}
function browse(reset=false,restore=false){
 if(!frame&&window.SeriesCloud?.applyFeed)setTimeout(window.SeriesCloud.applyFeed,0);
 if(reset)heroButton=0;
 const prior=shelves[row],id=prior?.[1][col]?.id;
 mode='home';generation++;sheet.hidden=true;main.hidden=true;panel.hidden=false;
 if(related?.franchise){
  const timeline=storySort(related.show,searchResults);
  const story=timeline&&read('settings.franchiseOrder')==='story';
  shelves=[[story?'Storyline order':'Release order',story?timeline.titles:searchResults]];
  related.timeline=timeline;
  related.placed=story?timeline.placed:searchResults.length;
 }else shelves=genreFilter&&tab===0?[[genreFilter+' titles',genreTitles(genreFilter)]]:searchResults===null?shelvesForHome():[[related?'Series like '+related.show.name:'Series',searchResults.filter(s=>!s.movie)],[related?'Films like '+related.show.name:'Movies',searchResults.filter(s=>s.movie)]].filter(x=>x[1].length);
 const desired=restore?tabMemory.get(tab):!reset?prior?.[0]:null;
 const nr=shelves.findIndex(x=>x[0]===desired);
 row=nr<0?0:nr;
 const at=shelves[row][1].findIndex(x=>x.id===id);
 col=restore?rememberedColumn(shelves[row]):reset||nr<0?0:at>=0?at:Math.min(col,shelves[row][1].length-1);
 draw();
}
const letters=Array.from('ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789').concat(['Space','Delete','Clear','Find']);
function keyboard(){
 stopPreview();mode='keyboard';lookup();
}
async function enter(s,quick=false){
 const openTitle=()=>quick&&mapped(s)?launch():menu();
 if(s===activityCard){activityStart=activityPage=0;return showActivity()}
 if(s.empty){switchTab(s.action==='Browse titles'?0:2);if(tab===2){row=1;draw()}return}
 if(s.chip){
  if(s.genre)genreFilter=s.genre;else genreFilter=null;
  browse(true);return;
 }
 rememberLocation();
 stopPreview();
 const token=++generation;
 level=button=0;mode='loading';show=s;retries=0;
 if(s.historyOnly){browse();query=s.name.toUpperCase().split(':')[0].slice(0,50);cursor=39;keyboard();note('History only · Find a matching title');return}
 if(s.movie){episodes=[[1,1,s.name,s.averageRuntime||90]];index=0;mode='guide';openTitle();return}
 const cached=json('cache:'+s.id,null);
 let rows=s.id===59344?tulsaEpisodes:cached?.rows;
 async function load(){
  const raw=await request('shows/'+s.id+'/episodes');
  const seen=new Set(),out=[];
  for(const ep of raw){
   if(!Number.isInteger(ep.season)||!Number.isInteger(ep.number)||ep.season<1||ep.number<1||!(Date.parse(ep.airstamp||ep.airdate)<=Date.now()))continue;
   const a=[ep.season,ep.number,ep.name||'Episode '+ep.number,ep.runtime||s.averageRuntime||45,ep.image?.original||'',ep.image?.medium||'',Date.parse(ep.airstamp||ep.airdate)];
   if(!seen.has(idOf(a)))out.push(a);seen.add(idOf(a));
  }
  if(out.length)cache(s.id,out);
  return out;
 }
 if(s.id===59344&&cached?.rows?.length>rows.length)rows=cached.rows;
 if(!rows){
  note('Loading episode guide …',0);
  try{rows=await load()}catch{}
 }else if(s.id!==59344&&Date.now()-cached.date>86400000)load().catch(()=>{});
 if(token!==generation)return;
 if(!rows?.length){browse();note('No aired episodes available · Green saves this series');return}
 note('');episodes=rows;index=recommendation();
 const remembered=episodes.findIndex(e=>idOf(e)===guideMemory.get(s.id));
 if(remembered>=0&&shelves[row][0]!=='Continue watching')index=remembered;
 mode='guide';if(shelves[row]?.[0]==='New seasons & episodes'&&updates[s.id]?.latest){const fresh=episodes.findIndex(e=>idOf(e)===idOf(updates[s.id].latest));if(fresh>=0)index=fresh}openTitle();
}
let option=0,choices=[];
function actions(n=0,tuning=false){
 mode=tuning?'tuning':'actions';sheet.className='drawer';sheet.hidden=false;sheet.textContent='';
 const ep=episodes[index];
 el(sheet,'b',tuning?'TUNE RECOMMENDATIONS':'MORE OPTIONS');
 el(sheet,'h4',show.movie?show.name:label(ep)+'   ·   '+ep[2]);
 choices=[];
 if(mapped(show))choices.push(['Start over',()=>launch(true)]);
 choices.push([done(ep)?'Mark unwatched':'Mark watched',mark],
  ['Rate    ·    '+voteName(show),()=>ratings(show,true)],['More like this',moreLike]);
 if(!show.movie)choices.push(['Auto-next    ·    '+(auto?'On':'Off'),()=>{auto=!auto;save('auto',auto);actions(option)}]);
 if(mapped(show)&&!['Archive','VidSrc'].includes(provider()))choices.push(
  ['Quality    ·    '+qualityLabel(),()=>{cycleQuality();actions(option)}],
  ['CineSrc    ·    '+(servers().includes(read('server'))?read('server'):'Auto'),()=>{const ids=['',...servers()];save('server',ids[(ids.indexOf(read('server')||'')+1)%ids.length]);actions(option);if(ids.length===1)note('No additional servers available')}]);
 if(mapped(show))choices.push(['Provider    ·    '+providerName(),cycleProvider]);
 if(vault[show.id]?.played&&vault[show.id].next?.action!=='Watch again')choices.push([vault[show.id].dismissed?'Restore to Continue Watching':'Remove from Continue Watching',toggleContinue]);
 if(tuning){
  choices=[['Browse similar titles',moreLike]];
  for(const [label,what] of [['Suggest more like this','more'],['Suggest fewer like this','less'],['Already seen · exclude from picks','seen'],['Hide for 30 days','hide'],['Clear adjustment','clear']]){
   choices.push([label,()=>{tune62(show,what);acknowledge(label)}]);
  }
 }else if(samsung()&&!show.historyOnly)choices[choices.findIndex(x=>x[1]===moreLike)]=['Similar titles & recommendations',()=>actions(0,true)];
 option=Math.min(n,choices.length-1);
 choices.forEach(([txt],i)=>accessible(el(sheet,'div',txt,i===option?'active':''),txt,i===option));
 if(!tuning&&archive[show.movie])el(sheet,'small','Auto + Archive allows fallback on stalls, even without captions.');
}
// Back at the root must never close the app on a repeated key event.
let exitSelected=false;
function exitPrompt(leave=false){
 stopPreview();mode='exit';exitSelected=leave;
 sheet.className='exitPrompt';sheet.hidden=false;sheet.textContent='';
 el(sheet,'h4','Leave Home Cinema?');
 for(const [name,on] of [['Stay',!leave],['Exit',leave]])
  accessible(el(sheet,'div',name,on?'active':''),name,on);
}
function routeKey(k){
 if(mode==='exit'){
  if(k===27||k===10009||k===13&&!exitSelected)browse();
  else if(k===13){try{tizen.application.getCurrentApplication().exit()}catch{browse()}}
  else if(k===38||k===40)exitPrompt(k===40);
  return true;
 }
 const back=k===27||k===10009;
 if(mode==='activity'){if(back){lastBack=performance.now();browse()}else showActivity(k);return true}
 if(mode==='ratings'){ratingKey(k);return true}
 if(mode==='audio'){avKey(k);return true}
 if(mode==='appearance'){appearanceKey(k);return true}
 if(mode==='settings'){settingsKey(k);return true}
 if(mode==='guide')return false;
 if(back){
  if(performance.now()-lastBack<350)return true;
  lastBack=performance.now();note('');
  if(mode==='home'&&genreFilter&&!related){genreFilter=null;browse(true);return true}
  if(mode==='keyboard'){cancelSearch();searchResults=null;browse(true,true);return true}
  if(mode==='home'&&multipleActive()&&heroButton){heroButton=0;focusOnly();return true}
  if(mode==='home'&&related){returnToTitle();return true}
  if(mode==='home'&&searchResults){cursor=39;keyboard();return true}
  if(mode==='tuning'){actions(mapped(show)?3:2);return true}
  if(mode==='actions'){sheet.hidden=true;mode='guide';menu()}
  else if(mode==='nav'){mode='home';focusOnly()}
  else if(mode==='home'&&searchResults===null&&tab===5){switchTab(0);settings(8)}
  else if(mode==='home'&&searchResults===null&&tab!==0){switchTab(0)}
  else if(mode==='home'&&searchResults===null)exitPrompt();
  else {if(mode==='home')searchResults=null;browse()}
  return true;
 }
 if(mode==='loading')return true;
 if(mode==='actions'||mode==='tuning'){
  if(k===38||k===40)actions((option+(k===38?-1:1)+choices.length)%choices.length,mode==='tuning');
  if(k===13){sheet.hidden=true;mode='guide';retries=0;choices[option][1]();if(!frame&&mode==='guide')menu()}
  return true;
 }
 if(mode==='keyboard'){searchKey(k);return true}
 if(related?.franchise&&mode==='home'&&(k===38||k===40)){
  if(related.timeline){
   save('settings.franchiseOrder',read('settings.franchiseOrder')==='story'?'release':'story');
   browse(true);
  }
  return true;
 }
 if(related&&mode==='home'&&k===38&&row===0)return true;
 if(related&&k===405)return true;
 if(k===405||(mode==='nav'&&k===13&&nav===4)){rememberLocation();cursor=0;keyboard();return true}
 if(mode==='nav'){
  if(k===37||k===39)nav=(nav+(k===37?5:1))%6;
  if(k===40)mode='home';
  if(k===13){if(nav===5)settings();else switchTab(nav);return true}
  focusOnly();return true
 }
 const list=shelves[row][1],s=list[col];
 if(k===13){
  const quick=featured()&&heroButton===0;
  if(multipleActive())heroButton=0;
  enter(s,quick);return true
 }
 if(multipleActive()){
  if(k===38&&!heroButton){heroButton=1;focusOnly();return true}
  if(k===40&&heroButton){heroButton=0;focusOnly();return true}
  if(k===37||k===39)heroButton=0;
 }else if(featured()&&(k===37||k===39)){
  heroMemory.set(s.id,k===37?0:1);focusOnly();return true
 }
 if((s.empty||s.chip)&&[404,406].includes(k))return true;
 if(k===406){ratings(s);return true}
 if(k===404){if(s.historyOnly&&!vault[s.id]?.importedList)return note('Match this title first');show=s;remember(true);browse();return true}
 if(k===38&&row===0){mode='nav';nav=tab;focusOnly();return true}
 else if(k===38||k===40){rememberLocation();row=(row+(k===38?-1:1)+shelves.length)%shelves.length;col=rememberedColumn(shelves[row])}
 else if(k===37||k===39)col=(col+(k===37?-1:1)+list.length)%list.length;
 draw();return true;
}
stylePrefs();
if(migrate()){browse(true);initHub();if(vault[59344]?.played&&Object.values(vault).every(x=>!(x.played>vault[59344].played)))shareProgress()}
else note('History storage unavailable · Close and reopen Home Cinema',0);
