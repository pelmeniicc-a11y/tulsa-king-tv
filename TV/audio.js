'use strict';
// The provider's audio stream and the receiver's output are different measurements.
const avOptions=[
 ['engine','Direct playback',['Auto','HTML video','Samsung AVPlay']],
 ['surround','English audio',['Best available','Prefer 5.1','Prefer stereo']],
 ['atmos','Prefer Dolby Atmos',['On','Off']],
 ['stereo','Stereo fallback',['On','Off']],
 ['info','Audio badges',['On','Off']],
 ['memory','Remember track & server',['On','Off']],
 ['captions','Direct subtitles',['English','Off']],
 ['quality','Video quality',qualities],
 ['routing66','Source selection',['Default','Smart','Maximum quality','Fast start','Manual',window.tizen?.application?'Smart UHD':'Smart HD + Binge','BingeAPI']],
 ['server66','Preferred server',['Auto','Light','Comet',...BINGE_SERVERS.filter(s=>window.tizen?.application||s.quality==='hd').map(s=>s.name)]],
 ['target67','Playback target',['Balanced','Smart Full HD',...(window.tizen?.application?['Smart UHD']:[]),'Strict Full HD','Data Saver']],
 ['diagnostics67','Recent playback',['View']],
 ['receiver','Denon diagnostics',['Check now']],
 ['back','Back',['']]
];
const avSettings=local('settings.av',{});
function avPref(k){
 if(k==='routing66'&&avSettings[k]==null&&window.desk62?.rift&&avSettings.target67==='Smart Full HD')return 'Fast start';
 return avSettings[k]??avOptions.find(x=>x[0]===k)[2][0]
}
function avMenu(n=0){
 mode='audio';setting=n;sheet.hidden=false;sheet.className='preferences cloudSettings';
 sheet.textContent='';el(sheet,'b','AUDIO & VIDEO');
 avOptions.forEach(([key,name,values],i)=>{
  const line=el(sheet,'div',name,i===n?'active':'');
  if(key!=='back')el(line,'strong',key==='quality'?qualityLabel():avPref(key));
  accessible(line,line.textContent,i===n);
 });
 if(avOptions[n][0]==='target67')return el(sheet,'small','Smart requests Full HD or better. Strict requires a measurable direct source. Data Saver requests 720p on Auto CineSrc.');
 if(avOptions[n][0]==='server66'){
  const server=BINGE_SERVERS.find(s=>s.name===avPref('server66'));
  return el(sheet,'small',server?bingeCapabilityLabel(server):'Manual uses this server only. Auto in Manual mode selects Light.');
 }
 if(avOptions[n][0]==='routing66')return el(sheet,'small','Smart learns from playback. Maximum quality favors resolution. Fast start favors speed. Manual locks Preferred server. Title overrides take priority.');
 if(n===7&&targetHD67())return el(sheet,'small','Playback target takes priority. Choose Balanced to allow lower quality.');
 if(qualities.length>3&&n===7)return el(sheet,'small','Smart HD starts at 1080p and retries at 720p if playback stalls. Auto lets CineSrc choose.');
 el(sheet,'small','English first   ·   Direct tracks only. CineSrc controls its own audio and captions. Auto uses the available native player.');
}
function avKey(k){
 const [id,,values]=avOptions[setting];
 if(k===27||k===10009||id==='back'&&k===13)return settings(10);
 if(k===38||k===40)return avMenu((setting+(k===40?1:-1)+avOptions.length)%avOptions.length);
 if(![13,37,39].includes(k))return;
 if(id==='diagnostics67'){
  const rows=summary67();
  if(rows.length){avMenu.page67=((avMenu.page67??(k===37?0:-1))+(k===37?-1:1)+rows.length)%rows.length;note(rows[avMenu.page67],5000)}
  else note('No recent playback');
  return;
 }
 if(id==='receiver'){if(k===13)readReceiver();return}
 if(id==='back')return;
 const step=k===37?-1:1;
 if(id==='quality'){cycleQuality(step)}
 else{
  let next=(values.indexOf(avPref(id))+step+values.length)%values.length;
  if(id==='engine'&&next===2&&!window.webapis?.avplay)next=step===1?0:1;
  avSettings[id]=values[next];
  save('settings.av',JSON.stringify(avSettings));
 }
 avMenu(setting);
}
function formatTrack(t){
 const codec=String(t.codec||t.fourCC||'').trim().toUpperCase();
 const name=({'EC-3':'Dolby Digital Plus',EAC3:'Dolby Digital Plus','DD+':'Dolby Digital Plus','AC-3':'Dolby Digital',AC3:'Dolby Digital',AACL:'AAC',AAC:'AAC',MP4A:'AAC',MP3:'MP3'})[codec];
 const count=Number(t.channels)||0;
 // Six channels alone do not prove a 5.1 layout or Atmos metadata.
 const layout=t.layout==='5.1'?'5.1':count===2?'Stereo':count===1?'Mono':count?count+' ch':'';
 const atmos=t.atmos===true||/\bDolby Atmos\b/i.test(t.label||'');
 const kbps=Math.round(Number(t.bit_rate||t.bitrate||0)/1000);
 return {...t,name,count,atmos,badge:[atmos?'Dolby Atmos':'',name,layout,kbps>0?kbps+' kb/s':'',englishTrack(t)?'EN':''].filter(Boolean).join('   ·   ')};
}
function trackScore(t){
 const f=formatTrack(t);
 if(!englishTrack(t)||f.count>0&&f.count<=2&&avPref('stereo')==='Off')return -Infinity;
 const wanted=avPref('surround');
 return (wanted==='Prefer stereo'&&f.count===2?5000:0)+
  (f.atmos&&avPref('atmos')==='On'?3000:0)+(wanted==='Prefer 5.1'&&f.count===6?1000:0)+
  (f.count>=6?600:f.count*20)+({'Dolby Digital Plus':300,'Dolby Digital':200,AAC:100}[f.name]||0)+
  Math.min(99,Math.max(0,Number(f.bit_rate)||0)/16000);
}
function trackKey(){return 'settings.track.'+show.id+'.'+idOf(episodes[index])}
function fingerprint(t){return JSON.stringify([t.id,t.language,t.label,t.codec,t.channels,avPref('surround'),avPref('atmos')])}
function pickAudio(list){
 const saved=avPref('memory')==='On'&&read(trackKey());
 const choices=list.filter(t=>Number.isFinite(trackScore(t))).sort((a,b)=>trackScore(b)-trackScore(a));
 return choices.find(t=>fingerprint(t)===saved)||choices[0];
}
function htmlTracks(v){
 const tracks=Array.from(v.audioTracks||[]),meta=v.streamMeta||[];
 return tracks.map(t=>{
  const m=meta.find(x=>String(x.id)===String(t.id))||(tracks.length===1&&meta.length===1?meta[0]:{});
  return {...m,raw:t,language:t.language||m.language||'',id:t.id,label:t.label||''};
 });
}
function retryServer(){
 if(route622)return nextSource622();
 if(native()||frame.alt||read('server')||!provider().startsWith('Auto')||retries||blocked)return false;
 logServer(false);
 retries++;
 const alternate=!!archive[show.movie]&&provider()==='Auto + Archive';
 closePlayer();launch(false,alternate);note(alternate?'Trying Archive':'Trying another source');
 return true;
}
function rememberFormat(){
 const track=frame.av?frame.av.current():htmlTracks(frame).find(t=>t.raw.enabled);
 const info=track&&formatTrack(track);
 if(info&&(info.name||info.count||info.atmos)){
  save('settings.lastAudio.'+show.id,[frame.videoHeight?frame.videoHeight+'p':'',info.badge].filter(Boolean).join('   ·   '));
 }
}
function currentAudio(){
 if(!frame)return '';
 if(frame.alt)return 'VidSrc   ·   Audio format unavailable';
 if(!native())return (frame.binge?'BingeAPI':'CineSrc')+(activeSource?'  /  '+activeSource:'')+'   ·   Audio format unavailable';
 const playingTrack=frame.av?frame.av.current():htmlTracks(frame).find(t=>t.raw.enabled);
 const f=playingTrack&&formatTrack(playingTrack);
 const resolution=frame.videoHeight?frame.videoHeight+'p   ·   ':'';
 return (frame.av?'Samsung AVPlay':'Direct video')+'   ·   '+resolution+(f?.badge||'Audio format unavailable');
}
function cycleTrack(){
 const list=(frame.av?frame.av.tracks:htmlTracks(frame)).filter(t=>Number.isFinite(trackScore(t)));
 if(list.length<2)return note(currentAudio(),5500);
 const current=frame.av?frame.av.current()?.id:list.find(t=>t.raw.enabled)?.id;
 const next=list[(list.findIndex(t=>t.id===current)+1)%list.length];
 try{
  if(frame.av)frame.av.select(next);
  else htmlTracks(frame).forEach(t=>t.raw.enabled=t.raw===next.raw);
  if(avPref('memory')==='On')save(trackKey(),fingerprint(next));
  note('Selected   ·   '+formatTrack(next).badge);
 }catch{note('Resume playback to switch audio')}
}
function toggleCaptions(){
 avSettings.captions=avPref('captions')==='English'?'Off':'English';
 save('settings.av',JSON.stringify(avSettings));
 const found=frame.av?frame.av.captions():forceEnglish(frame).captions;
 note(avSettings.captions==='Off'?'Captions off':found?'English captions':'No English captions available');
}
// Keep only observed startup and reliability data, never inferred channel counts.
function serverStats(){return local('settings.reliability.'+show.id,{})}
function logServer(ok){
 if(avPref('memory')==='Off')return;
 const id=activeSource||preferredSource();
 if(!/^[a-z0-9_-]{1,48}$/i.test(id)||!frame||frame.measured&&ok||native())return;
 frame.measured=true;
 const stats=serverStats(),old=Object.hasOwnProperty.call(stats,id)?stats[id]:{};
 const latency=Math.max(0,Date.now()-started);
 const score=ok?100-Math.min(60,latency/250):-150;
 const previous=Number(old.score)||0;
 if(id==='__proto__')return;
 stats[id]={score:Math.round(previous*.45+score),at:Date.now()};
 save('settings.reliability.'+show.id,JSON.stringify(stats));
}
function autoSource(){
 if(avPref('memory')==='Off')return show.movie?englishSources[0]:'';
 const stats=serverStats();
 const score=id=>Date.now()-stats[id]?.at<7*86400000?stats[id].score:0;
 const sorted=englishSources.slice().sort((a,b)=>score(b)-score(a));
 return show.movie||sorted.some(id=>score(id)!==0)?sorted[0]:'';
}
function receiverText(data){
 const rows=[['soundMode','Mode'],['inputFormat','Signal'],['inputChannels','Channels'],['connection','Connection']];
 return rows.filter(([key])=>data[key]).map(([key,title])=>title+'   '+String(data[key]).slice(0,55)).join('    /    ')||'Input format not reported';
}
// Set in the private TV build only. A fixed endpoint prevents arbitrary network requests.
const receiverOrigin='';
async function readReceiver(){
 if(receiverOrigin&&window.tizen){
  const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),4500);
  const urn='urn:schemas-denon-com:service:ACT:1';
  const parse=text=>new DOMParser().parseFromString(text,'text/xml');
  try{
   note('Reading Denon …');
   const r=await fetch(receiverOrigin+'/ACT/control',{method:'POST',redirect:'error',credentials:'omit',signal:controller.signal,
    headers:{'Content-Type':'text/xml; charset=utf-8',SOAPAction:'"'+urn+'#GetAudioConfig"'},
    body:'<s:Envelope xmlns:s="http://schemas.xmlsoap.org/soap/envelope/"><s:Body><u:GetAudioConfig xmlns:u="'+urn+'"/></s:Body></s:Envelope>'});
   if(!r.ok)throw Error();
   const xml=parse(await r.text()).getElementsByTagNameNS('*','AudioConfig')[0].textContent;
   const config=parse(xml),fields={};
   for(const k of ['soundMode','inputFormat','inputChannels','connection'])fields[k]=config.getElementsByTagNameNS('*',k)[0]?.textContent;
   note('Denon   ·   '+receiverText(fields),8500);
  }catch{note('Denon unavailable · Check from Home Cinema on Mac',5500)}
  finally{clearTimeout(timeout)}
  return;
 }
 if(!window.webkit?.messageHandlers?.seriesDesktop)return note('Check the Denon from Home Cinema on Mac · Audio & Video',5500);
 note('Reading Denon …');
 window.webkit.messageHandlers.seriesDesktop.postMessage({action:'receiver'});
}
let probeId=0;
function probeDirect(video){
 if(!window.webkit?.messageHandlers?.seriesDesktop)return;
 video.probe=++probeId;
 window.webkit.messageHandlers.seriesDesktop.postMessage({action:'probe',id:probeId,url:video.src});
}
function receiveProbe(id,tracks){
 if(!frame||frame.probe!==id||blocked)return;
 frame.streamMeta=tracks;
 if(frame.readyState>=1)forceEnglish(frame);
}
function targetHD67(){return ['Smart Full HD','Smart UHD','Strict Full HD'].includes(avPref('target67'))}
function englishCaption67(list,describe=t=>t){
 const rank=t=>/forced|signs only/i.test(t.label||'')?2:/sdh|hearing impaired|closed captions/i.test(t.label||'')||t.kind==='captions'?1:0;
 return list.filter(t=>englishTrack(describe(t))).sort((a,b)=>rank(describe(a))-rank(describe(b)))[0];
}
