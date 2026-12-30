const vm=require('vm'),fs=require('fs'),assert=require('assert');
const ctx=vm.createContext({console,assert,URL,URLSearchParams});
vm.runInContext(fs.readFileSync('TV/binge66.js','utf8'),ctx,{filename:'binge66.js'});

function run(label,fn){ fn(); console.log('PASS '+label); }

run('BingeAPI URL builder mandatory params',()=>{
  const url=ctx.buildBingeURL(27205,null,null,{});
  const u=new URL(url);
  assert.equal(u.origin,'https://bingeapi.st');
  assert.equal(u.pathname,'/embed/movie/27205');
  for (const [k,v] of [['sub_lang','en'],['sub_os','1'],['resume','0'],['autonext','0'],['episodes','0'],['download','0']]) assert.equal(u.searchParams.get(k),v,k);
});

run('BingeAPI URL builder TV path + servers + color',()=>{
  const url=ctx.buildBingeURL(1396,1,1,{servers:[95,87],color:'00aaff',autoplay:false,title:false});
  const u=new URL(url);
  assert.equal(u.pathname,'/embed/tv/1396/1/1');
  assert.equal(u.searchParams.get('servers'),'95,87');
  assert.equal(u.searchParams.get('color'),'00aaff');
  assert.equal(u.searchParams.get('autoplay'),'0');
  assert.equal(u.searchParams.get('title'),'0');
});

run('BingeAPI event parsing',()=>{
  assert.deepEqual(ctx.parseBingeEvent({source:'bingeapi_player',event:'play',info:null}),{type:'binge:play'});
  assert.deepEqual(ctx.parseBingeEvent({source:'bingeapi_player',event:'time',info:12.5}),{type:'binge:timeupdate',currentTime:12.5});
  assert.deepEqual(ctx.parseBingeEvent({source:'bingeapi_player',event:'duration',info:3600}),{type:'binge:duration',duration:3600});
  assert.deepEqual(ctx.parseBingeEvent({source:'bingeapi_player',event:'buffering',info:true}),{type:'binge:buffering',buffering:true});
  assert.deepEqual(ctx.parseBingeEvent({source:'bingeapi_player',event:'serverchange',info:'Regulus'}),{type:'binge:serverchange',server:'Regulus'});
  assert.deepEqual(ctx.parseBingeEvent({source:'bingeapi_player',event:'error',info:'no sources'}),{type:'binge:error',message:'no sources'});
  assert.equal(ctx.parseBingeEvent({source:'other',event:'play'}),null);
  assert.equal(ctx.parseBingeEvent(null),null);
});

run('BingeAPI command mapping',()=>{
  assert.deepEqual(ctx.bingeCommand('play'),'play' && {command:'play'});
  assert.deepEqual(ctx.bingeCommand('seek',120),{command:'seek',value:120});
  assert.deepEqual(ctx.bingeCommand('setMuted',true),{command:'mute'});
  assert.deepEqual(ctx.bingeCommand('setMuted',false),{command:'unmute'});
  assert.deepEqual(ctx.bingeCommand('setVolume',0.5),{command:'volume',value:50});
  assert.deepEqual(ctx.bingeCommand('setVolume',80),{command:'volume',value:80});
  assert.equal(ctx.bingeCommand('nope'),null);
});

run('Quality state labels honest',()=>{
  // 4K server => capable-uhd, never verified-uhd from API
  assert.equal(ctx.bingeQualityState(95),ctx.QUALITY_STATE.CAPABLE_UHD);
  assert.equal(ctx.bingeQualityLabel(ctx.bingeQualityState(95)),'4K capable');
  assert.equal(ctx.bingeQualityState(86),ctx.QUALITY_STATE.UNKNOWN);
  assert.equal(ctx.bingeQualityLabel(ctx.QUALITY_STATE.UNKNOWN),'Quality unknown');
  assert.equal(ctx.bingeQualityLabel(ctx.QUALITY_STATE.VERIFIED_UHD),'4K verified');
  assert.equal(ctx.bingeQualityLabel(ctx.QUALITY_STATE.CAPABLE_UHD),'4K capable');
});

run('Duration gate',()=>{
  assert(ctx.durationOk(1000,1010));
  assert(!ctx.durationOk(1000,1200));
  assert(ctx.durationOk(null,1200)); // no info -> don't block
  assert(ctx.durationOk(1000,null));
});

run('Cross-provider recovery debounce',()=>{
  assert.equal(ctx.canSwitch(10000,0,0),true);
  assert.equal(ctx.canSwitch(5000,0,0),true); // first switch always allowed (no prior)
  assert.equal(ctx.canSwitch(10000,5000,0),false);
  assert.equal(ctx.canSwitch(20000,5000,0),true);
  assert.equal(ctx.canSwitch(20000,5000,ctx.MAX_SWITCHES_PER_SESSION),false);
});

run('Smart UHD chain order (Samsung)',()=>{
  const c=ctx.buildSmartChain('smart-uhd','auto','samsung');
  // first candidates are BingeAPI 4K preferred
  assert.equal(c[0].provider,'bingeapi'); assert.equal(c[0].server,95);
  assert.equal(c[1].provider,'bingeapi'); assert.equal(c[1].server,87);
  // includes cinesrc light/comet at end
  const last=c[c.length-2]; const last2=c[c.length-1];
  assert.equal(last.provider,'cinesrc'); assert.equal(last.server,'light');
  assert.equal(last2.provider,'cinesrc'); assert.equal(last2.server,'comet');
  // no duplicates
  const keys=c.map(x=>x.provider+':'+x.server);
  assert.equal(new Set(keys).size,keys.length);
});

run('Smart UHD chain Mac max 1080p excludes 4K',()=>{
  const c=ctx.buildSmartChain('smart-uhd','auto','mac');
  assert(!c.some(x=>x.provider==='bingeapi' && ctx.BINGE_4K_SERVERS.includes(x.server)));
  // still has HD binge + cinesrc
  assert(c.some(x=>x.provider==='cinesrc' && x.server==='light'));
});

run('Provider mode filtering',()=>{
  const b=ctx.buildSmartChain('auto','bingeapi','samsung');
  assert(b.every(x=>x.provider==='bingeapi'));
  const ci=ctx.buildSmartChain('auto','cinesrc','samsung');
  assert(ci.every(x=>x.provider==='cinesrc'));
});

run('Server capability labels',()=>{
  assert.match(ctx.serverCapabilityLabel('bingeapi',95),/Regulus — 4K capable · HEVC · HLS · subs · multi audio/);
  assert.match(ctx.serverCapabilityLabel('bingeapi',88),/Nashira — 4K capable/);
  assert.equal(ctx.serverCapabilityLabel('cinesrc','light'),'CineSrc Light — HD · Previously reliable');
  assert.equal(ctx.serverCapabilityLabel('cinesrc','comet'),'CineSrc Comet — HD');
});

run('BingeAPI server table integrity',()=>{
  assert(ctx.BINGE_4K_SERVERS.length===6);
  assert(ctx.BINGE_4K_PREFERRED.includes(95) && ctx.BINGE_4K_PREFERRED.includes(87));
  assert.match(ctx.bingeCapabilityLabel(ctx.bingeServerById(95)),/Startup varies/);
  assert(ctx.bingeServerById(95).name==='Regulus');
  assert(ctx.bingeServerById(999)===null);
});


run('Tizen navigation, CSP, script order and Mac sandbox',()=>{
  const config=fs.readFileSync('TV/config.xml','utf8');
  const index=fs.readFileSync('TV/index.html','utf8');
  const mac=fs.readFileSync('TV/rift.html','utf8');
  const hosts=config.match(/<tizen:allow-navigation>([^<]+)</)[1].split(/\s+/);
  assert.deepStrictEqual(hosts,['cinesrc.st','bingeapi.st']);
  assert(config.includes('<access origin="https://bingeapi.st" subdomains="false"/>'));
  for(const page of [config,mac]){
    assert(page.match(/frame-src ([^;]+)/)[1].split(/\s+/).includes(ctx.BINGE_ORIGIN));
  }
  assert(index.includes('src="binge66.js"')&&index.indexOf('binge66.js')<index.indexOf('player.js'));
  assert(mac.includes("player.setAttribute('sandbox','allow-scripts allow-same-origin allow-presentation')"));
  assert(!mac.includes('allow-popups'));
});
run('Unknown events log metadata only, malformed values fail closed',()=>{
 const saved=ctx.console,logs=[];
 ctx.console={debug:(...args)=>logs.push(args)};
 try{
  assert.equal(ctx.parseBingeEvent({source:'bingeapi_player',event:'futureEvent',info:'private payload'}),null);
  assert.equal(logs.length,1);assert(!JSON.stringify(logs).includes('private payload'));
  for(const event of ['time','duration','serverchange','error']){
   assert.equal(ctx.parseBingeEvent({source:'bingeapi_player',event,info:{toString:null}}),null);
  }
 }finally{ctx.console=saved}
 assert(ctx.durationOk(600,630));assert(!ctx.durationOk(600,631));
 assert(ctx.durationOk(3600,3690));assert(!ctx.durationOk(3600,3691));
 assert.equal(ctx.RECOVERY_DEBOUNCE_MS,8000);assert.equal(ctx.MAX_SWITCHES_PER_SESSION,4);
});
