'use strict';
if(window.webkit?.messageHandlers?.seriesDesktop){
 const style=document.createElement('style');
 style.textContent='[role=button],.tabs span,#sheet>div,.control-item,.keyboard span{cursor:pointer} [role=button]:hover,.tabs span:hover,.keyboard span:hover,.control-item:hover{box-shadow:0 0 0 3px #ffd086;border-radius:10px}';
 document.head.appendChild(style);
 let wheel=0;
 window.addEventListener('wheel',e=>{
  if(frame||performance.now()-wheel<180)return;
  wheel=performance.now();
  handle(Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX>0?39:37:e.deltaY>0?40:38);
 });
 window.addEventListener('keydown',e=>{
  if(e.metaKey||e.ctrlKey||e.altKey||e.defaultPrevented)return;
  if(mode==='keyboard'&&!frame&&(/^[a-z0-9 ]$/i.test(e.key)||e.key==='Backspace')){
   query=e.key==='Backspace'?query.slice(0,-1):(query+e.key.toUpperCase()).slice(0,55);
   pick=-1;cursor=39;lookup();e.preventDefault();return;
  }
  if(e.key==='Backspace'||e.key===' '&&frame){handle(frame&&e.key===' '?13:27);e.preventDefault()}
 });
 document.addEventListener('click',e=>{
  const hit=s=>e.target.closest(s),at=s=>Array.from(document.querySelectorAll(s)).indexOf(hit(s));
  if(frame){
   if(hit('.episodeCue'))return handle(13);
   if(hit('.soundBadge'))return note(currentAudio(),6000);
   if(hit('.control-item')){showBar(at('.control-item'));handle(13)}
   else handle(40);
   return;
  }
  if(!sheet.hidden){
   if(hit('.keyboard span')){cursor=at('.keyboard span');pick=-1;handle(13);return}
   if(mode==='keyboard'){
    if(!hit('#sheet'))return handle(27);
    if(hit('.matches>div[role=button]')){pick=Math.max(0,pick-4)+at('.matches>div[role=button]');handle(13)}
    return;
   }
   const i=at('#sheet>div');
   if(i<0){if(!hit('#sheet'))handle(27);return}
   if(mode==='actions')option=i;
   else if(mode==='ratings')ratingIndex=i;
   else if(mode==='appearance'||mode==='settings'||mode==='audio')setting=i;
   else return;
   handle(13);return;
  }
  if(hit('.tabs span')){mode='nav';nav=at('.tabs span');handle(13);return}
  if(hit('.resumeRow>div')){col=shelves[0][1].findIndex(x=>String(x.id)===hit('.resumeRow>div').dataset.id);heroButton=0}
  else if(hit('.heroActions>div,.guideLink'))heroButton=hit('.guideLink')?1:at('.heroActions>div');
  else if(hit('.strip>div,.chipRow>div')){
   const ri=featured()?1:row,line=shelves[ri],offset=ri===row?col:rememberedColumn(line);
   col=hit('.chipRow>div')?at('.chipRow>div'):Math.max(0,Math.min(offset-2,line[1].length-5))+at('.strip>div');
   row=ri;
  }else if(hit('.buttons>div')){button=at('.buttons>div');level=0}
  else if(hit('.seasonTabs span')){
   index=episodes.findIndex(x=>x[0]===Number(hit('.seasonTabs span').textContent.split(' ')[1]));level=1;return menu();
  }else if(hit('.rail>div')){
   index+=at('.rail>div')-Array.from(document.querySelectorAll('.rail>div')).indexOf(hit('.rail>div').parentNode.querySelector('.currentEpisode'));
   level=2;return menu();
  }else return;
  if(mode==='nav')mode='home';
  handle(13);
 });
}
