'use strict';
const altOrigin='https://vidsrc.io';
function providers(){
 return ['Auto','CineSrc','VidSrc','Auto + VidSrc',...(archive[show.movie]?['Archive','Auto + Archive']:[])];
}
function chooseProvider(value){
 if(providers().includes(value))save('settings.provider.'+show.id,value);
}
function providerURL(origin){
 const ep=episodes[index];
 const path=show.movie?'movie/'+mapped(show):'tv/'+mapped(show)+'/'+ep[0]+'/'+ep[1];
 return new URL('/embed/'+path,origin);
}
function altCommand(cmd,args){
 if(cmd==='rate')return frame.contentWindow.postMessage({player:true,action:'rate',value:args[0]},altOrigin);
 const action={play:'play',pause:'pause',setMuted:args[0]?'mute':'unmute',seek:'seek'+Math.round(args[0])}[cmd];
 if(action)frame.contentWindow.postMessage({player:true,action},altOrigin);
}
function translateAlt(m){
 if(m?.type!=='PLAYER_EVENT'||!m.data)return null;
 const {player_info:x,player_status:status,player_progress:t,player_duration:d}=m.data;
 if(!x||!(Number(x.tmdb)===mapped(show)||x.imdb&&x.imdb===show.externals?.imdb))return null;
 if(!show.movie&&(Number(x.season)!==episodes[index][0]||Number(x.episode)!==episodes[index][1]))return null;
 if(status==='completed')return confirmed&&!blocked?{type:'cinesrc:ended'}:null;
 if(!['playing','paused','seeked'].includes(status)||!Number.isFinite(t)||t<0||!Number.isFinite(d)||d<=0||t>d+1)return null;
 if(!ready){ready=true;hideLoading();command('setMuted',muted)}
 if(status!=='seeked'){
  playing=status==='playing';playerState(!playing);
  if(!playing)window.SeriesCloud?.sync();
 }
 return {type:'cinesrc:timeupdate',currentTime:t,duration:d};
}
