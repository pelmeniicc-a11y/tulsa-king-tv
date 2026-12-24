/* Provider-owned anonymous discovery pages. Parse data only; never run page code. */
(function(H){
 'use strict';
 const definitions={
  apple:{name:'Apple TV Latvia page',source:'https://tv.apple.com/lv',pageHosts:['tv.apple.com'],imageHosts:['is1-ssl.mzstatic.com','is2-ssl.mzstatic.com','is3-ssl.mzstatic.com','is4-ssl.mzstatic.com','is5-ssl.mzstatic.com']},
  spotify:{name:'Spotify Latvia',source:'https://open.spotify.com/embed/playlist/37i9dQZEVXbJWuzDrTxbKS',pageHosts:['open.spotify.com'],imageHosts:['image-cdn-fa.spotifycdn.com','image-cdn-ak.spotifycdn.com','i.scdn.co']},
  youtube:{name:'YouTube Global',source:'https://charts.youtube.com/charts/TopVideos/global/weekly',pageHosts:['www.youtube.com'],imageHosts:['i.ytimg.com']},
  prime:{name:'Prime Video public page',source:'https://www.primevideo.com/storefront/home',pageHosts:['www.primevideo.com'],imageHosts:['m.media-amazon.com']},
  hbo:{name:'HBO Max Latvia page',source:'https://www.hbomax.com/lv/en/movies',pageHosts:['www.hbomax.com'],imageHosts:['beam-images.warnermediacdn.com']},
  plex:{name:'Plex Discovery',source:'https://watch.plex.tv/discover/trending',pageHosts:['watch.plex.tv'],imageHosts:['metadata-static.plex.tv','image.tmdb.org']},
  tet:{name:'Tet+',source:'https://www.tet.plus/movies',pageHosts:['www.tet.plus'],imageHosts:['imgprx-prd.strm.tech']},
  go3:{name:'Go3 Latvia',source:'https://go3.lv/api/products/sections/v2/main?platform=BROWSER&tenant=AMB_LV&lang=lv',pageHosts:['go3.lv'],imageHosts:['static3.go3.tv']}
 };
 const clean=(value,size)=>typeof value==='string'?value.replace(/[\u0000-\u001f]/g,' ').trim().slice(0,size):'';
 let active=0;const waiting=[];
 const cancelled=()=>Object.assign(new Error('Public catalog refresh cancelled'),{name:'AbortError'});
 function drain(){while(active<2&&waiting.length){const job=waiting.shift();job.signal.removeEventListener('abort',job.cancel);if(job.signal.aborted){job.reject(cancelled());continue;}active++;let released=false;job.resolve(()=>{if(released)return;released=true;active--;drain();});}}
 H.PublicCatalogQueue={acquire(signal){return new Promise((resolve,reject)=>{if(signal.aborted){reject(cancelled());return;}const job={signal,resolve,reject};job.cancel=()=>{const index=waiting.indexOf(job);if(index>=0){waiting.splice(index,1);reject(cancelled());}};signal.addEventListener('abort',job.cancel,{once:true});waiting.push(job);drain();});}};
 function allowed(value,hosts){try{const url=new URL(value);return url.protocol==='https:'&&!url.username&&!url.password&&hosts.includes(url.hostname)?url:null;}catch(e){return null;}}
 function validate(item){
  const def=definitions[item?.provider],collection=item?.category==='public_collection',position=collection?item.position:item?.rank;if(!def||!Number.isInteger(position)||position<1||position>(collection?50:10)||!Number.isFinite(Date.parse(item.retrievedAt)))return null;
  const title=clean(item.title,200),chartName=clean(item.chartName,80),image=allowed(item.image,def.imageHosts),page=allowed(item.providerUrl,def.pageHosts);
  let synopsis=clean(item.synopsis,700),artists,durationMs;
  if(item.provider==='spotify'){
   artists=Array.isArray(item.artists)?item.artists.map(name=>clean(name,100)).filter(Boolean).slice(0,10):[];
   durationMs=item.durationMs;
   if(!artists.length||!Number.isFinite(durationMs)||durationMs<=0||durationMs>86400000)return null;
   const seconds=Math.floor(durationMs/1000);synopsis=artists.join(', ')+' · '+Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
  }
  if(!title||!synopsis||!chartName||!image||!page)return null;
  page.search='';page.hash='';
  if(item.provider==='youtube'){if(!/^[A-Za-z0-9_-]{11}$/.test(item.videoId))return null;page.searchParams.set('v',item.videoId);}
  const retrievedAt=new Date(item.retrievedAt).toISOString(),sourceLabel=def.name+' · '+chartName+' · '+(collection?'Item ':'#')+position+' · Fetched '+retrievedAt.slice(0,10);
  return {provider:item.provider,category:collection?'public_collection':'public_chart',title,synopsis,chartName,rank:collection?null:item.rank,position,retrievedAt,sourceLabel,description:sourceLabel+' — '+synopsis,image:image.href,providerUrl:page.href,sourceUrl:def.source,videoId:item.provider==='youtube'?item.videoId:undefined,artists,durationMs,imageFit:item.provider==='spotify'||item.imageFit==='scale-down'?'scale-down':'cover'};
 }
 function scriptJSON(text,id){
  if(typeof text!=='string'||text.length>6*1024*1024)throw Error('Public page size invalid');
  const expression=new RegExp('<script\\b[^>]*\\bid="'+id+'"[^>]*>([\\s\\S]*?)<\\/script>'),match=expression.exec(text);
  if(!match)throw Error('Public page JSON absent');return JSON.parse(match[1]);
 }
 async function text(fetcher,url,signal){const response=await fetcher(url,{credentials:'omit',cache:'no-store',signal});if(!response.ok)throw Error('Public catalog HTTP '+response.status);return response.text();}
 async function mapTwo(items,worker){const result=new Array(items.length);let cursor=0;await Promise.all([0,1].map(async()=>{while(cursor<items.length){const index=cursor++;result[index]=await worker(items[index],index);}}));return result;}
 function appleIndex(html){
  const data=scriptJSON(html,'serialized-server-data'),page=data.data?.find(x=>Array.isArray(x.data?.shelves))?.data;
  if(!page)throw Error('Apple chart shelves absent');
  const shelves=page.shelves.filter(x=>/^Top\s+10 (TV Shows|Movies)$/.test(x.header?.title||''));
  if(shelves.length!==2)throw Error('Apple film/show charts absent');
  return shelves.flatMap(shelf=>{
   if(shelf.items?.length!==10)throw Error('Apple chart incomplete');
   return shelf.items.map((item,index)=>{
    const url=allowed(item.segue?.url,definitions.apple.pageHosts);
    if(item.$kind!=='OrdinalChartLockup'||Number(item.ordinal)!==index+1||!url||!url.pathname.startsWith('/lv/')||!clean(item.title,200))throw Error('Invalid Apple chart entry');
    url.search='';return {provider:'apple',title:clean(item.title,200),rank:index+1,chartName:shelf.header.title.replace(/\s+/g,' '),providerUrl:url.href};
   });
  });
 }
 function appleDetail(html,card){
  if(typeof html!=='string'||html.length>6*1024*1024)throw Error('Invalid Apple detail size');
  for(const match of html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)){
   let data;try{data=JSON.parse(match[1]);}catch(e){continue;}
   if(['TVSeries','Movie'].includes(data['@type'])&&clean(data.name,200)===card.title){
    const item=validate({...card,retrievedAt:new Date().toISOString(),synopsis:data.description,image:data.image});if(item)return item;
   }
  }
  throw Error('Apple title metadata absent or mismatched');
 }
 function spotifyIndex(html){
  const entity=scriptJSON(html,'__NEXT_DATA__').props?.pageProps?.state?.data?.entity;
  if(entity?.uri!=='spotify:playlist:37i9dQZEVXbJWuzDrTxbKS'||entity.name!=='Top 50 - Latvia'||!Array.isArray(entity.trackList)||entity.trackList.length<10)throw Error('Spotify Latvia chart absent');
  return entity.trackList.slice(0,10).map((track,index)=>{
   if(!/^spotify:track:[A-Za-z0-9]{22}$/.test(track.uri)||!clean(track.title,200))throw Error('Invalid Spotify chart track');
   return {provider:'spotify',title:clean(track.title,200),rank:index+1,chartName:'Top 50 (first 10)',trackId:track.uri.split(':')[2],providerUrl:'https://open.spotify.com/track/'+track.uri.split(':')[2]};
  });
 }
 function spotifyDetail(html,card){
  const entity=scriptJSON(html,'__NEXT_DATA__').props?.pageProps?.state?.data?.entity;
  if(entity?.uri!=='spotify:track:'+card.trackId||clean(entity.title,200)!==card.title)throw Error('Spotify track mismatch');
  const image=entity.visualIdentity?.image?.filter(x=>x.maxWidth>=640&&x.maxHeight>=640).sort((a,b)=>b.maxWidth-a.maxWidth)[0];
  const artists=entity.artists?.map(x=>clean(x.name,100)).filter(Boolean);
  if(!image||!artists?.length)throw Error('Spotify track artwork/artist absent');
  const item=validate({...card,retrievedAt:new Date().toISOString(),artists,durationMs:entity.duration,image:image.url});
  if(!item)throw Error('Invalid Spotify artwork');return item;
 }
 function primeIndex(html){
  const rows=scriptJSON(html,'dv-web-page-hydration-data').init?.preparations?.body?.containers;
  const row=rows?.find(x=>x.title==='Top TV'&&Array.isArray(x.entities));
  if(!row||row.entities.length<10)throw Error('Prime public Top TV row absent');
  return row.entities.slice(0,10).map((entry,index)=>{
   const item=validate({provider:'prime',category:'public_collection',position:index+1,chartName:'Top TV (first 10)',title:entry.title,synopsis:entry.synopsis,image:entry.images?.cover?.url,providerUrl:new URL(entry.link?.url,definitions.prime.source).href,retrievedAt:new Date().toISOString()});
   if(!item)throw Error('Prime catalog title incomplete');return item;
  });
 }
 function maxIndex(html){
  const mapped=scriptJSON(html,'__NEXT_DATA__').props?.pageProps?.mappedData;
  const groups=Object.values(mapped||{}).filter(x=>x&&Array.isArray(x.items)&&x.title?.short?.startsWith('EMEA | Movies |'));
  if(!groups.length)throw Error('HBO public film collections absent');
  const items=[],seen=new Set();
  for(let offset=0;offset<24&&items.length<10;offset++)for(const group of groups){
   const entry=group.items[offset];if(!entry||seen.has(entry.hbomaxId)||items.length===10)continue;
   const item=validate({provider:'hbo',category:'public_collection',position:items.length+1,chartName:'Public films · '+group.title.short.split('|').pop().trim(),title:entry.title?.full||entry.title?.short,synopsis:entry.summary?.full||entry.summary?.short,image:entry.images?.['default-wide'],providerUrl:new URL(entry.imageUrlLink,definitions.hbo.source).href,retrievedAt:new Date().toISOString()});
   if(!item)continue;seen.add(entry.hbomaxId);items.push(item);
  }
  if(items.length!==10)throw Error('HBO catalog titles incomplete');return items;
 }
 function youtubeChart(data){
  const content=data.contents?.sectionListRenderer?.contents?.find(x=>x.musicAnalyticsSectionRenderer)?.musicAnalyticsSectionRenderer?.content;
  const params=content?.perspectiveMetadata?.requestParams?.chartParams;
  const group=content?.videos?.find(x=>x.listType==='TOP_VIEWS_CHART');
  if(params?.countryCode!=='global'||params.chartType!=='CHART_TYPE_VIDEOS'||group?.chartPeriodType!=='CHART_PERIOD_TYPE_WEEKLY'||!/^\d{4}-\d{2}-\d{2}$/.test(group.endDate)||group.videoViews?.length<10)throw Error('YouTube global weekly chart absent');
  return group.videoViews.slice(0,10).map((entry,index)=>{
   if(entry.chartEntryMetadata?.currentPosition!==index+1||entry.isAvailable!==true)throw Error('YouTube chart entry invalid');
   const image=entry.thumbnail?.thumbnails?.slice().sort((a,b)=>b.width-a.width)[0];
   const artists=entry.artists?.map(x=>clean(x.name,100)).filter(Boolean).join(', ');
   const item=validate({provider:'youtube',rank:index+1,videoId:entry.id,title:entry.title,chartName:'Weekly music videos · Week ending '+group.endDate,synopsis:artists+' · '+clean(entry.channelName,120)+' · '+String(entry.viewCount).replace(/[^0-9]/g,'')+' views in the chart period.',image:image?.url,imageFit:image?.width>=1200?'cover':'scale-down',providerUrl:'https://www.youtube.com/watch?v='+entry.id,retrievedAt:new Date().toISOString()});
   if(!item)throw Error('YouTube chart metadata incomplete');return item;
  });
 }
 async function loadYouTube(fetcher,signal){
  const page=await text(fetcher,definitions.youtube.source,signal),match=/ytcfg\.set\((\{[\s\S]*?\})\);/.exec(page);
  if(!match)throw Error('YouTube public client configuration absent');
  const config=JSON.parse(match[1]);
  if(config.EXPERIMENT_FLAGS?.MusicCharts__enable_recaptcha)throw Error('YouTube public chart now requires browser verification');
  if(config.INNERTUBE_CLIENT_NAME!=='WEB_MUSIC_ANALYTICS'||typeof config.INNERTUBE_CLIENT_VERSION!=='string')throw Error('YouTube public client changed');
  const query=new URLSearchParams({perspective:'CHART_DETAILS',chart_params_country_code:'global',chart_params_chart_type:'VIDEOS',chart_params_period_type:'WEEKLY'});
  if(config.EXPERIMENT_FLAGS?.MusicCharts__enable_apac_and_shorts_charts_expansion)query.set('flags','MusicCharts__enable_apac_and_shorts_charts_expansion');
  const response=await fetcher('https://charts.youtube.com/youtubei/v1/browse?prettyPrint=false',{method:'POST',credentials:'omit',signal,headers:{'Content-Type':'application/json'},body:JSON.stringify({context:{client:{clientName:config.INNERTUBE_CLIENT_NAME,clientVersion:config.INNERTUBE_CLIENT_VERSION,hl:'en',gl:'LV'}},browseId:'FEmusic_analytics_charts_home',query:query.toString()})});
  if(!response.ok)throw Error('YouTube chart HTTP '+response.status);return youtubeChart(await response.json());
 }
 function flightRecords(html){
  if(typeof html!=='string'||html.length>6*1024*1024)throw Error('Plex page size invalid');
  let stream='';for(const match of html.matchAll(/self\.__next_f\.push\(\[1,("(?:\\.|[^"\\])*")\]\)/g))stream+=JSON.parse(match[1]);
  const records=[];for(const line of stream.split('\n')){const start=line.indexOf(':');if(start<0)continue;const data=line.slice(start+1);if(!/^[\[{]/.test(data))continue;try{records.push(JSON.parse(data));}catch(e){}}
  return records;
 }
 function findRecord(records,predicate){
  const stack=records.slice().reverse();let count=0;
  while(stack.length&&count++<200000){const value=stack.pop();if(!value||typeof value!=='object')continue;if(!Array.isArray(value)&&predicate(value))return value;const children=Array.isArray(value)?value:Object.values(value);for(let index=children.length-1;index>=0;index--)if(children[index]&&typeof children[index]==='object')stack.push(children[index]);}
  return null;
 }
 const entities=value=>value.replace(/&(?:amp|quot|apos|lt|gt|nbsp|#\d+|#x[0-9a-f]+);/gi,entity=>{const named={'&amp;':'&','&quot;':'"','&apos;':"'",'&lt;':'<','&gt;':'>','&nbsp;':' '};if(named[entity])return named[entity];const number=entity[2].toLowerCase()==='x'?parseInt(entity.slice(3,-1),16):parseInt(entity.slice(2,-1),10);return Number.isFinite(number)&&number<=0x10ffff?String.fromCodePoint(number):'';});
 function meta(html,name){
  for(const tag of html.matchAll(/<meta\b[^>]+>/gi)){const key=/property=(["'])(.*?)\1/i.exec(tag[0]),value=/content=(["'])(.*?)\1/i.exec(tag[0]);if(key?.[2]===name&&value)return entities(value[2]);}return '';
 }
 function plexIndex(html){
  const group=findRecord(flightRecords(html),x=>x.id==='tv.plex.provider.discover-home.top_watchlisted'&&x.title==='Most Watchlisted This Week');
  const cards=group?.content?.filter(x=>x._component==='ArtworkTile'&&/^\/(movie|show)\//.test(x.link?.url||''));
  if(!cards||cards.length<10)throw Error('Plex weekly most-watchlisted row absent');
  return cards.slice(0,20).map((card,index)=>({provider:'plex',category:'public_collection',position:index+1,chartName:'Most Watchlisted This Week · Available previews',title:clean(card.label,200),providerUrl:new URL(card.link.url,definitions.plex.source).href}));
 }
 function plexDetail(html,card){
  if(meta(html,'og:title')!==card.title)throw Error('Plex title mismatch');
  const hero=findRecord(flightRecords(html),x=>Object.prototype.hasOwnProperty.call(x,'constrainOpacity')&&typeof x.image?.url==='string');
  const item=validate({...card,synopsis:meta(html,'og:description'),image:hero?.image?.url,retrievedAt:new Date().toISOString()});
  if(!item)throw Error('Plex title landscape metadata absent: '+card.title);return item;
 }
 async function loadPlex(fetcher,signal){
  const cards=plexIndex(await text(fetcher,definitions.plex.source,signal)),items=[];
  for(let offset=0;offset<cards.length&&items.length<10;offset+=2){
   const results=await Promise.all(cards.slice(offset,offset+2).map(async card=>{try{return plexDetail(await text(fetcher,card.providerUrl,signal),card);}catch(error){if(signal.aborted)throw error;return null;}}));
   items.push(...results.filter(Boolean));
  }
  if(items.length<5)throw Error('Plex has insufficient published landscape previews');return items.slice(0,10);
 }
 function go3Index(data){
  if(!Array.isArray(data))throw Error('Go3 public section list absent');
  const row=data.find(x=>x.active&&/TOP[ _]*20/i.test(x.title||'')&&/rent|nom/i.test(x.title||''));
  const entries=row?.elements?.map(x=>x.item||x).filter(x=>x.type==='VOD');
  if(!entries||entries.length<10)throw Error('Go3 public most-watched rental collection absent');
  return entries.slice(0,10).map((entry,index)=>{
   const image=entry.images?.['16x9']?.find(x=>typeof x.mainUrl==='string')?.mainUrl;
   const synopsis=entities(String(entry.lead||entry.description||'').replace(/<[^>]*>/g,' '));
   const item=validate({provider:'go3',category:'public_collection',position:index+1,chartName:'Most-watched rentals (first 10)',title:entry.title,synopsis,image:image?new URL(image,'https://go3.lv/').href:'',providerUrl:'https://go3.lv/',retrievedAt:new Date().toISOString()});
   if(!item)throw Error('Go3 public rental metadata incomplete');return item;
  });
 }
 H.PublicCatalogs={
  apple:{validate,load:async(fetcher,signal)=>mapTwo(appleIndex(await text(fetcher,definitions.apple.source,signal)),async card=>appleDetail(await text(fetcher,card.providerUrl,signal),card))},
  spotify:{validate,load:async(fetcher,signal)=>mapTwo(spotifyIndex(await text(fetcher,definitions.spotify.source,signal)),async card=>spotifyDetail(await text(fetcher,'https://open.spotify.com/embed/track/'+card.trackId,signal),card))},
  youtube:{validate,load:loadYouTube},
  prime:{validate,load:async(fetcher,signal)=>primeIndex(await text(fetcher,definitions.prime.source,signal))},
  hbo:{validate,load:async(fetcher,signal)=>maxIndex(await text(fetcher,definitions.hbo.source,signal))},
  plex:{validate,load:loadPlex},
  go3:{validate,load:async(fetcher,signal)=>{const response=await fetcher(definitions.go3.source,{credentials:'omit',signal,cache:'no-store'});if(!response.ok)throw Error('Go3 public catalog HTTP '+response.status);return go3Index(await response.json());}}
 };
 H.PublicCatalogParsers={appleIndex,appleDetail,spotifyIndex,spotifyDetail,primeIndex,maxIndex,youtubeChart,plexIndex,plexDetail,go3Index,validate,scriptJSON,mapTwo,text};
})(Home);
