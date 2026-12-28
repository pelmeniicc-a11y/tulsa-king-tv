'use strict';
let level=0,button=0;
function stillFor(ep,small=false){
 if(show.movie)return artURL(landscapes[show.movie]?.[0]||show.backdropPath)||poster(show);
 if(show.id===59344&&ep[0]<=4)return (small?'thumbs/':'art/')+idOf(ep)+'.jpg';
 return photo((small?ep[5]:ep[4])||ep[5]||ep[4]||show.image?.medium);
}
function menu(){
 if(window.desk62)return window.desk62.detail();
 panel.hidden=true;main.hidden=false;main.textContent='';
 const ep=episodes[index],pos=position(ep),s=ep[0],list=episodes.filter(e=>e[0]===s);
 main.className=show.movie?'cinema':'';
 const img=el(main,'img','','detailArt');img.alt='';img.onerror=()=>{img.onerror=null;img.src=poster(show)||'icon.png'};
 img.src=stillFor(ep);
 const info=el(main,'div','','story');
 el(info,'b',[show.movie?'FILM':'SERIES',show.premiered?.slice(0,4),...(show.genres||[]).slice(0,2),show.rating?.average?'★ '+show.rating.average:''].filter(Boolean).join('   /   '));
 wordmark(info,show);
 if(!show.movie)el(info,'h2',label(ep)+'    ·    '+ep[2]);
 else el(info,'p',(show.summary||'').replace(/<[^>]*>/g,''));
 const status=pos?clock(pos)+'   ·   '+Math.ceil(Math.max(0,lengthOf(ep)-pos)/60)+' min left':done(ep)?'✓ Watched':viewed(ep)?'Netflix   ·   '+viewed(ep):ep[3]+' min';
 const lastSource=provider()==='Archive'?'':lastTVSource();
 el(info,'div',status+(lastSource?'   ·   Last played on '+lastSource:'')+(show.movie?'':'      /      '+episodes.filter(done).length+' of '+episodes.length+' watched'),'runtime');
 const lastAudio=avPref('info')==='On'&&show.movie&&read('settings.lastAudio.'+show.id);
 if(lastAudio)el(info,'div','Last direct playback   ·   '+lastAudio,'lastFormat');
 if(pos)el(el(info,'div','','meter'),'i','').style.width=percent(ep)+'%';
 const bar=el(main,'div','','buttons');
 const primary=mapped(show)?'▶   '+(pos?'Resume':done(ep)?'Play again':show.movie?'Play film':'Play episode'):'Guide only';
 const actions=[primary,saved(show.id)?'✓   My List':'+   My List','•••   More'];
 if(franchiseTitles(show).length)actions.push('More in this franchise');
 actions.forEach((txt,i)=>accessible(el(bar,'div',txt,!level&&button===i?'focus':''),txt+', '+show.name,!level&&button===i));
 if(show.movie)return;
 const seasons=[...new Set(episodes.map(e=>e[0]))],at=seasons.indexOf(s);
 const tabs=el(main,'div','','seasonTabs');
 const offset=Math.min(Math.max(0,at-2),Math.max(0,seasons.length-6));
 for(const n of seasons.slice(offset,offset+6))accessible(el(tabs,'span','Season '+n,s===n?(level===1?'focus':'seasonOn'):''),'Season '+n,s===n);
 el(tabs,'small',list.filter(done).length+' / '+list.length+' watched');
 const rail=el(main,'div','','rail');
 const start=Math.min(Math.max(0,list.indexOf(ep)-2),Math.max(0,list.length-5));
 for(const x of list.slice(start,start+5)){
  const card=el(rail,'div','',x===ep?(level===2?'currentEpisode focused':'currentEpisode'):'');
  accessible(card,label(x)+', '+x[2]+(done(x)?', watched':''),x===ep);
  const tile=el(card,'div','','tile');
  const pic=el(tile,'img','');pic.alt='';pic.src=stillFor(x,true);
  el(tile,'span',position(x)?clock(position(x)):done(x)?'✓ Watched':viewed(x)?'Netflix':x[3]+' min');
  if(percent(x))el(el(tile,'div','','meter'),'i','').style.width=percent(x)+'%';
  el(card,'strong',x[1]+'.  '+x[2]);
 }
}
function guideKey(k){
 if(k===404)return mark();
 if(k===415||k===10252){retries=0;index=recommendation();return launch()}
 if(k===403)return launch(true);
 if(k===405){cycleQuality();note('Quality   ·   '+qualityLabel())}
 if(k===406){auto=!auto;save('auto',auto);note('Auto-next   ·   '+(auto?'On':'Off'))}
 if(k===13){
  if(level===1){level=2;return menu()}
  if(!level&&button===1){remember(true);return menu()}
  if(!level&&button===2)return actions();
  if(!level&&button===3)return moreLike(true);
  retries=0;return launch();
 }
 if(!show.movie&&(k===38||k===40))level=Math.max(0,Math.min(2,level+(k===38?-1:1)));
 if(k===37||k===39){
  const step=k===37?-1:1,s=episodes[index][0];
  if(!level)button=Math.min(franchiseTitles(show).length?3:2,Math.max(0,button+step));
  else if(level===1){
   const seasons=[...new Set(episodes.map(e=>e[0]))],target=seasons[seasons.indexOf(s)+step];
   const first=episodes.findIndex(e=>e[0]===target);
   if(first>=0){const next=recommendation();index=episodes[next][0]===target?next:first}
  }else if(episodes[index+step]?.[0]===s)index+=step;
 }
 menu();
}
