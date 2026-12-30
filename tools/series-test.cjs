const vm=require('vm'),fs=require('fs'),assert=require('assert');
const db={last:'19','position-3-1':'859','duration-3-1':'2875',auto:'false',quality:'1'};
for(let s of [1,2])for(let n=1;n<=(s===1?9:10);n++)db['watched-'+s+'-'+n]='1'
const listeners={},el=()=>({style:{},appendChild(){},querySelector:el,setAttribute(){},addEventListener(){},focus(){},remove(){},contentWindow:{postMessage(){}}});
const context=vm.createContext({localStorage:{getItem:k=>db[k]??null,setItem:(k,v)=>db[k]=String(v)},window:{addEventListener:(k,f)=>listeners[k]=f,focus(){}},document:{getElementById:el,querySelector:el,createElement:el,body:{...el(),insertBefore(){}},addEventListener(){}},setTimeout(){},clearTimeout(){},setInterval(){},clearInterval(){},URL,assert,listeners,db,performance,navigator:{onLine:true}});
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
