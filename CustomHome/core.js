/* Pure ranking, composition, persistence validation and locale functions. */
(function(H){
 const ids=H.config.apps.map(a=>a.id), defaults=H.config.defaults;
 H.validate = function(raw){
  if(!raw||typeof raw!=='object'||Array.isArray(raw))throw Error('Invalid settings document');
  if(raw.schema>H.config.schema)throw Error('This settings file is from a newer version');
  const p=Object.assign({},defaults,raw.settings||{});
  const ranges={windowDays:[1,90],frequencyWeight:[0,1],halfLife:[1,30],brightness:[15,85],iconSize:[75,125],animation:[0,400],debounce:[0,1000],crossfade:[0,1500],rotation:[3,60],clockSize:[50,100],weatherRefresh:[15,120]};
  Object.entries(ranges).forEach(([k,[lo,hi]])=>{p[k]=Number.isFinite(+p[k])?Math.max(lo,Math.min(hi,+p[k])):defaults[k]});
  const enums={mode:['hybrid','recent','frequent','manual'],hdmi:['auto','always','hidden'],accent:['white','blue','amber'],font:['sans','serif'],highlight:['outline','underline'],weatherMode:['sample','live']};
  Object.entries(enums).forEach(([k,v])=>{if(!v.includes(p[k]))p[k]=defaults[k]});
  ['slideshow','clockVisible','artworkEnabled','forecast','alwaysLabels'].forEach(k=>{p[k]=typeof p[k]==='boolean'?p[k]:defaults[k]});
  ['hidden','manual'].forEach(k=>{p[k]=Array.from(new Set(Array.isArray(p[k])?p[k].filter(x=>ids.includes(x)):[]))});
  p.dockMembers=Array.from(new Set(Array.isArray(p.dockMembers)?p.dockMembers.filter(id=>ids.includes(id)):[])).slice(0,9);
  p.pins=Array.isArray(p.pins)?p.pins.filter(x=>x&&x.id!=='ps5'&&ids.includes(x.id)&&Number.isInteger(x.slot)&&x.slot>=0&&x.slot<8):[];
  const usedIds=new Set(),usedSlots=new Set();p.pins=p.pins.filter(x=>{if(usedIds.has(x.id)||usedSlots.has(x.slot))return false;usedIds.add(x.id);usedSlots.add(x.slot);return true}).map(x=>({id:x.id,slot:x.slot}));
  if(!ids.includes(p.lastTile))p.lastTile='netflix';
  const usage={};Object.entries(raw.usage||{}).forEach(([id,v])=>{if(!ids.includes(id)||!v||!Array.isArray(v.events))return;usage[id]={events:v.events.filter(t=>Number.isFinite(t)&&t>0&&t<=Date.now()+60000).slice(-2000)}});
  return {schema:H.config.schema,settings:p,usage,fixtureHistory:raw.fixtureHistory===true};
 };
 H.Store = class{
  constructor(storage){this.storage=storage;this.warning='';try{const v=storage.getItem(H.config.storageKey);this.data=H.validate(v?JSON.parse(v):{});}catch(e){this.data=H.validate({});this.warning='Saved data could not be read. Defaults loaded; original data retained until you save.';this.corrupt=true;}}
  save(){try{if(this.corrupt){const old=this.storage.getItem(H.config.storageKey);if(old)this.storage.setItem(H.config.storageKey+'.backup',old);this.corrupt=false;}this.storage.setItem(H.config.storageKey,JSON.stringify(this.data));return true;}catch(e){this.warning='Storage unavailable or full. Changes work for this session only.';return false;}}
  launch(id,now=Date.now()){const v=this.data.usage[id]||(this.data.usage[id]={events:[]});v.events=v.events.filter(t=>now-t<90*86400000);v.events.push(now);this.data.settings.lastTile=id;this.save();}
  resetUsage(){this.data.usage={};this.data.fixtureHistory=false;this.save();}
 };
 H.rank=function(items,prefs,usage,previous=[],now=Date.now()){
  const window=prefs.windowDays*86400000;
  const metrics=new Map(items.map(a=>{const times=(usage[a.id]?.events||[]).filter(t=>now-t<window&&t<=now);return[a.id,{count:times.length,last:times.length?Math.max(...times):0}]}));
  const max=Math.max(1,...Array.from(metrics.values(),x=>x.count));
  const index=(list,id)=>{const i=list.indexOf(id);return i<0?999:i};
  return [...items].sort((a,b)=>{
   const x=metrics.get(a.id),y=metrics.get(b.id);
   const score=m=>prefs.frequencyWeight*Math.log1p(m.count)/Math.log1p(max)+(1-prefs.frequencyWeight)*(m.last?Math.pow(2,-(now-m.last)/86400000/prefs.halfLife):0);
   let d=0;if(prefs.mode==='manual')d=index(prefs.manual,a.id)-index(prefs.manual,b.id);
   if(prefs.mode==='recent')d=y.last-x.last;if(prefs.mode==='frequent')d=y.count-x.count||y.last-x.last;if(prefs.mode==='hybrid')d=score(y)-score(x);
   return d||index(previous,a.id)-index(previous,b.id)||index(H.config.seedOrder,a.id)-index(H.config.seedOrder,b.id)||a.id.localeCompare(b.id);
  });
 };
 H.pcEligible=(prefs,source)=>prefs.hdmi==='always'||(prefs.hdmi==='auto'&&source.connected&&source.signal!==false);
 H.compose=function(prefs,usage,source,previous=[],now=Date.now()){
  // Membership is persistent; usage changes order, never replaces a retained tile.
  if(prefs.dockMembers?.length){const members=[...new Set(prefs.dockMembers)].map(id=>H.config.apps.find(a=>a.id===id)).filter(Boolean).slice(0,9);return H.rank(members,prefs,usage,previous.length?previous:prefs.dockMembers,now);}
  const pc=H.pcEligible(prefs,source)&&!prefs.hidden.includes('pc');
  const eligible=H.config.apps.filter(a=>a.id!=='ps5'&&!prefs.hidden.includes(a.id)&&(a.id!=='pc'||pc));
  const ranked=H.rank(eligible,prefs,usage,previous,now), row=Array(8).fill(null);
  let pins=prefs.pins.filter(p=>eligible.some(a=>a.id===p.id));
  // Eight app pins cannot exclude an eligible PC. Temporarily overflow the
  // lowest-ranked pinned app; retain its saved pin for when PC is absent.
  if(pc&&pins.length===8&&!pins.some(p=>p.id==='pc')){const overflow=[...ranked].reverse().find(a=>pins.some(p=>p.id===a.id));pins=pins.filter(p=>p.id!==overflow.id);}
  pins.forEach(p=>{row[p.slot]=eligible.find(a=>a.id===p.id)});
  const pinnedIds=pins.map(p=>p.id);
  let candidates=ranked.filter(a=>!pinnedIds.includes(a.id));
  // Inclusion is mandatory when eligible; position still follows rank or an explicit pin.
  let selected=candidates.slice(0,8-pins.length);
  if(pc&&!pinnedIds.includes('pc')&&!selected.some(a=>a.id==='pc')){
   if(selected.length)selected.pop();selected.push(eligible.find(a=>a.id==='pc'));
   selected=ranked.filter(a=>selected.some(s=>s.id===a.id));
  }
  for(let i=0;i<8;i++)if(!row[i])row[i]=selected.shift()||{id:'empty:'+i,label:'Add app',kind:'empty',brand:'empty',mark:'+'};
  const consoleTile=H.config.apps.find(a=>a.id==='ps5');if(consoleTile&&!prefs.hidden.includes('ps5'))row.push(consoleTile);
  return row;
 };
 H.clock=function(now){const parts=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Riga',year:'numeric',month:'numeric',day:'numeric',weekday:'short',hour:'numeric',minute:'2-digit',hour12:true}).formatToParts(now);const v=Object.fromEntries(parts.map(x=>[x.type,x.value]));const weekdays={Sun:'Svētdiena',Mon:'Pirmdiena',Tue:'Otrdiena',Wed:'Trešdiena',Thu:'Ceturtdiena',Fri:'Piektdiena',Sat:'Sestdiena'};return{time:(Number(v.hour)%12||12)+':'+v.minute,period:v.dayPeriod.toUpperCase(),date:Number(v.day)+' '+['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'][Number(v.month)-1]+' '+weekdays[v.weekday]};};
})(Home);
