const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const worker=fs.readFileSync('Cloud/worker/index.js','utf8');
const now=Date.parse('2026-03-05T12:00Z');
const context={Date:class extends Date{static now(){return now}},AbortController,setTimeout,clearTimeout,json:x=>x,
 fetch:async url=>({ok:true,json:async()=>{
  const airdate=url.split('date=')[1],day=Number(airdate.slice(-2));
  return (day===4?[1,2,3]:day===5?[2]:[1,2]).map(id=>({airdate,season:1,number:day,
   _embedded:{show:{id,name:'Sample '+id,image:{medium:'sample'}}}}));
 }})};
vm.runInNewContext(worker.slice(worker.indexOf('async function catalogue('))+';catalogue({})',context).then(feed=>{
 assert.deepEqual(Object.fromEntries(feed.series.map(s=>[s.id,s.airing])),{1:'2026-03-06',2:'2026-03-05',3:'2026-03-04'});
 console.log('PASS nearest airing, today and recent-only titles');
}).catch(e=>{console.error(e);process.exitCode=1});
const validTaste=vm.runInNewContext(worker.slice(worker.indexOf('function validTaste'),worker.indexOf('export default'))+';validTaste');
assert(validTaste({m123:{what:'more',until:0}}));
assert(!validTaste({m123:{what:'more',until:0,other:'no'}}));
assert(!validTaste({'settings.preview':{what:'more',until:0}}));
// An older device can read and write progress while a newer one syncs adjustments.
(async()=>{
 const library={'library.v1':JSON.stringify({1:{show:{id:1}}})};
 const current={...library,'settings.taste62':JSON.stringify({1:{what:'more',until:0}})};
 const ctx={JSON,json:x=>x,hash:async()=>'',Date};
 const api=vm.runInNewContext(worker.slice(worker.indexOf('async function api('),worker.indexOf('export default'))+';api',ctx);
 let inserted;
 const env={BOOT_HASH:'mock',DB:{prepare(q){
  return {bind(...args){if(q.startsWith('INSERT OR IGNORE'))inserted=JSON.parse(args[1]);return this},
   async first(){return q.includes('FROM devices')?{admin:0,seen:Date.now()}:{rev:1,payload:JSON.stringify(current)}},
   async run(){return {meta:{changes:1}}}};
 }}};
 const sync=opts=>api({headers:{get:()=> 'Bearer '+'a'.repeat(40)},text:async()=>JSON.stringify({op:'sync',...opts})},env);
 assert.deepEqual((await sync({rev:0})).data,library);
 assert.deepEqual((await sync({rev:0,taste:true})).data,current);
 await sync({rev:1,data:library});
 assert.deepEqual(inserted,current);
 console.log('PASS mixed-version read and write compatibility');
})().catch(err=>{console.error(err);process.exitCode=1});
