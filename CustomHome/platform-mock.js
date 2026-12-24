/* Browser simulation and weather. Native operations live only in the native adapter module. */
(function(H){
 H.createBrowserAdapter=()=>({kind:'browser',source:{connected:true,signal:true},offline:false,failNext:false,missingArt:false,weatherFailed:false,launches:[],
  async launch(item){await new Promise(r=>setTimeout(r,180));if(this.failNext){this.failNext=false;throw Error('Simulated launch failure. Try again.');}if(item.kind==='hdmi'&&(!this.source.connected||this.source.signal===false))throw Error('Simulated HDMI 2 has no signal. Wake the PC or change the simulation.');this.launches.push({id:item.id,time:Date.now(),simulated:true});return {simulated:true};},
  setSource(connected,signal){this.source={connected,signal};},
  // Inert browser fixture.
 });
 H.device=H.createBrowserAdapter();
 H.weather={sample:{temperature:8,label:'Cloudy',code:3,time:null,hourly:[{label:'Now',temperature:8},{label:'+3 h',temperature:7},{label:'+6 h',temperature:6}],sample:true},cache:null,controller:null,
  load(){try{const v=JSON.parse(localStorage.getItem('custom-home.weather.v1'));if(v&&!v.sample&&Number.isFinite(v.temperature)&&Number.isFinite(v.time)&&v.time<=Date.now()+60000&&Array.isArray(v.hourly)&&v.hourly.every(x=>Number.isFinite(x.temperature)))this.cache=v;}catch(e){}},
  async refresh(force=false){if(H.device.offline||H.device.weatherFailed)throw Error('Weather unavailable');if(!force&&this.cache&&Date.now()-this.cache.time>=0&&Date.now()-this.cache.time<H.store.data.settings.weatherRefresh*60000)return this.cache;
   this.controller?.abort();this.controller=new AbortController();const c=this.controller;const timer=setTimeout(()=>c.abort(),7000);
   try{const res=await fetch('https://api.open-meteo.com/v1/forecast?latitude=56.95&longitude=24.11&current=temperature_2m,weather_code&hourly=temperature_2m&forecast_days=2&timezone=Europe%2FRiga',{signal:c.signal});if(!res.ok)throw Error('Weather HTTP '+res.status);const d=await res.json();
    if(!Number.isFinite(d.current?.temperature_2m)||!Number.isFinite(d.current?.weather_code)||typeof d.current?.time!=='string'||!Array.isArray(d.hourly?.time)||!Array.isArray(d.hourly?.temperature_2m)||d.hourly.time.length!==d.hourly.temperature_2m.length)throw Error('Unexpected weather response');
    const currentIndex=d.hourly.time.findIndex(t=>t===d.current.time.slice(0,13)+':00');
    if(currentIndex<0||[0,3,6].some(n=>!Number.isFinite(d.hourly.temperature_2m[currentIndex+n])))throw Error('Forecast hours missing');
    if(c.signal.aborted||this.controller!==c)throw Error('Weather request superseded');
    const value={temperature:d.current.temperature_2m,code:d.current.weather_code,label:H.weatherLabel(d.current.weather_code),time:Date.now(),providerTime:d.current.time,sample:false,hourly:[0,3,6].map(n=>({label:n?'+'+n+' h':'Now',temperature:d.hourly.temperature_2m[currentIndex+n]}))};
    this.cache=value;try{localStorage.setItem('custom-home.weather.v1',JSON.stringify(value));}catch(e){}return value;
   }finally{clearTimeout(timer);if(this.controller===c)this.controller=null;}
  }
 };
 H.weatherLabel=c=>c===0?'Clear':c<4?'Cloudy':c<50?'Fog':c<70?'Rain':c<80?'Snow':c<95?'Showers':'Thunderstorms';
})(Home);
