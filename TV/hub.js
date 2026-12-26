'use strict';
let tab=0,nav=0,muted=false;
const archive={961:'TheGeneral1926/The_General_1926_720p.mp4',3085:'HisGirlFriday/MoviePowderPresentsHisGirlFriday.mp4',10331:'Night.Of.The.Living.Dead_1080p/NightOfTheLivingDead_1080p.mp4'};
const local=(k,f)=>{try{return JSON.parse(read(k))??f}catch{return f}};
const extra=local('netflix.extra',[]),feedback=local('feedback.v1',{}),updates=local('updates.v1',{});
const filmHistory=new Map(extra.map(x=>[x.show.id,x]));
const filmIndex=new Map(films.map(s=>[s.id,s]));
function voteName(s){return ({1:'Liked','-1':'Disliked'})[feedback[s.id]?.vote]||'Not rated'}
function rate(s){
 if(s.historyOnly)return note('Match this title first');
 const prior=feedback[s.id]?.vote;
 if(prior===-1)delete feedback[s.id];
 else feedback[s.id]={show:compact(s),vote:prior===1?-1:1};
 if(save('feedback.v1',JSON.stringify(feedback)))acknowledge(voteName(s)+'   ·   '+s.name);
}
function genreRows(pool){return ['Comedy','Crime','Drama','Action','Thriller','Sci-Fi','Adventure','Animation','Horror','Romance','Fantasy','Mystery','Documentary'].map(g=>[g,pool.filter(s=>s.genres?.includes(g))])}
const themes=['detective','politic','medical','family','space','alien','gang','prison','survival','lawyer','robot','murder','spy','apocalyp','superhero','heist','police','school','mafia','sati','dystop','psycholog','hospital','supernatural'];
function tags(s){
 const info=updates[s.id]||{},text=(s.summary||'').toLowerCase();
 return [...(s.genres||[]).map(g=>'g'+g),...(s.cast||info.cast||[]).map(n=>'a'+n),...(s.creator?[s.creator]:info.creators||[]).map(n=>'c'+n),...themes.filter(t=>text.includes(t)).map(t=>'t'+t)];
}
function recommend(pool,all){
 const w=new Map(),seen=new Set(),add=(s,n)=>{
  seen.add(s.id);
  for(const key of tags(s))w.set(key,(w.get(key)||0)+n);
 };
 for(const x of historyShows)add(x.show,Math.log2(1+x.count));
 for(const x of extra)if(x.show.movie)add(x.show,1);
 for(const x of all)if(x.played||x.saved)add(x.show,x.played?5:3);
 for(const x of Object.values(feedback))add(x.show,x.vote*16);
 const scores=[];
 for(const s of pool){
  if(!mapped(s)||seen.has(s.id))continue;
  const keys=tags(s);
  let score=(s.rating?.average||6)-6;
  for(const k of keys){
   const n=w.get(k)||0;
   score+=Math.sign(n)*Math.log1p(Math.abs(n))*({a:.44,c:.8,t:.27,g:.35}[k[0]]);
  }
  scores.push({s,score});
 }
 const picks=[];
 const top=scores.sort((a,b)=>b.score-a.score).slice(0,120);
 while(top.length&&picks.length<30){
  const best=top.shift().s;picks.push(best);
  for(const x of top)x.score-=.45*x.s.genres.filter(g=>best.genres.includes(g)).length;
  top.sort((a,b)=>b.score-a.score);
 }
 return picks;
}
let cinemaCache,cinemaKey;
function movieRows(all){
 const key=JSON.stringify([Object.entries(feedback).map(([id,f])=>[id,f.vote]),all.map(x=>[x.show.id,x.saved,x.played])]);
 if(key!==cinemaKey){
  const pool=unique([...films,...extra.filter(x=>x.show.movie).map(x=>x.show)]);
  cinemaCache=[['Movie picks',recommend(pool,all)],['Archive classics',films.filter(s=>archive[s.movie])],['Classic trailers',pool.filter(s=>trailers[s.movie])],['Recently released',pool.filter(s=>s.premiered>='2024')],...genreRows(pool),['All films',pool.slice().sort(byTitle)]].filter(x=>x[1].length);
  cinemaKey=key;
 }
 return cinemaCache;
}
function unseen(s){
 const recent=updates[s.id]?.latest;
 if(!recent||s.movie)return false;
 const [season,num,,, , ,date]=recent,id=season+'-'+num;
 if(imported[s.id]?.views?.[id]||read('maze:'+s.id+':watched-'+id)==='1')return false;
 const prior=imported[s.id]?.date;
 return date>(prior?Date.parse(prior):Date.now()-90*86400000);
}
let checking=false;
async function refresh(force=false){
 if(checking)return;
 checking=true;
 const targets=unique([...Object.values(vault).filter(x=>x.saved||x.played).map(x=>x.show),...historyShows.map(x=>x.show)]).filter(x=>Number.isSafeInteger(x.id));
 let changed=0;
 for(const s of targets){
  if(document.hidden||frame||!navigator.onLine)break;
  if(!force&&Date.now()-(updates[s.id]?.at||0)<86400000)continue;
  try{
   const obj=await request('shows/'+s.id+'?embed[]=episodes&embed[]=cast&embed[]=crew');
   if(obj.id!==s.id)continue;
   const data=obj._embedded;
   const rows=data.episodes.filter(e=>e.number>0&&e.season>0&&Date.parse(e.airstamp||e.airdate)<=Date.now()).map(e=>[e.season,e.number,e.name||'Episode '+e.number,e.runtime||s.averageRuntime||45,e.image?.original||'',e.image?.medium||'',Date.parse(e.airstamp||e.airdate)]);
   if(!rows.length)continue;
   if(s.id===59344){
    const added=rows.filter(e=>e[0]>4);
    if(added.length)cache(s.id,tulsaEpisodes.concat(added));
   }else if(rows.length<300)cache(s.id,rows);
   updates[s.id]={at:Date.now(),latest:rows[rows.length-1],cast:(data.cast||[]).slice(0,6).map(x=>x.person.name),creators:(data.crew||[]).filter(x=>x.type==='Creator').map(x=>x.person.name)};
   save('updates.v1',JSON.stringify(updates));changed++;
  }catch{if(Date.now()<waitUntil)break}
  await new Promise(resolve=>setTimeout(resolve,900));
 }
 checking=false;cinemaKey=null;
 if(mode==='home'&&!frame&&searchResults===null&&row===0)browse();
 if(force)note('Checked '+changed+' of '+targets.length+' shows');
}
const navItems=['Home','Movies','Series','Library','Search','Settings'];
function poster(s){if(s.movie&&landscapes[s.movie]?.[1])return artURL(landscapes[s.movie][1],"w342");return s.movie?(/^https:\/\/upload\.wikimedia\.org\//.test(s.poster)?s.poster:''):covers.has(s.id)?'covers/'+s.id+'.jpg':s.image?.medium?photo(s.image.medium):''}
function describe(s){
 const v=vault[s.id],imp=imported[s.id],f=filmHistory.get(s.id);
 if(v?.next)return v.next.action+'   '+v.next.where;
 if(f)return 'Netflix   ·   '+f.date;
 if(imp)return imp.count+' Netflix entries   ·   '+imp.date;
 return [s.premiered?.slice(0,4),s.genres?.[0],s.rating?.average?'★ '+s.rating.average:''].filter(Boolean).join('   ·   ');
}
let previousStrip;
function draw(){
 stopPreview();
 panel.textContent='';
 const [name,items]=shelves[row],s=items[col],v=vault[s.id];
 const mast=el(panel,'header','');el(mast,'b','S E R I E S');
 const tabs=el(mast,'div','','tabs');
 navItems.forEach((t,i)=>accessible(el(tabs,'span',t,mode==='nav'&&nav===i?'active':i===tab?'current':''),t,mode==='nav'&&nav===i));
 const hero=el(panel,'div','','intro');
 if(s.empty){
  hero.className='intro emptyHero';el(hero,'h3',s.name);el(hero,'p',s.summary);el(hero,'strong',s.action);
 }else{
 heroArt(el(hero,'div','','artWindow'),s,v);
 el(hero,'b',[s.movie?'FILM':s.historyOnly?'HISTORY':'SERIES',s.premiered?.slice(0,4),...(s.genres||[]).slice(0,3),s.rating?.average?'★ '+s.rating.average:''].filter(Boolean).join('   /   '));
 el(hero,'h3',s.name);el(hero,'p',(s.summary||'').replace(/<[^>]*>/g,'').replace(/&amp;/g,'&')||s.cast?.join('  ·  ')||'');
 el(hero,'strong',[describe(s),v?.saved?'✓ My List':'',feedback[s.id]?voteName(s):'',s.historyOnly?'Find a match':!mapped(s)?'Guide only':''].filter(Boolean).join('     /     '));
 }
 const first=Math.min(row,Math.max(0,shelves.length-2));
 for(let ri=first;ri<Math.min(first+2,shelves.length);ri++){
  const [label,arr]=shelves[ri],at=ri===row?col:rememberedColumn(shelves[ri]);
  const band=el(panel,'div','','band');
  const head=el(band,'h4',label);if(arr.length>5)el(head,'small',(at+1)+' / '+arr.length);
  const line=el(band,'div','','strip');
  const wide=label==='Continue watching',capacity=wide?4:5;
  if(wide)line.className='strip wide';
  const start=Math.max(0,Math.min(at-Math.floor(capacity/2),arr.length-capacity));
  if(ri===row){
   const old=previousStrip;
   if(animateUI()&&line.animate&&old?.label===label&&Math.abs(start-old.start)===1)
    line.animate([{transform:'translateX('+((start-old.start)*48)+'px)'},{transform:'translateX(0)'}],{duration:160,easing:'ease-out'});
   previousStrip={label,start};
  }
  arr.slice(start,start+capacity).forEach((x,i)=>{
   const card=el(line,'div','',mode==='home'&&ri===row&&i+start===at?'chosen':'');
   if(x.empty){el(card,'strong',x.action,'emptyAction');accessible(card,x.action);return}
   if(wide){drawResume(card,x);return}
   const status=cardProgress(x);
   accessible(card,x.name+', '+describe(x),card.className==='chosen');
   if(status.ratio)el(el(card,'div','','cardMeter'),'span','').style.width=status.ratio+'%';
   const pic=el(card,'img','');const url=poster(x);if(url)pic.src=url;else pic.hidden=true;
   pic.onerror=()=>pic.hidden=true;
   const details=el(card,'div','');
   el(details,'strong',x.name);
   const latest=updates[x.id]?.latest;
   el(details,'small',label==='New seasons & episodes'&&latest?'Latest   S'+latest[0]+' E'+latest[1]:describe(x));
   if(vault[x.id]?.next?.count)el(details,'i',vault[x.id].next.count+' / '+vault[x.id].next.total+' watched');
  });
 }
}
function provider(){return read('settings.provider.'+show.id)||'Auto'}
function providerName(){return archive[show.movie]?provider():'CineSrc'}
function cycleProvider(){
 if(!archive[show.movie])note('Only CineSrc available for this title');
 else {const ids=['Auto','CineSrc','Archive','Auto + Archive'];save('settings.provider.'+show.id,ids[(ids.indexOf(provider())+1)%ids.length])}
 actions(option);
}
const native=()=>frame?.tagName==='VIDEO';
function mediaCommand(cmd,args){
 if(cmd==='play')frame.play().catch(()=>note('Press OK to play'));
 if(cmd==='pause')frame.pause();
 if(cmd==='seek')frame.currentTime=args[0];
 if(cmd==='setMuted')frame.muted=args[0];
}
function trackControl(n){
 if(n===4){muted=!muted;command('setMuted',muted);note(muted?'Player muted':'Player unmuted');return}
 if(!native())return note(n===5?'CineSrc manages captions inside its player':'CineSrc manages audio tracks inside its player');
 if(n===5){
  const tracks=Array.from(frame.textTracks||[]);
  if(!tracks.length)return note('No subtitle track for this film');
  const next=(tracks.findIndex(x=>x.mode==='showing')+1)%(tracks.length+1);
  tracks.forEach((x,i)=>x.mode=i===next?'showing':'disabled');
  save('settings.caption',tracks[next]?.language||'off');note(tracks[next]?.label||'Captions off');
 }else{
  const tracks=Array.from(frame.audioTracks||[]);
  if(tracks.length<2)return note('Original audio only');
  const next=(tracks.findIndex(x=>x.enabled)+1)%tracks.length;
  tracks.forEach((x,i)=>x.enabled=i===next);
  save('settings.audio',tracks[next].language||'');note(tracks[next].label||tracks[next].language||'Track '+(next+1));
 }
}
function direct(pos){
 panel.hidden=main.hidden=true;
 const video=document.createElement('video');frame=video;
 video.autoplay=true;video.muted=muted;video.tabIndex=-1;
 if(show.movie===10331){
  const track=el(video,'track','');track.kind='captions';track.label='English · automatic';track.srclang='en';track.src='night.vtt';track.default=read('settings.caption')!=='off';
 }
 const on=(k,fn)=>video.addEventListener(k,()=>{if(frame===video)fn()});
 on('loadedmetadata',()=>{
  duration=video.duration;ready=true;
  const prior=Number(read('duration-1-1'));
  if(pos&&prior&&Math.abs(duration-prior)>Math.min(90,prior*.05)){blocked=true;video.pause();note('Different cut · Back then Start over',0);return}
  if(pos)video.currentTime=pos;
  const audio=Array.from(video.audioTracks||[]).find(x=>x.language===read('settings.audio'));
  if(audio)audio.enabled=true;
 });
 on('playing',()=>{playing=true;lastMove=Date.now();note('');playerState(false)});
 on('pause',()=>{playing=false;if(confirmed&&!blocked)playerState(true);persist()});
 on('timeupdate',()=>{
  if(blocked||video.seeking||video.currentTime<pos-5&&!confirmed)return;
  if(video.currentTime>time&&video.currentTime>1&&!video.paused){
   lastMove=Date.now();
   if(!confirmed){confirmed=true;save('last','1-1')}
  }
  time=video.currentTime;refreshHUD();
  if(Date.now()-lastWrite>4000){persist();lastWrite=Date.now()}
 });
 on('ended',()=>{if(confirmed){save('watched-1-1',1);save(key(),0);time=0;remember()}closePlayer()});
 on('error',()=>{clearInterval(monitor);note('Archive unavailable · Back for provider options',0)});
 video.src='https://archive.org/download/'+archive[show.movie];document.body.insertBefore(video,$('notice'));
 remote.hidden=false;focusRemote();focusTimer=setInterval(focusRemote,400);
 monitor=setInterval(checkProgress,1000);note('Opening Internet Archive …',0);
}
const durable=k=>/^(library\.v1$|migration\.v1$|quality$|auto$|netflix\.(extra|v1)$|feedback\.v1$|settings\.|maze:[m]?\d+:(last$|(?:duration|position|watched)-\d+-\d+$))/.test(k);
function snapshot(){
 return Object.fromEntries(Object.keys(localStorage).filter(durable).map(k=>[k,read(k)]));
}
function restoreData(data){
 if(!data||!data['library.v1']||!data['migration.v1']||Object.keys(data).some(k=>!durable(k)||typeof data[k]!=='string'))throw Error('Invalid snapshot');
 for(const k of ['library.v1','feedback.v1','netflix.extra','netflix.v1'])if(data[k])JSON.parse(data[k]);
 const old=snapshot();
 function replace(d){
  for(const k of Object.keys(localStorage).filter(durable))if(!(k in d))localStorage.removeItem(k);
  for(const [k,v] of Object.entries(d))localStorage.setItem(k,v);
 }
 try{replace(data)}catch(e){replace(old);throw e}
}
function transact(key,value){
 return new Promise((resolve,reject)=>{
  const db=indexedDB.open('series-private',1);
  db.onupgradeneeded=()=>db.result.createObjectStore('history');
  db.onerror=()=>reject(db.error);
  db.onsuccess=()=>{
   const tx=db.result.transaction('history',value?'readwrite':'readonly'),store=tx.objectStore('history');
   const req=value?store.put(value,key):store.get(key);
   tx.oncomplete=()=>{db.result.close();resolve(req.result)};
   tx.onabort=()=>reject(tx.error);
  };
 });
}
async function backup(key){
 const data=snapshot();if(!data['library.v1'])throw Error('No history');
 const item={date:Date.now(),data};await transact(key,item);
 const check=await transact(key);
 if(JSON.stringify(item)!==JSON.stringify(check))throw Error('Verification failed');
 return item;
}
let setting=0,confirmRestore='',busy=false;
function settings(n=0){
 sheet.className='';
 stopPreview();
 mode='settings';setting=n;sheet.hidden=false;sheet.textContent='';el(sheet,'b','LIBRARY   /   SETTINGS');
 const items=['Refresh seasons & episodes','Save private backup','Restore manual backup','Restore daily backup','Undo last restore','Automatic previews    ·    '+(previewsOn()?'On':'Off'),'Appearance & Playback','Clear recent searches','Back'];
 items.forEach((t,i)=>accessible(el(sheet,'div',i===n&&confirmRestore?'Press OK again to replace current progress':t,i===n?'active':''),t,i===n));
 el(sheet,'small','TVmaze · Wikipedia · TMDB   /   Backups stay on this TV. Uninstalling or clearing app storage can remove them. A restore replaces current viewing data.');
}
async function settingsKey(k){
 if(busy)return;
 if(k===27||k===10009){confirmRestore='';browse();return}
 if(k===38||k===40){confirmRestore='';settings((setting+(k===38?8:1))%9);return}
 if(k!==13)return;
 if(setting===8)return browse();
 if(setting===6)return appearance();
 if(setting===7){query='';save('recentSearches','[]');acknowledge('Recent searches cleared');return}
 if(setting===5){save('settings.preview',previewsOn()?'off':'on');settings(5);return}
 if(setting===0){browse();note('Checking tracked series …');refresh(true);return}
 busy=true;
 try{
  if(setting===1){await backup('manual');note('Private backup saved and verified')}
  else{
   const key=setting===2?'manual':setting===3?'daily':'beforeRestore',entry=await transact(key);
   if(!entry)return note('No backup available');
   if(confirmRestore!==key){confirmRestore=key;settings(setting);note('Snapshot   '+new Date(entry.date).toLocaleString());return}
   await backup('beforeRestore');restoreData(entry.data);location.reload();
  }
 }catch{note('Storage operation failed · Check free space')}
 finally{busy=false}
}
function initHub(){
 if(typeof indexedDB==='undefined')return;
 transact('daily').then(x=>{if(!x||Date.now()-x.date>86400000)return backup('daily')}).catch(()=>note('Daily backup unavailable'));
 setTimeout(()=>refresh(),3500);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!checking)setTimeout(()=>refresh(),3500)});
}
