'use strict';
// Session-only navigation is independent from confirmed playback.
const shelfMemory=new Map(),tabMemory=new Map(),guideMemory=new Map();
const prefs=[
 ['motion','Interface animations',['On','Off']],
 ['glow','Focus glow',['On','Off']],
 ['contrast','High contrast',['Off','On']],
 ['reduce','Reduced motion',['Off','On']],
 ['progress','Playback progress',['Smart','Always','Minimal']],
 ['hide','Control timeout',[4,6,8]],
 ['jump','Seek interval',[15,10,30]],
 ['count','Next episode countdown',[8,5,10,15,0]],
 ['remaining','Remaining time',['On','Off']],
 ['finish','Estimated finish time',['On','Off']],
 ['introMode','Skip intro prompt',['Always','Once per episode','Auto skip']],
 ['introHide','Hide Skip intro after',['Never','5 seconds','9 seconds']]
];
const options=local('settings.appearance',{});
const pref=k=>options[k]??prefs.find(x=>x[0]===k)[2][0];
const animateUI=()=>pref('motion')==='On'&&pref('reduce')==='Off';
function stylePrefs(){
 const root=document.documentElement;
 if(!root)return;
 root.classList.toggle('still',!animateUI());
 root.classList.toggle('contrast',pref('contrast')==='On');
 root.classList.toggle('noGlow',pref('glow')==='Off');
}
// Move accessibility focus only after the new TV controls have been attached.
let focusQueued=false;
function followTVFocus(){
 if(!window.tizen?.application||focusQueued||typeof requestAnimationFrame!=='function')return;
 focusQueued=true;
 requestAnimationFrame(()=>{
  focusQueued=false;
  if(frame||document.hidden||window.desk62)return;
  const scope=!sheet.hidden?sheet:mode==='guide'?main:panel;
  const target=scope.querySelector('.active,.chosen,.focus,.focused');
  if(!target||target===document.activeElement)return;
  target.tabIndex=-1;
  target.focus({preventScroll:true});
  if(scope===sheet&&sheet.scrollHeight>sheet.clientHeight)
   target.scrollIntoView({block:'nearest'});
 });
}
function accessible(node,label,selected=false){
 if(selected)followTVFocus();
 node.setAttribute('role','button');node.setAttribute('aria-label',label);
 if(selected)node.setAttribute('aria-current','true');
 return node;
}
function appearance(n=0){
 mode='appearance';setting=n;sheet.className='preferences';sheet.hidden=false;sheet.textContent='';
 el(sheet,'b','APPEARANCE & PLAYBACK');
 prefs.forEach(([key,name],i)=>{
  const v=pref(key),value=typeof v==='number'?v?v+' seconds':'Immediate':v;
  const line=el(sheet,'div',name,i===n?'active':'');
  el(line,'strong','‹   '+value+'   ›');accessible(line,name+', '+value,i===n);
 });
 el(sheet,'small','Skip intro auto-hides after the chosen time unless “Never”.   Left or right to adjust   ·   Back to return');
}
function appearanceKey(k){
 if([27,10009].includes(k)){settings(6);return}
 if(k===38||k===40)return appearance((setting+(k===38?-1:1)+prefs.length)%prefs.length);
 if(![13,37,39].includes(k))return;
 const [key,,values]=prefs[setting];
 options[key]=values[(values.indexOf(pref(key))+(k===37?-1:1)+values.length)%values.length];
 save('settings.appearance',JSON.stringify(options));stylePrefs();appearance(setting);
}
function acknowledge(msg){note('✓   '+msg,1600)}
function rememberLocation(){
 const line=shelves[row];if(!line||searchResults)return;
 const key=line[0],id=line[1][col]?.id;
 shelfMemory.set(tab+'|'+key,{id,col});tabMemory.set(tab,key);
}
function rememberedColumn(line){
 const location=shelfMemory.get(tab+'|'+line[0]);
 if(!location)return 0;
 const at=line[1].findIndex(x=>x.id===location.id);
 return at>=0?at:Math.min(line[1].length-1,location.col);
}
function switchTab(n){
 rememberLocation();genreFilter=null;tab=nav=n;searchResults=null;
 browse(true,true);
 if(animateUI()&&panel.animate)panel.animate([{opacity:.55},{opacity:1}],{duration:190,easing:'ease-out'});
}
function press(){
 if(!animateUI())return;
 const target=document.querySelector('.control-item.active, #sheet:not([hidden]) .active, main:not([hidden]) .focus, main:not([hidden]) .focused, #browse:not([hidden]) .chosen, .tabs .active');
 if(target?.animate)target.animate([{filter:'brightness(.82)',transform:'scale(.97)'},{filter:'brightness(1)',transform:'scale(1)'}],{duration:140});
}
function cardProgress(s){
 const x=vault[s.id]?.next,match=x?.where?.match(/S(\d+) E(\d+)/);
 const key=s.movie?'1-1':match?Number(match[1])+'-'+Number(match[2]):x?.key;
 const prefix='maze:'+s.id+':',pos=Number(read(prefix+'position-'+key))||0;
 const length=Number(read(prefix+'duration-'+key))||x?.length||0;
 const completed=x?.action==='Watch again'&&!pos;
 return {key,pos,length,completed,ratio:length&&pos?Math.min(99,100*pos/length):completed?100:0};
}
function toggleContinue(target=show){
 const v=vault[target.id];if(!v)return;
 v.dismissed=!v.dismissed;invalidate();
 if(save('library.v1',JSON.stringify(vault)))acknowledge(v.dismissed?'Removed from Continue Watching':'Restored to Continue Watching');
 else v.dismissed=!v.dismissed;
}
function emptyItem(name,items){
 if(items.length)return items;
 const list=name==='My List';
 return [{id:'empty-'+name,empty:true,name:list?'Your list is empty':'You’re all caught up',summary:list?'Save a title with My List to find it here. On a fresh profile Home shows Top picks.':'New episodes of your tracked shows will appear here.',action:list?'Browse titles':'Explore series'}];
}
function cleanQuery(s){return s.trim().toUpperCase()}
let hits=[],liveTimer,liveId=0,pick=-1,livePending=false;
const recentQueries=()=>local('recentSearches',[]);
function cancelSearch(){clearTimeout(liveTimer);liveId++;livePending=false}
function findLocal(q){
 const match=s=>!s.historyOnly&&s.name.toUpperCase().includes(q);
 const tv=tab===1?[]:[...catalogue,...historyShows.map(x=>x.show)].filter(match);
 return unique([...tv,...films.filter(match),...extra.map(x=>x.show).filter(match),...Object.values(vault).map(x=>x.show).filter(match),...Object.values(feedback).map(x=>x.show).filter(match)])
  .filter(s=>tab!==1||s.movie).sort((a,b)=>Number(b.name.toUpperCase().startsWith(q))-Number(a.name.toUpperCase().startsWith(q)));
}
function chooseRecent(s){
 if(s.clear){save('recentSearches','[]');acknowledge('Recent searches cleared');lookup();return}
 query=s.name;const match=findLocal(s.name)[0];lookup();
 if(match)openResults(match);else lookup();
}
function paintSearch(){
 sheet.className='searchPanel';sheet.hidden=false;sheet.textContent='';
 const left=el(sheet,'section',''),right=el(sheet,'section','','matches');
 el(left,'b',tab===1?'SEARCH FILMS':'SEARCH MOVIES & SERIES');
 el(left,'h4',query.slice(-32)+'▏');
 const keys=el(left,'div','','keyboard');
 letters.forEach((name,i)=>{
  const selected=pick<0&&cursor===i;
  accessible(el(keys,'span',name,selected?'active':''),name,selected);
 });
 const q=cleanQuery(query);
 el(right,'b',q?hits.length+' MATCHES'+(livePending?'  ·  SEARCHING':''):'RECENT SEARCHES');
 if(!q&&hits.length){
  const chips=el(right,'div','','recentChips');
  hits.forEach((s,i)=>{
   const line=el(chips,'div','','recentChip'+(s.clear?' clearChip':'')+(i===pick?' active':''));
   line.textContent=s.clear?'Clear history':s.name;
   accessible(line,s.clear?'Clear recent searches':s.name,i===pick);
   line.onclick=()=>chooseRecent(s);
   line.onkeydown=e=>{if(e.keyCode===13){e.preventDefault();chooseRecent(s)}};
  });
  return;
 }
 if(!hits.length){
   const empty=el(right,'div','','noHits');
   el(empty,'strong',q?livePending?'Looking for titles…':'No matching titles':'Find a title');
   if(q&&!livePending)el(empty,'small','Try a shorter title, or press OK / Clear to start a new search.');
   else el(empty,'small','Start typing to see matches here.');
   if(q&&!livePending){
    const clear=el(empty,'button','','emptyClear');
    clear.textContent='Clear';
    accessible(clear,'Clear search',false);
    clear.onclick=()=>{query='';lookup();};
    clear.onkeydown=e=>{if(e.keyCode===13){e.preventDefault();query='';lookup();}};
   }
   return;
  }
 const start=Math.max(0,pick-4);
 hits.slice(start,start+5).forEach((s,i)=>{
  const selected=i+start===pick,line=el(right,'div','',selected?'active':'');
  if(q){
   const img=el(line,'img','');img.alt='';img.src=poster(s)||'icon.png';img.onerror=()=>img.hidden=true;
   const body=el(line,'div','');el(body,'strong',s.name);el(body,'small',[s.movie?'Film':'Series',s.premiered?.slice(0,4)].filter(Boolean).join('   ·   '));
  }else el(line,'strong',s.name);
  accessible(line,s.name,selected);
 });
}
function lookup(immediate=false){
 cancelSearch();pick=-1;const token=liveId,q=cleanQuery(query);
 hits=q?findLocal(q):recentQueries().map(name=>({name}));
 if(!q&&hits.length)hits.push({name:'Clear recent searches',clear:true});
 livePending=q.length>=2&&tab!==1;
 paintSearch();
 if(livePending)liveTimer=setTimeout(async()=>{
  let online=[];
  try{online=(await request('search/shows?q='+encodeURIComponent(q))).map(r=>compact(r.show))}catch{}
  if(mode!=='keyboard'||token!==liveId)return;
  const selected=hits[pick]?.id;
  hits=unique([...online,...hits]);pick=selected==null?-1:hits.findIndex(s=>s.id===selected);
  livePending=false;paintSearch();
  if(immediate)openResults();
 },immediate?0:520);
 else if(immediate)openResults();
}
function openResults(target){
 if(!hits.length||!cleanQuery(query))return;
 cancelSearch();
 save('recentSearches',JSON.stringify([cleanQuery(query),...recentQueries().filter(x=>x!==cleanQuery(query))].slice(0,5)));
 searchResults=hits;browse(true);
 if(target){row=shelves.findIndex(x=>x[1].some(s=>s.id===target.id));col=shelves[row][1].findIndex(s=>s.id===target.id);draw();enter(target)}
}
function searchKey(k){
  if(!hits.length&&query.trim()&&!livePending&&k===13&&cursor===39){query='';lookup();return}
  if(pick>=0){
  if(k===37)pick=-1;
  else if(k===38||k===40)pick=Math.max(0,Math.min(hits.length-1,pick+(k===38?-1:1)));
  else if(k===13){
   if(cleanQuery(query))return openResults(hits[pick]);
   if(hits[pick].clear){save('recentSearches','[]');acknowledge('Recent searches cleared')}
   else chooseRecent(hits[pick]);
   return;
  }
  paintSearch();return;
 }
 if(k===39&&cursor%8===7&&hits.length){pick=0;paintSearch();return}
 if(k===13){
  if(cursor===39){if(!cleanQuery(query))return;if(livePending)lookup(true);else openResults();return}
  if(cursor===38)query='';else if(cursor===37)query=query.slice(0,-1);else if(query.length<55)query+=cursor===36?' ':letters[cursor];
  lookup();return;
 }
 cursor=(cursor+({37:-1,38:-8,39:1,40:8}[k]||0)+40)%40;paintSearch();
}
