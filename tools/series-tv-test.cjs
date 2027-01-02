const vm=require('vm'),fs=require('fs'),assert=require('assert');
function run(test,quality,stored={}){
const db={last:'19','position-3-1':'859','duration-3-1':'2875',auto:'false',quality};
for(let s of [1,2])for(let n=1;n<=(s===1?9:10);n++)db['watched-'+s+'-'+n]='1'
Object.assign(db,stored);
const listeners={},el=()=>({style:{},appendChild(){},querySelector:el,setAttribute(){},addEventListener(){},focus(){},remove(){},contentWindow:{postMessage(){}}});
const context=vm.createContext({AbortController,console,localStorage:{getItem:k=>db[k]??null,setItem:(k,v)=>db[k]=String(v)},window:{tizen:{application:{}},addEventListener:(k,f)=>listeners[k]=f,focus(){}},document:{getElementById:el,querySelector:el,createElement:el,body:{...el(),insertBefore(){}},addEventListener(){}},setTimeout(fn,ms){return {fn,ms}},clearTimeout(){},setInterval(){},clearInterval(){},URL,assert,listeners,db,performance,URLSearchParams,navigator:{onLine:true}});
for(const f of ['episodes','covers','library','binge66','player','films','landscape','trailers','preview','hub','detail','experience','catalogue','discovery','activity','audio','avplay','discover62','providers','series','playback-ui','segments','cues'])vm.runInContext(fs.readFileSync('TV/'+f+'.js','utf8'),context,{filename:f+'.js'});
return vm.runInContext(test,context);
}

run(`
for(const old of ['VidRift','VidSrc','Auto + VidSrc','Auto','CineSrc']){
 save('settings.provider.'+show.id,old);
 assert.deepEqual(providers(),['Auto','CineSrc','Smart UHD','BingeAPI','Binge HD + CineSrc']);
 assert.equal(provider(),old==='CineSrc'?old:'Auto');
 const r=plan622();
 assert(r.order.every(id=>['light','comet'].includes(id)));
 launch();
 assert.equal(new URL(frame.src).origin,'https://cinesrc.st');
 for(let i=0;i<1;i++){
  assert(nextSource622(old==="CineSrc"));assert.equal(new URL(frame.src).origin,'https://cinesrc.st');
 }
 closePlayer();
}
show={movie:Object.keys(archive)[0]};
assert(providers().includes('Archive'));
chooseProvider('Archive');assert.equal(provider(),'Archive');assert.equal(plan622(),null);
console.log('PASS TV policy, old pins, switches and direct source');
`,'1');

run(`
save('server','thunder'); save('servers','["thunder","light","comet"]');
assert.deepEqual(servers(),['light','comet']);
assert.deepEqual(plan622().order,['light','comet']);
launch();
const reject=()=>listeners.message({origin:originURL,source:frame.contentWindow,data:{type:'cinesrc:sourceused',sourceId:'thunder'}});
assert.equal(new URL(frame.src).searchParams.get('lastserver'),'light');
reject();
assert.equal(new URL(frame.src).searchParams.get('lastserver'),'comet');
reject();
assert(!frame);
console.log('PASS Thunder removed from cached preferences and rejected twice without looping');
`,'1');

run(`
save('settings.provider.'+show.id,'Auto');
save('server','comet');assert.deepEqual(plan622().order,['comet']);save('server','');
launch();assert.equal(route622.at,0);
let t=Date.now();activeSource='light';confirmed=playing=true;time=158;
assert(!checkTVFlow(t));
for(let i=0;i<31;i++){time++;assert(!checkTVFlow(t+=1000))}
assert(frame.logged622);
playing=false;assert(!checkTVFlow(t+=14000));playing=true;assert(!checkTVFlow(t+=1000));
time+=50;assert(!checkTVFlow(t+=1000));
for(let i=0;i<4;i++)assert(!checkTVFlow(t+=1000));
time++;assert(!checkTVFlow(t+=1000));
for(let i=0;i<4;i++)assert(!checkTVFlow(t+=1000));
assert(checkTVFlow(t+=1000));assert(nextSource622());
assert.equal(route622.at,1);

assert.notEqual(plan622().order[0],sourceOrder()[0]);
closePlayer();launch();started=Date.now()-21000;checkProgress();assert.equal(route622.at,1);
console.log('PASS pin, steady playback, pause, seek, repeated stalls, source demotion, startup timeout');
`,'1');

run(`
index=recommendation();
assert.equal(qualityLabel(),'Smart HD');
const params=()=>new URL(frame.src).searchParams;
const event=(type,extra={})=>listeners.message({source:frame.contentWindow,origin:originURL,data:{type:'cinesrc:'+type,...extra}});
save('server','thunder');
save('settings.route624.'+show.id,JSON.stringify({comet:{ok:Date.now()}}));
launch();
assert.equal(params().get('quality'),'1080');assert.equal(params().get('lastserver'),'light');
assert.equal(params().get('t'),'859');
event('sourceused',{sourceId:'light'});event('play');
const tick=t=>event('timeupdate',{currentTime:t,duration:2875});
tick(859);tick(860);tick(863);
const rows=()=>Object.fromEntries(playbackDetails());
assert.equal(rows().Resolution,'Not reported');assert(rows().Quality.includes('1080p requested'));
handle(38);assert(infoPanel);handle(10009);assert(!infoPanel&&frame);
const old=frame;
command('pause');assert(!recoverHD('Buffering'));command('play');
frame.flow={tick:Date.now()-1050,pos:time,loss:7500,steady:0};checkProgress();
assert.notEqual(frame,old);assert.equal(params().get('t'),'863');assert.equal(params().get('quality'),'720');
assert.equal(params().get('lastserver'),'light');assert(rows()['HD adjustment'].includes('Buffering'));
listeners.message({source:old.contentWindow,origin:originURL,data:{type:'cinesrc:timeupdate',currentTime:1100,duration:2875}});
assert.equal(time,0);
started=Date.now()-21000;checkProgress();assert.equal(params().get('lastserver'),'comet');
assert.equal(params().get('quality'),'720');assert.equal(params().get('t'),'863');
assert(!recoverHD('Buffering'));closePlayer();
assert.equal(position(episodes[index]),863);
save('server','light');launch();assert.equal(params().get('quality'),'1080');
started=Date.now()-21000;checkProgress();assert.equal(params().get('quality'),'720');assert(!recoverHD('Buffering'));
closePlayer();cycleQuality();assert.equal(qualityLabel(),'480p');cycleQuality();assert.equal(qualityLabel(),'Auto');
launch();assert(!params().has('quality'));assert(!route622.hd);closePlayer();
frame={tagName:'VIDEO',videoHeight:1080,currentTime:8,buffered:{length:2,start:i=>[0,25][i],end:i=>[15,33][i]},audioTracks:[{enabled:true,language:'en',id:1}],streamMeta:[{id:1,codec:'EAC3',channels:6,layout:'5.1'}]};
assert.equal(rows().Buffered,'7 s ahead');assert.equal(rows().Resolution,'1080p');
assert(rows().Audio.includes('5.1'));assert(!rows().Audio.includes('Atmos'));
frame.currentTime=20;assert.equal(rows().Buffered,'0 s ahead');
console.log('PASS Smart HD, restart, resume, stale frames, pin, limits, labels, buffer gaps, audio and remote');
`,'0');

run(`
index=recommendation();
launch();
const initial=frame,early=watchdog,route=()=>[route622.order[route622.at],route622.hd];
assert.equal(early.ms,17000);
assert.match(loadingText(),/Starting Light.*1080p/);
started=Date.now()-17000;early.fn();checkProgress();
assert.equal(frame,initial);assert.deepEqual(route(),['light',1080]);
started=Date.now()-20000;checkProgress();
assert.deepEqual(route(),['light',720]);assert.match(loadingText(),/Retrying Light.*720p/);
early.fn();assert.deepEqual(route(),['light',720]);
started=Date.now()-21000;checkProgress();
assert.deepEqual(route(),['comet',720]);assert.match(loadingText(),/Trying Comet.*720p/);
assert.equal(lastTVSource(),'');
activeSource='comet';outcome622(true);assert.equal(lastTVSource(),'Comet');
closePlayer();launch();command('pause');const paused=frame;
started=Date.now()-30000;watchdog.fn();checkProgress();assert.equal(frame,paused);
closePlayer();
assert.equal(timeLeft(1,60),'< 1 min left');
assert.equal(timeLeft(0,60),'1 min left');
assert.equal(timeLeft(0,4980),'1h 23m left');
const previous=read('library.v1');
localStorage.setItem=()=>{throw Error('Storage full')};
assert(!save('library.v1','{}'));assert.equal(read('library.v1'),previous);
console.log('PASS Smart HD timer ordering, stale callback, pause, loading labels, time and quota');
`,'0');

run(`
(async()=>{
 let finish;
 request=()=>new Promise(resolve=>{finish=resolve});
 mode='keyboard';query='TEST';lookup();const pending=liveTimer.fn();
 cursor=38;searchKey(13);assert.equal(query,'');
 const cleared=hits;
 finish([{show:{id:123456,name:'Stale'}}]);await pending;
 assert.equal(hits,cleared);assert(!livePending);
 console.log('PASS Clear ignores late search results');
})()
`,'0').catch(error=>{console.error(error);process.exitCode=1});

run(`
(async()=>{
 fetch=async()=>({ok:false,status:404});
 await assert.rejects(request('missing'));assert(!apiOffline);
 fetch=async()=>({ok:false,status:503});
 await assert.rejects(request('unavailable'));assert(apiOffline);
 fetch=async()=>({ok:true,status:200,json:async()=>[]});
 await request('available');assert(!apiOffline);
 console.log('PASS missing title, API outage and recovery');
})()
`,'0').catch(error=>{console.error(error);process.exitCode=1});
run(`
let exited=0;tizen={application:{getCurrentApplication:()=>({exit:()=>exited++})}};
mode='home';tab=0;searchResults=null;lastBack=-1000;
routeKey(10009);assert.equal(mode,'exit');assert(!exitSelected);
routeKey(13);assert.equal(mode,'home');assert.equal(exited,0);
lastBack=-1000;routeKey(10009);routeKey(40);routeKey(27);assert.equal(mode,'home');assert.equal(exited,0);
lastBack=-1000;routeKey(10009);routeKey(40);routeKey(13);assert.equal(exited,1);
console.log('PASS safe exit and cancel');
`,'0')
run(`
const routeKey640='settings.route624.'+show.id;
save(routeKey640,JSON.stringify({light:{fail:Date.now()}}));
avSettings.memory='Off';
assert.equal(plan622().order[0],'light');
save('server','comet');assert.equal(plan622().order[0],'comet');
const feed={series:[],movies:[]};
frame={};assert.equal(refresh62(feed),false);frame=null;
assert.equal(refresh62(feed),true);assert.equal(refresh62(feed),false);
const picks=[1,2,3].map(id=>({s:{id,name:"Sample "+id,premiered:day62()},score:4}));
evidence62.clear();evidence62.set(1,'match');evidence62.set(2,'match');
assert.equal(newForYou(picks,[],new Set([2])).map(s=>s.id).join(), '1');
actions();actions(choices.findIndex(x=>x[0].startsWith('Similar titles')));
routeKey(13);assert.equal(mode,'tuning');routeKey(40);assert.equal(option,1);
`,'0');
run(`
{
 const sample={name:'Sample',id:912345,airing:day62(),episode:[3,2]};
 feed62.air=[sample];assert(!calendar65().length);
 vault[sample.id]={show:sample,saved:true,played:1};
 assert.equal(calendar65()[0].calendarLabel,'Today   ·   S3 E2');
 toggleContinue(sample);assert(!calendar65().length);toggleContinue(sample);
 save('maze:'+sample.id+':watched-3-2','1');assert(!calendar65().length);
 assert.match(storageSummary(),/MB local/);
 const video={audioTracks:[{language:'es',enabled:true}],textTracks:[{kind:'subtitles',language:'en',mode:'disabled'}],pause(){},play(){return Promise.resolve()}};
 frame=video;forceEnglish(video);assert(blocked&&video.muted);
 video.audioTracks.push({language:'en',enabled:false});forceEnglish(video);
 assert(!blocked&&video.audioTracks[1].enabled&&!video.audioTracks[0].enabled);
 assert.equal(video.textTracks[0].mode,'showing');
 confirmed=playing=true;lastSeek=-Infinity;time=10;
 for(let i=0;i<6;i++)measureSession(i*1000);
 assert.equal(frame.stalls65,1);
 playing=false;measureSession(6000);playing=true;lastSeek=7000;
 for(let i=7;i<=10;i++)measureSession(i*1000);
 assert.equal(frame.stalls65,1);
}
`,'0');
console.log('PASS calendar filtering, cleanup, language recovery and wait measurements');
run(`
{
 const sample={id:999995,name:'Example',genres:['Crime']};
 const empty={sources:[]};
 feedback[sample.id]={show:sample,vote:-2};
 assert(hiddenTitle(sample));
 assert.equal(model62(empty,false).index.size,0);
 feedback[sample.id].vote=-1;
 assert(model62(empty,false).genres.get('Crime')<0);
 delete feedback[sample.id];
 const group=[1,2,3,4,5,6].map(id=>({id}));
 const scores=new Map(group.map((s,i)=>[s.id,{s,score:10-.1*i,source:i<2?1:i+1,reason:i<3?'crime':'other'+i}]));
 const result=firstScreen(group.slice(),scores);
 assert.equal(result[0].id,1);assert.equal(result[1].id,4);
 assert.equal(new Set(result.map(s=>s.id)).size,6);
 assert.equal(firstScreen([group[0]],scores).length,1);
 shelves=[['Top picks for you',[starter[0]]]];row=col=0;
 ratings(starter[0]);assert.equal(ratingOptions()[6][0],'hide');
 ratingIndex=6;ratingKey(13);
 assert(hiddenTitle(starter[0]));assert(!feedback[starter[0].id]);
 tab=5;shelves=shelvesForHome();row=shelves.findIndex(x=>x[0]==='Adjusted recommendations');
 assert(row>=0);ratings(starter[0]);ratingIndex=7;ratingKey(13);
 assert(!hiddenTitle(starter[0]));
}
`,'0');
console.log('PASS title-only exclusions, negative inference, first screen and reversible TV controls');

run(`
(async()=>{
 const calls=[],timers=[];
 setTimeout=(fn,ms)=>{
  if(ms<10000)fn();
  else if(ms!==12000)timers.push({fn,ms});
 };
 const bad=status=>({ok:false,status});
 const ok=data=>({ok:true,status:200,json:async()=>data});
 const episodes=[{season:1,number:1,name:'Pilot',airdate:'2020-01-01'}];
 const mock=list=>{calls.length=0;fetch=async url=>{calls.push(url);return list.shift()}};
 mode='guide';historyShows.length=0;
 for(const id of Object.keys(vault))delete vault[id];
 vault[42]={played:true,show:{id:42}};
 updates[42]={cast:['Actor'],creators:['Writer']};
 mock([bad(500),bad(500),ok(episodes)]);
 await refresh(true);
 assert.equal(calls.length,3);assert.equal(calls[0],calls[1]);assert(calls[2].endsWith('/shows/42/episodes'));
 assert.equal(updates[42].latest[2],'Pilot');
 assert.equal(updates[42].cast[0],'Actor');assert.equal(updates[42].creators[0],'Writer');assert(!apiOffline);
 mock([bad(503),ok({id:42,_embedded:{episodes}})]);
 await refresh(true);assert.equal(calls.length,2);
 const previous=JSON.stringify(updates[42]);
 mock([bad(500),bad(502),bad(500)]);await refresh(true);
 assert(!apiOffline);assert.equal(timers.length,1);assert.equal(JSON.stringify(updates[42]),previous);
 mock([bad(404)]);await refresh(true);assert.equal(calls.length,1);
 mock([{...bad(429),headers:{get:()=> '120'}}]);await refresh(true);
 assert.equal(calls.length,1);assert(waitUntil-Date.now()>110000);assert(!apiOffline);
 waitUntil=0;
 fetch=async()=>{frame={};return bad(500)};
 assert.equal(await showUpdate(42),null);frame=null;
 vault[43]={played:true,show:{id:43}};
 failedSince=Date.now()-40000;mock(Array(6).fill(bad(503)));
 await refresh(true,true);assert(apiOffline);
 mock([ok({id:42,_embedded:{episodes}}),bad(404)]);
 await refresh(true);assert(!apiOffline);
 console.log('PASS show retry, episode fallback, cached credits, rate limits, playback deferral and outage recovery');
})()
`,'0').catch(error=>{console.error(error);process.exitCode=1});

run(`
index=episodes.findIndex(e=>idOf(e)==='3-1');
save(key(),'123');save('duration-3-1','2800');
chooseProvider('Smart UHD');launch();
const url=new URL(frame.src);
assert.equal(url.origin,BINGE_ORIGIN);
assert.equal(url.pathname,'/embed/tv/153312/3/1');
assert(url.searchParams.get('servers').startsWith('95,87,'));
const original=frame.contentWindow,commands=[];
original.postMessage=(data,origin)=>{assert.equal(origin,BINGE_ORIGIN);commands.push(data)};
const emit=(event,info,origin=BINGE_ORIGIN,source=original)=>listeners.message({origin,source,data:{source:BINGE_SOURCE_TAG,event,info}});
emit('duration',2800,originURL);emit('duration',2800,BINGE_ORIGIN,{});
assert(!ready);assert(!commands.length);
emit('serverchange','Regulus');emit('duration',2800);emit('duration',2800);
assert.equal(commands.filter(m=>m.command==='seek'&&m.value===123).length,1);
emit('time',0);emit('time',1);emit('time',800);emit('ended');
assert(!confirmed);assert.equal(position(episodes[index]),123);
emit('play');emit('time',124);emit('time',125);assert(confirmed);
command('pause');emit('pause');lastMove-=30000;checkProgress();assert(frame.binge);
command('play');emit('play');emit('error','unavailable');frame.binge.errorAt-=5000;
checkProgress();assert.equal(route622.at,1);assert.equal(resumeAt,122);
assert.equal(new URL(frame.src).searchParams.get('lastserver'),'light');
emit('time',127);assert.equal(time,0);
assert(nextSource622());assert.equal(route622.at,1);assert(route622.pending);
route622.lastSwitch-=9000;checkProgress();assert.equal(route622.at,2);
assert(nextSource622(true));assert.equal(new URL(frame.src).searchParams.get('quality'),'720');
closePlayer();
chooseProvider('BingeAPI');launch();
handleBinge({source:BINGE_SOURCE_TAG,event:'duration',info:999});
assert(!frame);assert.equal(position(episodes[index]),125);
`,'0');
console.log('PASS Smart UHD trusted frame, resume, pause, failure, debounce, duration and 720p recovery');

// Simulate a process restart by loading every script again with only persisted storage.
const prepare66=`
index=episodes.findIndex(e=>idOf(e)==='3-9');
chooseProvider('Smart UHD');
const message66=(event,info)=>handleBinge({source:BINGE_SOURCE_TAG,event,info});
const play66=()=>{
 launch(true);message66('serverchange','Yildun');message66('duration',2300);message66('play');
 for(let t=100;t<=117;t++)message66('time',t);
 assert(confirmed);
};
`;
const persisted66=run(prepare66+`
play66();closePlayer();
assert.equal(position(episodes[index]),117);
db
`,'0');
run(prepare66+`
assert.equal(plan622().bingeIds[0],87);
const historyKey='settings.binge66.'+show.id;
const old=read(historyKey);
avSettings.memory='Off';assert.equal(plan622().bingeIds[0],95);
play66();reportBinge();assert.equal(read(historyKey),old);closePlayer();
avSettings.memory='On';show=films[0];chooseProvider('Smart UHD');
assert.equal(plan622().bingeIds[0],95);
`,'0',persisted66);
const reported66=run(prepare66+`
play66();reportBinge();
assert.equal(route622.at,1);
assert.equal(new URL(frame.src).searchParams.get('sub_lang'),'en');
closePlayer();db
`,'0',persisted66);
run(prepare66+`
assert.equal(plan622().bingeIds.at(-1),87);
assert.equal(plan622().bingeIds[0],95);
`,'0',reported66);
console.log('PASS persisted success, disabled memory, title isolation and reported server demotion');

run(prepare66+`
play66();
const ep=episodes[index],savedKey=storageKey(key());
const sent=[];globalThis.tizen=window.tizen;window.tizen.messageport={requestTrustedRemoteMessagePort:(app,port)=>{
 assert.equal(app,'PelmHome01.CustomHome');assert.equal(port,'TulsaProgress');
 return {sendMessage:msg=>sent.push(JSON.parse(msg[0].value))};
}};
let removed=false;
frame.remove=()=>{removed=true;assert.equal(db[savedKey],'117')};
message66('error','transient');frame.binge.errorAt-=4000;checkProgress();
assert(removed);assert.equal(position(ep),117);assert.equal(resumeAt,114);
assert.equal(sent.at(-1).key,idOf(ep));
assert.equal(plan622().bingeIds.at(-1),87);
assert.equal(new URL(frame.src).searchParams.get('t'),'114');
assert.equal(new URL(frame.src).searchParams.get('sub_lang'),'en');
assert.match(loadingText(),/Optimising playback/);assert.equal(loading.hidden,false);
handleCineEvent({type:'cinesrc:play'});assert(loading.hidden);
handleCineEvent({type:'cinesrc:timeupdate',currentTime:114,duration:0});
assert(!confirmed);assert.equal(position(ep),117);
handleCineEvent({type:'cinesrc:timeupdate',currentTime:120,duration:2301});
assert(confirmed);assert.equal(storageKey(key()),savedKey);
assert.equal(position(ep),120);
assert(nextSource622());assert(route622.pending);assert.equal(route622.at,1);
checkProgress();assert.equal(route622.at,1);
route622.lastSwitch-=8100;checkProgress();assert.equal(route622.at,2);
assert.equal(new URL(frame.src).searchParams.get('sub_lang'),'en');
assert.equal(resumeAt,117);
handleCineEvent({type:'cinesrc:timeupdate',currentTime:118,duration:2600});
assert(blocked);assert(!confirmed);assert.equal(position(ep),120);
handleCineEvent({type:'cinesrc:ended'});assert.equal(storageKey(key()),savedKey);
closePlayer();
`,'0');
console.log('PASS confirmed checkpoint before teardown, rewind, caption request, overlay, debounce, duration, Custom Home and history identity');

run(`
quality=0;chooseProvider('Auto');launch();
const first=frame;
started=Date.now()-8000;checkProgress();assert.equal(frame,first);
started=Date.now()-12100;checkProgress();
assert.equal(route622.at,1);assert.equal(route622.order[1],'comet');
const second=frame;
started=Date.now()-13000;handleCineEvent({type:'cinesrc:ready'});checkProgress();
assert.equal(frame,second);closePlayer();
chooseProvider('Smart UHD');launch();
started=Date.now()-8000;checkProgress();assert(frame.binge);
nextSource622(true);assert.equal(route622.at,1);
route622.lastSwitch-=13000;started=Date.now()-13000;checkProgress();
assert.equal(route622.at,2);
activeSource='comet';started=Date.now()-13000;checkProgress();assert.equal(route622.at,2);
closePlayer();
`,'0');
console.log('PASS silent CineSrc timeout respects ready, server and BingeAPI signals');

run(`
chooseProvider('Binge HD + CineSrc');launch();
assert.equal(new URL(frame.src).searchParams.get('servers'),'85,87');
for(const server of ['light','comet']){
 assert(nextSource622(true));
 const p=new URL(frame.src).searchParams;
 assert.equal(p.get('quality'),'1080');assert.equal(p.get('lastserver'),server);
 assert.equal(p.get('sub_lang'),'en');
}
assert.equal(route622.at,route622.order.length-1);
closePlayer();
`,'0');

run(prepare66+`
chooseProvider('Binge HD + CineSrc');
play66();persist();assert.equal(plan622().bingeIds[0],87);
const checkpoint=vault[show.id].checkpoint67;
assert.equal(checkpoint.position,117);assert.equal(checkpoint.server,87);
lastMove-=11000;message66('buffering',true);checkProgress();
assert(frame.binge);assert.equal(new URL(frame.src).searchParams.get('servers'),'85');
assert.equal(new URL(frame.src).searchParams.get('sub_lang'),'en');
assert.equal(resumeAt,114);assert.equal(read(key()),117);
message66('serverchange','Markab');message66('duration',2300);message66('play');
message66('time',114);message66('time',116);
route622.lastSwitch-=9000;lastMove-=11000;message66('buffering',true);checkProgress();
assert(!frame.binge);assert.equal(new URL(frame.src).searchParams.get('lastserver'),'light');
assert.equal(new URL(frame.src).searchParams.get('quality'),'1080');
assert.equal(route622.order.join(','),'binge,binge,light,comet');
closePlayer();assert(!durable(recentKey67));assert(!durable('playback.limit67'));
`,'0');
run(`
chooseProvider('Binge HD + CineSrc');launch();
const f=frame;started=Date.now()-8600;checkBinge();assert(frame===f);
started-=1000;checkBinge();assert(frame!==f);assert.equal(route622.at,1);
closePlayer();
avSettings.target67='Strict Full HD';launch();assert(!frame);
avSettings.target67='Smart Full HD';chooseProvider('Smart UHD');launch();
assert.equal(route622.order.join(','),'binge,light,comet');closePlayer();
avSettings.target67='Data Saver';chooseProvider('Auto');launch();
assert.equal(new URL(frame.src).searchParams.get('quality'),'720');closePlayer();
assert.equal(englishCaption67([{label:'English forced'},{label:'English SDH'},{label:'English'}]).label,'English');
assert.equal(englishCaption67([{language:'ru',label:'English'}]),undefined);
`,'0');
run(`
chooseProvider('Binge HD + CineSrc');launch();
playing=confirmed=true;time=2;lastSeek=-Infinity;
let now=100000;
const tick67=()=>monitor67(now+=1000);
tick67();
for(let i=0;i<2;i++){tick67();tick67();assert(!tick67());time+=3;tick67()}
tick67();tick67();assert(tick67());assert.equal(frame.stalls65,3);
frame.intentionalPause=true;for(let i=0;i<60;i++)assert(!tick67());
frame.intentionalPause=false;time++;assert(!tick67());
for(let i=0;i<25;i++){
 frame.logged67=false;record67('Played');
}
assert.equal(sessions67().length,20);assert(!read(recentKey67).includes('https:'));
const previous=read(recentKey67);avSettings.memory='Off';frame.logged67=false;record67('Failed');assert.equal(previous,read(recentKey67));
closePlayer();
`,'0');
run(`
index=episodes.findIndex(e=>idOf(e)==='3-5');assert(index>=0);
const imdb=show.externals.imdb,id=idOf(episodes[index]);
segmentIndex[imdb][id]=[10,40,910,1000,0];
options.introMode='Auto skip';options.count=8;auto=true;
launch(true);let seeks=0;
frame.contentWindow.postMessage=m=>{if(m.command==='seek')seeks++};
time=15;duration=1000;confirmed=playing=true;refreshCue();refreshCue();assert.equal(seeks,1);
skipUntil=0;time=911;refreshCue();assert.equal(frame.count67,919);assert(!done(episodes[index]));
handleCue(27);time=921;refreshCue();assert.equal(idOf(episodes[index]),id);
closePlayer();launch(true);time=911;duration=1000;confirmed=playing=true;
segmentIndex[imdb][id][4]=955;refreshCue();assert(!frame.count67);
segmentIndex[imdb][id][4]=0;refreshCue();assert(frame.count67);time=920;refreshCue();
assert.equal(idOf(episodes[index]),'3-6');closePlayer();
`,'0');
console.log('PASS 6.7 pair recovery, adaptive timers, quality, English tracks, rolling waits, private ring and precise cues');

run(`
avSettings.routing66='Maximum quality';
chooseProvider('Auto');
assert.deepEqual(plan622().order,['binge','light','comet']);
assert.equal(plan622().bingeIds[0],95);
const entry={title:show.id,at:Date.now(),episode:idOf(episodes[index]),reason:'Played',audio:1,cc:1};
save(recentKey67,JSON.stringify([{...entry,id:'light',height:1080,startup:1200},{...entry,id:87,height:2160,startup:9000}]));
assert.equal(plan622().bingeIds[0],87);
assert.equal(plan622().order[0],'binge');
avSettings.routing66='Fast start';
assert.equal(plan622().order[0],'light');
launch();
assert.equal(route622.silent68,6000);
assert.equal(new URL(frame.src).searchParams.get('quality'),'1080');
assert.equal(new URL(frame.src).searchParams.get('sub_lang'),'en');
started=Date.now()-6200;checkProgress();assert(frame.binge);
assert(route622.silent68>6000);
closePlayer();
avSettings.routing66='Smart';
save(recentKey67,JSON.stringify([{...entry,id:'light',cc:2,height:2160,startup:1000}]));
assert.equal(plan622().order.at(-1),'light');
avSettings.memory='Off';assert.equal(plan622().order[1],'light');
save('playback.limit67',Date.now()+10000);
assert.deepEqual(plan622().order,['light','comet']);
save('playback.limit67',0);
avSettings.routing66='Manual';avSettings.server66='Comet';
launch();assert.equal(new URL(frame.src).searchParams.get('lastserver'),'comet');
assert(!nextSource622(true));assert(!nextSource622());
handleCineEvent({type:'cinesrc:sourceused',sourceId:'light'});assert(!frame);
avSettings.server66='Yildun';
launch();assert.deepEqual(route622.bingeIds,[87]);
assert(!nextSource622());closePlayer();
chooseProvider('Binge HD + CineSrc');assert(plan622().pair67);
`);
console.log('PASS 6.8 Samsung modes, learning, language penalty, cooldown, timer, locks and title overrides');
