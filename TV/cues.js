'use strict';
// Timings are local, optional and automatic actions require matching cut metadata.
const cue=el(document.body,'div','','episodeCue active');
cue.hidden=true;
let cueLabel='',cueAction='',dismissedCue='',skipUntil=0;
const introSeen=new Set();
let introTimer,creditCancel=false,creditTime;
function armIntro(){
 clearTimeout(introTimer);
 const hideMs=pref('introHide')==='Never'?0:(pref('introHide')==='5 seconds'?5000:9000);
 if(!hideMs)return;
 introTimer=setTimeout(()=>{
  if(cueAction==='intro'&&!cue.hidden){dismissedCue='intro';cue.hidden=true}
 },hideMs);
}
function resetCue(){
 clearTimeout(introTimer);creditCancel=false;
 cueLabel=cueAction=dismissedCue='';skipUntil=0;cue.hidden=true;
}
function episodeCues(){
 if(!confirmed||blocked||show.movie||!Number.isFinite(duration)||duration<=0)return {};
 const markers=segmentIndex[show.externals?.imdb]?.[idOf(episodes[index])]||[];
 const [start,end,outro,cutEnd,post]=markers;
 const sameCut=!cutEnd||Math.abs(cutEnd-duration)<=Math.max(100,duration*.035);
 const intro=sameCut&&end&&start<=time&&time<end-.5&&end<duration-5?end:0;
 const known=sameCut&&outro>0&&outro<duration-3&&outro>=duration*.7;
 const fallback=duration-Math.min(75,duration*.04);
 const credits=outro!==-1&&episodes[index+1]&&time>=(known?outro:fallback);
 const precise=!!cutEnd&&Math.abs(cutEnd-duration)<=3;
 return {intro,credits,precise,known,post:post>time&&post<duration&&sameCut};
}
function refreshCue(){
 const {intro,credits,post,precise,known}=episodeCues();
 if(frame&&playing&&confirmed&&!blocked&&!document.hidden&&!pausedByPlayer){
  const next=episodes[index+1];
  if(next&&!show.movie&&duration>0&&duration-time<=120&&!frame.prepared67){
   frame.prepared67={art:stillFor(next,true),title:next[2],provider:provider()};
   if(typeof Image!=='undefined'){const pic=new Image();pic.src=frame.prepared67.art}
  }
  if(precise&&intro&&pref('introMode')==='Auto skip'&&!frame.skipped67&&Date.now()-lastSeek>3000){
   frame.skipped67=true;skipOpening(intro);return;
  }
 }
 const action=intro?'intro':credits?'next':'';
 if(dismissedCue!==action)dismissedCue='';
 if(action!==cueAction){
  creditCancel=false;
  clearTimeout(introTimer);
  if(action==='intro'&&pref('introMode')!=='Always'&&introSeen.has(show.id+':'+idOf(episodes[index])))dismissedCue='intro';
 }
 const wasIntro=cueAction==='intro'&&!cue.hidden;
 cueAction=action;
 cue.hidden=!frame||!playing||pausedByPlayer||document.hidden||barIndex>=0||!action||
  dismissedCue===action||Date.now()<skipUntil||Date.now()-lastSeek<1200;
 if(cue.hidden){clearTimeout(introTimer);return}
 if(action==='intro'&&!wasIntro){
  introSeen.add(show.id+':'+idOf(episodes[index]));armIntro();
 }
 const text=action==='intro'?'Skip intro   ›':'Next episode   ›';
 const label=creditCancel?'Keep watching':text;
 const count=pref('count');
 const run=credits&&known&&precise&&!post&&!segmentIndex[show.externals?.imdb]?.[idOf(episodes[index])]?.[4]&&auto&&count&&!window.desk62?.work()&&!creditCancel&&!frame.cancel67;
 if(run&&frame.count67==null)frame.count67=time+count;
 if(!run)frame.count67=null;
 const left=run?Math.ceil(frame.count67-time):0;
 if(run&&left<=0){frame.count67=null;return advanceEpisode()}
 const remaining=run?'Playing next in '+left+' s':post?'Scene after credits':pref('remaining')==='On'?playerTime(Math.ceil(Math.max(0,duration-time)))+' left':'';
 if(cueLabel===label){
  if(action==='next')creditTime.textContent=remaining;
  return;
 }
 cueLabel=label;cue.textContent='';cue.className=action==='next'?'episodeCue active next':'episodeCue active';
 if(action==='next'){
  const ep=episodes[index+1],pic=el(cue,'img','');
  pic.alt='';pic.onerror=()=>pic.hidden=true;pic.src=frame.prepared67?.art||stillFor(ep,true);
  creditTime=el(cue,'span',remaining,'creditsTime');
  el(cue,'small','S'+ep[0]+' E'+String(ep[1]).padStart(2,'0')+'   ·   '+(frame.prepared67?.title||ep[2]));
 }
 el(cue,'div',label);
 if(action==='next')el(cue,'em',creditCancel?'Next episode  ›':'‹  Keep watching');
 accessible(cue,label,true);
}
function skipOpening(end){
 if(!end||!confirmed||blocked)return;
 // Wait for the provider's timeupdate before treating the seek as successful.
 skipUntil=Date.now()+2000;cue.hidden=true;
 command('seek',Math.ceil(end));acknowledge('Skipping intro');
}
function advanceEpisode(){
 if(!confirmed||blocked||show.movie||!episodes[index+1])return;
 if(episodeCues().credits)return episodeEnded(true);
 closePlayer();startNext();
}
function handleCue(k){
 if(cue.hidden||barIndex>=0||!frame)return false;
 if(cueAction==='intro')armIntro();
 if(cueAction==='next'&&(k===37||k===39)){
  creditCancel=k===37;frame.count67=null;refreshCue();return true;
 }
if(k===27||k===10009||(creditCancel&&k===13)){
   lastBack=performance.now();
   if(cueAction==='next')frame.cancel67=true;
   if(creditCancel)acknowledge('Keep watching');
   dismissedCue=cueAction;cue.hidden=true;return true
  }
 if(k!==13)return false;
 const {intro,credits}=episodeCues();
 if(cueAction==='intro'&&intro)skipOpening(intro);
 else if(cueAction==='next'&&credits)advanceEpisode();
 return true;
}
