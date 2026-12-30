const vm=require('vm'),fs=require('fs'),assert=require('assert');
const db={last:'19','position-3-1':'859','duration-3-1':'2875',auto:'false',quality:'1'};
for(let s of [1,2])for(let n=1;n<=(s===1?9:10);n++)db['watched-'+s+'-'+n]='1'
const listeners={},el=()=>({style:{},appendChild(){},querySelector:el,setAttribute(){},addEventListener(){},focus(){},remove(){},contentWindow:{postMessage(){}}});
const context=vm.createContext({localStorage:{getItem:k=>db[k]??null,setItem:(k,v)=>db[k]=String(v)},window:{addEventListener:(k,f)=>listeners[k]=f,focus(){}},document:{getElementById:el,querySelector:el,createElement:el,body:{...el(),insertBefore(){}},addEventListener(){}},setTimeout(){},clearTimeout(){},setInterval(){},clearInterval(){},URL,assert,listeners,db,performance,URLSearchParams,navigator:{onLine:true}});
for(const f of ['episodes','covers','library','binge66','player','films','landscape','trailers','preview','hub','detail','experience','catalogue','discovery','activity','audio','avplay','discover62','providers','series','playback-ui','segments','cues'])vm.runInContext(fs.readFileSync('TV/'+f+'.js','utf8'),context,{filename:f+'.js'});
vm.runInContext(`
assert.equal(episodes.filter(done).length,19);assert.equal(recommendation(),19);assert.equal(quality,1);assert(!auto);
assert(featured());handle(13);assert(frame);assert.equal(resumeAt,859);closePlayer();browse(true);
handle(40);assert.equal(row,1);handle(38);assert(featured());
handle(39);handle(13);assert.equal(index,19);assert.equal(position(episodes[index]),859);handle(39);handle(39);handle(13);assert.equal(mode,'actions');handle(27);assert.equal(mode,'guide');
handle(37);handle(37);handle(40);handle(37);assert.equal(episodes[index][0],2);handle(39);handle(40);handle(39);assert.equal(index,20);handle(37);assert.equal(index,19);handle(13);
assert(frame.src.includes('t=859'));const oldFrame=frame;
function tick(t,f=frame,d=2875){listeners.message({source:f.contentWindow,origin:originURL,data:{type:'cinesrc:timeupdate',currentTime:t,duration:d}})}
tick(0);tick(3);assert.equal(read(key()),'859');tick(869);closePlayer();assert.equal(read(key()),'869');
migrate();assert.equal(read(key()),'869');assert.equal(db['position-3-1'],'859');
launch();tick(870,frame,2000);assert(blocked);closePlayer();assert.equal(read(key()),'869');
show=starter[1];episodes=[[1,1,'One',45],[1,2,'Two',45]];index=0;assert(!done(episodes[0]));launch();tick(900,oldFrame);assert(!confirmed);tick(31);closePlayer();assert.equal(read(key()),'31');mark();assert(done(episodes[0]));assert.equal(recommendation(),1);assert.equal(db['maze:59344:position-3-1'],'869');
`,context)
console.log('PASS migration, idempotency, remote controls, zero, mismatch, stale event, cross-title isolation, completion')
vm.runInContext(`
assert.equal(films.length,10026);assert.equal(extra.length,0);
tab=1;browse(true);assert.equal(shelves[1][1].length,3);handle(13);assert.equal(mode,'guide');assert(show.movie);handle(13);assert(frame.src.includes('/embed/movie/'));assert(!frame.src.includes('?s='));
closePlayer();assert.equal(mode,'guide');const target=show;rate(show);assert.equal(voteName(show),'Liked');rate(show);assert.equal(voteName(show),'Disliked');assert(!recommend([target],[]).length);rate(show);assert.equal(voteName(show),'Not rated');
assert.equal(db['maze:59344:position-3-1'],'869');
`,context)
console.log('PASS movies, ratings, isolation')
vm.runInContext(`
assert.equal(playerTime(3785),'1:03:05');
assert.equal(pref('hide'),4);
assert(findLocal('GENERAL').some(s=>s.movie));
assert(emptyItem('My List',[])[0].empty);
tab=0;browse(true);enter(starter[0]);auto=true;
const original=index;
toggleContinue();assert(vault[show.id].dismissed);assert.equal(position(episodes[index]),869);
toggleContinue();assert(!vault[show.id].dismissed);
launch();episodeEnded();assert(frame);
tick(875);assert(confirmed);jump(1,false);assert.equal(pendingSeek,890);
assert.equal(time,875);assert.equal(read(key()),'875');
playerState(true);assert(!hud.hidden);assert(!overlay.hidden);
playerState(false);options.progress='Always';hudUntil=0;lastSeek=-Infinity;refreshHUD();
assert(!timeline.hidden);assert(timing.hidden);
episodeEnded();assert.equal(mode,'countdown');assert(!frame);assert(done(episodes[index]));
handle(39);handle(13);assert.equal(mode,'guide');assert.equal(index,original);
launch(true);tick(90);episodeEnded();nextDeadline=Date.now()-1;paintNext();
assert.equal(index,original+1);assert(frame);assert.equal(mode,'guide');closePlayer();
appearance(2);appearanceKey(39);assert.equal(pref('contrast'),'On');
`,context)
console.log('PASS 4.3 search, dismissal, seek isolation, progress, pause, countdown, auto-next, preferences')
vm.runInContext(`
tab=1;query='GENERAL';cursor=7;keyboard();handle(39);assert.equal(pick,0);
handle(37);cursor=39;handle(13);assert.equal(shelves[0][0],'Movies');
assert.equal(recentQueries()[0],'GENERAL');
query='';keyboard();handle(39);handle(40);handle(13);assert.equal(recentQueries().length,0);
query='WALL';keyboard();handle(39);handle(13);assert.equal(recentQueries()[0],'WALL');
query='';keyboard();handle(39);handle(13);assert.equal(searchResults.length>0,true);assert.equal(searchResults.some(s=>s.name.toUpperCase().includes('WALL')),true);
keyboard();query='ZZZZNONEXISTENT';lookup();assert.equal(hits.length,0);
assert.equal(mode,'keyboard');assert(emptyItem('New',[])[0].empty);
options.progress='Minimal';enter(starter[0]);launch();tick(100);
playerState(true);assert(timeline.hidden);showBar(1);assert(!timeline.hidden);
jump(1,false);const firstJump=pendingSeek;
for(let i=0;i<3;i++){lastRepeat=Date.now()-300;jump(1,true)}
assert.equal(pendingSeek-firstJump,60);closePlayer();
`,context)
console.log('PASS recent searches, clear, empty results, minimal progress and repeat acceleration')
vm.runInContext(`
assert.equal(catalogue.length,5000);
assert.equal(new Set(catalogue.map(s=>s.id)).size,5000);
assert(catalogue.every(s=>mapped(s)));
assert(recentBoost(Date.now())>recentBoost(Date.now()-dayMs*400));
assert.equal(family({id:'sim-1',name:'Example Film 2'}),family({id:'sim-2',name:'Example Film: The Return'}));
tab=0;const sampleTitle=additions[0];
assert(findLocal(sampleTitle.name.toUpperCase()).some(s=>s.id===sampleTitle.id));
tab=0;searchResults=null;browse(true);
const session=collection;browse();assert.strictEqual(session,collection);
 const gb=shelves.find(x=>x[0]==='Browse by genre');assert(gb&&gb[1].length>0);
 const chip=gb[1].find(x=>x.name==='Drama');row=shelves.indexOf(gb);col=gb[1].indexOf(chip);
 handle(13);assert.equal(shelves[0][0],'Drama titles');assert(shelves[0][1].length>0);assert(shelves[0][1].every(s=>s.genres?.includes('Drama')));
 lastBack=0;handle(27);assert.equal(genreFilter,null);assert(shelves.some(x=>x[0]==='Browse by genre'));
const ids=shelves.filter(x=>/^(Top picks|Because you|Movie picks|More like|Hidden gems|Something different)/.test(x[0])).flatMap(x=>x[1].map(s=>s.id));
assert.equal(ids.length,new Set(ids).size);
const picks44=shelves.find(x=>x[0]==='Top picks for you')[1];
assert.equal(new Set(picks44.map(family)).size,picks44.length);
assert(!picks44.some(x=>x.id===starter[0].id));
const choice44=picks44[0];
ratings(choice44);handle(13);assert.equal(voteName(choice44),'Loved');
ratings(choice44);handle(40);handle(40);handle(40);handle(13);
assert(hiddenTitle(choice44));assert(!recommend([choice44],[]).length);
assert(!shelves.some(x=>x[1].some(s=>s.id===choice44.id)));
rate(choice44,0);assert(!hiddenTitle(choice44));
enter(starter[0]);const from=index;moreLike();assert(searchResults.length);assert(!searchResults.includes(show));
returnToTitle();assert.equal(mode,'guide');assert.equal(index,from);
showActivity();assert.equal(mode,'activity');handle(39);assert.equal(activityPage,1);
assert.equal(activityRows().length,5);handle(27);assert.equal(mode,'home');
assert(durable('activity.v1'));
beginActivity();playing=confirmed=true;time=3;recordActivity();time=90;recordActivity();assert.equal(sessionSeconds,3);confirmed=playing=false;
assert.equal(db['position-3-1'],'859');
`,context)
console.log('PASS 4.4 catalogue, recency, discovery, diversity, cache, rating, exclusion, related titles, activity, seek accounting')
vm.runInContext(`
tab=0;searchResults=null;browse(true);enter(starter[0]);index=episodes.findIndex(e=>idOf(e)==='3-5');assert(index>=0);
launch(true);playing=true;tick(297,frame,2630);assert(cue.hidden);
tick(300,frame,2630);assert(!cue.hidden);assert.equal(cueAction,'intro');assert(!cue.className.split(' ').includes('intro'));
const realTimeout=setTimeout;let hidePrompt;
setTimeout=(fn,ms)=>{if(ms===9000)hidePrompt=fn};
options.introHide='9 seconds';armIntro();hidePrompt();assert(cue.hidden);assert.equal(time,300);
options.introHide='Never';setTimeout=realTimeout;
options.introMode='Once per episode';tick(390,frame,2630);tick(310,frame,2630);assert(cue.hidden);
options.introMode='Always';tick(390,frame,2630);tick(300,frame,2630);assert(!cue.hidden);
let seekTarget=0;frame.contentWindow.postMessage=m=>{if(m.command==='seek')seekTarget=m.args[0]};
handle(13);assert.equal(seekTarget,363);assert.equal(time,300);assert(cue.hidden);
tick(371,frame,2630);skipUntil=0;tick(2561,frame,2630);assert(cue.hidden);
tick(2563,frame,2630);assert(!cue.hidden);assert.equal(cueAction,'next');
handle(37);assert(creditCancel);handle(39);assert(!creditCancel);handle(37);handle(13);assert(cue.hidden);assert(frame);tick(2564,frame,2630);assert(cue.hidden);
tick(2200,frame,2630);tick(2565,frame,2630);assert(!cue.hidden);
auto=false;handle(13);assert(frame);assert.equal(idOf(episodes[index]),'3-6');assert(done(episodes[index-1]));
playing=true;tick(100,frame,2300);showBar(7);handle(13);assert.equal(idOf(episodes[index]),'3-7');assert(!done(episodes[index-1]));
closePlayer();index=episodes.length-1;launch(true);playing=true;tick(1980,frame,2000);assert(cue.hidden);closePlayer();
`,context)
console.log('PASS 4.5 timed intro, confirmed seek position, credits, dismiss, manual next, final episode')
vm.runInContext(`
switchTab(3);assert.equal(shelves.length,1);assert.equal(shelves[0][0],'My List');
handle(40);assert.equal(row,0);
settings(8);handle(13);assert.equal(tab,5);assert.equal(shelves[0][0],'My activity');
switchTab(3);assert.equal(shelves.length,1);
`,context)
console.log('PASS Library contains only My List, history accessible via Settings')
vm.runInContext(`
tab=0;searchResults=null;
heroMemory.clear();const resumeFilm=films[0];
vault[resumeFilm.id]={show:resumeFilm,played:Date.now()+10000,next:{where:'Film',title:resumeFilm.name,action:'Continue watching'}};
db['maze:'+resumeFilm.id+':position-1-1']='91';
db['maze:'+resumeFilm.id+':duration-1-1']='5800';
invalidate();browse(true);
assert(featured());assert.equal(shelves[0][1][0].id,resumeFilm.id);assert(shelves[0][1].length>1);
handle(39);assert.equal(col,1);assert.equal(heroButton,0);
handle(38);assert.equal(heroButton,1);handle(38);assert.equal(mode,'nav');
handle(40);handle(40);assert.equal(heroButton,0);assert.equal(row,0);
handle(40);assert.equal(row,1);handle(38);assert.equal(col,1);
handle(37);assert.equal(col,0);assert.equal(heroButton,0);handle(13);
assert.equal(show.id,resumeFilm.id);assert.equal(resumeAt,91);closePlayer();
const warmed=profileCache,tagCount=tagCache.size;
switchTab(1);switchTab(3);switchTab(0);assert.strictEqual(profileCache,warmed);assert(tagCache.size>=tagCount);
settings();assert.equal(setting,8);handle(27);
Object.values(vault).forEach(item=>item.dismissed=true);invalidate();browse(true);
assert(!featured());handle(13);assert(!frame);
`,context)
console.log('PASS 5.0 multiple active titles, movie resume, browsing without Continue Watching')
console.log('PASS 5.1 intro timeout, repeat preference, credits cancel, session focus, cache reuse and history shortcut')
vm.runInContext(`
show=films[0];episodes=[[1,1,show.name,90]];index=0;
save('server','nebula');launch();
assert.equal(new URL(frame.src).searchParams.get('lastserver'),'thunder');
assert.equal(new URL(frame.src).searchParams.get('muted'),'true');
const sourceEvent=id=>listeners.message({origin:originURL,source:frame.contentWindow,data:{type:'cinesrc:sourceused',sourceId:id}});
sourceEvent('thunder');assert.equal(activeSource,'thunder');
sourceEvent('nebula');assert(!frame);
const v={audioTracks:[{language:'rus',enabled:true},{language:'eng',enabled:false}],textTracks:[{kind:'subtitles',language:'ru',mode:'showing'},{kind:'captions',language:'en-US',mode:'disabled'}]};
forceEnglish(v);
assert(v.audioTracks[1].enabled&&!v.audioTracks[0].enabled);
assert.equal(v.textTracks[1].mode,'showing');assert.equal(v.textTracks[0].mode,'disabled');
assert(!englishTrack({language:'rus',label:'English'}));
assert(englishTrack({language:'en-GB'}));
`,context)
console.log('PASS 5.3 movie source preference, fallback rejection and native English tracks')
vm.runInContext(`
show=starter[0];episodes=tulsaEpisodes;index=19;tab=0;
save('last',idOf(episodes[index]));save(key(),120);remember();browse(true);
const cachedProgress=collection;
save(key(),135);remember();assert.strictEqual(collection,cachedProgress);
assert.equal(cardProgress(show).pos,135);
remember(true);assert(!collection);
`,context)
console.log('PASS 5.3.1 progress cache reuse and invalidation on list edits')
vm.runInContext(`
settings(10);handle(13);assert.equal(mode,'audio');handle(27);assert.equal(setting,10);browse(true);
const stereo={id:1,language:'en',channels:2,codec:'aac'};
const surround={id:2,language:'eng',channels:6,codec:'ec-3'};
const atmosTrack={...surround,id:3,label:'Dolby Atmos'};
const foreign={...atmosTrack,language:'ru'};
assert.strictEqual(pickAudio([foreign,stereo,surround]),surround);
assert.strictEqual(pickAudio([foreign,stereo,surround,atmosTrack]),atmosTrack);
assert(!formatTrack(surround).badge.includes('Atmos'));
assert(!formatTrack(surround).badge.includes('5.1'));
assert(formatTrack({...surround,layout:'5.1'}).badge.includes('5.1'));
avSettings.stereo='Off';assert.equal(pickAudio([foreign,stereo]),undefined);
avSettings.stereo='On';avSettings.surround='Prefer stereo';assert.strictEqual(pickAudio([stereo,atmosTrack]),stereo);
avSettings.surround='Best available';
assert(!receiverText({soundMode:'Surround'}).includes('5.1'));
assert(receiverText({inputChannels:'6'}).includes('6'));
show=films.find(x=>x.movie===3085);episodes=[[1,1,show.name,90]];index=0;
document.body.classList={add(){},remove(){}};
const delayed=[],oldTimer=setTimeout;
setTimeout=(f,ms)=>{if(ms===300)delayed.push(f)};
let streamEvents,selectedAudio=0,silent=false,stopped=false;
const avTracks=[{type:'AUDIO',index:0,extra_info:JSON.stringify(foreign)},{type:'AUDIO',index:1,extra_info:JSON.stringify({...surround,fourCC:'ec-3'})}];
window.webapis={avplay:{
 open(){},disableAudioStream(){silent=true},enableAudioStream(){silent=false},setDisplayRect(){},
 setListener(l){streamEvents=l},prepareAsync(f){f()},getDuration(){return 3600000},
 getTotalTrackInfo(){return avTracks},getCurrentStreamInfo(){return [avTracks[selectedAudio]]},
 setSelectTrack(k,id){selectedAudio=id},setSilentSubtitle(){},play(){},pause(){},stop(){stopped=true},close(){},
 seekTo(t,cb){cb()}
}};
blocked=false;confirmed=false;muted=false;
assert(samsungDirect(0));assert(silent);assert.equal(selectedAudio,1);delayed.shift()();assert(!silent);
assert(currentAudio().includes('Dolby Digital Plus'));
streamEvents.oncurrentplaytime(12000);assert.equal(time,12);
command('pause');assert(!playing);assert.equal(read(key()),'12');
command('play');assert(playing);closePlayer();assert(stopped);
streamEvents.oncurrentplaytime(90000);assert.equal(time,0);
const previous=direct;let recovered;
direct=(pos,htmlOnly)=>{recovered=[pos,htmlOnly]};
window.webapis.avplay.prepareAsync=(_,fail)=>fail();
samsungDirect(12);assert.deepEqual(recovered,[12,true]);assert(!frame);
direct=previous;setTimeout=oldTimer;
`,context)
console.log('PASS 6.1 English and surround selection, badges, receiver fields, AVPlay, resume, stale callback and fallback')
vm.runInContext(`
save('server','');actions();
const sourceButton=()=>choices.find(([label])=>label.startsWith('CineSrc'))[1]();
sourceButton();assert.equal(read('server'),'thunder');sourceButton();assert.equal(read('server'),'comet');
save('server','');retries=0;launch();sourceEvent('thunder');
listeners.message({origin:originURL,source:frame.contentWindow,data:{type:'cinesrc:error'}});
assert.equal(retries,1);assert.equal(new URL(frame.src).searchParams.get('lastserver'),'comet');
closePlayer();
`,context)
console.log('PASS 6.1 manual server cycle and automatic failover')
vm.runInContext(`
show=starter[0];episodes=tulsaEpisodes;index=0;save('server','');retries=0;
chooseProvider('Auto + VidSrc');launch(true);
assert.equal(new URL(frame.src).origin,originURL);
listeners.message({origin:originURL,source:frame.contentWindow,data:{type:'cinesrc:error'}});
assert(frame.alt);assert.equal(new URL(frame.src).origin,altOrigin);
assert.equal(new URL(frame.src).searchParams.get('ds_lang'),'en');
const altData={type:'PLAYER_EVENT',data:{player_info:{tmdb:mapped(show),season:1,episode:2},player_status:'playing',player_progress:34,player_duration:2000}};
const sendAlt=origin=>listeners.message({origin,source:frame.contentWindow,data:altData});
sendAlt(altOrigin);assert(!confirmed);
altData.data.player_info.episode=1;sendAlt(originURL);assert(!confirmed);
sendAlt(altOrigin);assert(confirmed);assert.equal(time,34);
closePlayer();
const loved={id:9999991,summary:'mafia and organized crime',name:'Test drama',genres:['Crime']};
const related62={...loved,id:9999992},different={...loved,id:9999993,genres:['Family'],summary:'gardening'};
const model=model62({sources:[{s:loved,n:12}]},false);
assert(rank62(related62,model,1)>rank62(different,model,1));
assert(evidence62.get(related62.id).includes('Test drama'));
tune62(show,'hide');assert.equal(scorePool([show],{sources:[],seen:new Set()}).length,0);
tune62(show,'clear');assert(!signals62[show.id]);
`,context)
console.log('PASS 6.2 provider fallback, origin and episode checks, playback events, recommendation evidence and hiding')
vm.runInContext(`
chooseProvider('CineSrc');launch(true);window.desk62={};
const desktopEvent=(type,currentTime)=>listeners.message({origin:originURL,source:frame.contentWindow,data:{type:'cinesrc:'+type,currentTime,duration:2000}});
desktopEvent('timeupdate',10);assert(!playing);
desktopEvent('timeupdate',11);desktopEvent('timeupdate',12);assert(playing);
desktopEvent('pause');assert(!playing);
desktopEvent('timeupdate',75);assert(!playing);
delete window.desk62;closePlayer();
`,context)
console.log('PASS 6.2.1 desktop playback detection with missing play event, explicit pause and isolated seek')
vm.runInContext(`
const packets622=[];
window.webkit={messageHandlers:{seriesDesktop:{postMessage:x=>packets622.push(x)}}};
window.desk62={rift:true,volume:()=>.1,work:()=>true,detail:()=>{},home:()=>{}};
show=starter[0];episodes=tulsaEpisodes;index=episodes.findIndex(e=>idOf(e)==='3-9');
chooseProvider('Auto');save(key(),324);save('duration-3-9',2318);save('server','comet');
assert.equal(plan622().order[0],'light');
save('settings.externalPlayer652','opera');
assert.deepEqual(plan622().order,['VidRift','thunder','light','VidSrc','comet']);
launch();
const start622=packets622[0];
assert.equal(start622.position,324);assert.equal(start622.autonext,false);
assert.equal(start622.path,'/embed2/tv/'+mapped(show)+'/3/9');
const event622=(t,opts={},session=frame.rift)=>riftEvent(session,{type:'vidrift:progress',id:mapped(show),season:3,episode:9,t,d:2316,...opts});
event622(324);event622(329,{episode:8});event622(329,{},-1);event622(0);
assert(!confirmed);assert.equal(position(episodes[index]),324);
event622(329);assert(confirmed);assert.equal(time,329);
event622(334);event622(339);event622(344);event622(345,{type:'vidrift:paused'});
assert(!playing);assert.equal(position(episodes[index]),345);
assert(nextSource622());assert.equal(resumeAt,345);assert.equal(new URL(frame.src).searchParams.get('lastserver'),'thunder');
assert(nextSource622());assert(frame.cine&&frame.opera);assert.equal(new URL(packets622.at(-1).cineURL).searchParams.get('lastserver'),'light');
assert(nextSource622());assert(frame.alt);assert(nextSource622());
assert.equal(new URL(frame.src).searchParams.get('lastserver'),'comet');assert(!nextSource622());
closePlayer();chooseProvider('VidRift');launch();event622(345,{d:2600});assert(!frame);assert.equal(position(episodes[index]),345);
assert.equal(read('server'),'comet');assert.equal(provider(),'VidRift');
delete window.desk62;delete window.webkit;
`,context)
console.log('PASS 6.2.2 VidRift resume, stale events, pause, Work, provider order, source switching, duration protection and preference isolation')
