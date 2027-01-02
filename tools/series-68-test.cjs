'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const {candidate,origins,selection,fixture,moving,retired}=require('./provider-lab.cjs');
const release=fs.readFileSync('TV/config.xml','utf8')+fs.readFileSync('TV/rift.html','utf8');
for(const [name,origin] of Object.entries(origins)){
 const movie=candidate(name,3085),tv=candidate(name,123,2,7,92);
 assert.equal(movie.origin,origin);assert.equal(tv.origin,origin);
 assert(!release.includes(origin));
 assert.throws(()=>candidate(name,1,1,null));
 assert.deepEqual(selection(['--provider='+name]),[name]);
 const tmdb=name==='AutoEmbed';
 const expected={Stellar:'/en/watch/embed/tv/123-2-7',Mapple:'/watch/tv/123-2-7',FMOV:'/embed/series/123/2/7',
  Gembed:'/embed/tv/123/2/7',Vidora:'/tv/123/2/7',Chillflix:'/embed/tv/123/2/7'};
 if(expected[name])assert.equal(tv.pathname,expected[name]);
 else assert(tv.pathname.endsWith(tmdb?'/tv/tmdb/123-2-7':'/tv/123/2/7'));
 assert(movie.pathname.endsWith(tmdb?'/movie/tmdb/3085':'/movie/3085'));
 if(name==='Videasy'||tmdb)assert.equal(tv.searchParams.get('ds_lang'),'en');
 if(['VixSrc','Gembed'].includes(name))assert.equal(tv.searchParams.get('lang'),'en');
 if(['Videasy','VidNest','VixSrc','Vidora','Stellar','Mapple','Chillflix'].includes(name))assert.equal(tv.searchParams.get('startAt'),'92');
 if(['VidKing','Gembed'].includes(name))assert.equal(tv.searchParams.get('progress'),'92');
}
for(const old of ['VidCore','VidLink','ScreenScape','VidSpark','EmbedWave']){
 assert.throws(()=>candidate(old,1));
}
assert.deepEqual(selection([]),Object.keys(origins).filter(name=>!Object.hasOwn(retired,name)));
for(const name of Object.keys(retired))assert(!selection([]).includes(name));
assert.throws(()=>selection(['--provider=https://example.com']));
assert.throws(()=>selection(['--provider=VidKing','--provider=VidNest']));
assert.deepEqual(fixture(['--movie=123']),[123]);
for(const id of ['','0','-1','1?','9007199254740992'])assert.throws(()=>fixture(['--movie='+id]));
for(const flag of ['--night','--episode=1:1:1','--movie=2'])assert.throws(()=>fixture(['--movie=1',flag]));
assert.deepEqual(fixture([]),[3085]);
assert.deepEqual(fixture(['--night']),[10331]);
assert.deepEqual(fixture(['--episode=123:2:7']),[123,2,7]);
for(const id of ['-2:1:3','1:0:1','1:2','1:2:1?a','999999999999999999:1:1'])assert.throws(()=>fixture(['--episode='+id]));
assert.throws(()=>fixture(['--episode=1:1:1','--night']));
assert.throws(()=>candidate('VidKing',0));
const a=[1920,1080,1,24];
assert(!moving(null,a));
assert(!moving(a,[1920,1080,2,24]));
assert(!moving(a,[1920,1080,300,42]));
assert(moving(a,[1920,1080,2,48]));
const shell=fs.readFileSync('TV/rift.html','utf8');
new vm.Script(shell.split('<script>')[1].split('</script>')[0]);
const sample=shell.slice(shell.indexOf('function sample67('),shell.indexOf('let config,booted'));
const context={config:{},socket:true,report:event=>assert.equal(event.values.length,8),paint(){}};
vm.runInNewContext(sample+';sample67([1920,1080,200,0,20,0,1,1,1,1,6])',context);
assert.match(context.video67,/English cue active/);
assert.match(context.video67,/6 ch/);
assert.doesNotMatch(context.video67,/Atmos|5\.1/);
vm.runInNewContext('sample67([1280,720,200,0,20,0,0,0,0,0,0])',context);
assert.match(context.video67,/unverified/);
console.log('PASS 6.8 candidate adapters, production isolation, Mac renderer syntax and caption diagnostics');
