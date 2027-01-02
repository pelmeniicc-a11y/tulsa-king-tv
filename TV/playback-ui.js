'use strict';
// Only provider events may update the saved time. Seek previews are speculative.
let pendingSeek=0,lastSeek=-Infinity,lastDirection=0,lastRepeat=0,held=0;
let hudTimer,hudUntil=0,pausedByPlayer=false,nextTimer,nextDeadline=0,cancelSelected=false;
const hud=el(document.body,'div','','playbackHUD');
const overlay=el(hud,'div','','pauseInfo');
const hudTitle=el(overlay,'strong',''),hudEpisode=el(overlay,'span','');
const timing=el(hud,'div','','timing');
const elapsed=el(timing,'strong',''),remaining=el(timing,'span','');
const timeline=el(hud,'div','','timeline'),playedLine=el(timeline,'i','');
const skipBadge=el(hud,'div','','seekBadge');
const seekMult=el(hud,'div','','seekMult');
const soundBadge=el(hud,'div','','soundBadge');
let seekSpeed=1;
hud.hidden=true;skipBadge.hidden=true;seekMult.hidden=true;
function playerTime(t){
 const n=Math.max(0,Math.floor(t));
 return n>=3600?Math.floor(n/3600)+':'+String(Math.floor(n/60)%60).padStart(2,'0')+':'+String(n%60).padStart(2,'0'):clock(n);
}
function refreshHUD(){
 refreshCue();
 if(!frame||blocked){hud.hidden=true;return}
 const now=Date.now(),seeking=now-lastSeek<1200;
 const t=seeking?pendingSeek:time,valid=Number.isFinite(duration)&&duration>0;
 const full=pausedByPlayer||barIndex>=0||hudUntil>now||seeking;
 const visible=barIndex>=0||pref('progress')==='Always'||(pref('progress')==='Smart'&&full);
 hud.hidden=!full&&!visible;
 if(hud.hidden)return;
 hud.className='playbackHUD'+(pausedByPlayer?' paused':'')+(barIndex>=0?' controls':'');
 overlay.hidden=!pausedByPlayer&&!(hudUntil>now&&!seeking&&barIndex<0);
 if(!overlay.hidden){
  hudTitle.textContent=show.name;
  hudEpisode.textContent=show.movie?(pausedByPlayer?'Paused':'Film'):label(episodes[index])+'   ·   '+episodes[index][2];
 }
 const left=Math.max(0,duration-t);
 soundBadge.hidden=!full||avPref('info')==='Off'||seeking;
 if(!soundBadge.hidden) soundBadge.textContent=currentAudio();
 timing.hidden=!full;
 elapsed.textContent=playerTime(t)+(valid?'  /  '+playerTime(duration):'');
 const finish=new Date(Date.now()+left*1000);
 remaining.textContent=valid?[pref('remaining')==='On'?playerTime(left)+' left':'',pref('finish')==='On'?'Ends '+String(finish.getHours()).padStart(2,'0')+':'+String(finish.getMinutes()).padStart(2,'0'):''].filter(Boolean).join('     ·     '):'';
 timeline.hidden=!visible||!valid;
 timeline.className='timeline'+(full?'':' slim');
 if(valid)playedLine.style.width=Math.min(100,t/duration*100)+'%';
 skipBadge.hidden=!seeking;
 seekMult.hidden=!seeking||seekSpeed<=1;
}
function reveal(ms=2400){
 hudUntil=Date.now()+ms;refreshHUD();
 clearTimeout(hudTimer);hudTimer=setTimeout(refreshHUD,ms+30);
}
function playerState(paused){
 pausedByPlayer=paused;
 if(paused)note('');
 if(barIndex>=0)showBar(barIndex);
 reveal();
}
function resetHUD(){
 resetCue();
 clearTimeout(hudTimer);lastSeek=-Infinity;hudUntil=0;pausedByPlayer=false;held=0;hud.hidden=true;
}
function jump(direction,repeat){
 const now=Date.now();
 if(repeat&&now-lastRepeat<230)return;
 held=repeat&&direction===lastDirection&&now-lastRepeat<650?held+1:0;
 lastRepeat=now;lastDirection=direction;
 const speed=held>=7?4:held>=3?2:1;
 const delta=direction*pref('jump')*speed;
 const base=now-lastSeek<1100?pendingSeek:time;
 pendingSeek=Math.max(0,Math.min(duration||Infinity,base+delta));lastSeek=now;
 command('seek',pendingSeek);
 skipBadge.textContent=(speed>1?'×'+speed+'   ':'')+(direction>0?'+':'−')+Math.abs(delta)+' s     ·     '+playerTime(pendingSeek);
 seekSpeed=speed;seekMult.hidden=speed<=1;seekMult.textContent='×'+speed;
 reveal(1300);
}
function stopCountdown(){
 clearTimeout(nextTimer);nextDeadline=0;
 if(mode==='countdown'){mode='guide';sheet.hidden=true;sheet.className=''}
}
function startNext(){
 stopCountdown();
 if(document.hidden||!episodes[index+1])return;
 index++;level=button=0;retries=0;launch();
}
function paintNext(){
 if(!nextDeadline)return;
 if(document.hidden){stopCountdown();return}
 const seconds=Math.ceil((nextDeadline-Date.now())/1000);
 if(seconds<=0){startNext();return}
 const ep=episodes[index+1];
 sheet.className='nextEpisode';sheet.hidden=false;sheet.textContent='';
 const art=el(sheet,'img','');art.src=stillFor(ep,true);art.alt='';
 el(sheet,'b','NEXT EPISODE   ·   '+label(ep)+'   ·   '+seconds+' s');
 el(sheet,'h4',ep[2]);
 ['Play now','Cancel'].forEach((txt,i)=>accessible(el(sheet,'span',txt,Number(cancelSelected)===i?'active':''),txt,Number(cancelSelected)===i));
 clearTimeout(nextTimer);nextTimer=setTimeout(paintNext,Math.min(1000,nextDeadline-Date.now()));
}
function episodeEnded(manual=false){
 if(!confirmed||blocked)return;
 save('watched-'+idOf(episodes[index]),1);time=0;save(key(),0);remember();closePlayer();
 if(manual)return startNext();
 if(window.desk62?.work()||!auto||show.movie||!episodes[index+1]||document.hidden)return;
 if(!pref('count')){startNext();return}
 mode='countdown';cancelSelected=false;nextDeadline=Date.now()+pref('count')*1000;paintNext();
}
function nextKey(k){
 if([27,10009].includes(k)){lastBack=performance.now();return stopCountdown()}
 if(k===13&&cancelSelected)return stopCountdown();
 if([13,415,10252].includes(k))return startNext();
 if(k===37||k===39){cancelSelected=k===39;paintNext()}
}

// Provider requests are preferences. Only native players expose decoded media here.
let infoPanel=null,infoTimer,infoDismiss;
function bufferedSeconds(v){
 const ranges=v.buffered,t=v.currentTime;
 if(!ranges||!Number.isFinite(t))return null;
 for(let i=0;i<ranges.length;i++){
  if(ranges.start(i)<=t&&ranges.end(i)>=t)return Math.floor(ranges.end(i)-t);
 }
 return 0;
}
function playbackDetails(){
 const direct=native(),unknown='Not reported';
 const server=activeSource||route622?.order[route622.at]||'';
 const source=frame.binge?'BingeAPI · '+(activeSource||'Server unverified'):frame.alt?'VidSrc':direct?(frame.av?'Samsung AVPlay':'Direct video'):
  'CineSrc'+(server?'   /   '+server[0].toUpperCase()+server.slice(1)+(activeSource?'':' requested'):'');
 const rows=[['Source',source]];
 if(!direct&&!frame.alt)rows.push(['Quality',frame.binge?bingeQualityLabel(bingeQualityState(frame.binge.server?.id)):route622?.hd?'Smart HD   ·   '+route622.hd+'p requested':
  quality?qualityLabel()+' requested':'Auto']);
 const height=direct&&(frame.av?frame.av.videoHeight?.():frame.videoHeight);
 const track=direct&&(frame.av?frame.av.current():htmlTracks(frame).find(t=>t.raw.enabled));
 const format=track&&formatTrack(track);
 const buffered=direct&&!frame.av?bufferedSeconds(frame):null;
 rows.push(['Resolution',frame.av?.videoFormat?.()||(height?height+'p':unknown)],
  ['Audio',format&&(format.name||format.count||format.atmos)?format.badge:unknown],
  ['Buffered',buffered==null?unknown:buffered+' s ahead']);
 if(route622?.hd&&!direct&&!frame.alt)rows.push(['HD adjustment',route622.reduction?'1080p → 720p   ·   '+route622.reduction:'None']);
 if(frame.firstMotion&&frame.firstMotion>=started)rows.push(['Startup',((frame.firstMotion-started)/1000).toFixed(1)+' s']);
 const captions=frame.av?(frame.captionSeen?'English cues received':frame.captionRequested?'English requested':'Unverified'):
  Array.from(frame.textTracks||[]).some(t=>t.mode==='showing'&&englishTrack(t))?'English enabled':'Unverified';
 rows.push(['Language',direct?(track&&englishTrack(track)?'English audio':'Audio unverified')+' · '+(avPref('captions')==='Off'?'CC off':'CC '+captions):frame.binge||route622&&!frame.alt?'English CC requested · Audio unverified':'Provider controlled · unverified']);
 rows.push(['Cloud',window.SeriesCloud?.status||'Local'],['Buffering',((frame.waitMs67||0)/1000).toFixed(1)+' s']);
 if(!frame.rift)rows.push(['Waits ≥ 3 s',String(frame.stalls65||0)]);
 if(route622?.mode68)rows.push(['Selection',route622.mode68]);
 if(route622?.switches)rows.push(['Source changes',route622.switches+'   ·   '+route622.lastChange]);
 const stalled=playing&&confirmed&&!blocked&&Date.now()-lastMove>3000&&Date.now()-lastSeek>3000;
 rows.push(['Playback',blocked?'Blocked':!confirmed?'Starting':!playing?'Paused':stalled?'Waiting for video':'Playing']);
 return rows;
}
function hidePlaybackInfo(){
 clearInterval(infoTimer);clearTimeout(infoDismiss);
 infoPanel?.remove();infoPanel=null;
}
function showPlaybackInfo(){
 hidePlaybackInfo();
 const owner=frame;
 infoPanel=el(document.body,'aside','','streamInfo');
 infoPanel.setAttribute('aria-label','Playback information');
 el(infoPanel,'strong','Playback info');
 const list=el(infoPanel,'dl','');
 if(window.desk62)infoPanel.onclick=hidePlaybackInfo;
 el(infoPanel,'small',window.desk62?'Click or press Esc to close':'OK or Back to close');
 let last='';
 function update(){
  if(!frame||frame!==owner)return hidePlaybackInfo();
  const rows=playbackDetails(),key=JSON.stringify(rows);
  if(last===key)return;
  last=key;list.textContent='';
  for(const [name,value] of rows){
   el(list,'dt',name);el(list,'dd',value,value==='Not reported'?'unreported':'');
  }
 }
 infoTimer=setInterval(update,1000);infoDismiss=setTimeout(hidePlaybackInfo,15000);update();
}
