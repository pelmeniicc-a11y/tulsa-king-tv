'use strict';
if(window.webkit?.messageHandlers?.seriesDesktop)window.desk62=(()=>{
 document.body.classList.add('mac62');stopPreview();
 const bridge=(action,data={})=>window.webkit.messageHandlers.seriesDesktop.postMessage({action,...data});
 const root=el(document.body,'div','');root.id='studio';
 const side=el(root,'aside',''),page=el(root,'article','');
 const navBar=el(page,'nav',''),search=el(navBar,'input',''),content=el(page,'div','');
 const button=(p,t,fn,c='')=>{const b=el(p,'button',t,c);b.type='button';b.onclick=e=>{e.stopPropagation();fn(e)};return b};
 const remotePanel=el(document.body,'div','','remote622');remotePanel.hidden=true;
 const remoteBox=el(remotePanel,'div','');
 const remoteSource=el(remoteBox,'div','HOME CINEMA    /    VIDRIFT','source622');
 const remoteName=el(remoteBox,'h2',''),remoteTime=el(remoteBox,'p','');
 const remotePause=button(remoteBox,'Pause',toggle);
 button(remoteBox,'Info',statistics);
 button(remoteBox,'Switch source',()=>nextSource622(true));
 button(remoteBox,'Back to title',back);
 const controls=el(document.body,'div','');controls.id='transport';controls.hidden=true;
 const icons=['M3 10L12 3 21 10V21H14V14H10V21H3Z','M3 8H21V21H3ZM3 8L2 4 20 1 21 5M8 3L11 7M14 2L17 6','M2 5H22V18H2ZM8 21H16','M6 3H18V21L12 17 6 21Z','M12 2A10 10 0 1 0 22 12M12 6V12L17 15','M3 6H21V21H3ZM7 3V8M17 3V8M3 11H21','M12 2L15 9 22 12 15 15 12 22 9 15 2 12 9 9Z','M3 6H10L12 8H21V20H3Z','M3 6H21M3 12H21M3 18H21M7 4V8M16 10V14M10 16V20','M3 4H21V20H3ZM9 4V20'];
 const spacer=p=>el(p,'div','').style.flex='1';
 const choose=(p,list,val,fn)=>{const s=el(p,'select','');for(const x of list)el(s,'option',x).value=x;s.value=val;s.onchange=()=>fn(s.value);return s};
 function iconButton(n,t,fn){
  const b=button(side,'',fn);b.title=t;b.setAttribute('aria-label',t);
  b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[n]+'"/></svg>';
  el(b,'span',t);return b
 }
 let section=0,popup,filterTimer,scroll=0,searchText='',pageLimit=54,selectedGenre='All genres',selectedYear='All years',selectedType='All titles',selectedNetwork='All networks';
 const names=['Home','Movies','Series','My List','History','New & upcoming','Discover'];
 const work=()=>read('settings.work62')==='1';
 const audioLevel=()=>Number(read('settings.vol62.'+work())??(work()?.25:1));
 const tabs62=[];
 function sidebar(){
  const slim=root.classList.toggle('slim');
  save('settings.sidebar',slim?'1':'0');brand.setAttribute('aria-expanded',String(!slim));
 }
 const brand=iconButton(9,'Home Cinema',sidebar);brand.className='brand';
 brand.title='Toggle sidebar';brand.setAttribute('aria-label',brand.title);
 brand.setAttribute('aria-expanded',String(read('settings.sidebar')!=='1'));
 root.classList.toggle('slim',read('settings.sidebar')==='1');
 names.forEach((name,i)=>{if(i===3)el(side,'hr','');tabs62.push(iconButton(i,name,()=>navigate(i)))});
 spacer(side);
 iconButton(7,'Open video',()=>bridge('openFile'));
 iconButton(8,'Settings',preferences);
 const syncInfo=el(side,'small','Connecting');
 syncInfo.setAttribute('role','status');
 window.updateSyncBadge=status=>{
  updateLabel(syncInfo,status);
  syncInfo.classList.toggle('syncWarning',/^(Offline|Pending|Access denied|Storage full|Library too large|Invalid library)/.test(status));
 };
 window.updateSyncBadge(window.SeriesCloud?.status||'Connecting');
 search.placeholder='Search titles, people, themes…    ⌘F';search.type='search';search.setAttribute('aria-label','Search titles, people and themes');
 search.oninput=()=>{clearTimeout(filterTimer);filterTimer=setTimeout(()=>{searchText=search.value.trim();pageLimit=54;scroll=0;if(mode==='home')home();else browse()},180)};
 spacer(navBar);
 const profile=button(navBar,'',()=>{save('settings.work62',work()?'0':'1');updateProfile();note(work()?'Work · Quieter start, no previews or auto-next':'Home · Personal playback settings')});
 function updateProfile(){profile.textContent=work()?'Work  ◉':'Home  ◉'}
 updateProfile();
 button(navBar,'Mini player',()=>bridge('mini')).title='Toggle floating window';
 let opener;
 function dismiss(){
  if(!popup)return;
  popup.remove();popup=null;side.inert=page.inert=false;
  if(opener?.isConnected)opener.focus({preventScroll:true});
  opener=null;
 }
 function dialog(title,detail=''){
  if(!popup)opener=document.activeElement;
  popup?.remove();side.inert=page.inert=true;
  popup=el(root,'div','','panel62');popup.onclick=e=>{if(e.target===popup)dismiss()};
  const box=el(popup,'div','','pop62');box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');
  box.setAttribute('aria-label',title);box.tabIndex=-1;
  queueMicrotask(()=>{if(box.isConnected)(box.querySelector('button,select')||box).focus()});
  el(box,'h2',title);if(detail)el(box,'p',detail);
  return box;
 }
 function audioPreferences(){
  if(frame||!sheet.hidden)return;
  const p=dialog('Audio & Video','Smart balances quality and speed. Fast start and Maximum quality request 1080p or better. Manual locks Preferred server (Auto uses Light). Title overrides take priority. Embedded players control their own tracks.');
  for(const [id,name,values] of avOptions){
   if(['engine','receiver','diagnostics67','back'].includes(id))continue;
   const line=el(p,'label',name,'prefLine');
   const qualityRow=id==='quality';
   const field=choose(line,values,qualityRow?qualities[quality]:avPref(id),value=>{
    if(qualityRow){
     quality=qualities.indexOf(value);save('quality',quality);save('settings.qualityChosen625','1');
    }else{
     avSettings[id]=value;save('settings.av',JSON.stringify(avSettings));
    }
   });
   field.setAttribute('aria-label',name);
   if(id==='server66')for(const opt of field.options){
    const server=BINGE_SERVERS.find(s=>s.name===opt.value);
    if(server)opt.textContent=bingeCapabilityLabel(server);
   }
   if(qualityRow)for(const opt of field.options)if(/^\d+$/.test(opt.value))opt.textContent=opt.value+'p';
  }
  button(p,'Recent playback',()=>{
   const q=dialog('Recent playback','Device only · Startup time and buffering waits');
   for(const line of summary67())el(q,'p',line);
   button(q,'Done',dismiss);
  });
  button(p,'Check Denon audio',readReceiver);
  button(p,'Done',dismiss);
 }
 function preferences(){
  if(frame||!sheet.hidden)return;
  const p=dialog('Settings',window.SeriesCloud?.status);
  button(p,'VidRift & Light window · '+(useOpera()?'Opera GX':'In app'),()=>{
   save('settings.externalPlayer652',useOpera()?'internal':'opera');preferences()
  });
  button(p,'Audio & Video',audioPreferences);
  button(p,'Storage & backups · '+storageSummary(),()=>{dismiss();settings(0)});
  button(p,'Cloud dashboard · Export or import backup',()=>{dismiss();bridge('dashboard')});
  button(p,'Sync now',()=>{dismiss();window.SeriesCloud.sync(true)});
  button(p,'Break timer',timerMenu);
  button(p,'Reset hidden titles and taste adjustments',()=>{
   const q=dialog('Clear taste adjustments?','Your history, ratings and saved titles will be kept.');
   button(q,'Clear adjustments on paired devices',()=>{for(const k of Object.keys(signals62))delete signals62[k];save('settings.taste62','{}');tune62(null,'refresh');dismiss();navigate(0)});
   button(q,'Cancel',dismiss)
  });
  button(p,'Close',dismiss)
 }
 function navigate(n){
  dismiss();sheet.hidden=true;section=n;selectedType='All titles';selectedGenre='All genres';selectedYear='All years';selectedNetwork='All networks';
  searchText=search.value='';clearTimeout(filterTimer);pageLimit=54;scroll=0;searchResults=null;genreFilter=null;related=null;tab=nav=n===4?5:n<=3?n:0;
  browse(true);page.scrollTop=0;
 }
 function imageFor(s){
  const next=vault[s.id]?.next;
  return (s.movie?artURL(landscapes[s.movie]?.[0]||s.backdropPath,'w780'):s.id===59344?'art/'+(cardProgress(s).key||'1-1')+'.jpg':artURL(credits[s.id]?.backdrop)||next?.art)||poster(s)||'icon.png';
 }
 function picture(p,s,src,lazy=true){
  const img=el(p,'img','');img.alt='';if(lazy)img.loading='lazy';
  img.onerror=()=>{img.onerror=null;img.src=poster(s)||'icon.png'};img.src=src||imageFor(s);return img
 }
 const info=s=>[s.premiered?.slice(0,4),s.genres?.slice(0,2).join(' · '),s.rating?.average?'★ '+s.rating.average:''].filter(Boolean).join('   ·   ');
 const titleTrail=[];
 function open(s,quick=false,linked=false){
  clearTimeout(filterTimer);dismiss();search.blur();
  if(linked){
   if(mode!=='guide')return;
   titleTrail.push({show,episodes,index,top:page.scrollTop,left:content.querySelector('.franchise631 .tiles')?.scrollLeft||0});
   if(titleTrail.length>32)titleTrail.shift();
  }else{titleTrail.length=0;scroll=page.scrollTop}
  if(s.airing>day62()&&!s.premiered||s.premiered>day62())return options(s);
  if(s.historyOnly){search.value=s.name;search.oninput();return}
  note('Loading '+s.name+'…',1700);
  enter(s,quick).then(()=>{if(mode==='guide')note('')});
 }
 function toggleList(s){
  const prior=show;show=s;remember(true);show=prior;dismiss();if(mode==='guide')detail();else browse()
 }
 function options(s){
  const p=dialog(s.name,[info(s),evidence62.get(s.id),motifs(s).slice(0,3).join(' · ')].filter(Boolean).join(' — '));
  const refresh=()=>{dismiss();if(mode==='guide')detail();else browse()};
  button(p,saved(s.id)?'Remove from My List':'+ My List',()=>toggleList(s));
  const record=vault[s.id];
  if(record?.played&&record.next?.action!=='Watch again')button(p,record.dismissed?'Restore to Continue Watching':'Remove from Continue Watching',()=>{toggleContinue(s);refresh()});
  for(const [value,text] of votes)button(p,(feedback[s.id]?.vote===value?'✓  ':'')+text,()=>{rate(s,value);refresh()});
  for(const [k,title] of [['more','More like this'],['less','Less like this'],['seen','Already watched · exclude from picks'],['hide','Hide from picks for 30 days'],['clear','Clear adjustment']]){
   button(p,title,()=>{tune62(s,k);refresh()})
  }
  button(p,'Close',dismiss);
 }
 function card(parent,s,explain=false,linked=false){
  const c=button(parent,'',()=>open(s,false,linked),'card62');c.title=s.name;
  c.oncontextmenu=e=>{e.preventDefault();options(s)};
  const pic=el(c,'div','','thumb62');picture(pic,s);
  const x=cardProgress(s);
  if(x.pos)el(pic,'i','').style.width=x.ratio+'%';
  if(x.pos&&x.length&&pref('remaining')==='On')el(pic,'span',timeLeft(x.pos,x.length));
  else if(linked&&x.completed)el(pic,'span','✓ Watched');
  else if(s.calendarLabel||s.airing&&section===5)el(pic,'span',s.calendarLabel||s.airing);
  else if(!mapped(s))el(pic,'span','Guide');
  else if(saved(s.id))el(pic,'span','✓ My List');
  el(c,'strong',s.name);
  const sub=s.calendarLabel|| (linked?[s.movie?'Film':'Series',s.premiered?.slice(0,4),x.pos?'In progress':null].filter(Boolean).join(' · '):explain&&evidence62.get(s.id)||vault[s.id]?.next?.where||info(s));
  el(c,'small',sub).title=sub;
  if(explain)observe.observe(c),c.dataset.title=s.id;
  let hover;
  c.onmouseenter=()=>{
   if(!work()&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches&&previewsOn()&&trailers[s.movie])hover=setTimeout(()=>{
    if(!pic.isConnected||frame||work())return;
    const v=el(pic,'video','');v.muted=true;v.playsInline=true;v.src='https://archive.org/download/'+trailers[s.movie];v.play().catch(()=>v.remove())
   },900)
  };
  c.onmouseleave=()=>{clearTimeout(hover);pic.querySelector('video')?.remove()};
 }
 window.addEventListener('pagehide',()=>save('settings.seen62',JSON.stringify(impressions62)));
 const observe=new IntersectionObserver(entries=>{
  for(const e of entries){
   const card=e.target;
   clearTimeout(card.impressionTimer);
   if(e.intersectionRatio<.7||!card.dataset.title)continue;
   card.impressionTimer=setTimeout(()=>{
    if(card.isConnected&&!document.hidden&&!popup&&sheet.hidden&&mode==='home'&&!frame)
     register62({id:card.dataset.title});
   },1800);
  }
 },{threshold:.7});
 function rail(title,items,grid=false,linked=false){
  if(!items?.length)return;
  const s=el(content,'section',''),h=el(s,'div','','rowHead');
  if(linked)s.classList.add('franchise631');
  el(h,'h2',title);
  const timeline=linked&&storySort(show,items);
  const releases=items;
  let story=false;
  if(linked){
   if(timeline){
    const group=el(h,'div','','order632');
    group.setAttribute('role','group');group.setAttribute('aria-label','Franchise order');
    const releaseButton=button(group,'Release order',()=>sort(false));
    const storyButton=button(group,'Storyline order',()=>sort(true));
    storyButton.title='By main story setting. Some series overlap.';
    function sort(on){
     if(on===story)return;
     save('settings.franchiseOrder',on?'story':'release');
     setOrder(on);list.replaceChildren();list.scrollLeft=0;n=0;append();
    }
    function setOrder(on){
     story=on;items=story?timeline.titles:releases;
     releaseButton.setAttribute('aria-pressed',String(!on));
     storyButton.setAttribute('aria-pressed',String(on));
    }
    setOrder(read('settings.franchiseOrder')==='story');
   }else el(h,'small','Release order · Storyline unavailable','minor');
  }
  spacer(h);
  const recommended=/picks|for you|matches|like your/i.test(title);
  if(recommended)button(h,'Refresh',()=>{save('settings.seen62',JSON.stringify(impressions62));tune62(null,'refresh');browse()});
  const list=el(s,'div','',grid?'tiles grid62':'tiles');
  if(!grid&&items.length>(linked?3:4)){
   for(const [label,step] of [['‹',-1],['›',1]])button(h,label,()=>list.scrollBy({left:step*list.clientWidth*.87,behavior:animateUI()&&!matchMedia('(prefers-reduced-motion: reduce)').matches?'smooth':'auto'}))
    .setAttribute('aria-label',(step<0?'Previous':'Next')+' titles in '+title);
  }
  let n=0;
  function append(){
   for(const item of items.slice(n,n+(grid?pageLimit:12))){
    card(list,item,recommended,linked);
    if(story&&list.children.length>timeline.placed){
     const label=list.lastElementChild.querySelector('small');
     label.textContent='Off timeline · '+label.textContent;label.title=label.textContent;
    }
   }
   n=list.children.length;
  }
  append();
  if(grid&&n<items.length)button(s,'Show more',e=>{append();if(n>=items.length)e.target.remove()});
  else if(!grid)list.onscroll=()=>{if(n<items.length&&list.scrollLeft+list.clientWidth>list.scrollWidth-300)append()};
 }
 function banner(s,guide=false){
  const box=el(content,'div','','feature62');picture(box,s,guide?stillFor(episodes[index]):imageFor(s),false);
  const next=vault[s.id]?.next;
  el(box,'div',guide?info(s):next&&!cardProgress(s).completed?'Continue watching':s.movie?'Featured film':'Featured series','eyebrow');
  el(box,'h1',s.name);
  if(guide&&!s.movie)el(box,'strong',label(episodes[index])+'   ·   '+episodes[index][2]);
  else if(!guide)el(box,'strong',next?.where||info(s));
  el(box,'p',(s.summary||'').replace(/<[^>]*>/g,''));
  const actions=el(box,'div','','actions62');
  const pos=guide?position(episodes[index]):cardProgress(s).pos;
  if(mapped(s))button(actions,pos?'▶   Resume  '+playerTime(pos):'▶   Play',()=>{if(guide){retries=0;launch()}else open(s,true)},'primary');
  if(!guide)button(actions,s.movie?'Details':'Episodes',()=>open(s));
  button(actions,saved(s.id)?'✓ My List':'+ My List',()=>toggleList(s));
  button(actions,'•••',()=>options(s));
  return actions
 }
 function filtered(){
  const sectionEl=el(content,'section',''),a=el(sectionEl,'div','','actions62');
  function filter(list,value,set){choose(a,list,value,v=>{set(v);pageLimit=54;home()})}
  filter(['All titles','Films','TV shows'],selectedType,v=>selectedType=v);
  filter(['All genres',...new Set([...catalogue,...films].flatMap(s=>s.genres||[]).sort())],selectedGenre,v=>selectedGenre=v);
  filter(['All years',...Array.from({length:60},(_,i)=>String(new Date().getFullYear()-i))],selectedYear,v=>selectedYear=v);
  filter(['All networks',...new Set(catalogue.map(x=>x.networkName).filter(Boolean).sort())],selectedNetwork,v=>selectedNetwork=v);
  const words=searchText.toLowerCase().split(/\s+/).filter(Boolean);
  const results=[...catalogue,...films,...feed62.guide].filter(s=>{
   if(selectedType!=='All titles'&&(selectedType==='Films')!==!!s.movie)return false;
   if(selectedYear!=='All years'&&!s.premiered?.startsWith(selectedYear))return false;
   if(selectedGenre!=='All genres'&&!s.genres?.includes(selectedGenre))return false;
   if(selectedNetwork!=='All networks'&&s.networkName!==selectedNetwork)return false;
   if(!words.length)return true;
   const body=[s.name,s.creator,credits[s.id]?.creators,s.cast||credits[s.id]?.cast,s.premiered,s.networkName,s.genres,s.keywords,motifs(s)].flat().join(' ').toLowerCase();
   return words.every(w=>body.includes(w));
  });
  const q=searchText.toLowerCase(),rank=s=>q&&s.name.toLowerCase()===q?3:q&&s.name.toLowerCase().startsWith(q)?2:mapped(s)?1:0;
  results.sort((a,b)=>rank(b)-rank(a)||(b.release||b.premiered||'').localeCompare(a.release||a.premiered||''));
  if(!results.length)el(sectionEl,'p','No matches. Try a different title or remove a filter.');
  else rail(results.length.toLocaleString()+' titles',results,true);
 }
 function home(){
  if(frame)return;
  stopPreview();dismiss();observe.disconnect();root.hidden=false;content.replaceChildren();
  tabs62.forEach((b,i)=>{b.className=i===section?'on':'';b.setAttribute('aria-current',i===section?'page':'false')});
  if(searchText||section===6)filtered();
  else if(section===5){rail('Your release calendar',calendar65());for(const [title,items] of browseNew62())rail(title,items);rail('New series guides',feed62.guide)}
  else if(section===3){
   const list=Object.values(vault).filter(x=>x.saved).map(x=>x.show);
   if(list.length)rail('My List',list,true);
   else el(el(content,'section',''),'p','My List is empty. Choose + My List on any title.');
  }else if(section===4){
   button(el(content,'section',''),'My activity & taste',()=>showActivity());
   for(const [name,arr] of shelves)if(arr.some(s=>!s.empty))rail(name,arr.filter(s=>!s.empty));
  }else{
   const rows=shelves.filter(([name,arr])=>!arr[0]?.empty&&!arr[0]?.chip&&!/^(All |Netflix |Watch again|Recently watched)/.test(name));
   const hero=rows[0]?.[1][0];
   if(hero)banner(hero);
   for(const [label,items] of rows.slice(0,15))rail(label,items)
  }
  page.scrollTop=scroll;
 }
 function plan622ForTitle(){
  return provider()==='Auto'?plan622().order[0]:avPref('routing66')
 }
 function detail(){
  if(frame)return;
  stopPreview();root.hidden=false;sheet.hidden=true;content.replaceChildren();page.scrollTop=0;
  const a=banner(show,true);
  button(a,'‹ Back',back);
  if(mapped(show)){
   const sources=choose(a,providers(),provider(),chooseProvider);
   sources.options[0].textContent='Auto · '+(plan622ForTitle());
   sources.title='Auto follows Audio & Video preferences';
   button(a,'More options',()=>actions());
   button(a,'Browser only · no sync ↗',()=>bridge('external',{url:providerURL('https://embed.vidrift.net').href}));
  }
  if(!show.movie)episodeSection();
  const linked=franchiseTitles(show);
  rail('More in this franchise',linked,false,true);
  const extra=mapped(show)?[linked.length&&evidence62.get(show.id)?.startsWith('Same franchise')?'':evidence62.get(show.id),read('settings.lastAudio.'+show.id)].filter(Boolean).join('   ·   '):'Episode guide only · No matched playback ID';
  if(extra)el(el(content,'section',''),'p',extra);
 }
 function episodeSection(){
  const s=el(content,'section','');
  const controls=el(s,'div','','rowHead');
  choose(controls,[...new Set(episodes.map(e=>'Season '+e[0]))],'Season '+episodes[index][0],v=>{index=episodes.findIndex(e=>'Season '+e[0]===v);detail()});
  el(controls,'div',episodes.filter(done).length+' of '+episodes.length+' watched','eyebrow');
  const list=el(s,'div','','tiles grid62');
  for(const [i,ep] of episodes.entries())if(ep[0]===episodes[index][0]){
   const b=button(list,'',()=>{index=i;detail()},'card62');if(i===index)b.classList.add('selected62');
   const pic=el(b,'div','','thumb62');picture(pic,show,stillFor(ep,true));el(pic,'span',done(ep)?'✓ Watched':position(ep)?playerTime(position(ep)):ep[3]+' min');
   el(b,'strong',ep[1]+'. '+ep[2]);
  }
 }
 let breakTimer,seen,fade,drag=false;
 function timerMenu(){
  const p=dialog('Pause after…');
  for(const n of [15,30,45,60,90,0])button(p,n?n+' minutes':'Off',()=>{
   clearTimeout(breakTimer);dismiss();
   if(n)breakTimer=setTimeout(()=>{pause();note('Time for a break',6000)},n*60000);
   note(n?'Pause in '+n+' min':'Timer off')
  });
 }
 function pause(){stopCountdown();if(frame){command('pause');persist();window.SeriesCloud?.sync()}}
 function isPlaying(){return frame&&(native()?!frame.paused:playing)}
 function toggle(){if(frame){command(isPlaying()?'pause':'play');wake()}}
 function seek(t){if(frame&&duration)command('seek',Math.max(0,Math.min(duration,t)))}
 function statistics(){
  if(!frame)return;
  if(frame.rift)return bridge('statistics');
  if(infoPanel)hidePlaybackInfo();else showPlaybackInfo();
 }
 function back(){
  if(infoPanel)return hidePlaybackInfo();
  if(popup)return dismiss();
  if(frame)return closePlayer();
  if(!sheet.hidden||mode==='activity')return handle(27);
  if(mode==='guide'&&titleTrail.length){
   const previous=titleTrail.pop();
   ++generation;show=previous.show;episodes=previous.episodes;index=previous.index;
   detail();page.scrollTop=previous.top;
   const list=content.querySelector('.franchise631 .tiles');
   if(list)list.scrollLeft=previous.left;
   return
  }
  if(mode!=='home')return browse();
  if(search.value){search.value='';search.oninput()}else navigate(0)
 }
 function find(){if(!frame){dismiss();if(mode!=='home')browse();root.inert=false;search.focus();search.select()}}
 const topBar=el(controls,'div','');
 button(topBar,'‹ Back',back);const title=el(topBar,'strong','');spacer(topBar);
 const qualityMenu=choose(topBar,qualities,qualities[quality],()=>{});
 qualityMenu.setAttribute('aria-label','Playback quality');
 qualityMenu.onblur=()=>wake();qualityMenu.onchange=()=>{applyMacQuality(qualityMenu.value);qualityMenu.value=qualities[quality];qualityMenu.blur();wake()};
 button(topBar,'Mini',()=>bridge('mini'));button(topBar,'Full screen',()=>bridge('full'));
 const bottom=el(controls,'div',''),times=el(bottom,'div','','between62'),elapsed=el(times,'span',''),remaining=el(times,'span','');
 function slider(cls,max,step,label){
  const input=el(bottom,'input','',cls);input.type='range';input.min=0;input.max=max;input.step=step;input.setAttribute('aria-label',label);return input
 }
 const timeline=slider('seek62',1000,1,'Playback position');
 timeline.onpointerdown=()=>{drag=true;wake()};
 timeline.oninput=()=>{wake();elapsed.textContent=playerTime(duration*timeline.value/1000)};
 timeline.onchange=()=>{drag=false;seek(duration*timeline.value/1000)};
 function endDrag(){if(drag){drag=false;wake()}}
 for(const event of ['pointerup','pointercancel','blur'])window.addEventListener(event,endDrag,true);
 timeline.onlostpointercapture=endDrag;
 const bar=el(bottom,'div','','bar62');
 const play=button(bar,'Play',toggle,'primary62');
 const center=button(controls,'',toggle,'center62');
 for(const b of [play,center])b.title='Play or pause (Space)';
 function updateLabel(node,value){if(node.textContent!==value)node.textContent=value}
 button(bar,'−15',()=>seek(time-15));button(bar,'+15',()=>seek(time+15));
 const next=button(bar,'Next',()=>advanceEpisode(),'optional62');
 const changeSource=button(bar,'Switch source',()=>nextSource622(true),'optional62');
 const sound=button(bar,'Mute',()=>trackControl(4));
 const volume=slider('sound62',1,.01,'Volume');bar.appendChild(volume);
 volume.oninput=()=>{save('settings.vol62.'+work(),volume.value);command('setVolume',Number(volume.value));if(muted&&Number(volume.value))trackControl(4)};
 spacer(bar);
 const speedSelect=choose(bar,['0.75×','1×','1.25×','1.5×','2×'],'1×',v=>{if(native())frame.playbackRate=parseFloat(v);else if(frame?.alt)command("rate",parseFloat(v))});
 speedSelect.setAttribute('aria-label','Playback speed');
 button(bar,'CC',()=>trackControl(5)).setAttribute('aria-label','Subtitles');button(bar,'Audio',()=>trackControl(6),'optional62');
 button(bar,'Info',statistics,'optional62');
 let clickTimer,lastX,lastY;
 function paint(){
  if(!frame||frame.rift||controls.classList.contains('sleep62'))return;
  const source=native()?'Direct':frame.alt?'VidSrc':activeSource||route622?.order[route622.at]||'CineSrc';
  updateLabel(title,show.name+(show.movie?'':'  ·  '+label(episodes[index]))+'  /  '+sourceName(source));
  const active=isPlaying(),playLabel=active?'Pause':'Play';
  updateLabel(play,playLabel);
  if(center.textContent!==playLabel){center.textContent=playLabel;center.classList.toggle('active62',active)}
  updateLabel(sound,muted?'Unmute':'Mute');
  if(!drag){
   const value=duration?Math.round(time*1000/duration):0;
   if(timeline.valueAsNumber!==value)timeline.value=value;
   updateLabel(elapsed,playerTime(time));
  }
  updateLabel(remaining,'−'+playerTime(Math.max(0,duration-time)));
 }
 function wake(){
  clearTimeout(fade);
  controls.classList.remove('sleep62');paint();
  if(!drag)fade=setTimeout(()=>{if(!drag&&document.activeElement?.tagName!=='SELECT'&&!controls.querySelector(':focus-visible'))controls.classList.add('sleep62')},2400);
 }
 controls.onfocusin=()=>wake();controls.onfocusout=()=>wake();
 controls.onmousemove=e=>{
  if(Math.abs(lastX-e.clientX)+Math.abs(lastY-e.clientY)<4)return;
  lastX=e.clientX;lastY=e.clientY;wake()
 };
 controls.onpointerdown=wake;
 controls.onfocusin=wake;
 controls.onclick=e=>{
  if(e.target!==controls||e.detail>1)return;
  clearTimeout(clickTimer);clickTimer=setTimeout(toggle,220)
 };
 controls.ondblclick=e=>{if(e.target===controls){clearTimeout(clickTimer);bridge('full')}};
 controls.onwheel=e=>{if(!volume.hidden){volume.value=Number(volume.value)-Math.sign(e.deltaY)*.025;volume.oninput();wake()}};
 setInterval(()=>{
  if(seen!==frame){
   clearTimeout(clickTimer);clearTimeout(fade);lastX=lastY=undefined;
   seen=frame;controls.hidden=!frame||!!frame.rift;root.hidden=!!frame;drag=false;
   remotePanel.hidden=!frame?.opera;
   if(!frame){bridge('normal');return}
   if(frame.rift){
    remoteName.textContent=show.name+(show.movie?'':'  ·  '+label(episodes[index]));
    remoteSource.textContent=frame.binge?'HOME CINEMA    /    BINGEAPI':frame.cine?'HOME CINEMA    /    CINESRC':'HOME CINEMA    /    VIDRIFT';
    remoteTime.textContent='Opening player…';return
   }
   title.textContent=show.name+(show.movie?'':'  ·  '+label(episodes[index]));
   qualityMenu.hidden=native()||!!frame.alt||!route622;qualityMenu.value=qualities[quality];
   changeSource.hidden=!route622;next.hidden=show.movie||!episodes[index+1];speedSelect.hidden=!native()&&!frame.alt;speedSelect.value='1×';
   volume.hidden=!!frame.alt;volume.value=audioLevel();if(native())frame.volume=audioLevel();wake()
  }
  if(frame?.rift&&!frame.opera){
   const label=cue.hidden?'':cueAction==='intro'?'Skip intro':creditTime?.textContent?.startsWith('Playing next')?creditTime.textContent:'Next episode';
   const summary=[route622?.mode68||'','Startup '+(frame.firstMotion?((frame.firstMotion-started)/1000).toFixed(1)+'s':'…'),
    'Waits '+(frame.stalls65||0)+' · '+((frame.waitMs67||0)/1000).toFixed(1)+'s',window.SeriesCloud?.status||'Local'].filter(Boolean).join('   ·   ');
   if(frame.health67!==summary){frame.health67=summary;frame.send({type:'local:health67',summary})}
   if(frame.prompt!==label){frame.prompt=label;frame.send({type:'local:prompt',label})}
  }
  if(frame?.opera){
   updateLabel(remotePause,playing?'Pause':'Play');
   updateLabel(remoteTime,confirmed?'Opera GX  ·  '+playerTime(time)+' / '+playerTime(duration):frame.connected?'Connecting to the video…':'Opening the player…');
  }else paint()
 },200);
 document.addEventListener('click',e=>{
  if(e.target.closest('.episodeCue'))return handleCue(13);
  if(sheet.hidden)return;
  if(mode==='activity'&&e.target.closest('header span')){activityPage=Array.from(sheet.querySelectorAll('header span')).indexOf(e.target.closest('header span'));activityStart=0;return showActivity()}
  const i=Array.from(sheet.children).filter(x=>x.tagName==='DIV').indexOf(e.target.closest('#sheet>div'));
  if(mode==='countdown'){if(e.target.tagName!=='SPAN')return;cancelSelected=e.target.textContent==='Cancel';return nextKey(13)}
  if(i<0){if(!sheet.contains(e.target))handle(27);return}
  if(mode==='settings'&&i===8)return navigate(4);

  if(mode==='actions')option=i;
  else if(mode==='ratings')ratingIndex=i;
  else if(['appearance','settings','audio'].includes(mode))setting=i;
  else return;
  handle(13)
 });
 // Keep the shared backup and rating dialogs in view during arrow navigation.
 new MutationObserver(()=>{
  if(sheet.hidden){root.inert=false;return}
  root.inert=true;
  const target=sheet.querySelector('.active');
  if(target){target.tabIndex=-1;target.focus({preventScroll:true});target.scrollIntoView({block:'nearest'})}
 }).observe(sheet,{childList:true,attributes:true,attributeFilter:['hidden']});
 function key(e){
  if(popup){
   if(e.key==='Escape'){e.preventDefault();dismiss()}
   if(e.key==='Tab'){
    const fields=popup.querySelectorAll('button,select,input');
    const end=fields.length-1;
    if(document.activeElement===fields[e.shiftKey?0:end]){
     e.preventDefault();fields[e.shiftKey?end:0].focus();
    }
   }
   return true;
  }
  if(e.key==='Escape'){e.preventDefault();back();return true}
  if(!sheet.hidden||mode==='activity'){
   if(e.key==='Tab'&&!sheet.hidden){
    e.preventDefault();handle(e.shiftKey?38:40);return true;
   }
   return false;
  }
  if(e.metaKey&&/^[1-7]$/.test(e.key)&&!frame){navigate(Number(e.key)-1);e.preventDefault();return true}
  if(frame&&e.key==='Tab')wake();
  if(e.target.matches?.('input,select,textarea,[contenteditable=true]'))return true;
  if(e.target.matches?.('button')&&(e.key===' '||e.key==='Enter'))return true;
  if(frame&&e.key==='i'&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&!e.target.matches?.('input,select')&&cue.hidden){
   e.preventDefault();if(!e.repeat)statistics();return true
  }
  if(!frame||e.metaKey||e.ctrlKey||e.altKey)return true;
  const action={' ':toggle,ArrowLeft:()=>seek(time-15),ArrowRight:()=>seek(time+15),m:()=>trackControl(4),f:()=>bridge('full'),p:()=>bridge('mini'),n:()=>{if(!next.hidden)advanceEpisode()},c:()=>trackControl(5),i:()=>handleCue(13)}[e.key];
  if(action){e.preventDefault();action();wake()}
  return true
 }
 return {rift:true,canRefresh:()=>!searchText&&sheet.hidden&&!popup&&!root.inert&&page.scrollTop===0&&[0,5].includes(section),home,detail,navigate,work,key,pause,toggle,back,find,sidebar,preferences,audioPreferences,volume:audioLevel}
})();
if(window.desk62)window.desk62.home();
