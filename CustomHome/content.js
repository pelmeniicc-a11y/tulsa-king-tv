/* Local content metadata only. No provider sessions, scraping or account access. */
(function(H){
 'use strict';
 const key='custom-home.content.v1',types=['unknown','movie','series','video','track','album','programme','wallpaper'];
 const seed=[
 ['netflix','Dark','A disappearance reveals connections spanning generations in a German town.','series','mystery,drama'],
 ['netflix','Mindhunter','Two FBI agents investigate the psychology of serial killers.','series','crime,drama'],
 ['go3','Rīgas sargi','A Latvian historical drama set during the struggle for Riga in 1919.','movie','history,drama'],
 ['tet','Dvēseļu putenis','A young Latvian rifleman confronts the upheaval of the First World War.','movie','history,drama'],
 ['youtube','Big Buck Bunny','Blender Foundation · Open film, 2008','video','animation,comedy'],
 ['spotify','Sleep','Max Richter · Album, 2015','album','classical,ambient'],
 ['hbo','The Last of Us','Two survivors cross a world transformed by an outbreak.','series','drama,adventure'],
 ['disney','The Mandalorian','A lone bounty hunter journeys through the outer reaches of the galaxy.','series','adventure,science fiction']
 ].map((x,i)=>({id:'seed-'+i,appId:x[0],title:x[1],description:x[2],type:x[3],tags:x[4].split(',').filter(Boolean),priority:0,source:x[0]==='youtube'?'Curated example · © 2008 Blender Foundation · CC BY 3.0 · peach.blender.org':'Curated example · availability in Latvia not verified',file:x[0]==='youtube'?'bbb.jpg':undefined}));
 function clean(raw){
  if(!raw||!H.config.apps.some(a=>a.id===raw.appId))throw Error('Choose a known application');
  const str=(v,n=500)=>typeof v==='string'?v.trim().slice(0,n):'';
  const title=str(raw.title,180);if(!title)throw Error('Title is required');
  const date=v=>{if(!v)return '';const d=new Date(v);if(!Number.isFinite(+d)||+d>Date.now()+86400000)throw Error('Invalid or future date');return d.toISOString();};
  const item={id:str(raw.id,100)||'local-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,9),appId:raw.appId,title,description:str(raw.description),type:types.includes(raw.type)?raw.type:'movie',source:str(raw.source,300)||'Manually added',tags:(Array.isArray(raw.tags)?raw.tags:[]).filter(x=>typeof x==='string').map(x=>str(x,40).toLowerCase()).slice(0,20),priority:Math.max(0,Math.min(100,Number(raw.priority)||0)),lastWatched:date(raw.lastWatched)};
  if(typeof raw.image==='string'&&/^data:image\/(jpeg|png|webp);base64,/.test(raw.image)&&raw.image.length<1500000)item.image=raw.image;
  if(raw.progress&&raw.progress.confirmed===true&&Number(raw.progress.position)>0&&Number(raw.progress.duration)>Number(raw.progress.position))item.progress={confirmed:true,position:Number(raw.progress.position),duration:Number(raw.progress.duration),observedAt:date(raw.progress.observedAt)};
  return item;
 }
 function select(appId,data,now=Date.now()){
  const prefs=data.preferences||[],items=[...(data.items||[]).filter(x=>x.appId===appId),...seed.filter(x=>x.appId===appId&&!data.hiddenSeeds?.includes(x.id)),...(H.personalContent||[]).filter(x=>x.appId===appId)];
  const tier=x=>x.lastWatched?0:x.progress?.confirmed&&x.progress.observedAt&&now-Date.parse(x.progress.observedAt)<30*86400000?1:x.tags?.some(t=>prefs.includes(t))?2:3;
  return items.sort((a,b)=>tier(a)-tier(b)||(tier(a)===0?Date.parse(b.lastWatched)-Date.parse(a.lastWatched):0)||(b.priority||0)-(a.priority||0)||a.title.localeCompare(b.title)||a.id.localeCompare(b.id));
 }
 function csv(text,order='DMY'){
  if(typeof text!=='string'||text.length>2097152)throw Error('CSV exceeds 2 MiB');
  text=text.replace(/^\uFEFF/,'');let rows=[],row=[],field='',quoted=false,closed=false;
  for(let i=0;i<text.length;i++){const c=text[i];if(c==='"'){if(quoted&&text[i+1]==='"'){field+='"';i++;}else if(quoted){quoted=false;closed=true;}else if(!field&&!closed)quoted=true;else throw Error('Malformed CSV quote');}else if(c===','&&!quoted){row.push(field);field='';closed=false;}else if((c==='\n'||c==='\r')&&!quoted){if(c==='\r'&&text[i+1]==='\n')i++;row.push(field);if(row.some(Boolean))rows.push(row);row=[];field='';closed=false;}else{if(closed)throw Error('Unexpected characters after closing quote');field+=c;}if(rows.length>5001)throw Error('Maximum 5000 entries');}
  if(quoted)throw Error('Unclosed CSV quote');row.push(field);if(row.some(Boolean))rows.push(row);
  const headers=(rows.shift()||[]).map(x=>x.trim().toLowerCase()),ti=headers.indexOf('title'),di=headers.indexOf('date');if(ti<0||di<0)throw Error('CSV must contain Title and Date columns');
  if(!rows.length)throw Error('CSV contains no viewing entries');const items=[],seen=new Set();let duplicates=0;
  rows.forEach((r,i)=>{if(r.length!==headers.length)throw Error('Column mismatch on row '+(i+2));const value=r[di].trim();let y,m,d,match=value.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);if(match){[,y,m,d]=match;}else{match=value.match(/^(\d{1,2})[/.](\d{1,2})[/.](\d{4})$/);if(!match)throw Error('Invalid date on row '+(i+2));[,d,m,y]=match;if(order==='MDY')[d,m]=[m,d];}const dt=new Date(Date.UTC(+y,+m-1,+d,12));if(dt.getUTCFullYear()!==+y||dt.getUTCMonth()!==+m-1||dt.getUTCDate()!==+d)throw Error('Invalid date on row '+(i+2));const item=clean({appId:'netflix',title:r[ti],lastWatched:dt.toISOString(),source:'Netflix viewing-activity CSV · local import',type:'unknown'});const id=item.title.toLowerCase()+'|'+item.lastWatched;if(seen.has(id)){duplicates++;return;}seen.add(id);items.push(item);});return {items,duplicates};
 }
 H.content={types,seed,clean,select,csv};
 H.Library=class{
  constructor(storage){this.storage=storage;this.data={schema:1,items:[],preferences:[],hiddenSeeds:[]};this.warning='';try{const raw=JSON.parse(storage.getItem(key)||'null');if(raw){if(raw.schema!==1||!Array.isArray(raw.items)||raw.items.length>5000)throw Error('Invalid library schema');this.data={schema:1,items:raw.items.map(clean),preferences:(raw.preferences||[]).filter(x=>typeof x==='string').slice(0,30),hiddenSeeds:(raw.hiddenSeeds||[]).filter(x=>seed.some(s=>s.id===x))};}}catch(e){this.warning='Content library could not be loaded. Existing storage has not been overwritten.';}}
  save(){try{this.storage.setItem(key,JSON.stringify(this.data));this.warning='';return true;}catch(e){this.warning='Content is available for this session only: local storage is full or unavailable. Export it before closing.';return false;}}
  put(raw){const item=clean(raw),i=this.data.items.findIndex(x=>x.id===item.id);if(i<0){if(this.data.items.length>=5000)throw Error('Library limit: 5000 items');this.data.items.push(item);}else this.data.items[i]=item;this.save();return item;}
  merge(items){const next=this.data.items.slice(),seen=new Set(next.map(x=>x.appId+'|'+x.title.toLowerCase()+'|'+x.lastWatched));let added=0;for(const raw of items){const item=clean(raw),id=item.appId+'|'+item.title.toLowerCase()+'|'+item.lastWatched;if(!seen.has(id)){if(next.some(x=>x.id===item.id))item.id='local-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,9);next.push(item);seen.add(id);added++;}}if(next.length>5000)throw Error('Library limit: 5000 items');this.data.items=next;this.save();return added;}
  collection(id){return select(id,this.data);}
  clearHistory(id){this.data.items.forEach(x=>{if(!id||x.appId===id){x.lastWatched='';delete x.progress;}});this.save();}
 };
})(Home);
