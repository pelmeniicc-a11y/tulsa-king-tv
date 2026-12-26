'use strict';
let blocked=false,confirmed=false,monitor,started,lastMove,resumeAt,retries=0;
const json=(k,f)=>{try{return JSON.parse(read(k))??f}catch{return f}};
const servers=()=>json('servers',[]);
const photo=url=>/^https:\/\/static\.tvmaze\.com\/uploads\//.test(url)?url:'icon.png';
const mapped=s=>s.movie|| (Number.isSafeInteger(mappings[s.externals?.imdb])?mappings[s.externals.imdb]:0);
const vault=json('library.v1',{});
const imported=json('netflix.v1',{});
const historyShows=Object.values(imported).sort((a,b)=>a.order-b.order);
const saved=id=>vault[id]?.saved;
const compact=s=>s.movie?s:Object.fromEntries(['name','id','image','externals','genres','language','premiered','rating','averageRuntime','summary'].map(k=>[k,s[k]]));
function remember(toggle=false){
 const id=show.id,old=vault[id]||{};
 vault[id]={...old,show:compact(show),...(toggle?{saved:!old.saved}:{played:Date.now(),next:suggestion()})};
 if(!save('library.v1',JSON.stringify(vault)))return false;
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
function checkProgress(){
 if(!frame||document.hidden||!navigator.onLine||blocked)return;
 if(!confirmed&&Date.now()-started>35000){
  clearInterval(monitor);note('Playback has not started · Back for episode options',0);
 }else if(confirmed&&playing&&Date.now()-lastMove>25000){
  clearInterval(monitor);
  if(!read('server')&&provider().startsWith('Auto')&&!native()&&!retries++){
   const alt=!!archive[show.movie]&&provider()==='Auto + Archive';
   closePlayer();launch(false,alt);note(alt?'Playback stalled · Trying Archive':'Playback stalled · Retrying once')
  }
  else note('Playback stalled · Back for episode options',0);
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
async function request(path){
 if(Date.now()<waitUntil)throw Error('Rate limited');
 const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),12000);
 try{
  const r=await fetch('https://api.tvmaze.com/'+path,{signal:ctl.signal,credentials:'omit'});
  if(r.status===429)waitUntil=Date.now()+30000;
  if(!r.ok)throw Error('TVmaze unavailable');
  return await r.json();
 }finally{clearTimeout(timer)}
}
let mode='home',row=0,col=0,shelves=[],query='',cursor=0,generation=0,searchResults=null;
const panel=$('browse'),sheet=$('sheet');
const byTitle=(a,b)=>a.name.localeCompare(b.name);
const unique=items=>Array.from(new Map(items.map(s=>[s.id,s])).values());
function shelvesForHome(){
 const all=Object.values(vault).sort((a,b)=>(b.played||0)-(a.played||0));
 const recent=all.filter(x=>x.played),list=all.filter(x=>x.saved);
 const pool=unique([...starter,...all.map(x=>x.show),...historyShows.map(x=>x.show)]);
 const series=pool.filter(x=>!x.movie);
 const fresh=series.filter(unseen);
 const picks=recommend(series,all);
 const cinema=movieRows(all);
 if(tab===1)return cinema;
 if(tab===2)return [['New seasons & episodes',fresh],['For you',picks],['Featured',starter.slice(0,42)],...genreRows(series)].filter(x=>x[1].length);
 if(tab===3)return [['My List',list.map(x=>x.show)],['On this TV',recent.map(x=>x.show)],['Netflix series',historyShows.map(x=>x.show)],['Netflix films & other entries',extra.map(x=>x.show)],['Liked',Object.values(feedback).filter(x=>x.vote>0).map(x=>x.show)],['Browse',starter]].filter(x=>x[1].length);
 const rows=[
 ['Continue watching',recent.filter(x=>x.next?.action!=='Watch again').map(x=>x.show)],
 ['For you',picks],cinema[0],['New seasons & episodes',fresh],['My List',list.map(x=>x.show)],
 ['Netflix series',historyShows.map(x=>x.show)],['Netflix films & other entries',extra.map(x=>x.show)],
 ['Featured series',starter.slice(0,42)],['Recently watched',recent.map(x=>x.show)],
 ['Top rated',pool.slice().sort((a,b)=>(b.rating?.average||0)-(a.rating?.average||0)).slice(0,35)]];
 for(const g of ['Crime','Thriller','Drama','Comedy','Science-Fiction','Adventure','Mystery','Fantasy','Horror','Action','Romance'])
  rows.push([g,pool.filter(s=>s.genres?.includes(g)).sort(byTitle)]);
 rows.push(['All titles A–Z',pool.sort(byTitle)]);
 return rows.filter(x=>x[1].length);
}
function el(p,tag,txt,cls=''){
 const e=document.createElement(tag);e.className=cls;e.textContent=txt;p.appendChild(e);return e;
}
function browse(reset=false){
 if(!reset&&mode==='guide'&&searchResults===null){const prior=shelves[row]?.[0],fresh=shelvesForHome(),nr=fresh.findIndex(x=>x[0]===prior);if(nr>=0){row=nr;const at=fresh[row][1].findIndex(x=>x.id===show.id);if(at>=0)col=at}}
 mode='home';generation++;sheet.hidden=true;main.hidden=true;panel.hidden=false;
 shelves=searchResults===null?shelvesForHome():[['Results for “'+query+'”',searchResults]];
 row=reset?0:Math.min(row,shelves.length-1);col=reset?0:Math.min(col,shelves[row][1].length-1);
 draw();
}
const letters=Array.from('ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789').concat(['Space','Delete','Clear','Find']);
function keyboard(){
 sheet.className='';
 stopPreview();
 mode='keyboard';sheet.hidden=false;sheet.textContent='';el(sheet,'b','SEARCH MOVIES & SERIES');el(sheet,'h4',query+'▏');
 const grid=el(sheet,'div','','keyboard');
 letters.forEach((v,i)=>el(grid,'span',v,i===cursor?'active':''));
 el(sheet,'small','Select Find to search TVmaze   ·   Back to browse');
}
async function search(){
 if(!query.trim())return;
 const token=++generation;
 mode='loading';sheet.hidden=true;note('Searching TVmaze …',0);
 let list=[],offline=false;
 try{if(tab!==1)list=(await request('search/shows?q='+encodeURIComponent(query.trim()))).map(x=>compact(x.show))}catch{offline=true}
 if(token!==generation)return;
 const hits=films.filter(s=>s.name.toUpperCase().includes(query.trim())).slice(0,100);
 list=unique([...list,...hits,...starter,...historyShows.map(x=>x.show),...extra.map(x=>x.show),...Object.values(vault).map(x=>x.show)].filter(s=>(tab!==1||s.movie)&&(list.includes(s)||s.name.toUpperCase().includes(query.trim()))));
 if(!list.length){keyboard();note(offline?'Offline · No local matches':'No matches · Try a shorter title');return}
 searchResults=list;browse(true);note(offline?'Showing local results':'');
}
async function enter(s){
 stopPreview();
 const token=++generation;
 level=button=0;mode='loading';show=s;retries=0;
 if(s.historyOnly){browse();query=s.name.toUpperCase().split(':')[0].slice(0,50);cursor=39;keyboard();note('History only · Find a matching title');return}
 if(s.movie){episodes=[[1,1,s.name,s.averageRuntime||90]];index=0;mode='guide';menu();return}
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
 note('');episodes=rows;index=recommendation();mode='guide';if(shelves[row]?.[0]==='New seasons & episodes'){const fresh=episodes.findIndex(e=>idOf(e)===idOf(updates[s.id].latest));if(fresh>=0)index=fresh}menu();
}
let option=0,choices=[];
function actions(n=0){
 mode='actions';sheet.className='drawer';sheet.hidden=false;sheet.textContent='';
 const ep=episodes[index];
 el(sheet,'b','MORE OPTIONS');
 el(sheet,'h4',show.movie?show.name:label(ep)+'   ·   '+ep[2]);
 choices=[];
 if(mapped(show))choices.push(['Start over',()=>launch(true)]);
 choices.push([done(ep)?'Mark unwatched':'Mark watched',mark],
  ['Rate    ·    '+voteName(show),()=>{rate(show);actions(option)}]);
 if(!show.movie)choices.push(['Auto-next    ·    '+(auto?'On':'Off'),()=>{auto=!auto;save('auto',auto);actions(option)}]);
 if(mapped(show)&&provider()!=='Archive')choices.push(
  ['Quality    ·    '+qualities[quality]+(quality?'p':''),()=>{quality=(quality+1)%qualities.length;save('quality',quality);actions(option)}],
  ['CineSrc    ·    '+(read('server')||'Auto'),()=>{const ids=['',...servers()];save('server',ids[(ids.indexOf(read('server')||'')+1)%ids.length]);actions(option);if(ids.length===1)note('No additional servers available')}]);
 if(archive[show.movie])choices.push(['Provider    ·    '+providerName(),cycleProvider]);
 option=Math.min(n,choices.length-1);
 choices.forEach(([txt],i)=>el(sheet,'div',txt,i===option?'active':''));
 if(archive[show.movie])el(sheet,'small','Auto + Archive allows fallback on stalls, even without captions.');
}
function routeKey(k){
 const back=k===27||k===10009;
 if(mode==='settings'){settingsKey(k);return true}
 if(mode==='guide')return false;
 if(back){
  if(performance.now()-lastBack<350)return true;
  lastBack=performance.now();note('');
  if(mode==='actions'){sheet.hidden=true;mode='guide';menu()}
  else if(mode==='home'&&searchResults===null&&tab!==0){tab=nav=0;browse(true)}
  else if(mode==='home'&&searchResults===null){try{tizen.application.getCurrentApplication().exit()}catch{}}
  else {if(mode==='home')searchResults=null;browse()}
  return true;
 }
 if(mode==='loading')return true;
 if(mode==='actions'){
  if(k===38||k===40)actions((option+(k===38?-1:1)+choices.length)%choices.length);
  if(k===13){sheet.hidden=true;mode='guide';retries=0;choices[option][1]();if(!frame&&mode==='guide')menu()}
  return true;
 }
 if(mode==='keyboard'){
  if(k===13){
   if(cursor===39){search();return true}
   if(cursor===38)query='';else if(cursor===37)query=query.slice(0,-1);else if(query.length<55)query+=cursor===36?' ':letters[cursor];
  }else cursor=(cursor+({37:-1,38:-8,39:1,40:8}[k]||0)+40)%40;
  keyboard();return true;
 }
 if(k===405||(mode==='nav'&&k===13&&nav===4)){query='';cursor=0;keyboard();return true}
 if(mode==='nav'){
  if(k===37||k===39)nav=(nav+(k===37?5:1))%6;
  if(k===40)mode='home';
  if(k===13){if(nav===5)settings();else{tab=nav;searchResults=null;browse(true)}return true}
  draw();return true
 }
 const list=shelves[row][1],s=list[col];
 if(k===13){enter(s);return true}
 if(k===406){rate(s);draw();return true}
 if(k===404){if(s.historyOnly)return note('Match this title first');show=s;if(remember(true))note(saved(s.id)?'Saved to My List':'Removed from My List');browse();return true}
 if(k===38&&row===0){mode='nav';nav=tab}
 else if(k===38||k===40){row=(row+(k===38?-1:1)+shelves.length)%shelves.length;col=0}
 else if(k===37||k===39)col=(col+(k===37?-1:1)+list.length)%list.length;
 draw();return true;
}
if(migrate()){browse(true);initHub();if(vault[59344]?.played&&Object.values(vault).every(x=>!(x.played>vault[59344].played)))shareProgress()}
else note('History storage unavailable · Close and reopen Series',0);
