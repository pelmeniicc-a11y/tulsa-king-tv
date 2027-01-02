const vm=require('vm'),fs=require('fs'),assert=require('assert');
const db={last:'19','position-3-1':'859','duration-3-1':'2875',auto:'false',quality:'0'};
for(let s of [1,2])for(let n=1;n<=(s===1?9:10);n++)db['watched-'+s+'-'+n]='1'
const listeners={},el=()=>({style:{},appendChild(){},querySelector:el,setAttribute(){},addEventListener(){},focus(){},remove(){},contentWindow:{postMessage(){}}});
const packets=[];const context=vm.createContext({packets,localStorage:{getItem:k=>db[k]??null,setItem:(k,v)=>db[k]=String(v)},window:{webkit:{messageHandlers:{seriesDesktop:{postMessage:x=>packets.push(x)}}},addEventListener:(k,f)=>listeners[k]=f,focus(){}},document:{getElementById:el,querySelector:el,createElement:el,body:{...el(),insertBefore(){}},addEventListener(){}},setTimeout(){},clearTimeout(){},setInterval(){},clearInterval(){},URL,assert,listeners,db,performance,URLSearchParams,navigator:{onLine:true}});
for(const f of ['episodes','covers','library','binge66','player','films','landscape','trailers','preview','hub','detail','experience','catalogue','discovery','activity','audio','avplay','franchises','discover62','providers','series','playback-ui','segments','cues'])vm.runInContext(fs.readFileSync('TV/'+f+'.js','utf8'),context,{filename:f+'.js'});
vm.runInContext(`
window.desk62={rift:true,volume:()=>.1,work:()=>true,detail:()=>{},home:()=>{}};
show=starter[0];episodes=tulsaEpisodes;index=recommendation();
assert.equal(qualityLabel(),'Smart HD');chooseProvider('Auto');save('settings.riftWindow','opera');launch();
assert(frame.cine&&!frame.opera);assert.equal(new URL(packets.at(-1).cineURL).searchParams.get('lastserver'),'light');
assert(nextSource622());
const start=packets.at(-1);assert(!start.opera&&start.smart&&start.quality==='1080'&&!start.autonext);
assert.equal(start.position,859);
const session=frame.rift;
const progress=t=>riftEvent(session,{type:'vidrift:progress',id:mapped(show),season:3,episode:1,t,d:2875});
progress(859);progress(864);assert(confirmed);
lastMove=Date.now()-16500;checkProgress();assert.equal(route622.hd,720);
assert.equal(frame.rift,session);assert.equal(packets.at(-2).packet.label,'720p');
riftEvent(session,{type:'local:quality',value:'1080'});assert.equal(qualityLabel(),'1080p');
riftEvent(session-1,{type:'local:quality',value:'480'});assert.equal(qualityLabel(),'1080p');
riftEvent(session,{type:'local:quality',value:'Smart HD'});
assert(nextSource622(true));assert.equal(resumeAt,864);assert.equal(new URL(frame.src).searchParams.get('quality'),'1080');
assert(recoverHD('Buffering'));assert.equal(resumeAt,864);assert.equal(new URL(frame.src).searchParams.get('quality'),'720');
closePlayer();assert.equal(position(episodes[index]),864);
`,context)
const html=fs.readFileSync('TV/rift.html','utf8');
new vm.Script(html.split('<script>')[1].split('</script>')[0]);
console.log('PASS Mac Smart HD, in-app default, Work, session guard, live quality, fallback, resume and player syntax')
vm.runInContext(`
chooseProvider('CineSrc');save('server','light');launch();
assert(frame.cine&&!frame.opera);assert.equal(new URL(packets.at(-1).cineURL).searchParams.get('lastserver'),'light');
closePlayer();save('settings.externalPlayer652','opera');launch();
assert(frame.cine&&frame.opera);const lightSession=frame.rift;
const lightURL=new URL(packets.at(-1).cineURL);
assert.equal(lightURL.searchParams.get('lastserver'),'light');
assert.equal(lightURL.searchParams.get('t'), '864');
riftEvent(lightSession-1,{type:'cinesrc:close'});assert(frame.cine);
riftEvent(lightSession,{type:'cinesrc:ready'});
assert.equal(packets.at(-1).packet.command,'play');
riftEvent(lightSession,{type:'cinesrc:timeupdate',currentTime:870,duration:2875});
assert(confirmed);riftEvent(lightSession,{type:'local:error'});
assert(!frame.rift);assert.equal(new URL(frame.src).searchParams.get('t'),'870');
closePlayer();
`,context)
console.log('PASS Light in app, explicit external opt-in, resume, stale session, commands, WebKit fallback');
vm.runInContext(`
const parent=seriesIndex62.get(59344);
const child={...parent,id:85216,name:'Frisco King',rating:{average:2.2},premiered:'2020-01-01'};
const other={...child,id:999999,name:'Unrelated',rating:{average:8.5}};
feedback[parent.id]={show:parent,vote:2};
const taste=profile([]);
assert.equal(scorePool([child,other],taste)[0].s.id,child.id);
assert.equal(reason(child),'Same franchise  /  Tulsa King');
taste.seen.add(child.id);assert.equal(scorePool([child],taste).length,0);
taste.seen.delete(child.id);feedback[child.id]={show:child,vote:-1};
assert.equal(scorePool([child],taste).length,0);
delete feedback[child.id];assert.equal(scorePool([{...child,premiered:'2999-01-01'}],taste).length,0);
`,context)
console.log('PASS franchise ranking and watched, disliked, unreleased exclusions');
vm.runInContext(`
const linked=(a,b)=>franchiseKeys(a).some(k=>franchiseKeys(b).includes(k));
const wick=filmIndex.get('m245891');
assert(wick&&franchiseKeys(wick).some(k=>k.startsWith('fw')));
const added=(movie,name,creator,summary='')=>({movie,id:'m'+movie,name,creator,summary,genres:['Drama'],premiered:'2020-03-01'});
const original=added(90000001,'Sample Title','First Author');
const sequel=added(90000002,'Sample Title II','First Author');
const unrelated=added(90000003,'Sample Title III','Other Author');
const spin=added(90000004,'Other Story','Other Author','A spin-off of Tulsa King.');
const sameNumber=added(153312,'Unrelated Story','Another Author');
const remake=added(90000005,'Same Name','First Author');
const remake2=added(90000006,'Same Name','First Author');
refresh62({series:[],movies:[original,sequel,unrelated,spin,sameNumber,remake,remake2]});
assert(linked(original,sequel));assert(!linked(original,unrelated));
assert(linked(parent,spin));assert(!linked(parent,sameNumber));
assert(!linked(remake,remake2));
assert.equal(diverse([{s:parent,score:10},{s:spin,score:9},{s:unrelated,score:8}]).length,2);
assert.equal(scorePool([spin],profile([])).length,1);
assert(reason(spin).startsWith('Same franchise'));
const n=franchiseKeys(sequel).length;
refresh62({series:[],movies:[sequel]});assert.equal(franchiseKeys(sequel).length,n);
`,context)
console.log('PASS offline IDs, cross-media links, feed updates, duplicate names, credit checks and diversity');

vm.runInContext(`
const parts=films.filter(s=>s.name.startsWith('Fear Street:'));
assert(parts.length>=3);
for(const film of parts){
 const row=franchiseTitles(film);
 assert(!row.some(x=>x.id===film.id));
 assert(parts.every(x=>x===film||row.some(t=>t.id===x.id)));
 assert.equal(new Set(row.map(x=>x.id)).size,row.length);
}
assert(franchiseTitles(parent).some(s=>s.id===spin.id));
assert(franchiseTitles(spin).some(s=>s.id===parent.id));
assert.equal(franchiseTitles(unrelated).length,0);
`,context)
console.log('PASS franchise detail rows, cross-media navigation and deduplication');
vm.runInContext(`
const finale=filmIndex.get('m181812');
const released=franchiseTitles(finale);
const byStory=storySort(finale,released);
assert.equal(released[0].id,'m11');
assert.deepEqual(byStory.titles.filter(s=>s.name.startsWith('Star Wars: Episode ')).map(s=>s.id),
 ['m1893','m1894','m1895','m11','m1891','m1892','m140607','m181808']);
assert.equal(byStory.titles.length,released.length);
assert.equal(new Set(byStory.titles).size,released.length);
assert(!byStory.titles.includes(finale));
assert.equal(storySort(original,[sequel]),null);
const extraTitle={id:'m9999998'};
const mixed=storySort(finale,[extraTitle,...released]);assert.equal(mixed.titles[mixed.placed],extraTitle);
`,context)
console.log('PASS storyline sorting, unchanged release order, unknown titles and unavailable timelines');
vm.runInContext(`
show=starter[0];episodes=tulsaEpisodes;index=0;
save('settings.externalPlayer652','opera');
chooseProvider('Binge HD + CineSrc');
assert.equal(plan622().bingeIds.join(','),'85,87');
assert.equal(plan622().order.join(','),'binge,light,comet');
chooseProvider('Smart HD + Binge');launch();
const open66=packets.at(-1);
assert(!open66.opera&&frame.binge);
assert(new URL(open66.bingeURL).searchParams.get('servers').startsWith('86,'));
const packet66={type:'local:binge',packet:{source:BINGE_SOURCE_TAG,event:'duration',info:2800}};
riftEvent(frame.rift-1,packet66);assert(!ready);
riftEvent(frame.rift,packet66);assert(ready);
riftEvent(frame.rift,{type:'local:report'});assert(frame.cine);
closePlayer();
`,context);
console.log('PASS Mac embedded BingeAPI, session isolation and CineSrc fallback');

// Exercise the actual embedded-player page, including its trusted-frame checks.
{
 const elements={},events={};
 const element=()=>({style:{},contentWindow:{},setAttribute(){},appendChild(){}});
 const doc={querySelector:s=>elements[s]??=element(),createElement:element,body:element(),head:element()};
 const page=vm.createContext({document:doc,URL,URLSearchParams,setTimeout(){},clearTimeout(){},addEventListener:(k,f)=>events[k]=f});
 vm.runInContext(html.split('<script>')[1].split('</script>')[0],page);
 vm.runInContext(`socket={readyState:1,send(){}};
 start({cineURL:'https://cinesrc.st/embed/movie/603?sub_lang=en',quality:'1080',optimising:true})`,page);
 const banner=elements['#optimising'];
 assert.equal(banner.hidden,false);
 const packet={origin:'https://cinesrc.st',source:{},data:{type:'cinesrc:play'}};
 events.message(packet);assert.equal(banner.hidden,false);
 events.message({...packet,source:elements.iframe.contentWindow});
 assert.equal(banner.hidden,true);
}
console.log('PASS Mac recovery notice ignores stale players and clears on playback');
vm.runInContext(`
save('settings.externalPlayer652','');
chooseProvider('Smart HD + Binge');launch();nextSource622(true);
assert(frame.cine);const silentSession=frame.rift;
route622.lastSwitch-=13000;started=Date.now()-13000;checkProgress();
assert.equal(route622.at,2);assert.equal(route622.order[2],'comet');
riftEvent(silentSession,{type:'cinesrc:play'});assert(!playing);
closePlayer();
`,context);
console.log('PASS mixed Mac route skips a silent Light embed without reopening it');

vm.runInContext(`
if(frame)closePlayer();
chooseProvider('Binge HD + CineSrc');launch();
const id67=frame.rift;
riftEvent(id67-1,{type:'local:limited67',seconds:120});assert(frame.binge);
riftEvent(id67,{type:'local:limited67',seconds:120});assert(frame.cine);
assert.equal(plan622().order.join(','),'light,comet');closePlayer();
save('playback.limit67',Date.now()-1);launch();assert(frame.binge);
confirmed=playing=true;lastSeek=-Infinity;duration=2875;time=864;
samplePlayback67([1,2]);assert(!frame.media67);
const original67=frame;
for(let i=0;i<6;i++)samplePlayback67([1920,1080,110,1,i,1,1,1]);
assert.equal(frame,original67);
for(let i=1;i<=5;i++)samplePlayback67([1920,1080,110,1,2*i+6,0,1,1]);
assert.notEqual(frame,original67);assert.equal(sessions67()[0].reason,'Picture');closePlayer();
`,context);
console.log('PASS 6.7 rate limit cooldown, stale-session isolation and frozen-frame recovery');

vm.runInContext(`
chooseProvider('Auto');avSettings.target67='Smart Full HD';avSettings.memory='Off';
assert.equal(avPref('routing66'),'Fast start');
assert.equal(plan622().order[0],'light');
launch();confirmed=playing=true;lastSeek=-Infinity;time=864;duration=2875;frame.firstMotion=Date.now()-30000;
for(let i=0;i<6;i++)samplePlayback67([1920,800,100+i,0,2*i,0,1,1]);
assert(frame.cine);
for(let i=0;i<5;i++)samplePlayback67([1280,720,200+i,0,2*i+13,0,1,1]);
assert(frame.binge);assert.equal(resumeAt,861);closePlayer();
avSettings.routing66='Fast start';avSettings.server66='Markab';
launch();
assert(frame.binge);assert(!route622.bingeIds.includes(95));
assert.equal(route622.silent68,6000);
started=Date.now()-6500;frame.binge.buffering=true;
checkProgress();assert(frame.binge);
frame.binge.buffering=false;checkProgress();
assert(frame.cine);assert.equal(new URL(packets.at(-1).cineURL).searchParams.get('sub_lang'),'en');
assert.equal(new URL(packets.at(-1).cineURL).searchParams.get('quality'),'1080');
closePlayer();
avSettings.routing66='Manual';avSettings.server66='Light';
launch();assert(frame.cine);assert(!nextSource622(true));
riftEvent(frame.rift,{type:'local:error'});assert(!frame);
avSettings.routing66='Smart';avSettings.memory='On';avSettings.server66='Auto';
const stat={at:Date.now(),title:show.id,id:'light',startup:1500,reason:'Played',height:1080,cc:1,audio:1};
assert(rank68('light',[stat],'Smart')>rank68('light',[{...stat,waitMs:9500}],'Smart'));
assert.equal(rank68('light',[{...stat,title:'unrelated'}],'Smart'),0);
assert(rank68('light',[{...stat,audio:2}],'Fast start')<0);
`,context);
console.log('PASS 6.8 Mac routing, buffering grace, manual lock and ranking isolation');
vm.runInContext(`
show=films.find(s=>s.movie===3085);episodes=[[1,1,'Lab',92]];index=0;
avSettings.routing66='Fast start';avSettings.memory='Off';chooseProvider('Auto');launch();
const before68=frame.rift;
riftEvent(before68,{type:'cinesrc:sourceused',sourceId:'nebula'});
assert(frame.binge);assert.equal(route622.at,1);
riftEvent(before68,{type:'cinesrc:timeupdate',currentTime:580,duration:1900});
assert(!confirmed);assert(!position(episodes[0]));
closePlayer();
`,context);
console.log('PASS 6.8 unapproved CineSrc redirect stays muted and advances without saving');
