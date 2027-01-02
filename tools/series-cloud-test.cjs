const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const source=fs.readFileSync('TV/sync.js','utf8');
const item={show:{name:'Sample'},saved:true,played:1,next:{where:'Episode 1'}};
const initial={'library.v1':JSON.stringify({1:item}),'feedback.v1':'{}','netflix.v1':'{ "10": {}, "1": {} }','maze:1:position-1-1':'40'};
let rev=1,data=initial,offline=false;
function client(){
 const storage=Object.assign(Object.create({
  setItem(k,v){this[k]=v},getItem(k){return this[k]??null},removeItem(k){delete this[k]}
 }),{'cloud.device':'mock','settings.preview':'off','migration.v1':'1'});
 const w={addEventListener(){},updateSyncBadge(status){w.badge=status}};
 const context={window:w,localStorage:storage,document:w,location:{reload(){}},frame:null,mode:'home',
  AbortController,setInterval(){},setTimeout(){},clearTimeout(){},durable:k=>!k.startsWith('cloud.'),
  async fetch(_,params){
   if(offline)throw Error();
   const request=JSON.parse(params.body);
   let reply={rev};
   if(request.rev!==rev)reply.data=data;
   else if(request.data){data=request.data;reply={accepted:true,rev:++rev}}
   return {ok:true,json:async()=>reply};
  }};
 vm.runInNewContext(source,context);
 return {sync:w.SeriesCloud.sync,storage,context};
}
(async()=>{
 const unpaired=client();
 delete unpaired.storage['cloud.device'];
 await unpaired.sync();assert.equal(unpaired.storage['cloud.baseline'],undefined);
 const tv=client(),mac=client();
 await tv.sync();await mac.sync();
 assert.equal(mac.storage['maze:1:position-1-1'],'40');
 tv.storage['settings.binge66.1']='{"95":{"failed":true,"at":1}}';
 tv.storage['settings.av']='{"memory":"On"}';
 mac.storage['settings.binge66.1']='{"95":{"failed":false,"at":2}}';
 offline=true;
 tv.storage['library.v1']=JSON.stringify({1:{...item,saved:false}});
 tv.storage['feedback.v1']=JSON.stringify({1:{vote:2}});
 await tv.sync();assert.equal(rev,1);assert.match(tv.context.window.badge,/^Offline/);
 offline=false;
 mac.storage['library.v1']=JSON.stringify({1:{...item,played:2,next:{where:'Episode 2'}}});
 mac.storage['maze:1:position-1-1']='80';
 await mac.sync();await tv.sync();await tv.sync();
 assert.equal(JSON.parse(data['library.v1'])[1].saved,false);
 assert.equal(JSON.parse(data['library.v1'])[1].played,2);
 assert.equal(tv.storage['maze:1:position-1-1'],'80');
 assert(!('settings.binge66.1' in data));assert(!('settings.av' in data));
 assert.equal(JSON.parse(mac.storage['settings.binge66.1'])[95].failed,false);
 assert.equal(JSON.parse(tv.storage['settings.binge66.1'])[95].failed,true);
 assert.equal(tv.storage['netflix.v1'],initial['netflix.v1']);
 mac.context.frame={};await mac.sync();assert.equal(mac.storage['feedback.v1'],'{}');
 assert.match(mac.context.window.badge,/^Pending/);
 mac.context.frame=null;await mac.sync();
 // A real page reload runs sync again after applying the merged library.
 await mac.sync();assert.match(mac.context.window.badge,/^Synced/);
 assert.equal(JSON.parse(mac.storage['feedback.v1'])[1].vote,2);
 assert.equal(mac.storage['settings.preview'],'off');
 assert(!Object.keys(data).some(k=>/^(cloud|migration|settings)/.test(k)));
 tv.storage['maze:1:position-1-1']='90';mac.storage['maze:1:position-1-1']='50';
 await tv.sync();await mac.sync();assert.equal(mac.storage['maze:1:position-1-1'],'90');
 const rejected=client();
 for(const [status,label] of [[413,"Library too large"],[400,"Invalid library"],[401,"Access denied"]]){
  rejected.context.fetch=async()=>({ok:false,status});
  await rejected.sync();assert.equal(rejected.context.window.badge,label);
 }
 console.log('PASS offline recovery, two-way merge, stale conflicts, playback deferral, settings isolation');
})().catch(err=>{console.error(err);process.exitCode=1});
const merge=require('../TV/sync.js');
const taste='settings.taste62';
const a={1:{what:'more',until:0}},b={m2:{what:'less',until:0}};
const together=merge({}, {[taste]:JSON.stringify(a)}, {[taste]:JSON.stringify(b)});
assert.deepEqual(JSON.parse(together[taste]),{...a,...b});
assert.equal(merge(together,{[taste]:'{}'},together)[taste],'{}');

{
 const merge=require('../TV/sync.js');
 const row=(at,position,saved=true)=>({'library.v1':JSON.stringify({1:{...item,saved,played:at,checkpoint67:{at,episode:'1-1',position,duration:2000}}}),'maze:1:position-1-1':String(position)});
 const base=row(1,10),fresh=row(5,20),stale=row(3,180,false);
 for(const [a,b] of [[fresh,stale],[stale,fresh]]){
  const merged=merge(base,a,b),record=JSON.parse(merged['library.v1'])[1];
  assert.equal(merged['maze:1:position-1-1'],'20');assert.equal(record.saved,false);
  assert.equal(record.checkpoint67.at,5);
 }
 console.log('PASS 6.7 intentional rewind wins while independent list changes survive');
}
