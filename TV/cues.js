'use strict';
// Timings are local, optional and never seek or start another episode on their own.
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
 return {intro,credits,post:post>time&&post<duration&&sameCut};
}
function refreshCue(){
 const {intro,credits,post}=episodeCues();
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
 const remaining=post?'Scene after credits':pref('remaining')==='On'?playerTime(Math.ceil(Math.max(0,duration-time)))+' left':'';
 if(cueLabel===label){
  if(action==='next')creditTime.textContent=remaining;
  return;
 }
 cueLabel=label;cue.textContent='';cue.className=action==='next'?'episodeCue active next':'episodeCue active';
 if(action==='next'){
  const ep=episodes[index+1],pic=el(cue,'img','');
  pic.alt='';pic.onerror=()=>pic.hidden=true;pic.src=stillFor(ep,true);
  creditTime=el(cue,'span',remaining,'creditsTime');
  el(cue,'small','S'+ep[0]+' E'+String(ep[1]).padStart(2,'0')+'   ·   '+ep[2]);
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
  creditCancel=k===37;refreshCue();return true;
 }
if(k===27||k===10009||(creditCancel&&k===13)){
   lastBack=performance.now();
   if(creditCancel)acknowledge('Keep watching');
   dismissedCue=cueAction;cue.hidden=true;return true
  }
 if(k!==13)return false;
 const {intro,credits}=episodeCues();
 if(cueAction==='intro'&&intro)skipOpening(intro);
 else if(cueAction==='next'&&credits)advanceEpisode();
 return true;
}
