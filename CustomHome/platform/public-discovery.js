/* Anonymous official charts. No account, companion, remote scripts or proxy. */
(function(H){
 'use strict';
 const URLS=['https://www.netflix.com/tudum/top10/latvia','https://www.netflix.com/tudum/top10/latvia/tv'];
 const KEY='custom-home.public-discovery.v1',TTL=6*3600000,MAX_AGE=7*86400000;
 const clean=(value,max)=>typeof value==='string'?value.replace(/[\u0000-\u001f]/g,' ').trim().slice(0,max):'';
 function disneyPage(text){
  if(typeof text!=='string'||text.length>6*1024*1024)throw Error('Invalid Disney page size');
  const match=/<script\b[^>]*\bid="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/.exec(text);
  if(!match)throw Error('Disney public data absent');
  const page=JSON.parse(match[1]).props?.pageProps;
  if(page?.region!=='lv')throw Error('Disney Latvia page absent');return page;
 }
 function parseDisneyIndex(text){
  const page=disneyPage(text);
  const slider=page.stitchDocument?.mainContent?.flatMap(x=>x.children||[]).find(x=>x._type==='Slider'&&x.title?.children==='Top 10 Today');
  const cards=slider?.children?.filter(x=>x._type==='TopRankedCard')||[];
  if(cards.length!==10)throw Error('Incomplete Disney Top 10 Today');
  return cards.map((card,index)=>{if(!/^[a-f0-9-]{36}$/.test(card._id)||card.index!==index||!clean(card.title,200))throw Error('Invalid Disney ranked card');return {provider:'disney',entityId:card._id,title:clean(card.title,200),rank:index+1};});
 }
 function validDisney(item){
  if(!item||item.provider!=='disney'||!Number.isInteger(item.rank)||item.rank<1||item.rank>10||!/^[a-f0-9-]{36}$/.test(item.entityId))return null;
  let url;try{url=new URL(item.image);}catch(e){return null;}
  if(url.protocol!=='https:'||url.hostname!=='disney.images.edge.bamgrid.com'||url.username||url.password||!url.pathname.startsWith('/ripcut-delivery/'))return null;
  const title=clean(item.title,200),synopsis=clean(item.synopsis,700);if(!title||!synopsis||!Number.isFinite(Date.parse(item.retrievedAt)))return null;
  const retrievedAt=new Date(item.retrievedAt).toISOString();
  const label='Disney+ Latvia page · Top 10 Today · #'+item.rank+' · Fetched '+retrievedAt.slice(0,10);
  return {provider:'disney',category:'daily_top10',rank:item.rank,entityId:item.entityId,retrievedAt,title,synopsis,image:url.href,sourceLabel:label,description:label+' — '+synopsis,sourceUrl:'https://www.disneyplus.com/en-lv',providerUrl:'https://www.disneyplus.com/en-lv/browse/entity-'+item.entityId};
 }
 function parseDisneyDetail(text,card){
  const page=disneyPage(text);
  if(page.pageId!=='entity-'+card.entityId)throw Error('Disney title mismatch');
  const hero=page.stitchDocument?.mainContent?.find(x=>x._type==='DetailEntityHero');
  const image=hero?.backgroundImage?.defaultImage;
  if(!image||image.width<1200)throw Error('Disney landscape art absent');
  const item=validDisney({...card,retrievedAt:card.retrievedAt||new Date().toISOString(),synopsis:hero.synopsisText,image:image.source});
  if(!item)throw Error('Invalid Disney title data');return item;
 }
 async function loadDisney(fetcher,signal){
  const text=async url=>{const response=await fetcher(url,{credentials:'omit',cache:'no-store',signal});if(!response.ok)throw Error('Disney HTTP '+response.status);return response.text();};
  const cards=parseDisneyIndex(await text('https://www.disneyplus.com/en-lv')),items=new Array(10);let index=0;
  await Promise.all([0,1].map(async()=>{while(index<cards.length){const at=index++,card=cards[at];items[at]=parseDisneyDetail(await text('https://www.disneyplus.com/en-lv/browse/entity-'+card.entityId),card);}}));
  return items;
 }
 function valid(item){
  if(!item||item.provider!=='netflix'||!['MOVIES','SERIES'].includes(item.chartCategory)||!Number.isInteger(item.rank)||item.rank<1||item.rank>10||!/^\d{4}-\d{2}-\d{2}$/.test(item.weekEndDate)||!Number.isSafeInteger(item.videoId)||item.videoId<=0)return null;
  let url;try{url=new URL(item.image);}catch(e){return null;}
  if(url.protocol!=='https:'||url.hostname!=='dnm.nflximg.net'||url.username||url.password||!url.pathname.startsWith('/api/'))return null;
  const title=clean(item.title,200),synopsis=clean(item.synopsis,700);if(!title||!synopsis)return null;
  const label='Netflix Latvia · '+(item.chartCategory==='MOVIES'?'Films':'Shows')+' weekly Top 10 · #'+item.rank+' · Week ending '+item.weekEndDate;
  return {provider:'netflix',category:'weekly_top10',chartCategory:item.chartCategory,rank:item.rank,weekEndDate:item.weekEndDate,videoId:item.videoId,title,synopsis,image:url.href,description:label+' — '+synopsis,sourceLabel:label,providerUrl:'https://www.netflix.com/title/'+item.videoId,sourceUrl:URLS[item.chartCategory==='MOVIES'?0:1]};
 }
 function parseNetflix(text,category){
  if(typeof text!=='string'||text.length>6*1024*1024)throw Error('Invalid chart size');
  if(category==='TV')category='SERIES';
  const match=/netflix\.reactContext\.models\.graphql\s*=\s*JSON\.parse\('((?:\\.|[^'\\])*)'\)/.exec(text);
  if(!match)throw Error('Official chart data absent');
  // Decode only a quoted string, then parse JSON. Never execute page JavaScript.
  const decoded=match[1].replace(/\\(x[0-9a-fA-F]{2}|u[0-9a-fA-F]{4}|[\s\S])/g,(_,value)=>{
   if(/^[xu][0-9a-fA-F]+$/.test(value))return String.fromCharCode(parseInt(value.slice(1),16));
   const escapes={n:'\n',r:'\r',t:'\t',b:'\b',f:'\f',"'":"'",'"':'"','\\':'\\','/':'/'};
   if(!Object.prototype.hasOwnProperty.call(escapes,value))throw Error('Unsupported chart escape');return escapes[value];
  });
  const data=JSON.parse(decoded).data;if(!data||typeof data!=='object')throw Error('Invalid chart data');
  const candidates=[];
  for(const value of Object.values(data)){
   if(!value||value.__typename!=='PulseTop10ItemEntity'||value.top10?.category!==category)continue;
   const country=value.countryRanks?.find(x=>x.countryId==='LV');if(!country)continue;
   const art=value.artwork?.storyArt;
   const images=art?Object.values(art).filter(Array.isArray).flat():[];
   const image=images.find(x=>x&&x.width>=1200&&x.height>=675&&typeof x.url==='string');
   if(!image)continue;
   const video=value.top10Video;
   const item=valid({provider:'netflix',chartCategory:category,rank:country.rank,weekEndDate:value.top10.weekEndDate,videoId:value.top10.videoId,title:video?.title,synopsis:video?.shortSynopsis,image:image.url});
   if(item)candidates.push(item);
  }
  const latest=candidates.map(x=>x.weekEndDate).sort().pop(),byRank=new Map();
  for(const item of candidates)if(item.weekEndDate===latest&&!byRank.has(item.rank))byRank.set(item.rank,item);
  const items=[...byRank.values()].sort((a,b)=>a.rank-b.rank);
  if(items.length!==10)throw Error('Incomplete Latvia Top 10');
  return items;
 }
 H.PublicDiscovery=class{
  static parseNetflix=parseNetflix;
  static parseDisneyIndex=parseDisneyIndex;
  static parseDisneyDetail=parseDisneyDetail;
  static loadDisney=loadDisney;
  static validDisney=validDisney;
  constructor(env={}){this.provider=env.provider||'netflix';this.validate=env.validate||valid;this.load=env.load;this.key=KEY+'.'+this.provider;this.fetcher=env.fetch||((...args)=>fetch(...args));this.now=env.now||Date.now;this.hidden=env.isHidden||(()=>document.hidden);this.storage=env.storage||localStorage;this.items=[];this.updatedAt=0;this.status='not-loaded';this.errors=[];this.timer=null;this.controller=null;this.generation=0;this.onChange=()=>{};
   try{const saved=JSON.parse(this.storage.getItem(this.key));if(saved&&saved.schema===1&&this.now()-saved.updatedAt>=0&&this.now()-saved.updatedAt<MAX_AGE&&Array.isArray(saved.items)){this.items=saved.items.map(this.validate).filter(Boolean).slice(0,20);this.updatedAt=this.items.length?saved.updatedAt:0;this.status=this.items.length?'cached':'not-loaded';}}catch(e){}
  }
  collection(provider){return provider===this.provider&&this.now()-this.updatedAt<MAX_AGE?this.items:[];}
  async refresh(){
   if(this.hidden()||this.controller||this.updatedAt&&this.now()-this.updatedAt<TTL)return;
   const controller=new AbortController(),token=++this.generation;this.controller=controller;
   let timeout=null;
   let release=()=>{};
   try{
    if(H.PublicCatalogQueue)release=await H.PublicCatalogQueue.acquire(controller.signal);
    if(controller.signal.aborted||token!==this.generation)return;
    timeout=setTimeout(()=>controller.abort(),45000);
    let next=[];this.errors=[];
    if(this.load)next=await this.load(this.fetcher,controller.signal);
    else for(let index=0;index<URLS.length;index++){
     const response=await this.fetcher(URLS[index],{credentials:'omit',cache:'no-store',signal:controller.signal});
     if(!response.ok)throw Error('Chart HTTP '+response.status);
     next.push(...parseNetflix(await response.text(),index?'SERIES':'MOVIES'));
    }
    if(token!==this.generation)return;
    const changed=JSON.stringify(next)!==JSON.stringify(this.items);this.items=next;this.updatedAt=this.now();this.status='live';
    try{this.storage.setItem(this.key,JSON.stringify({schema:1,updatedAt:this.updatedAt,items:this.items}));}catch(e){this.errors.push('Cache '+e.name);}
    if(changed)this.onChange(this.provider);
   }catch(error){controller.abort();if(token===this.generation){this.status=this.collection(this.provider).length?'cached':'unavailable';this.errors=[error.name+': '+error.message];}}
   finally{release();clearTimeout(timeout);if(token===this.generation)this.controller=null;}
  }
  start(onChange){this.onChange=onChange||this.onChange;this.stopTimer();this.refresh();this.timer=setInterval(()=>this.refresh(),TTL);}
  stopTimer(){if(this.timer!==null)clearInterval(this.timer);this.timer=null;}
  suspend(){this.stopTimer();++this.generation;this.controller?.abort();this.controller=null;}
  resume(){this.start();}
  dispose(){this.suspend();}
 };
})(typeof Home==='undefined'?(window.Home={}):Home);
