'use strict';
// Preview media is independent of the episode player and all progress events.
const sceneCache=new Map();
let previewSession=null;
function stopPreview(){
 const session=previewSession;
 if(!session)return;
 previewSession=null;
 session.timers.forEach(clearTimeout);
 if(session.request)session.request.abort();
 if(session.video){
  session.video.pause();
  session.video.removeAttribute('src');
  session.video.load();
  session.video.remove();
 }
}
document.addEventListener('visibilitychange',()=>{
 if(document.hidden)stopPreview();
 else if(mode==='home'&&!frame)draw();
});
function previewsOn(){return read('settings.preview')!=='off'}
function artURL(path,size='w1280'){
 return /^\/[A-Za-z0-9]+\.jpg$/.test(path)?'https://image.tmdb.org/t/p/'+size+path:'';
}
function heroArt(hero,s,v,prior){
 const blend=prior?.naturalWidth&&animateUI();
 if(blend)hero.appendChild(prior.cloneNode(false));
 const initial=el(hero,'img','','scene visible');
 if(blend){
  const previous=hero.firstChild;
  initial.className='scene';
  initial.onload=()=>{initial.classList.add('visible');setTimeout(()=>previous.remove(),800)};
  setTimeout(()=>previous.remove(),1500);
 }
 const ep=v?.next?.where?.match(/S(\d+) E(\d+)/);
 const still=ep&&Number(ep[1])<=4?ep[1]+'-'+Number(ep[2]):'1-1';
 const fallback=poster(s);
 const primary=s.id===59344?'art/'+still+'.jpg':s.movie?artURL(landscapes[s.movie]?.[0]||s.backdropPath):sceneCache.get(s.id)?.[0]||artURL(credits[s.id]?.backdrop)||updates[s.id]?.latest?.[4];
 initial.onerror=()=>{initial.onerror=null;if(primary&&fallback)initial.src=fallback;else initial.hidden=true};
 if(primary||fallback)initial.src=primary||fallback;else initial.hidden=true;
 if(mode!=='home'||document.hidden)return;
 const token=previewSession={timers:[]};
 const active=()=>previewSession===token&&!document.hidden&&!frame&&mode==='home';
 const later=(ms,fn)=>token.timers.push(setTimeout(()=>{if(active())fn()},ms));
 const motion=previewsOn()&&pref('reduce')==='Off';
 let shown=initial;
 function fade(url){
  if(!active()||!url||shown.getAttribute('src')===url)return;
  const image=el(hero,'img','','scene');
  image.onload=()=>{
   if(!active())return;
   const old=shown;shown=image;
   requestAnimationFrame(()=>{if(active()){image.classList.add('visible');old.classList.remove('visible')}});
   later(1050,()=>old.remove());
  };
  image.onerror=()=>image.remove();
  image.src=url;
 }
 function scenes(paths){
  if(!paths.length)return;
  fade(paths[0]);
  if(motion)paths.slice(1,4).forEach((url,i)=>later(4300*(i+1),()=>fade(url)));
 }
 if(motion)later(2900,()=>hero.classList.add('motion'));
 if(s.id===59344){
  if(motion)later(3600,()=>scenes([primary,...['1-1','1-2','1-3','1-4'].map(id=>'art/'+id+'.jpg').filter(x=>x!==primary)]));
 }else if(Number.isInteger(s.id)){
  later(850,async()=>{
   if(sceneCache.has(s.id))return scenes(sceneCache.get(s.id));
   if(Date.now()<waitUntil)return;
   token.request=new AbortController();
   later(9000,()=>token.request.abort());
   try{
    const r=await fetch('https://api.tvmaze.com/shows/'+s.id+'/images',{credentials:'omit',signal:token.request.signal});
    if(r.status===429)waitUntil=Date.now()+30000;
    if(!r.ok||!active())return;
    const pics=await r.json();
    const paths=pics.filter(p=>p.type==='background'&&p.resolutions?.original?.width>1000).map(p=>p.resolutions.original.url).filter(u=>photo(u)===u).slice(0,4);
    if(sceneCache.size>=60)sceneCache.delete(sceneCache.keys().next().value);
    sceneCache.set(s.id,paths);scenes(paths);
   }catch{}
  });
 }
 if(!motion||!trailers[s.movie])return;
 later(3200,()=>{
  const video=token.video=el(hero,'video','','scene');
  video.muted=true;video.defaultMuted=true;video.playsInline=true;video.tabIndex=-1;
  const tag=el(hero,'span','TRAILER   /   MUTED','clipTag');tag.hidden=true;
  const finish=()=>{if(token.video!==video)return;token.video=null;tag.remove();video.pause();video.removeAttribute('src');video.load();video.remove()};
  video.onplaying=()=>{if(!active())return finish();video.classList.add('visible');tag.hidden=false};
  video.onended=video.onerror=finish;
  video.src='https://archive.org/download/'+trailers[s.movie];
  video.play().catch(finish);
  later(9000,()=>{if(video.readyState<2)finish()});
  later(31000,finish);
 });
}
