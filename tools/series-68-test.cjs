'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const {candidate,origins}=require('./provider-lab.cjs');
const release=fs.readFileSync('TV/config.xml','utf8')+fs.readFileSync('TV/rift.html','utf8');
for(const [name,origin] of Object.entries(origins)){
 const movie=candidate(name,3085),tv=candidate(name,123,2,7,92);
 assert.equal(movie.origin,origin);assert.equal(tv.origin,origin);
 assert(!release.includes(origin));
 assert.throws(()=>candidate(name,1,1,null));
 if(name==='ScreenScape'){
  assert.equal(tv.searchParams.get('lan'),'eng');assert.equal(tv.searchParams.get('e'),'7');
 }else assert(tv.pathname.endsWith('/tv/123/2/7'));
 if(['VidSpark','VidCore','VidLink'].includes(name))assert.equal(tv.searchParams.get('startAt'),'92');
}
assert.throws(()=>candidate('invalid',1));
assert.throws(()=>candidate('VidLink',0));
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
