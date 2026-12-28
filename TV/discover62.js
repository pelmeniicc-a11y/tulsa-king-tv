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
function refresh62(data){
 if(!data?.series||!Array.isArray(data.movies))return;
 feed62.future=[];
 merge62(data.series,data.movies);
 for(const s of data.series)if(mapped(s))seriesIndex62.set(s.id,s);
 feed62.air=data.series.filter(s=>s.airing>=day62()).sort((a,b)=>a.airing.localeCompare(b.airing));
 feed62.trending=data.movies.filter(s=>s.trending&&s.premiered<=day62());
 invalidate();
}
function browseNew62(){
 const year=String(new Date().getFullYear()-1),today=day62();
 const dates=s=>s.release||s.premiered||'';
 const sort=(a,b)=>dates(b).localeCompare(dates(a))||(b.rating?.average||0)-(a.rating?.average||0);
 const fresh=pool=>pool.filter(s=>dates(s)>=year&&dates(s)<=today&&!hiddenTitle(s)).sort(sort);
 const tv=fresh(catalogue),movies=fresh(films);
 return [['New series',tv],['New releases',movies],['Trending this week',feed62.trending],['Airing soon',feed62.air],['Coming to cinemas',feed62.future]].filter(x=>x[1].length);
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
 impressions62[s.id]=[old[0]+1,Date.now()];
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
const evidence62=new Map();
function model62(p,movie){
 const rows=new Map(),index=new Map(),genres=new Map();
 const push=(s,n)=>{
  if(!s||s.historyOnly)return;
  const source=(movie?filmIndex:seriesIndex62).get(s.id)||s;
  const vote=feedback[s.id]?.vote,preference=signals62[s.id]?.what;
  const same=!!source.movie===movie;
  let value=preference==='less'||vote<0?-1:preference==='more'?1.3:vote===2?1:vote===1?.79:Math.min(.83,n/13);
  if(!same)value*=.18;
  if(rows.has(s.id)&&Math.abs(rows.get(s.id).value)>=Math.abs(value))return;
  rows.set(s.id,{s:source,value});
 };
 for(const {s,n} of p.sources)push(s,n);
 for(const x of Object.values(feedback))if(x.vote<0)push(x.show,-10);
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
 return [...new Set([...motifs(s).map(x=>'m'+x),...features(s).filter(k=>k[0]==='a'||k[0]==='c'),
 ...(s.genres||[]).filter(g=>!['Drama','Comedy','Action','Family'].includes(g)).map(x=>'g'+x)])];
}
const seriesIndex62=new Map(catalogue.map(s=>[s.id,s]));
function rank62(s,model,day){
 const {index,genres}=model;
 const sum=new Map(),why=new Map();
 for(const key of matchKeys62(s)){
  const hits=index.get(key);
  if(!hits)continue;
  const power=({a:.44,c:1.55,m:1.2,g:.63})[key[0]]/Math.sqrt(1+hits.length*.09);
  for(const hit of hits){
   if(hit.s.id===s.id)continue;
   const mismatch=(s.type==='Animation')!==(hit.s.type==='Animation');
   const weight=power*hit.value*(mismatch?.32:1);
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
 const quality=((Math.min(8.9,s.rating?.average||6.25))-7)*.91+(s.weight>=90?.32:0)-(s.weight<75?.78:0);
 const age=new Date().getFullYear()-Number(s.premiered?.slice(0,4)||1990);
 const fresh=age<4?.42:age<12?.2:0;
 const penalty=s.type&&!['Scripted','Animation'].includes(s.type)?2.4:s.genres?.includes('Children')&&!s.genres.includes('Animation')?1.8:0;
 const observed=impressions62[s.id]||[0,0];
 const fatigue=Date.now()-observed[1]<14*dayMs?Math.min(1.6,observed[0]*.23):0;
 const salt=Math.sin((parseInt(String(s.id).replace(/^m/,''))||0)*13.17+day*31+rotation62*97);
 if(anchor){
  const k=why.get(anchor).key;
  const label=k[0]==='a'?'Shared cast · '+k.slice(1):k[0]==='c'?'Same creator · '+k.slice(1):k.slice(1);
  evidence62.set(s.id,label+'  /  '+anchor.s.name);
 }
 return best+.52*second+.27*third+negative+genre+quality+fresh-penalty-fatigue+salt*.17+(s.language==='English'||s.language==='en'?.35:0);
}
