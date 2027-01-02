'use strict';
let tab=0,nav=0,muted=false;
const archive={961:'TheGeneral1926/The_General_1926_720p.mp4',3085:'HisGirlFriday/MoviePowderPresentsHisGirlFriday.mp4',10331:'Night.Of.The.Living.Dead_1080p/NightOfTheLivingDead_1080p.mp4'};
const local=(k,f)=>{try{return JSON.parse(read(k))??f}catch{return f}};
const extra=local('netflix.extra',[]),feedback=local('feedback.v1',{}),updates=local('updates.v1',{});
const filmHistory=new Map(extra.map(x=>[x.show.id,x]));
const filmIndex=new Map(films.map(s=>[s.id,s]));
let apiOffline=false;
function setApiOffline(value){
 if(apiOffline===value)return;
 apiOffline=value;window.updateOfflineBanner?.();
}
function genreRows(pool){return ['Comedy','Crime','Drama','Action','Thriller','Sci-Fi','Adventure','Animation','Horror','Romance','Fantasy','Mystery','Documentary'].map(g=>[g,pool.filter(s=>s.genres?.includes(g))])}
const genreNames=['Drama','Comedy','Action','Horror','Thriller','Sci-Fi','Romance','Documentary','Animation','Crime','Mystery','Fantasy'];
const genreChip=g=>({id:'genre-'+g,name:g,genre:g,chip:true});
function genreChips(){return genreNames.map(genreChip)}
function timeLeft(pos,length){
 if(length-pos<60)return '< 1 min left';
 const m=Math.ceil((length-pos)/60);
 if(m>=60)return Math.floor(m/60)+'h '+(m%60)+'m left';
 return m+' min left';
}
function genreTitles(g){
 const uniq=arr=>Array.from(new Map(arr.map(s=>[s.id,s])).values());
 return uniq([...catalogue,...films,...Object.values(vault).map(x=>x.show),...historyShows.map(x=>x.show)]).filter(s=>!hiddenTitle(s)&&(s.genres||[]).includes(g)).sort((a,b)=>(b.rating?.average||0)-(a.rating?.average||0)).slice(0,80);
}
const themes=['detective','politic','medical','family','space','alien','gang','prison','survival','lawyer','robot','murder','spy','apocalyp','superhero','heist','police','school','mafia','sati','dystop','psycholog','hospital','supernatural','cartel','corruption','undercover','conspiracy','assassin','military','comedy','revenge','journalist','politician','friendship','vampire','zombie','time travel','espionage','romance','rivalry','kidnapping','drug trade','courtroom','serial killer'];
function movieRows(all,picks){
 const pool=unique([...films,...extra.filter(x=>x.show.movie).map(x=>x.show)]).filter(x=>!hiddenTitle(x));
 return [['Movie picks',picks],['Archive classics',films.filter(s=>archive[s.movie]&&!hiddenTitle(s))],['Classic trailers',pool.filter(s=>trailers[s.movie])],['Recently released',pool.filter(s=>s.premiered>='2024')],...genreRows(pool),['All films',pool.slice().sort(byTitle)]].filter(x=>x[1].length);
}
// Build a small calendar from the shared schedule and already fetched episode metadata.
function calendar65(){
 const today=day62(),byId=new Map();
 function add(s,date,episode){
  if(!date||date<today||hiddenTitle(s)||vault[s.id]?.dismissed||feedback[s.id]?.vote<0)return;
  if(!vault[s.id]?.played&&!vault[s.id]?.saved&&!imported[s.id]&&!(feedback[s.id]?.vote>0))return;
  const [season,num]=episode||[];
  if(!season||!num||read('maze:'+s.id+':watched-'+season+'-'+num)==='1')return;
  if(byId.has(s.id)&&byId.get(s.id).airing<=date)return;
  const when=date===today?'Today':date.slice(5);
  byId.set(s.id,{...s,airing:date,calendarLabel:when+'   ·   S'+season+' E'+num});
 }
 for(const s of feed62.air)add(s,s.airing,s.episode);
 for(const [id,x] of Object.entries(updates)){
  const s=vault[id]?.show||seriesIndex62.get(Number(id));
  if(s&&x.upcoming)add(s,x.upcoming[0],x.upcoming.slice(1));
 }
 return [...byId.values()].sort((a,b)=>a.airing.localeCompare(b.airing));
}
function notifyEpisodes(){
 if(frame||document.hidden||mode!=='home'||tab!==0||!sheet.hidden||searchResults!==null)return;
 const today=day62();
 if(read('settings.releaseNotice')===today)return;
 const titles=calendar65().filter(s=>s.airing===today);
 if(!titles.length)return;
 note('Airing today · '+titles[0].name+(titles.length>1?' + '+(titles.length-1)+' more':''),5000);
 save('settings.releaseNotice',today);
}
function unseen(s){
 const recent=updates[s.id]?.latest;
 if(!recent||s.movie)return false;
 const [season,num,,, , ,date]=recent,id=season+'-'+num;
 if(imported[s.id]?.views?.[id]||read('maze:'+s.id+':watched-'+id)==='1')return false;
 const prior=imported[s.id]?.date;
 return date>(prior?Date.parse(prior):Date.now()-90*86400000);
}
function temporaryFailure(error){
 return error.status===429||error.status>=500||['AbortError','TypeError','SyntaxError'].includes(error.name);
}
function canRefreshShows(){
 return !document.hidden&&!frame&&navigator.onLine&&Date.now()>=waitUntil;
}
async function showUpdate(id){
 const path='shows/'+id;
 // Only retry background reads. Never delay search or episode selection.
 for(const [delay,episodesOnly] of [[0,false],[1000,false],[2000,true]]){
  if(delay)await new Promise(resolve=>setTimeout(resolve,delay));
  if(!canRefreshShows())return null;
  try{
   if(episodesOnly){
    const episodes=await request(path+'/episodes',true);
    if(!Array.isArray(episodes))throw TypeError('Invalid episode list');
    return {episodes};
   }
   const obj=await request(path+'?embed[]=episodes&embed[]=cast&embed[]=crew',true);
   if(obj?.id===id&&Array.isArray(obj._embedded?.episodes))return obj._embedded;
   throw TypeError('Invalid show response');
  }catch(error){
   if(episodesOnly||error.status===429||!temporaryFailure(error))throw error;
  }
 }
}
let checking=false,updateRetry,failedSince=0;
async function refresh(force=false,recheck=false){
 if(checking)return;
 checking=true;
 const targets=unique([...Object.values(vault).filter(x=>x.played||x.saved&&(!x.importedList||force)).map(x=>x.show),...historyShows.map(x=>x.show)]).filter(x=>Number.isSafeInteger(x.id));
 let changed=0,failures=0;
 for(const s of targets){
  if(!canRefreshShows())break;
  if(!force&&Date.now()-(updates[s.id]?.at||0)<86400000)continue;
  try{
   const data=await showUpdate(s.id);
   if(!data||!canRefreshShows())break;
   failedSince=failures=0;setApiOffline(false);
   const rows=data.episodes.filter(e=>e.number>0&&e.season>0&&Date.parse(e.airstamp||e.airdate)<=Date.now()).map(e=>[e.season,e.number,e.name||'Episode '+e.number,e.runtime||s.averageRuntime||45,e.image?.original||'',e.image?.medium||'',Date.parse(e.airstamp||e.airdate)]);
   if(!rows.length)continue;
   if(s.id===59344){
    const added=rows.filter(e=>e[0]>4);
    if(added.length)cache(s.id,tulsaEpisodes.concat(added));
   }else if(rows.length<300)cache(s.id,rows);
   const next=data.episodes.find(e=>e.number>0&&e.season>0&&e.airdate&&Date.parse(e.airstamp||e.airdate)>Date.now());
   updates[s.id]={at:Date.now(),upcoming:next?[next.airdate,next.season,next.number]:null,latest:rows[rows.length-1],cast:data.cast?.slice(0,6).map(x=>x.person.name)??updates[s.id]?.cast??[],creators:data.crew?.filter(x=>x.type==='Creator').map(x=>x.person.name)??updates[s.id]?.creators??[]};
   save('updates.v1',JSON.stringify(updates));tagCache.delete(s.id);changed++;
  }catch(error){
   if(temporaryFailure(error)){
    if(!failedSince)failedSince=Date.now();
    failures++;
    if(error.status===429||failures>=3)break;
   }
  }
  await new Promise(resolve=>setTimeout(resolve,900));
 }
 // A single broken title must not take the entire catalogue offline.
 if(failures){
  if(failures>=2&&Date.now()-failedSince>=30000)setApiOffline(true);
  clearTimeout(updateRetry);
  if(!recheck)updateRetry=setTimeout(()=>refresh(false,true),Math.max(60000,waitUntil-Date.now()));
 }
 checking=false;
 if(changed)invalidate();
 if(mode==='home'&&!frame&&searchResults===null&&row===0)browse();
 if(!force)notifyEpisodes();
 if(force)note('Checked '+changed+' of '+targets.length+' shows');
}
const navItems=['Home','Movies','Series','Library','Search','Settings'];
function poster(s){if(s.movie&&(landscapes[s.movie]?.[1]||s.posterPath))return artURL(landscapes[s.movie]?.[1]||s.posterPath,"w342");return s.movie?(/^https:\/\/upload\.wikimedia\.org\//.test(s.poster)?s.poster:''):covers.has(s.id)?'covers/'+s.id+'.jpg':s.image?.medium?photo(s.image.medium):''}
function describe(s){
 if(s.calendarLabel)return s.calendarLabel;
 const v=vault[s.id],imp=imported[s.id],f=filmHistory.get(s.id);
 if(s.historyOnly&&s.id.startsWith('nf'))return 'Netflix · Unlinked';
 if(v?.next)return v.next.action+'   '+v.next.where;
 if(f)return 'Netflix   ·   '+f.date;
 if(imp)return imp.count+' Netflix entries   ·   '+imp.date;
 return [s.premiered?.slice(0,4),s.genres?.[0],s.rating?.average?'★ '+s.rating.average:''].filter(Boolean).join('   ·   ');
}
let heroButton=0;
const heroMemory=new Map();
let homeHintShown=false;
function maybeHomeHint(){
 if(homeHintShown)return;
 homeHintShown=true;
 const hasHistory=Object.values(vault).some(x=>x.played)||Object.values(feedback).length>0;
 if(!hasHistory)note('Rate titles with Blue to personalise suggestions',3200);
}
function multipleActive(){return featured()&&shelves[0][1].length>1}
function restoreHero(){
 if(multipleActive())return;
 if(featured())heroButton=heroMemory.get(shelves[row][1][col].id)??0;
}
function featured(){
 return tab===0&&searchResults===null&&row===0&&shelves[0][0]==='Continue watching';
}
function wordmark(parent,s){
 const title=el(parent,'h1',s.name);
 if(s.id===59344){
  const logo=el(title,'img','','wordmark');logo.alt=s.name;
  logo.onload=()=>title.classList.add('branded');logo.src='tulsa.svg';
 }else if(s.name.length>22)title.className='longTitle';
}
function continueRow(hero,timeLine,s){
 const items=shelves[0][1],start=Math.max(0,Math.min(col-1,items.length-3));
 const details=s.movie?'Details':'Episodes',focus=mode==='home'&&heroButton===1;
 accessible(el(timeLine,'div','↑  '+details,'guideLink'+(focus?' chosen':'')),details+', '+s.name,focus);
 const heading=el(hero,'div','Continue watching','resumeHeading');
 if(items.length>3)el(heading,'small','   ·   '+(col+1)+' of '+items.length);
 const line=el(hero,'div','','resumeRow');
 items.slice(start,start+3).forEach((item,i)=>{
  const x=vault[item.id].next,p=cardProgress(item);
  const selected=mode==='home'&&!heroButton&&i+start===col;
  const card=el(line,'div','',selected?'chosen':'');
  card.setAttribute('data-id',item.id);
  const pic=el(card,'img','');pic.alt='';
  const art=item.id===59344&&p.key?'thumbs/'+p.key+'.jpg':item.movie?artURL(landscapes[item.movie]?.[0]||item.backdropPath,'w780'):x.art;
  const fallback=()=>{pic.onerror=()=>pic.hidden=true;const url=poster(item);if(url)pic.src=url;else pic.hidden=true};
  if(art&&art!=='icon.png'){pic.onerror=fallback;pic.src=art}else fallback();
  const copy=el(card,'div',''),action=p.pos?'Resume':'Play';
  const episode=item.movie?'Film':x.where.split('·')[0].trim();
  el(copy,'strong',item.name);el(copy,'span','▶  '+action+'   ·   '+episode);
  accessible(card,action+', '+item.name+', '+episode,selected);
 });
}
function featureActions(hero,s,v){
 const x=v.next,p=cardProgress(s);
 wordmark(hero,s);
 el(hero,'h2',s.movie?'Film':x.where.split('·')[0].trim()+'   ·   '+x.title);
 const timeLine=el(hero,'div','','watchTime');
 if(p.pos&&p.length)el(el(timeLine,'div','','track'),'i','').style.width=p.ratio+'%';
 el(timeLine,'span',p.pos?(p.length&&pref('remaining')==='On'?timeLeft(p.pos,p.length):clock(p.pos)):x.action);
 if(multipleActive())return continueRow(hero,timeLine,s);
 const actions=el(hero,'div','','heroActions');
 const labels=['▶   '+(p.pos?'Resume':'Play'),s.movie?'Details':'☷   Episodes'];
 labels.forEach((text,i)=>{
  const on=mode==='home'&&heroButton===i;
  accessible(el(actions,'div',text,on?'chosen':''),text+', '+s.name,on);
 });
}
function shelfCard(line,x,chosen,label){
 const card=el(line,'div','',chosen?'chosen':'');
 if(x.empty){
  card.className=(card.className?card.className+' ':'')+'emptyWrap';
  el(card,'strong',x.name);
  if(x.summary)el(card,'small',x.summary);
  accessible(card,x.name+(x.summary?' — '+x.summary:''));
  return
 }
 const p=cardProgress(x),latest=updates[x.id]?.latest;
 accessible(card,x.name+', '+describe(x),chosen);
 const art=x.movie?artURL(landscapes[x.movie]?.[0]||x.backdropPath,'w780'):sceneCache.get(x.id)?.[0]||artURL(credits[x.id]?.backdrop,'w780')||(latest?.[4]&&photo(latest[4]));
 const pic=el(card,'img','');pic.alt='';if(!chosen)pic.loading='lazy';
 const fallback=()=>{pic.onerror=()=>pic.hidden=true;pic.style.objectPosition='50% 24%';if(poster(x))pic.src=poster(x);else pic.hidden=true};
 if(art&&art!=='icon.png'){pic.onerror=fallback;pic.src=art}else fallback();
 const caption=el(card,'div','','caption');
 el(caption,'strong',x.name,x.name.length>22?'compact':'');
 if(chosen&&recommendationShelf(label)&&reason(x))el(caption,'small',reason(x),'match');
 if(x.calendarLabel)el(caption,'small',x.calendarLabel);
 if(label==='New seasons & episodes'&&latest)el(caption,'small','S'+latest[0]+' E'+latest[1]);
 if(p.ratio)el(el(card,'div','','cardMeter'),'span','').style.width=p.ratio+'%';
 if(saved(x.id))el(card,'span','✓','savedBadge');
 if(label==='Continue watching'&&p.ratio>0&&p.length)el(caption,'small',timeLeft(p.pos,p.length));
}
function recommendationShelf(name){
 return /^(Top picks|For you|New for you|Movie picks|Hidden gems|Something different|More like|Because you|Series like|Films like|.* for you)/.test(name);
}
// Keep decoded art and the visible cards mounted during focus-only moves.
let lastBand=null,artDelay,impressionTimer;
function focusOnly(){
 followTVFocus();
 restoreHero();
 if(!panel.querySelectorAll)return;
 const home=mode==='home';
 function mark(node,on,cls='chosen'){
  if(node.classList.contains(cls)===on&&node.hasAttribute('aria-current')===on)return;
  node.classList.toggle(cls,on);
  if(on)node.setAttribute('aria-current','true');else node.removeAttribute('aria-current');
 }
 panel.querySelectorAll('.tabs span').forEach((node,i)=>{
  mark(node,!home&&nav===i,'active');
  node.classList.toggle('current',tab===i&&(home||nav!==i));
 });
 if(featured()){
  panel.querySelectorAll('.heroActions>div').forEach((node,i)=>mark(node,home&&heroButton===i));
  const link=panel.querySelector('.guideLink');
  if(link)mark(link,home&&heroButton===1);
  panel.querySelectorAll('.resumeRow>div').forEach(node=>mark(node,home&&!heroButton&&node.dataset.id===String(shelves[row][1][col].id)));
 }else{
  const cards=panel.querySelectorAll('.strip>div,.chipRow>div');
  const start=cards.length===5?Math.max(0,Math.min(col-2,shelves[row][1].length-5)):0;
  cards.forEach((node,i)=>mark(node,home&&i+start===col));
 }
}
function draw(){
 if(window.desk62)return window.desk62.home();
 restoreHero();maybeHomeHint();
 stopPreview();clearTimeout(artDelay);
 const [name,items]=shelves[row],s=items[col],v=vault[s.id];
 clearTimeout(impressionTimer);
 if(samsung()&&recommendationShelf(name))impressionTimer=setTimeout(()=>{
  if(!frame&&!document.hidden&&mode==='home'&&shelves[row]?.[1][col]===s&&register62(s))
   save('settings.seen62',JSON.stringify(impressions62));
 },1800);
 let mast=panel.querySelector('header');
 if(!mast?.children){
  mast=el(panel,'header','');
  const brand=el(mast,'b','HOME CINEMA');
  if(samsung()){
   const badge=el(brand,'small','','syncBadge');
   badge.hidden=true;badge.setAttribute('role','status');
   window.updateSyncBadge=status=>{
    const text=status?.startsWith('Pending')?'Sync pending':status?.startsWith('Offline')?'Sync offline':status==='Access denied'?'Check pairing':status==='Storage full'?'Storage full':'';
    if(badge.textContent!==text)badge.textContent=text;
    badge.hidden=!text;
   };
   window.updateSyncBadge(window.SeriesCloud?.status);
  }
  const tabs=el(mast,'div','','tabs');
  navItems.forEach(t=>accessible(el(tabs,'span',t),t));
 }
 panel.querySelector('.spot')?.remove();
 const hero=el(panel,'div','',multipleActive()?'spot feature multi':featured()?'spot feature':'spot');
 const oldArt=panel.querySelector('.artWindow');
 if(s.empty||s.chip)oldArt?.remove();
 else{
  // Wait for the remote to settle before starting a large image download.
  const paint=()=>{
   if(frame||panel.hidden||document.hidden)return;
   const prior=panel.querySelector('.artWindow img.visible:last-of-type');
   heroArt(el(panel,'div','','artWindow'),s,v,prior);
   oldArt?.remove();
  };
  if(oldArt?.children)artDelay=setTimeout(paint,105);else paint();
 }
 if(s.chip){
  el(hero,'h1',s.name);el(hero,'p','OK to browse movies and series');
 }else if(s.empty){
  el(hero,'h1',s.name);el(hero,'p',s.summary);
 }else{

  if(featured())featureActions(hero,s,v);
  else{
   el(hero,'b',[s.movie?'FILM':s.historyOnly?'HISTORY':'SERIES',s.premiered?.slice(0,4),...(s.genres||[]).slice(0,3),s.rating?.average?'★ '+s.rating.average:''].filter(Boolean).join('   ·   '));
   wordmark(hero,s);
   el(hero,'p',(s.summary||'').replace(/<[^>]*>/g,'').replace(/&amp;/g,'&')||s.cast?.join('  ·  ')||'');
   const why=name==='Because you watched '+profileCache?.strong[0]?.s.name?'Picked for fans of '+profileCache.strong[0].s.name:recommendationShelf(name)?reason(s):'';
   el(hero,'strong',[why||describe(s),v?.saved?'✓ My List':'',feedback[s.id]?voteName(s):'',s.historyOnly?'Find a match':!mapped(s)?'Guide only':''].filter(Boolean).join('     /     '));
  }
 }
 const ri=featured()?1:row;
 if(!shelves[ri]){panel.querySelector('.band')?.remove();lastBand=null;if(panel.querySelectorAll)focusOnly();return}
 if(featured()&&lastBand===shelves[ri]&&panel.querySelector('.band'))return focusOnly();
 panel.querySelector('.band')?.remove();
 lastBand=featured()?shelves[ri]:null;
 const [label,arr]=shelves[ri],at=ri===row?col:rememberedColumn(shelves[ri]);
 const band=el(panel,'div','','band'),head=el(band,'h4',label);
 if(related?.franchise)el(head,'small',[(at+1)+' / '+arr.length,at>=related.placed?'Off timeline':'',related.timeline?'↑ ↓  Switch order':''].filter(Boolean).join('   ·   '));
 else if(label==='Adjusted recommendations')el(head,'small','Blue → Clear adjustment');
 else if(label==='Not interested')el(head,'small','Blue → Clear rating to restore');
 else if(tab===3)el(head,'small','Settings → History & ratings');
 else if(tab===0&&row===0&&!featured()&&searchResults===null)el(head,'small','OK to choose a title and start watching');
 else if(label!=='Browse by genre'&&!featured()&&arr.length>5)el(head,'small',(at+1)+' / '+arr.length);
 if(label==='Browse by genre'){
  const chipRow=el(band,'div','','chipRow');
  arr.forEach((x,i)=>{const c=el(chipRow,'div','',ri===row&&i===at?'chosen':'');c.textContent=x.name;accessible(c,x.name,ri===row&&i===at)});
 }else{
  const line=el(band,'div','','strip');
  const start=Math.max(0,Math.min(at-2,arr.length-5));
  arr.slice(start,start+5).forEach((x,i)=>shelfCard(line,x,mode==='home'&&ri===row&&i+start===at,label));
 }
 if(panel.querySelectorAll)focusOnly();
}
function provider(){
 const previous=read('settings.provider.'+show.id)||'Auto';
 if(samsung())return providers().includes(previous)?previous:'Auto';
 if(!macRift())return previous;
 return read('settings.provider622.'+show.id)||(['Archive','VidSrc'].includes(previous)?previous:'Auto')
}
function providerName(){return provider()}
function cycleProvider(){
 const ids=providers();chooseProvider(ids[(ids.indexOf(provider())+1)%ids.length]);
 actions(option);
}
const native=()=>!!frame?.av||frame?.tagName==='VIDEO';
function mediaCommand(cmd,args){
 if(frame.av)return frame.av.send(cmd,args);
 if(cmd==='play')frame.play().catch(()=>note('Press OK to play'));
 if(cmd==='pause')frame.pause();
 if(cmd==='seek')frame.currentTime=args[0];
 if(cmd==='setVolume')frame.volume=args[0];if(cmd==='setMuted')frame.muted=args[0];
}
function trackControl(n){
 if(n===4){muted=!muted;command('setMuted',muted);note(muted?'Player muted':'Player unmuted');return}
 if(!native()){
  if(frame.binge)return n===6?reportBinge():note('English captions requested · Report a problem to change source');
  if(frame.alt)return note('VidSrc manages available audio and subtitles');
  if(n===6)return retryAudio();
  return note('CineSrc controls captions · Try other audio switches source');
 }
 if(n===5)return toggleCaptions();
 cycleTrack();
}
function englishTrack(t){
 const code=(t.language||'').trim();
 if(code&&!/^(und|unknown)$/i.test(code))return /^(en|eng)([-_].*)?$/i.test(code);
 return /\benglish\b/i.test(t.label||'');
}
function forceEnglish(video){
 const tracks=htmlTracks(video);
 const audio=pickAudio(tracks)?.raw;
 // The three Archive films have a single original soundtrack when unlabelled.
 const original=tracks.length===1&&!tracks[0].language&&archive[show.movie]&&!(Number(tracks[0].channels)<=2&&avPref('stereo')==='Off');
 if(audio)tracks.forEach(({raw:t})=>{if(t.enabled!==(t===audio))t.enabled=t===audio});
 else if(tracks.length&&!original){
  video.muted=true;
  if(!blocked)video.waitingEnglish=true;
  blocked=true;video.pause();note('Waiting for English audio · Back for provider options',0);
 }
 const subs=Array.from(video.textTracks||[]).filter(t=>['captions','subtitles'].includes(t.kind));
 const captions=avPref('captions')==='English'&&englishCaption67(subs);
 subs.forEach(t=>{const target=t===captions?'showing':'disabled';if(t.mode!==target)t.mode=target});
 if(audio&&video.waitingEnglish&&frame===video){
  video.waitingEnglish=false;blocked=false;video.muted=muted;note('');
  video.play().catch(()=>note('Press OK to play'));
 }
 return {audio,captions};
}
function direct(pos,htmlOnly=false){
 if(!htmlOnly&&samsungDirect(pos))return;
  panel.hidden=main.hidden=true;
 const video=document.createElement('video');frame=video;
 video.autoplay=false;video.muted=true;video.tabIndex=-1;
 if(show.movie===10331){
  const track=el(video,'track','');track.kind='captions';track.label='English · automatic';track.srclang='en';track.src='night.vtt';track.default=true;
 }
 const on=(k,fn)=>video.addEventListener(k,()=>{if(frame===video)fn()});
 for(const tracks of [video.audioTracks,video.textTracks]){
  const recheck=()=>{
   if(frame!==video||video.readyState<1||blocked&&!video.waitingEnglish)return;
   clearTimeout(video.languageTimer);
   video.languageTimer=setTimeout(()=>{
    if(frame===video&&(!blocked||video.waitingEnglish))forceEnglish(video);
   },120);
  };
  for(const event of ['addtrack','removetrack','change'])tracks?.addEventListener?.(event,recheck);
 }
 on('loadedmetadata',()=>{
  if(avPref('target67')==='Strict Full HD'&&!(video.videoHeight>=1080)){
   blocked=true;video.pause();note('Full HD could not be verified · Back for options',0);return;
  }
  duration=video.duration;ready=true;
  const prior=Number(read('duration-1-1'));
  if(pos&&prior&&Math.abs(duration-prior)>Math.min(90,prior*.05)){blocked=true;video.pause();note('Different cut · Back then Start over',0);return}
  if(pos)video.currentTime=pos;
  forceEnglish(video);
  if(!blocked){video.muted=muted;video.play().catch(()=>note('Press OK to play'))}
 });
 on('playing',()=>{playing=true;lastMove=Date.now();note('');playerState(false)});
 on('pause',()=>{playing=false;if(confirmed&&!blocked)playerState(true);persist();window.SeriesCloud?.sync()});
 on('timeupdate',()=>{
  if(blocked||video.seeking||video.currentTime<pos-5&&!confirmed)return;
  if(video.currentTime>time&&video.currentTime>1&&!video.paused){
   lastMove=Date.now();
   if(!confirmed){confirmed=true;save('last','1-1')}
  }
  time=video.currentTime;recordActivity();refreshHUD();
  if(Date.now()-lastWrite>4000){persist();lastWrite=Date.now()}
 });
 on('ended',()=>{if(confirmed){save('watched-1-1',1);save(key(),0);time=0;remember()}closePlayer()});
 on('error',()=>{clearInterval(monitor);note('Archive unavailable · Back for provider options',0)});
 video.preload='auto';
 video.src='https://archive.org/download/'+archive[show.movie];
 probeDirect(video);document.body.insertBefore(video,$('notice'));
 remote.hidden=false;focusRemote();focusTimer=setInterval(focusRemote,400);
 monitor=setInterval(checkProgress,1000);note('Opening Internet Archive …',0);
}
const durable=k=>/^(activity\.v1$|library\.v1$|migration\.v1$|quality$|auto$|netflix\.(extra|v1)$|feedback\.v1$|settings\.|maze:[m]?\d+:(last$|(?:duration|position|watched)-\d+-\d+$))/.test(k);
function snapshot(){
 return Object.fromEntries(Object.keys(localStorage).filter(durable).map(k=>[k,read(k)]));
}
function restoreData(data){
 if(!data||!data['library.v1']||!data['migration.v1']||Object.keys(data).some(k=>!durable(k)||typeof data[k]!=='string'))throw Error('Invalid snapshot');
 for(const k of ['activity.v1','library.v1','feedback.v1','netflix.extra','netflix.v1'])if(data[k])JSON.parse(data[k]);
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
function storageSummary(){
 try{
  let size=0;
  for(const k of Object.keys(localStorage))size+=2*(k.length+(localStorage.getItem(k)||'').length);
  return '~'+(size/1048576).toFixed(1)+' MB local';
 }catch{return 'Storage unavailable'}
}
function settings(n=8){
 sheet.className='cloudSettings';
 stopPreview();
 mode='settings';setting=n;sheet.hidden=false;sheet.textContent='';el(sheet,'b','SETTINGS   ·   '+storageSummary());
 const items=['Refresh seasons & episodes','Save private backup','Restore manual backup','Restore daily backup','Undo last restore','Automatic previews    ·    '+(previewsOn()?'On':'Off'),'Appearance & Playback','Clear recent searches','History & ratings','Cloud sync   ·   '+(window.SeriesCloud?.status||'Offline'),'Audio & Video','Back'];
 items.forEach((t,i)=>accessible(el(sheet,'div',i===n&&confirmRestore?'Press OK again to replace current progress':t,i===n?'active':''),t,i===n));
 const health=el(sheet,'small','Checking local backup…');
 if(!busy)transact('daily').then(x=>{
  health.textContent=(x?.date?'Daily backup · '+new Date(x.date).toLocaleDateString():'No daily backup yet')+'   /   '+Object.keys(vault).length+' titles · '+Object.keys(feedback).length+' ratings. Restoring replaces progress.';
 }).catch(()=>health.textContent='Backup storage unavailable. Export from the Mac cloud dashboard.');
 else health.textContent='Backups stay on this device. Restoring replaces progress.';
}
async function settingsKey(k){
 if(busy)return;
 if(k===27||k===10009){confirmRestore='';browse();return}
 if(k===38||k===40){confirmRestore='';settings((setting+(k===38?11:1))%12);return}
 if(k!==13)return;
 if(setting===11)return browse();
 if(setting===10){
  if(window.desk62){sheet.hidden=true;mode='home';return window.desk62.audioPreferences()}
  return avMenu();
 }
 if(setting===9)return window.SeriesCloud.sync(true);
 if(setting===8)return switchTab(5);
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
function offlineUI(){
 if(!window||typeof window.addEventListener!=='function')return;
 const bar=el(samsung()?panel:document.body,'div','','offlineBanner');
 bar.hidden=true;bar.setAttribute('role','status');bar.setAttribute('aria-live','polite');
 const update=()=>{
  const online=typeof navigator==='undefined'||navigator.onLine!==false;
  bar.hidden=online&&!apiOffline;
  if(!online)bar.textContent="You're offline — showing cached content. Watch may be unavailable; My List still works.";
  else if(apiOffline)bar.textContent="Show updates unavailable. You can still browse cached titles and My List.";
 };
 update();
 window.addEventListener('offline',update);
 window.addEventListener('online',update);
 window.updateOfflineBanner=update;
}
function initHub(){
 offlineUI();
 if(typeof indexedDB==='undefined')return;
 transact('daily').then(x=>{if(!x||Date.now()-x.date>86400000)return backup('daily')}).catch(()=>note('Daily backup unavailable'));
 setTimeout(()=>refresh(),3500);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!checking)setTimeout(()=>refresh(),3500)});
}
