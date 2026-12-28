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
