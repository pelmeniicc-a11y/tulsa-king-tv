'use strict';
const server='http://192.0.2.10:49517',v=document.querySelector('video'),label=document.querySelector('#info'),cc=document.querySelector('#cc span');
let hls,misses=new Map();
let base='',quality='',cues=[],enabled=true,offset=0,hide,wasPlaying=false,failures=0,shown=false;
function report(text){if(base)fetch(base+'report/'+text).catch(()=>{})}
function message(text,until=false){clearTimeout(hide);label.textContent=text;label.hidden=false;if(!until)hide=setTimeout(()=>label.hidden=true,4000)}
function seconds(t){return t.split(':').reduce((n,x)=>n*60+Number(x),0)}
async function captions(url){
  const raw=await (await fetch(url+'text.vtt')).text();
  if(base!==url)return;
  cues=raw.trim().split(/\n\s*\n/).flatMap(block=>{
    const lines=block.split('\n'),i=lines.findIndex(x=>x.includes(' --> '));
    if(i<0)return [];
    const [a,b]=lines[i].split(' --> ');
    return [[seconds(a),seconds(b.split(' ')[0]),lines.slice(i+1).join('\n').replace(/<[^>]*>/g,'')]];
  });
  report('cues-'+cues.length);
}
v.onloadedmetadata=()=>{report('size-'+v.videoWidth+'-'+v.videoHeight)};
v.onplaying=()=>{message('Playing  ·  '+quality+'   /   OK pause   ·   ↓ subtitles');report('playing');wasPlaying=true};
v.onerror=()=>{const e='error-'+(v.error?.code||0);message('Playback '+e,true);report(e)};
v.onended=()=>report('ended');
v.ontimeupdate=()=>{
  const t=v.currentTime, cue=enabled&&cues.find(c=>c[0]<=t&&t<c[1]);
  cc.textContent=cue?cue[2]:'';
  if(cue&&!shown){shown=true;report('caption-visible')}
};
async function poll(){
  try{
    const j=await (await fetch(server+'/now',{cache:'no-store',signal:typeof AbortSignal.timeout==='function'?AbortSignal.timeout(4500):undefined})).json();
    failures=0;
    const url=server+j.base;
    if(base!==url||quality!==j.quality){
      offset=base===url?v.currentTime:j.start;
      base=url;quality=j.quality;enabled=j.cc;shown=false;cues=[];cc.textContent='';
      message(j.title+'  ·  '+quality,true);
      if(enabled)captions(base).catch(()=>report('error-cc'));
      if(hls)hls.destroy();misses.clear();
      hls=new Hls({enableWorker:false,startPosition:offset,maxBufferLength:16,maxMaxBufferLength:22,maxBufferSize:14000000,backBufferLength:8});
      const session=hls;
      hls.on(Hls.Events.ERROR,(_,x)=>{
        report('error-'+x.details);
        if(x.details==='fragLoadError' && x.frag && session.levels.length===2){
          const n=x.frag.sn, count=(misses.get(n)||0)+1;
          misses.set(n,count);
          if(count<=3){
            setTimeout(()=>{
              if(hls!==session)return;
              const other=1-x.frag.level;
              if(hls.loadLevel!==other || count>1){
                hls.loadLevel=other;
                hls.startLoad(v.currentTime||offset);
              }
            },250);
            return;
          }
        }
        if(x.fatal)message('Stream interrupted · Try another quality',true);
      });
      hls.on(Hls.Events.BUFFER_CODECS,(_,x)=>report('tracks-'+Object.keys(x).join('-')));
      hls.on(Hls.Events.FRAG_BUFFERED,(_,x)=>{
        report('buffered-'+x.frag.sn+'-'+x.frag.level);
        if(quality==='Auto' && hls.manualLevel!==-1 && !misses.has(x.frag.sn)){hls.loadLevel=-1}
      });
      hls.attachMedia(v);
      hls.loadSource(base+quality+'-master.m3u8');
      v.muted=false;v.volume=1;v.play().catch(()=>message('Press OK to play'));
    }else{
      if(j.cc!==lastCC){enabled=j.cc;if(enabled&&!cues.length)captions(base).catch(()=>{})}
      if(wasPlaying&&!v.paused && v.currentTime>0){
        report(Math.floor(v.currentTime));
        report('audio-'+[v.webkitAudioDecodedByteCount,v.audioTracks?.length,v.muted,v.volume].join('-'));
      }
    }
    lastCC=j.cc;
  }catch(e){if(++failures===4)message('Open Series on the Mac · Enable TV app and choose CineSrc',true)}
  setTimeout(poll,1600);
}
let lastCC=true;
document.onkeydown=e=>{
  switch(e.keyCode){
    case 10009:v.pause();tizen.application.getCurrentApplication().exit();break;
    case 13:case 10252:if(v.paused)v.play();else{v.pause();message('Paused',true)}break;
    case 37:case 39:v.currentTime=Math.max(0,Math.min(v.duration-1,v.currentTime+(e.keyCode===37?-15:15)));break;
    case 40:enabled=!enabled;if(enabled&&!cues.length)captions(base).catch(()=>{});cc.textContent='';message(enabled?'Subtitles on':'Subtitles off');break;
  }
};
document.addEventListener('visibilitychange',()=>{if(document.hidden){v.pause();tizen.application.getCurrentApplication().exit()}});
poll();
