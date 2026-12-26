const vm=require('vm'),fs=require('fs'),assert=require('assert');
const db={last:'19','position-3-1':'859','duration-3-1':'2875',auto:'false',quality:'1'};
for(let s of [1,2])for(let n=1;n<=(s===1?9:10);n++)db['watched-'+s+'-'+n]='1'
const listeners={},el=()=>({style:{},appendChild(){},querySelector:el,setAttribute(){},addEventListener(){},focus(){},remove(){},contentWindow:{postMessage(){}}});
const context=vm.createContext({localStorage:{getItem:k=>db[k]??null,setItem:(k,v)=>db[k]=String(v)},window:{addEventListener:(k,f)=>listeners[k]=f,focus(){}},document:{getElementById:el,querySelector:el,createElement:el,body:{...el(),insertBefore(){}},addEventListener(){}},setTimeout(){},clearTimeout(){},setInterval(){},clearInterval(){},URL,assert,listeners,db,performance,navigator:{onLine:true}});
for(const f of ['episodes','covers','library','player','films','landscape','trailers','preview','hub','detail','experience','catalogue','discovery','activity','series','playback-ui'])vm.runInContext(fs.readFileSync('TV/'+f+'.js','utf8'),context,{filename:f+'.js'});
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
