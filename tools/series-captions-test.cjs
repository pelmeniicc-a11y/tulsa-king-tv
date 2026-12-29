const vm=require('vm'),fs=require('fs'),assert=require('node:assert/strict');
const sends=[],node={},ctx={node,server:'rigel',document:{querySelector:()=>node},send:(k,a)=>{if(k==='set')sends.push(a.subtitle)},paint(){},wake(){},captions:'',setTimeout(cb){ctx.timer=()=>{ctx.timer=null;cb()};return 1},clearTimeout(){ctx.timer=null}};
const code=fs.readFileSync('TV/rift.html','utf8').split('<script>')[1].split('</script>')[0];
new vm.Script(code);
vm.runInNewContext(code.slice(code.indexOf('const cc='),code.indexOf('function selectable')),ctx);
const state=(tracks=[],subtitle='off')=>ctx.reconcileCC({duration:600,subtitles:tracks,subtitle});
state();ctx.timer();assert.equal(sends.length,0);
const tracks=[{value:'fr',label:'French'},{value:'en-US',label:'English'}];
state(tracks);ctx.timer();assert.equal(sends.at(-1),'en-US');
state(tracks,'en-US');assert.equal(node.textContent,'CC English');assert(!ctx.timer);
ctx.server='other';state([{value:7,label:'English (SDH)'}]);ctx.timer();assert.equal(sends.at(-1),7);
state(tracks,'en-US');node.onclick();state(tracks);assert.equal(node.textContent,'CC off');node.onclick();
for(let i=0;i<6;i++){ctx.timer();state(tracks)}
assert.equal(node.textContent,'CC retry');assert(!ctx.timer);
state([{value:'en',label:'English'}]);ctx.timer();assert.equal(sends.at(-1),'en');
console.log('PASS variants, late tracks, confirmed selection, server change, manual off, bounded retry and recovery')
const audioSends=[];
const audioCtx={server:'test',audio:'',send(k,v){if(k==='set')audioSends.push(v.audio)},
 setTimeout(cb){audioCtx.tick=cb;return 1},clearTimeout(){audioCtx.tick=null}};
vm.runInNewContext(code.slice(code.indexOf('let audioKey'),code.indexOf('function selectable')),audioCtx);
const playerState=audio=>audioCtx.reconcileAudio({duration:600,audios:[{label:'English',value:'en'},{label:'Spanish',value:'es'}],audio});
playerState('es');audioCtx.tick();playerState('en');
assert.equal(audioCtx.tick,null);assert.match(audioCtx.audio,/reported/);
for(let n=0;n<4;n++){playerState('es');audioCtx.tick()}
playerState('es');assert.equal(audioSends.length,5);assert.match(audioCtx.audio,/unconfirmed/);
audioCtx.reconcileAudio({audios:[]});assert.match(audioCtx.audio,/unverified/);
console.log('PASS English audio recovery after reset and retry limit');
