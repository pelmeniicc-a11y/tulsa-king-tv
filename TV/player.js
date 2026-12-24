'use strict';
const originURL='https://cinesrc.st';
const $=id=>document.getElementById(id);
const main=document.querySelector('main'),qualities=['Auto','1080','720'];
const read=k=>{try{return localStorage.getItem(k)}catch{return null}};
function save(k,v){try{localStorage.setItem(k,v)}catch{}}
let index=Number(read('last'))||0,quality=Number(read('quality'))||0,auto=read('auto')!=='false';
if(!episodes[index])index=0;
if(!qualities[quality])quality=0;
let frame=null,playing=false,time=0,duration=0,timeout,watchdog,lastWrite=0,ready=false;
const key=()=> 'position-'+episodes[index].slice(0,2).join('-');
const clock=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
function note(msg,ms=3500){
 clearTimeout(timeout);$('notice').textContent=msg;
 if(ms)timeout=setTimeout(()=>$('notice').textContent='',ms);
}
function menu(){
 main.hidden=false;
 const s=episodes[index][0],list=episodes.filter(e=>e[0]===s);
 $('season').textContent='Season '+s+'   /   '+list.length+' episodes';
 $('options').textContent='Auto-next  ·  '+(auto?'On':'Off');
 $('quality').textContent='CineSrc    /    '+qualities[quality]+(quality?'p':'');
 $('rows').textContent='';
 const start=Math.max(0,Math.min(list.indexOf(episodes[index])-3,list.length-8));
 for(const ep of list.slice(start,start+8)){
  const r=document.createElement('div');r.className='row'+(ep===episodes[index]?' sel':'');
  const t=Number(read('position-'+ep[0]+'-'+ep[1]))||0;
  for(const [tag,value] of [['span',String(ep[1]).padStart(2,'0')],['strong',ep[2]],['small',t?clock(t):'']]){
   const el=document.createElement(tag);el.textContent=value;r.appendChild(el);
  }
  $('rows').appendChild(r);
 }
}
function command(command,...args){if(frame)frame.contentWindow.postMessage({type:'cinesrc:command',command,args},originURL)}
function persist(){if(time>1)save(key(),duration&&duration-time<8?0:Math.floor(time))}
function closePlayer(){
 clearTimeout(watchdog);persist();if(frame)frame.remove();frame=null;playing=ready=false;time=duration=0;note('');window.focus();menu();
}
function launch(restart=false){
 if(frame)closePlayer();
 save('last',index);if(restart)save(key(),0);
 const [s,e]=episodes[index],pos=Number(read(key()))||0;
 const url=new URL(originURL+'/embed/tv/153312');
 const params={s,e,autoplay:true,autonext:false,continueprompt:false,back:'close',seek:15};
 if(pos)params.t=pos;if(quality)params.quality=qualities[quality];
 Object.entries(params).forEach(([k,v])=>url.searchParams.set(k,v));
 main.hidden=true;frame=document.createElement('iframe');
 window.focus();
 frame.allow='autoplay; fullscreen; picture-in-picture; encrypted-media';frame.tabIndex=-1;
 frame.setAttribute('sandbox','allow-scripts allow-same-origin allow-presentation');
 frame.src=url.href;document.body.insertBefore(frame,$('notice'));
 window.focus();
 note('Season '+s+'   ·   Episode '+e+'     '+episodes[index][2]+'   …',0);
 watchdog=setTimeout(()=>{if(!playing)note('Press OK to play. If unavailable, press Back and choose another episode.',0)},17000);
}
window.addEventListener('message',ev=>{
 if(!frame||ev.source!==frame.contentWindow||ev.origin!==originURL||!ev.data)return;
 const m=ev.data;
 switch(m.type){
 case 'cinesrc:ready':ready=true;command('setMuted',[false]);command('setVolume',[1]);command('play');break;
 case 'cinesrc:play':playing=true;clearTimeout(watchdog);note('OK  Pause     ← →  Seek     ↓  Player controls     Back  Episodes');break;
 case 'cinesrc:pause':playing=false;persist();break;
 case 'cinesrc:timeupdate':
 if(Number.isFinite(m.currentTime)&&m.currentTime>=0){time=m.currentTime;duration=Number(m.duration)||0;if(Date.now()-lastWrite>4000){persist();lastWrite=Date.now()}}
 break;
 case 'cinesrc:nextepisode':{
 const next=episodes.findIndex(x=>x[0]===Number(m.season)&&x[1]===Number(m.episode));
 if(next>=0){persist();index=next;time=0;save('last',index);if(!m.internalNavigation)launch()}break}
 case 'cinesrc:ended':time=0;save(key(),0);closePlayer();if(auto&&episodes[index+1]){index++;launch()}break;
 case 'cinesrc:close':closePlayer();break;
 case 'cinesrc:error':note('CineSrc playback error. Press Back to choose another episode.',0);break;
 }
});
function handle(k){
 if(k===10009||k===27){if(frame)closePlayer();else tizen.application.getCurrentApplication().exit();return}
 if(frame){
  if(k===13||k===10252)command(playing?'pause':'play');
  if(k===415)command('play');if(k===19)command('pause');
  if(k===37||k===39){const t=Math.max(0,Math.min(duration||Infinity,time+(k===37?-15:15)));command('seek',t);note(clock(t),1200)}
  if(k===40)frame.focus();
  if(k===38)note(episodes[index][2]+'   ·   '+clock(time)+' / '+clock(duration));
  return;
 }
 const s=episodes[index][0];
 if(k===13||k===415||k===403){launch(k===403);return}
 if(k===37||k===39){const n=episodes.findIndex(x=>x[0]===s+(k===37?-1:1));if(n>=0)index=n}
 if(k===38||k===40){const n=index+(k===38?-1:1);if(episodes[n]?.[0]===s)index=n}
 if(k===405){quality=(quality+1)%qualities.length;save('quality',quality)}
 if(k===406){auto=!auto;save('auto',auto)}
 menu();
}
window.addEventListener('keydown',e=>{e.preventDefault();handle(e.keyCode)},true);
for(const name of ['ColorF0Red','ColorF2Yellow','ColorF3Blue','MediaPlayPause','MediaPlay','MediaPause']){try{tizen.tvinputdevice.registerKey(name)}catch{}}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&frame)closePlayer()});
menu();
