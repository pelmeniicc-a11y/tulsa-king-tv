'use strict';
// Content metadata stays in memory. Scores are rebuilt only when the profile changes.
const catalogue=[...starter,...additions];
const tagCache=new Map(), families=new Map(), reasons=new Map();
const activity=local('activity.v1',{});
let collection,profileCache,related=null,activityPage=0;
const dayMs=86400000;
function invalidate(){evidence62.clear();collection=profileCache=null;reasons.clear()}
function family(s){
 if(families.has(s.id))return families.get(s.id);
 const name=s.name.toLowerCase().replace(/^the /,'').split(/:| – | - |\s+(?:part |chapter )?(?:\d+|ii|iii|iv|vi|vii|viii|ix)\b/i)[0].trim();
 const key=name||s.name;
 families.set(s.id,key);return key;
}
function features(s){
 if(tagCache.has(s.id))return tagCache.get(s.id);
 const info=updates[s.id],base=credits[s.id],summary=(s.summary||'').toLowerCase();
 const result=[...(s.genres||[]).map(g=>'g'+g),...(s.cast||info?.cast?.length&&info.cast||base?.cast||[]).slice(0,7).map(n=>'a'+n),
 ...(s.creator?[s.creator]:info?.creators?.length?info.creators:base?.creators||[]).map(n=>'c'+n),
 ...themes.filter(t=>summary.includes(t)).map(t=>'t'+t)];
 if(s.language)result.push('l'+s.language);
 if(s.premiered)result.push('y'+s.premiered.slice(0,3)+'0s');
 const nation=s.network?.country?.code||s.country;
 if(nation)result.push('n'+nation);
 tagCache.set(s.id,result);return result;
}
const hiddenTitle=s=>feedback[s.id]?.vote===-2||signals62[s.id]?.until>Date.now();
function recentBoost(date){
 const t=typeof date==='number'?date:Date.parse(date);
 return Number.isFinite(t)?0.55+0.65*Math.exp(-Math.max(0,Date.now()-t)/(180*dayMs)):0.75;
}
function profile(all){
 const weights=new Map(),seen=new Set(),sources=[],strong=[];
 function add(s,n,watched=false){
  if(!s||s.historyOnly)return;
  seen.add(s.id);
  if(!Number.isFinite(n)||!n)return;
  const keys=features(s);
  for(const key of keys)weights.set(key,(weights.get(key)||0)+n);
  if(n>0){sources.push({s,n,keys});if(watched)strong.push({s,n})}
 }
 function positive(s,n,watched){
  if(feedback[s.id]?.vote<0){seen.add(s.id);return}
  add(s,n,watched);
 }
 for(const x of historyShows){
  const count=Object.keys(x.views||{}).length||x.count||1;
  positive(x.show,Math.min(11,1.7*Math.log2(1+count))*recentBoost(x.date),true);
 }
 for(const x of extra)if(x.show.movie)positive(x.show,2.1*recentBoost(x.date),true);
 for(const x of all){
  if(!x.saved&&!x.played)continue;
  const a=activity[x.show.id],count=x.next?.count||0;
  let n=x.saved?2:0;
  if(x.played){
   const ratio=Math.min(1,count/Math.max(1,x.next?.total||count));
   const returns=Math.min(2,Math.log2(1+(a?.days||0))*.6);
   n+=(count?Math.min(8,2+1.4*Math.log2(count+1))+ratio*4:0.6)+returns;
   if(!count&&!x.saved&&a?.short>=3&&Date.now()-x.played>30*dayMs)n=-.4;
  }
  positive(x.show,n*(x.played?recentBoost(x.played):1),count>0||!!a?.seconds);
 }
 for(const x of Object.values(feedback))add(x.show,x.vote===-2?0:x.vote===2?24:x.vote*15);
 const ordered=[...weights].filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]);
 return {weights,seen,sources,strong:strong.sort((a,b)=>b.n-a.n),ordered};
}
const importance={a:1.05,c:1.5,t:.69,g:.38,y:.12,l:.09,n:.12};
function scorePool(pool,p){
 const model=model62(p,!!pool[0]?.movie),day=Math.floor(Date.now()/dayMs);
 const scores=[],today=day62();
 for(const s of pool){
  if(!mapped(s)||p.seen.has(s.id)||hiddenTitle(s)||feedback[s.id]?.vote<0)continue;
  const tune=signals62[s.id];
  if(tune?.what==='seen'||tune?.what==='less'||tune?.until>Date.now()||s.premiered>today)continue;
  const entry={s};
  entry.score=rank62(s,model,day,entry);
  scores.push(entry);

 }
 return scores.sort((a,b)=>b.score-a.score);
}
// Reorder close alternatives in the existing short list. Never insert an unrelated pick.
function firstScreen(items,scores){
 const pool=items.slice(0,10).map(s=>{
  return scores.get(s.id);
 });
 const sources=new Set(),counts=new Map();
 for(let i=0;i<5&&pool.length;i++){
  let best=-Infinity,at=0;
  for(let n=0;n<pool.length;n++){
   const {reason,source,score}=pool[n];
   const repeats=counts.get(reason)||0;
   const overlap=reason==='franchise'?Math.max(0,repeats-1)*.95:repeats*.85;
   const adjusted=score-(sources.has(source)?1.35:0)-overlap;
   if(adjusted>best){best=adjusted;at=n}
  }
  const pick=pool.splice(i===0?0:at,1)[0];
  items[i]=pick.s;
  if(pick.source)sources.add(pick.source);
  if(pick.reason)counts.set(pick.reason,(counts.get(pick.reason)||0)+1);
 }
 pool.forEach(({s},i)=>items[5+i]=s);
 return items;
}
function diverse(scores,limit=30,used=new Set(),personal=false){
 const selected=[],groups=new Set(),genres=new Map(),linked=new Set();
 const top=[];
 for(const x of scores){
  if(used.has(x.s.id)||groups.has(family(x.s)))continue;
  const keys=franchiseKeys(x.s);
  if(keys.some(k=>linked.has(k)))continue;
  for(const key of keys)linked.add(key);
  groups.add(family(x.s));top.push({...x});
  if(top.length>=140)break;
 }
 const shortlist=personal?new Map():null;
 while(selected.length<limit&&top.length){
  let best=-Infinity,at=-1;
  for(let i=0;i<top.length;i++){
   const {score}=top[i];
   if(score>best){best=score;at=i}
  }
  if(at<0)break;
  const pick=top.splice(at,1)[0],s=pick.s;
  if(shortlist&&selected.length<10)shortlist.set(s.id,pick);
  used.add(s.id);selected.push(s);
  for(const g of s.genres||[]){
   const n=genres.get(g)||0,penalty=.72*(Math.sqrt(n+1)-Math.sqrt(n));
   genres.set(g,n+1);
   for(const x of top)if(x.s.genres?.includes(g))x.score-=penalty;
  }
 }
 return shortlist?firstScreen(selected,shortlist):selected;
}
// Use the existing scores and evidence. Only consider recent, dated releases.
function newForYou(tv,movies,used){
 const today=day62(),cutoff=new Date(Date.now()-180*dayMs).toISOString().slice(0,10);
 const recent=({s})=>{
  const date=s.release||s.premiered;
  return date?.length===10&&date>=cutoff&&date<=today&&evidence62.has(s.id);
 };
 return diverse([...tv.filter(recent),...movies.filter(recent)].sort((a,b)=>b.score-a.score),18,used,true);
}
function recommend(pool,all){return diverse(scorePool(pool,profile(all)))}
function similar(anchor,p,used=new Set(),limit=24){
 const keys=new Set(features(anchor)),scores=[],links=new Set(franchiseKeys(anchor));
 for(const s of [...catalogue,...films]){
  if(s.id===anchor.id||used.has(s.id)||p?.seen.has(s.id)||feedback[s.id]?.vote<0)continue;
  if(!mapped(s)||s.premiered>day62())continue;
  const pref=signals62[s.id];
  if(pref?.what==='seen'||pref?.what==='less'||pref?.until>Date.now())continue;
  const related=s.name!==anchor.name&&franchiseKeys(s).some(k=>links.has(k));
  let score=related?8:0,signal=related;
  for(const k of features(s))if(keys.has(k)){
   score+=importance[k[0]];
   if('actg'.includes(k[0]))signal=true;
  }
  if(signal)scores.push({s,score:score+(s.rating?.average||6)*.08});
 }
 return diverse(scores.sort((a,b)=>b.score-a.score),limit,used);
}
function reason(s){
 if(evidence62.has(s.id))return evidence62.get(s.id);
 if(!profileCache)return '';
 if(reasons.has(s.id))return reasons.get(s.id);
 let best=0,text='';
 const keys=new Set(features(s));
 for(const {s:source,n,keys:other} of profileCache.sources){
  if(source.id===s.id)continue;
  const common=other.filter(k=>keys.has(k)&&'actg'.includes(k[0])&&profileCache.weights.get(k)>0);
  const score=common.reduce((v,k)=>v+importance[k[0]],0)*Math.log1p(n);
  if(score<=best)continue;
  best=score;
  const person=common.find(k=>k[0]==='c')||common.find(k=>k[0]==='a');
  const g=common.find(k=>k[0]==='g');
  text=person?(person[0]==='c'?'Creator in common':'Shared cast')+' · '+person.slice(1)+' · '+source.name:
   (g?g.slice(1)+' like ':'Similar themes to ')+source.name;
 }
 reasons.set(s.id,text);return text;
}
function bumpProgressRows(title){
 if(!collection)return;
 for(const [section,label] of [[0,'Continue watching'],[0,'Recently watched'],[5,'On this TV']]){
  const row=collection.sections[section].find(r=>r[0]===label);
  if(!row||!row[1].some(x=>x.id===title.id)){invalidate();return}
  // Preserve the currently displayed list until browse() restores its selection.
  if(row[1][0].id!==title.id)collection.sections[section]=collection.sections[section].map(r=>
   r===row?[label,[title,...row[1].filter(x=>x.id!==title.id)]]:r);
 }
}
function shelvesForHome(){
 const today=Math.floor(Date.now()/dayMs);
 if(!collection||collection.day!==today){
  reasons.clear();
  const all=Object.values(vault).sort((a,b)=>(b.played||0)-(a.played||0));
  const recent=all.filter(x=>x.played),list=all.filter(x=>x.saved).map(x=>x.show);
  const pool=unique([...catalogue,...all.map(x=>x.show),...historyShows.map(x=>x.show)]);
  const series=pool.filter(x=>!x.movie&&!x.historyOnly&&!hiddenTitle(x)),fresh=series.filter(unseen);
  const p=profileCache=profile(all),used=new Set();
  const tv=scorePool(series,p),movies=scorePool(films,p);
  const picks=diverse(tv,30,used,true),moviePicks=diverse(movies,30,used);
  const newPicks=newForYou(tv,movies,used);
  const cinema=movieRows(all,moviePicks);
  const anchor=p.strong[0]?.s,personal=[];
  if(anchor)personal.push(['Because you watched '+anchor.name,similar(anchor,p,used,18)]);
  const favourites=new Set(p.ordered.filter(y=>y[0][0]==='g').slice(0,2).map(y=>y[0]));
  const ranked=[...tv.slice(0,1200),...movies.slice(0,1200)].sort((a,b)=>b.score-a.score);
  const loved=new Set(p.sources.filter(x=>feedback[x.s.id]?.vote>0||x.n>=5).flatMap(x=>x.keys.filter(k=>'act'.includes(k[0]))));
  personal.push(['More like your favourites',diverse(ranked.filter(x=>features(x.s).some(k=>loved.has(k))),18,used)]);
  for(const [k] of p.ordered.filter(x=>x[0][0]==='g').slice(0,2)){
   personal.push([k.slice(1)+' for you',diverse(ranked.filter(x=>features(x.s).includes(k)),18,used)]);
  }
  const watched=unique([...recent.filter(x=>x.next?.action==='Watch again').map(x=>x.show),
   ...extra.filter(x=>x.show.movie&&!vault[x.show.id]?.played).map(x=>x.show)]).filter(s=>!(feedback[s.id]?.vote<0));
  const active=recent.filter(x=>!x.dismissed&&x.next?.action!=='Watch again').map(x=>x.show);
  const home=[['Continue watching',active],[p.sources.length?'Top picks for you':'Top rated series',picks],['New for you',newPicks],
   ['New seasons & episodes',fresh],['Your release calendar',calendar65()],['Browse by genre',genreChips()],...browseNew62(),
   ...personal.slice(0,1),['Movie picks',moviePicks],...personal.slice(1),
   ['Hidden gems',diverse(ranked.filter(x=>x.s.rating?.average>=7&&x.s.rating.average<8.2),18,used)],
   ['Something different',diverse([...tv,...movies].filter(x=>!features(x.s).some(k=>favourites.has(k))).sort((a,b)=>b.score-a.score),16,used)],
   ['Watch again',watched],['My List',list],['Recently added',additions.filter(s=>!p.seen.has(s.id)&&!hiddenTitle(s)).sort((a,b)=>b.premiered.localeCompare(a.premiered)).slice(0,35)],
   ['Netflix series',historyShows.map(x=>x.show)],['Netflix films & other entries',extra.map(x=>x.show)],
   ['Featured series',series.slice(0,42)],['Recently watched',recent.map(x=>x.show)],
   ['Top rated',series.slice().sort((a,b)=>(b.rating?.average||0)-(a.rating?.average||0)).slice(0,35)]];
  const alphabet=series.slice().sort(byTitle);
  const genres=genreRows(alphabet);
  const library=[['My List',emptyItem('My List',list)]];
  const adjusted=Object.entries(signals62).filter(([,v])=>v.what!=='hide'||v.until>Date.now())
   .map(([id])=>filmIndex.get(id)||seriesIndex62.get(Number(id))||vault[id]?.show).filter(Boolean);
  const history=[['My activity',[activityCard]],['Adjusted recommendations',adjusted],['On this TV',recent.map(x=>x.show)],['Removed from Continue Watching',recent.filter(x=>x.dismissed).map(x=>x.show)],['Netflix series',historyShows.map(x=>x.show)],['Netflix films & other entries',extra.map(x=>x.show)],['Liked',Object.values(feedback).filter(x=>x.vote>0).map(x=>x.show)],['Disliked',Object.values(feedback).filter(x=>x.vote===-1).map(x=>x.show)],['Unlinked Netflix titles',unique([...list,...Object.values(feedback).map(x=>x.show)]).filter(x=>x.historyOnly)],['Not interested',Object.values(feedback).filter(x=>x.vote===-2).map(x=>x.show)]];
  const sections=[[...home,...genres,['All titles A–Z',alphabet]],cinema,
   [['New seasons & episodes',emptyItem('New',fresh)],['For you',picks],['Featured',series.slice(0,42)],...genres,['All series',alphabet]],library,[],history];
  collection={day:today,sections:sections.map(rows=>rows.filter(x=>x[1].length))};
 }
 return collection.sections[tab];
}
