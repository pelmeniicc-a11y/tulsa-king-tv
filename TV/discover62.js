'use strict';
const feed62={guide:[],air:[],trending:[],future:[]};
const day62=()=>new Date().toISOString().slice(0,10);
function merge62(series,movies){
 const ids=new Map(catalogue.map(s=>[s.id,s]));
 for(const s of series){
  if(!s?.name||!Number.isSafeInteger(s.id))continue;
  const old=ids.get(s.id);
  if(old){if(s.airing)old.airing=s.airing;continue}
  if(!Number.isSafeInteger(mappings[s.externals?.imdb])){if(!feed62.guide.some(g=>g.id===s.id))feed62.guide.push(s);continue}
  catalogue.push(s);ids.set(s.id,s);
 }
 for(const s of movies){
  if(!s?.name||!Number.isSafeInteger(s.movie)||s.id!=='m'+s.movie)continue;
  if(s.premiered>day62()){if(!feed62.future.some(m=>m.id===s.id))feed62.future.push(s);continue}
  if(!filmIndex.has(s.id)){films.push(s);filmIndex.set(s.id,s)}
 }
}
if(typeof expansion!=='undefined'){
 const [series,movies,guides,networks,meta]=expansion;
 for(const s of catalogue)s.networkName=networks[s.id]||s.network?.name;
 for(const s of films)if(meta[s.movie]){
  const [date,terms,language]=meta[s.movie];s.release=date;s.keywords=terms;s.language=language==='en'?'English':language;
 }
 merge62(series,movies);feed62.guide.push(...guides);
}
let appliedFeed62='';
function refresh62(data){
 if(frame||!Array.isArray(data?.series)||!Array.isArray(data.movies))return false;
 const today=day62(),signature=JSON.stringify([today,data.series,data.movies]);
 if(signature===appliedFeed62)return false;
 feed62.future=[];
 merge62(data.series,data.movies);
 for(const s of data.series)if(mapped(s))seriesIndex62.set(s.id,s);
 rebuildFranchises();
 feed62.air=data.series.filter(s=>s.airing>=today).sort((a,b)=>a.airing.localeCompare(b.airing));
 feed62.trending=data.movies.filter(s=>s.trending&&s.premiered<=today);
 appliedFeed62=signature;
 invalidate();
 return true;
}
function browseNew62(){
 const year=String(new Date().getFullYear()-1),today=day62();
 const dates=s=>s.release||s.premiered||'';
 const sort=(a,b)=>dates(b).localeCompare(dates(a))||(b.rating?.average||0)-(a.rating?.average||0);
 const fresh=pool=>pool.filter(s=>dates(s)>=year&&dates(s)<=today&&!hiddenTitle(s)).sort(sort);
 const tv=fresh(catalogue),movies=fresh(films);
 return [['New series',tv],['New releases',movies],['Trending this week',feed62.trending],['Airing soon',feed62.air],['Coming to cinemas',feed62.future]]
  .map(([name,items])=>[name,items.filter(s=>!hiddenTitle(s))]).filter(x=>x[1].length);
}
const signals62=local('settings.taste62',{}), impressions62=local('settings.seen62',{});
let rotation62=Number(read('settings.rotation62'))||0;
function tune62(s,what){
 if(what==='refresh'){rotation62++;save('settings.rotation62',rotation62)}
 else{
  if(what==='clear')delete signals62[s.id];
  else signals62[s.id]={what,until:what==='hide'?Date.now()+30*dayMs:0};
  save('settings.taste62',JSON.stringify(signals62));
 }
 invalidate();
}
function register62(s){
 const old=impressions62[s.id]||[0,0];
 if(Date.now()-old[1]<dayMs)return;
 impressions62[s.id]=[Date.now()-old[1]<14*dayMs?old[0]+1:1,Date.now()];
 return true;
}
const motifs62=[
 ['Organized crime',/mobster|mafia|gangster|organized crime|cartel|crime family|crime boss/],
 ['Power struggles',/corrupt|power struggle|dynasty|politic|presiden|senator/],
 ['Criminal double lives',/double life|undercover|criminal|drug deal|money launder|drug lord/],
 ['Dark humour',/dark comedy|black comedy|morbid humour|irreverent comedy/],
 ['Satire',/satir|absurd|parody|incompetent|workplace/],
 ['Secrets and betrayal',/dark secret|family secret|scandal|betray|affair|suburb/],
 ['Psychological crime',/serial killer|psychopath|profiling|psychological|forensic/],
 ['Mystery',/disappear|cold case|murder|detective|investigat/],
 ['Revenge',/assassin|revenge|hitman|vigilante|vengeance/],
 ['Speculative fiction',/alien|spacecraft|dystop|time travel|astronaut|artificial intelligence/],
 ['Medical mysteries',/hospital|surgeon|medical|diagnos/],
 ['Espionage',/espionage|intelligence agency|counterterror|spy |cia |mi5/]
];
const motifCache62=new Map();
function motifs(s){
 if(!motifCache62.has(s.id)){
  const body=(s.summary+' '+(s.keywords||[]).join(' ')).toLowerCase();
  motifCache62.set(s.id,motifs62.filter(x=>x[1].test(body)).map(x=>x[0]));
 }
 return motifCache62.get(s.id);
}
// TVmaze IDs, parent first. Keep direct relationships separate from shared genres.
const franchise62=new Map();
for(const [parent,...children] of [
 [59344,85216], // Tulsa King
 [169,618], // Breaking Bad
 [82,44778], // Game of Thrones
 [66,26020], // The Big Bang Theory
 [27848,53327,60550], // Yellowstone
 [161,58846,67316,78665], // Dexter
 [15299,62998], // The Boys
 [73,64501,60879], // The Walking Dead
 [1216,60175], // Bosch
 [63,62], // The Vampire Diaries
 [526,84611] // The Office (US)
]){
 for(const id of [parent,...children])franchise62.set(id,parent);
}
// Match the current catalogue and later feed additions locally. No profile data is used.
let franchiseIndex,franchiseMembers;
function rebuildFranchises(){
 franchiseIndex=new Map();franchiseMembers=new Map();
 const ids=new Map(),names=new Map(),sequels=new Map();
 const normal=name=>name.toLowerCase().replace(/\s+/g,' ').trim();
 const add=(map,key,value)=>{
  if(!map.has(key))map.set(key,[]);
  map.get(key).push(value);
 };
 const join=(key,items)=>{
  if(items.length<2||items.every(s=>normal(s.name)===normal(items[0].name)))return;
  franchiseMembers.set(key,items);
  for(const s of items)add(franchiseIndex,s.id,key);
 };
 const titles=catalogue.concat(films);
 for(const s of titles){
  const n=mapped(s);
  if(!n)continue;
  if(franchise62.has(s.id))add(franchiseMembers,'fc'+franchise62.get(s.id),s);
  const key=(s.movie?'m':'t')+n;
  // Ambiguous mappings are not evidence of a shared franchise.
  ids.set(key,ids.has(key)?null:s);
  const name=normal(s.name);
  if(name.length>=5)names.set(name,names.has(name)?null:s);
  const stem=name.split(/: | (?:part |chapter )?(?:[2-9]|ii|iii|iv|v|vi|vii|viii|ix)(?:$|[ :])/)[0];
  if(stem.length>=5)add(sequels,(s.movie?'m':'t')+stem,s);
 }
 if(typeof franchiseData!=='undefined')franchiseData.forEach((g,i)=>{
  join('fw'+i,g.map(key=>ids.get(key)).filter(Boolean));
 });
 // For a new instalment absent from the snapshot require a distinctive title
 // root plus a shared cast or creator credit. Never infer from genre alone.
 for(const [stem,items] of sequels){
  if(items.length<2||items.length>40)continue;
  const creditsByName=new Map();
  for(const s of items){
   for(const k of new Set(features(s)))if((k[0]==='a'||k[0]==='c')&&k.length>3)add(creditsByName,k,s);
  }
  for(const [credit,group] of creditsByName)join('fn'+stem+'|'+credit,group);
 }
 // Also recognise an explicitly named parent in fresh catalogue summaries.
 for(const s of titles){
  if(!s.summary||!mapped(s))continue;
  const m=s.summary.match(/\b(?:spin[- ]?off (?:of|from)|(?:prequel|sequel) to) (?:the (?:film|series) )?["“]?([^"”.,;!?\n]{5,80})(?=["”.,;!?\n]|$)/i);
  const parent=m&&names.get(normal(m[1]));
  if(parent&&parent.id!==s.id)join('fp'+s.id,[s,parent]);
 }
}
function franchiseKeys(s){ if(!franchiseIndex)rebuildFranchises();
 const curated=franchise62.get(s.id);
 const keys=franchiseIndex.get(s.id)||[];
 return curated?['fc'+curated,...keys]:keys;
}
// Whole-title timelines, by principal story setting. Series can span overlapping eras.
// IDs use the same TVmaze numbers and TMDB movie keys as the catalogue.
const storyTimelines=[
 // https://www.starwars.com/news/star-wars-movies-and-series-guide
 [62296,52339,'m1893','m1894','m12180',563,61886,'m1895',75876,49190,84190,'m348350',52260,52341,117,'m330459','m11','m1891','m1892',38963,52523,52343,62271,'m1228710',36483,'m140607','m181808','m181812'],
 // John Wick, Fear Street, Breaking Bad, Yellowstone, Dexter, Westeros
 [34364,'m245891','m324552','m458156','m541671','m603692'],
 ['m591275','m591274','m1001414','m591273'],
 [618,169,'m559969'],
 [53327,60550,27848],
 [67316,161,58846,78665],
 [44778,53063,82],
 // Middle-earth, Wizarding World, Hunger Games
 [33352,'m839033','m49051','m57158','m122917','m120','m121','m122'],
 ['m259316','m338952','m338953','m671','m672','m673','m674','m675','m767','m12444','m12445'],
 ['m695721','m1300968','m70160','m101299','m131631','m131634'],
 // Fast & Furious, Conjuring, Tulsa King, Big Bang Theory
 ['m9799','m584','m13804','m51497','m82992','m9615','m168259','m337339','m384018','m385128','m385687'],
 ['m439079','m396422','m968051','m250546','m138843','m521029','m259693','m423108','m1038392'],
 [59344,85216],[26020,66]
];
const timelineById=new Map();
for(const line of storyTimelines)for(const id of line)timelineById.set(id,line);
function storySort(selected,items){
 const line=timelineById.get(selected.id)||timelineById.get(items.find(s=>timelineById.has(s.id))?.id);
 if(!line)return null;
 const rank=s=>line.indexOf(s.id);
 const placed=items.filter(s=>rank(s)>=0).sort((a,b)=>rank(a)-rank(b));
 if(!placed.length)return null;
 return {titles:placed.concat(items.filter(s=>rank(s)<0)),placed:placed.length};
}
// Detail pages include watched titles and all parts, independent of recommendation limits.
function franchiseTitles(selected){
 const results=new Map();
 for(const key of franchiseKeys(selected)){
  for(const s of franchiseMembers.get(key)||[]){
   if(s.id!==selected.id&&s.premiered<=day62())results.set(s.id,s);
  }
 }
 for(const id of timelineById.get(selected.id)||[]){
  const s=filmIndex.get(id)||seriesIndex62.get(id);
  if(s&&id!==selected.id&&mapped(s)&&s.premiered<=day62())results.set(id,s);
 }
 const date=s=>s.release||s.premiered;
 return [...results.values()].sort((a,b)=>date(a).localeCompare(date(b))||a.name.localeCompare(b.name,undefined,{numeric:true}));
}
const evidence62=new Map();
function model62(p,movie){
 const rows=new Map(),index=new Map(),genres=new Map();
 const push=(s,n)=>{
  if(!s||s.historyOnly)return;
  const source=(movie?filmIndex:seriesIndex62).get(s.id)||s;
  const vote=feedback[s.id]?.vote,preference=signals62[s.id]?.what;
  // "Not interested" only excludes this title. Dislike and Less affect neighbours.
  if(vote===-2&&preference!=='less')return;
  const same=!!source.movie===movie;
  let value=preference==='less'||vote<0?-1:preference==='more'?1.3:vote===2?1:vote===1?.79:Math.min(.83,n/13);
  const affinity=value;
  if(!same)value*=.18;
  if(rows.has(s.id)&&Math.abs(rows.get(s.id).value)>=Math.abs(value))return;
  rows.set(s.id,{s:source,value,affinity});
 };
 for(const {s,n} of p.sources)push(s,n);
 for(const x of Object.values(feedback))if(x.vote===-1)push(x.show,-10);
 for(const id of Object.keys(signals62))if(['more','less'].includes(signals62[id].what))push(filmIndex.get(id)||seriesIndex62.get(Number(id)),10);
 for(const source of rows.values()){
  const {s,value}=source;
  for(const g of s.genres||[])genres.set(g,(genres.get(g)||0)+value);
  for(const key of matchKeys62(s)){
   if(!index.has(key))index.set(key,[]);
   index.get(key).push(source);
  }
 }
 return {index,genres};
}
function matchKeys62(s){
 return [...new Set([...franchiseKeys(s),...motifs(s).map(x=>'m'+x),...features(s).filter(k=>k[0]==='a'||k[0]==='c'),
 ...(s.genres||[]).filter(g=>!['Drama','Comedy','Action','Family'].includes(g)).map(x=>'g'+x)])];
}
const seriesIndex62=new Map(catalogue.map(s=>[s.id,s]));
function rank62(s,model,day,entry){
 const {index,genres}=model;
 const sum=new Map(),why=new Map(),credited=new Set();
 for(const key of matchKeys62(s)){
  const hits=index.get(key);
  if(!hits)continue;
  // A known franchise should outweigh a weak public rating for an established favourite.
  const power=key[0]==='f'?(key.startsWith('fn')?5:8):({a:.44,c:1.55,m:1.2,g:.63})[key[0]]/Math.sqrt(1+hits.length*.09);
  for(const hit of hits){
   if(hit.s.id===s.id)continue;
   const mismatch=(s.type==='Animation')!==(hit.s.type==='Animation');
   if(key[0]==='f'){
    if(hit.affinity<.42||credited.has(hit)||s.name===hit.s.name)continue;
    credited.add(hit);
   }
   const value=key[0]==='f'&&!!s.movie!==!!hit.s.movie ? hit.affinity*.55 : hit.value;
   // Companion shows keep the franchise link but inherit less of a drama's score.
   const companion=key[0]==='f'&&s.type==='Talk Show'&&hit.s.type!=='Talk Show';
   const weight=power*value*(mismatch?.32:1)*(companion?.25:1);
   sum.set(hit,(sum.get(hit)||0)+weight);
   if(!why.has(hit)||why.get(hit).power<power)why.set(hit,{key,power});
  }
 }
 let best=0,second=0,third=0,anchor,negative=0;
 for(const [x,v] of sum){
  if(v<0)negative=Math.min(negative,v);
  else if(v>best){third=second;second=best;best=v;anchor=x}
  else if(v>second){third=second;second=v}else if(v>third)third=v;
 }
 const matches=(s.genres||[]).map(g=>genres.get(g)||0);
 const genre=Math.log1p(Math.max(0,...matches))*.26;
 // Give corroborated matches and deliberate choices more weight than incidental overlap.
 const link=anchor&&why.get(anchor).key[0];
 const explicit=anchor&&(feedback[anchor.s.id]?.vote===2||signals62[anchor.s.id]?.what==='more');
 const support=best>0&&second>.45?Math.min(.55,second*.18):0;
 const affinityBonus=explicit&&link!=='a'&&link!=='g'?Math.min(.75,best*.16):0;
 const incidental=link==='a'&&!second ? .5 : 0;
 const qualityFloor=anchor&&why.get(anchor).key[0]==='f'?6:0;
 const quality=((Math.max(qualityFloor,Math.min(8.9,s.rating?.average||6.25)))-7)*.91+(s.weight>=90?.32:0)-(s.weight<75?.78:0);
 const age=new Date().getFullYear()-Number(s.premiered?.slice(0,4)||1990);
 const fresh=age<4?.42:age<12?.2:0;
 const penalty=s.type&&!['Scripted','Animation'].includes(s.type)?2.4:s.genres?.includes('Children')&&!s.genres.includes('Animation')?1.8:0;
 const observed=impressions62[s.id]||[0,0];
 const fatigue=Date.now()-observed[1]<14*dayMs?Math.min(1.6,observed[0]*.23):0;
 const salt=Math.sin((parseInt(String(s.id).replace(/^m/,''))||0)*13.17+day*31+rotation62*97);
 if(anchor){
  const k=why.get(anchor).key;
  const label=k.startsWith('fn')?'Related title':k[0]==='f'?'Same franchise':k[0]==='a'?'Shared cast · '+k.slice(1):k[0]==='c'?'Same creator · '+k.slice(1):k.slice(1);
  if(entry){entry.source=anchor.s.id;entry.reason=k[0]==='f'?'franchise':k}
  evidence62.set(s.id,label+'  /  '+anchor.s.name);
 }
 return support+affinityBonus-incidental+best+.52*second+.27*third+negative+genre+quality+fresh-penalty-fatigue+salt*.17+(s.language==='English'||s.language==='en'?.35:0);
}
