'use strict';
const activityCard={id:'my-activity',empty:true,name:'My activity',summary:'Explore your Netflix history, playback on this TV and the people and genres behind your picks.',action:'View activity & taste'};
const votes=[[2,'Love this'],[1,'Like'],[-1,'Dislike'],[-2,'Not interested'],[0,'Clear rating']];
let ratingIndex=0,ratingFromGuide=false,ratingTarget;
function voteName(s){return ({2:'Loved',1:'Liked','-1':'Disliked','-2':'Not interested'})[feedback[s.id]?.vote]||'Not rated'}
function rate(s,value){
 if(s.historyOnly&&!s.id.startsWith('nf'))return note('Match this title first');
 const prior=feedback[s.id],vote=value??(prior?.vote===1?-1:prior?0:1);
 if(vote)feedback[s.id]={show:compact(s),vote};else delete feedback[s.id];
 if(!save('feedback.v1',JSON.stringify(feedback))){
  if(prior)feedback[s.id]=prior;else delete feedback[s.id];
  return;
 }
 invalidate();
 acknowledge(vote===-2?'Hidden from discovery':vote>0?voteName(s)+' · We’ll suggest more like this':vote<0?'Disliked · We’ll suggest fewer like this':'Rating cleared');
}
function ratings(s,guide=false){
 if(s.historyOnly&&!s.id.startsWith('nf'))return note('Match this title first');
 stopPreview();ratingFromGuide=guide;ratingTarget=s;
 ratingIndex=Math.max(0,votes.findIndex(x=>x[0]===feedback[s.id]?.vote));
 mode='ratings';paintRatings();
}
function ratingOptions(){
 if(ratingFromGuide||!samsung()||!(shelves[row]?.[0]==='Adjusted recommendations'||recommendationShelf(shelves[row]?.[0]||'')))return votes;
 return [...votes,['less','Suggest fewer like this'],['hide','Hide for 30 days'],['clear','Clear adjustment']];
}
function paintRatings(){
 sheet.hidden=false;sheet.className='drawer rating';sheet.textContent='';
 el(sheet,'b','YOUR RATING');el(sheet,'h4',ratingTarget.name);
 ratingOptions().forEach(([vote,name],i)=>accessible(el(sheet,'div',name+(feedback[ratingTarget.id]?.vote===vote?'   ✓':''),i===ratingIndex?'active':''),name,i===ratingIndex));
 el(sheet,'small','Not interested hides only this title. Dislike also affects similar picks.');
}
function ratingKey(k){
 const options=ratingOptions();
 if([38,40].includes(k)){ratingIndex=(ratingIndex+(k===38?-1:1)+options.length)%options.length;return paintRatings()}
 if(![13,27,10009].includes(k))return;
 if(k===13){
  const [value,name]=options[ratingIndex];
  if(typeof value==='number')rate(ratingTarget,value);
  else {tune62(ratingTarget,value);acknowledge(name)}
 }else lastBack=performance.now();
 sheet.hidden=true;
 if(ratingFromGuide){mode='guide';menu()}else browse();
}
function moreLike(franchise=false){
 const matches=franchise?franchiseTitles(show):similar(show);
 if(!matches.length)return note('No close matches yet');
 related={franchise,show,episodes,index,level,button,searchResults,row,col,tab,nav,shelves,previous:related};
 searchResults=matches;mode='home';browse(true);
}
function returnToTitle(){
 ({show,episodes,index,level,button,searchResults,row,col,tab,nav,shelves}=related);
 related=related.previous;stopPreview();mode='guide';menu();
}
// Measure only short advances in confirmed player time. Never count seek distances.
let sample=0,sessionSeconds=0,loggedShort=false;
function beginActivity(){sample=0;sessionSeconds=0;loggedShort=false}
function recordActivity(){
 if(!confirmed||blocked)return;
 const delta=time-sample;sample=time;
 if(delta>0&&delta<=6&&playing)sessionSeconds+=delta;
}
function flushActivity(){
 if(!confirmed||sessionSeconds<1||blocked)return;
 const id=show.id,month=new Date().toISOString().slice(0,7),day=new Date().toISOString().slice(0,10);
 const a=activity[id]||(activity[id]={days:0,months:{},seconds:0,short:0});
 const priorDays=a.days,priorShort=a.short;
 if(a.date!==day){a.date=day;a.days++}
 a.months[month]=(a.months[month]||0)+Math.floor(sessionSeconds);
 a.seconds+=Math.floor(sessionSeconds);
 if(!loggedShort&&sessionSeconds>=20&&sessionSeconds<180&&duration>600&&time<duration*.2)a.short++;
 if(sessionSeconds>=180)a.short=0;
 loggedShort=true;sessionSeconds=0;
 save('activity.v1',JSON.stringify(activity));
 if(a.days!==priorDays||a.short!==priorShort)invalidate();
}
function activityRows(){
 const all=Object.values(vault),months=new Map(),plays=all.filter(x=>x.played);
 const month=d=>String(d||'').slice(0,7);
 function bucket(d){
  const k=month(d);if(!months.has(k))months.set(k,{views:0,time:0});
  return months.get(k);
 }
 for(const x of historyShows)for(const d of Object.values(x.views||{}))bucket(d).views++;
 for(const x of extra)bucket(x.date).views++;
 let seconds=0;
 for(const x of Object.values(activity))for(const [m,t] of Object.entries(x.months)){bucket(m).time+=t;seconds+=t}
 const rows=plays.filter(x=>!x.show.movie),sum=(a,f)=>a.reduce((n,x)=>n+(f(x)||0),0);
 const uniqueTV=new Set([...historyShows.map(x=>x.show.id),...rows.map(x=>x.show.id)]);
 const uniqueFilms=new Set([...extra.filter(x=>x.show.movie).map(x=>x.show.id),...plays.filter(x=>x.show.movie).map(x=>x.show.id)]);
 const breakdown=[['Series in history',uniqueTV.size],['Films in history',uniqueFilms.size],['Episodes marked watched on TV',sum(rows,x=>x.next?.count)],['Finished films on TV',plays.filter(x=>x.show.movie&&x.next?.count).length],['Series in progress',rows.filter(x=>x.next?.action!=='Watch again').length],['Netflix entries',sum(historyShows,x=>x.count)+extra.length],['TV time since 4.4 · estimated',playerTime(seconds)]];
 const p=profileCache||profile(all);
 const taste=(type,label)=>p.ordered.filter(x=>x[0][0]===type).slice(0,3).map(([k])=>[label,k.slice(1)]);
 const top=new Map(historyShows.map(x=>[x.show.id,[x.show.name,x.count]]));
 for(const x of rows)top.set(x.show.id,[x.show.name,(top.get(x.show.id)?.[1]||0)+(x.next?.count||0)]);
 return [['Overview',breakdown],['My taste',[...taste('g','Genre'),...taste('a','Actor'),...taste('c','Creator')]],
  ['Most watched',Array.from(top.values()).sort((a,b)=>b[1]-a[1]).map(([s,n])=>[s,n+' entries / watched'])],
  ['Monthly',Array.from(months).sort((a,b)=>b[0].localeCompare(a[0])).map(([k,x])=>[k,x.views+' Netflix matches   ·   '+playerTime(x.time)+' TV'])],
  ['Recent',[...plays.map(x=>[x.show.name,new Date(x.played).toISOString().slice(0,10)+'   ·   TV']),...historyShows.map(x=>[x.show.name,x.date+'   ·   Netflix']),...extra.map(x=>[x.show.name,x.date+'   ·   Netflix'])].sort((a,b)=>b[1].localeCompare(a[1]))]];
}
let activityStart=0;
function showActivity(k){
 stopPreview();mode='activity';sheet.hidden=false;sheet.className='stats';sheet.textContent='';
 const pages=activityRows();
 if(k===37||k===39){activityPage=(activityPage+(k===37?-1:1)+pages.length)%pages.length;activityStart=0}
 const lines=pages[activityPage][1];
 activityStart=Math.min(Math.max(0,Math.floor((lines.length-1)/9)*9),Math.max(0,activityStart+(k===38?-9:k===40?9:0)));
 el(sheet,'b','MY ACTIVITY   /   '+(activityPage+1)+' OF '+pages.length);
 const tabs=el(sheet,'header','');
 pages.forEach(([label],i)=>accessible(el(tabs,'span',label,i===activityPage?'active':''),label,i===activityPage));
 for(const [label,value] of lines.slice(activityStart,activityStart+9)){
  const line=el(sheet,'div','');el(line,'strong',label);el(line,'em',String(value));
 }
 if(!lines.length)el(sheet,'div','Watch or rate a title to get started.');
 el(sheet,'small','← →   Sections     '+(lines.length>9?'↑ ↓   Pages     ':'')+'Back   History     ·     Netflix entries are viewing records, not confirmed completions.');
}
