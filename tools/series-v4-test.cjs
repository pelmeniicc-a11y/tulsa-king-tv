const vm=require('vm'),fs=require('fs'),assert=require('assert');
const db={last:'19','position-3-1':'859','duration-3-1':'2875',auto:'false',quality:'1'};
for(let s of [1,2])for(let n=1;n<=(s===1?9:10);n++)db['watched-'+s+'-'+n]='1'
const listeners={},el=()=>({style:{},appendChild(){},querySelector:el,setAttribute(){},addEventListener(){},focus(){},remove(){},contentWindow:{postMessage(){}}});
const context=vm.createContext({localStorage:{getItem:k=>db[k]??null,setItem:(k,v)=>db[k]=String(v)},window:{addEventListener:(k,f)=>listeners[k]=f,focus(){}},document:{getElementById:el,querySelector:el,createElement:el,body:{...el(),insertBefore(){}},addEventListener(){}},setTimeout(){},clearTimeout(){},setInterval(){},clearInterval(){},URL,assert,listeners,db,performance,navigator:{onLine:true}});
for(const f of ['episodes','covers','library','player','films','landscape','trailers','preview','hub','detail','experience','series','playback-ui'])vm.runInContext(fs.readFileSync('TV/'+f+'.js','utf8'),context,{filename:f+'.js'});
vm.runInContext(`
assert.equal(episodes.filter(done).length,19);assert.equal(recommendation(),19);assert.equal(quality,1);assert(!auto);
handle(13);assert.equal(index,19);assert.equal(position(episodes[index]),859);handle(39);handle(39);handle(13);assert.equal(mode,'actions');handle(27);assert.equal(mode,'guide');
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
query='ZZZZNONEXISTENT';lookup();assert.equal(hits.length,0);
assert.equal(mode,'keyboard');assert(emptyItem('New',[])[0].empty);
options.progress='Minimal';enter(starter[0]);launch();tick(100);
playerState(true);assert(timeline.hidden);showBar(1);assert(!timeline.hidden);
jump(1,false);const firstJump=pendingSeek;
for(let i=0;i<3;i++){lastRepeat=Date.now()-300;jump(1,true)}
assert.equal(pendingSeek-firstJump,60);closePlayer();
`,context)
console.log('PASS recent searches, clear, empty results, minimal progress and repeat acceleration')
