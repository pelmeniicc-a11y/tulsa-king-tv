'use strict';
// Timings are local, optional and never seek or start another episode on their own.
const cue=el(document.body,'div','','episodeCue active');
cue.hidden=true;
let cueLabel='',cueAction='',dismissedCue='',skipUntil=0;
function resetCue(){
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
 cueAction=action;
 cue.hidden=!frame||!playing||pausedByPlayer||document.hidden||barIndex>=0||!action||
  dismissedCue===action||Date.now()<skipUntil||Date.now()-lastSeek<1200;
 if(cue.hidden)return;
 const text=action==='intro'?'Skip intro   ›':'Next episode   ›';
 const label=post&&action==='next'?'Scene after credits   ·   '+text:text;
 if(cueLabel===label)return;
 cueLabel=label;cue.textContent='';cue.className=action==='next'?'episodeCue active next':'episodeCue active';
 if(action==='next'){
  const ep=episodes[index+1],pic=el(cue,'img','');
  pic.alt='';pic.onerror=()=>pic.hidden=true;pic.src=stillFor(ep,true);
  el(cue,'small','S'+ep[0]+' E'+String(ep[1]).padStart(2,'0')+'   ·   '+ep[2]);
 }
 el(cue,'div',label);accessible(cue,label,true);
}
function skipOpening(end){
 if(!end||!confirmed||blocked)return;
 // Wait for the provider's timeupdate before treating the seek as successful.
 skipUntil=Date.now()+2000;cue.hidden=true;
 command('seek',Math.ceil(end));note('Skipping intro',1200);
}
function advanceEpisode(){
 if(!confirmed||blocked||show.movie||!episodes[index+1])return;
 if(episodeCues().credits)return episodeEnded(true);
 closePlayer();startNext();
}
function handleCue(k){
 if(cue.hidden||barIndex>=0||!frame)return false;
 if(k===27||k===10009){
  lastBack=performance.now();dismissedCue=cueAction;cue.hidden=true;return true;
 }
 if(k!==13)return false;
 const {intro,credits}=episodeCues();
 if(cueAction==='intro'&&intro)skipOpening(intro);
 else if(cueAction==='next'&&credits)advanceEpisode();
 return true;
}
