const fs=require('fs'),vm=require('vm'),assert=require('assert');
const ctx={};ctx.window=ctx;
for(const f of ['config','core'])vm.runInNewContext(fs.readFileSync('CustomHome/'+f+'.js','utf8'),ctx);
for(const [date,offset] of [['2026-12-28',2],['2026-07-14',3]])for(let h=0;h<24;h++){
 const c=ctx.Home.clock(new Date(Date.parse(date+'T00:25:00Z')+(h-offset)*3600000));
 assert.equal(c.time,(h%12||12)+':25');assert.equal(c.period,h<12?'AM':'PM')
}
console.log('48 clock cases passed')
