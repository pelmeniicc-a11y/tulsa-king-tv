/* Standard Tizen Web Device APIs only. No Samsung Product API, private app ID or network discovery. */
(function(H){
 'use strict';
 const bindingKey='custom-home.bindings.v1';
 const error=(name,message)=>Object.assign(new Error(message),{name});
 function call(run,timeout=5000){return new Promise((resolve,reject)=>{let done=false;const timer=setTimeout(()=>finish(false,error('TimeoutError','Platform request timed out; outcome is unknown.')),timeout);function finish(ok,value){if(done)return;done=true;clearTimeout(timer);ok?resolve(value):reject(value instanceof Error?value:error(value?.name||'PlatformError',value?.message||'Platform request failed'));}try{run(v=>finish(true,v),e=>finish(false,e));}catch(e){finish(false,e);}});}
 function supported(object,method){if(!object||typeof object[method]!=='function')throw error('NotSupportedError','Required platform API is unavailable: '+method);return object;}
 H.TizenAdapter=class{
  constructor(api,storage,env){this.kind='tizen';this.api=api||{};this.storage=storage;this.env=env||{};this.source={connected:null,signal:null};this.sources=[];this.installed=[];this.bindings={};this.warning='';this.lastError='';this.discoveryState='unknown';this.offline=false;this.timeout=5000;this.sourceWatch=null;this.appWatch=null;this.active=true;this.selfId=H.identity?.appId;this.listeners=new Set();this.disposed=false;
   try{const raw=JSON.parse(storage.getItem(bindingKey)||'null');if(raw){if(raw.schema!==1||!raw.bindings||typeof raw.bindings!=='object'||Array.isArray(raw.bindings))throw Error('Invalid binding schema');Object.entries(raw.bindings).forEach(([id,v])=>{if(H.config.apps.some(x=>x.id===id&&x.kind==='app')&&typeof v==='string'&&v.length<=256)this.bindings[id]=v;});}}catch(e){this.warning='Installed-app bindings could not be read; reselect applications in preferences.';}
   try{this.selfId=api.application?.getCurrentApplication()?.appInfo?.id||this.selfId;}catch(e){this.lastError=e.name||'PlatformError';}
  }
  onChange(fn){this.listeners.add(fn);return()=>this.listeners.delete(fn);}
  emit(){this.listeners.forEach(fn=>fn());}
  save(){try{this.storage.setItem(bindingKey,JSON.stringify({schema:1,bindings:this.bindings}));this.warning='';return true;}catch(e){this.warning='App bindings work for this session only; storage is unavailable.';return false;}}
  async discover(){
   this.discoveryState='loading';try{const app=supported(this.api.application,'getAppsInfo');const raw=await call((ok,fail)=>app.getAppsInfo(ok,fail),this.timeout);if(!Array.isArray(raw))throw error('DataError','Invalid installed-app list');const seen=new Set();this.installed=raw.filter(x=>x&&typeof x.id==='string'&&x.id&&x.id.length<=256&&typeof x.name==='string'&&x.id!==this.selfId&&x.show!==false&&!seen.has(x.id)&&seen.add(x.id)).map(x=>({id:x.id,name:x.name.slice(0,180)})).sort((a,b)=>a.name.localeCompare(b.name)||a.id.localeCompare(b.id));this.discoveryState='ready';this.lastError='';let assigned=false;Object.entries(H.config.verifiedBindings||{}).forEach(([tile,id])=>{if(!this.bindings[tile]&&this.installed.some(x=>x.id===id)){this.bindings[tile]=id;assigned=true;}});if(assigned)this.save();this.emit();return this.installed;
   }catch(e){this.installed=[];this.discoveryState='error';this.lastError=e.name+': '+e.message;this.emit();throw e;}
  }
  candidates(tile){const norm=s=>s.toLowerCase().replace(/[^a-z0-9+]/g,'');return this.installed.filter(x=>norm(x.name)===norm(tile.label));}
  bind(tileId,nativeId){if(!H.config.apps.some(x=>x.id===tileId&&x.kind==='app'))throw error('InvalidValuesError','Choose an application tile');if(!this.installed.some(x=>x.id===nativeId)||this.discoveryState!=='ready')throw error('NotFoundError','Select a currently enumerated application');this.bindings[tileId]=nativeId;this.save();this.emit();}
  unbind(id){delete this.bindings[id];this.save();this.emit();}
  availability(id){if(id==='internet')return 'Tulsa King · Series';if(!this.bindings[id])return 'unmapped';if(this.discoveryState!=='ready')return 'unknown';return this.installed.some(x=>x.id===this.bindings[id])?'installed':'unavailable';}
  async launch(tile){
   if(tile.kind==='hdmi')return this.switchInput(tile.port);
   const id=tile.id==='internet'?'SeriesTV01.Player':this.bindings[tile.id];
   if(!id)throw error('NotFoundError','Choose the installed '+tile.label+' application in tile preferences first.');
   const app=supported(this.api.application,'launch');
   // Validate this exact installed app without scanning every system registration.
   if(typeof app.getAppInfo==='function'){
    const info=app.getAppInfo(id);
    if(!info||info.id!==id||info.id===this.selfId||info.show===false)throw error('NotFoundError','The mapped application is no longer available. Rebind it in preferences.');
   }else{
    await this.discover();if(!this.installed.some(x=>x.id===id))throw error('NotFoundError','The mapped application is no longer available. Rebind it in preferences.');
   }
   await call((ok,fail)=>app.launch(id,ok,fail),this.timeout);return {simulated:false,accepted:true,appId:id};
  }
  async enumerateInputs(){
   try{const sys=supported(this.api.systeminfo,'getPropertyValue');const raw=await call((ok,fail)=>sys.getPropertyValue('VIDEOSOURCE',ok,fail),this.timeout);if(!raw||!Array.isArray(raw.connected)||!Array.isArray(raw.disconnected))throw error('DataError','Invalid video-source information');const map=(items,connected)=>items.filter(x=>x&&x.type==='HDMI'&&Number.isInteger(x.number)&&x.number>0).map(x=>({type:'HDMI',number:x.number,connected,signal:null}));this.sources=[...map(raw.connected,true),...map(raw.disconnected,false)];const pc=this.sources.find(x=>x.number===2);this.source=pc?{connected:pc.connected,signal:null}:{connected:null,signal:null};this.emit();return this.sources;
   }catch(e){this.sources=[];this.source={connected:null,signal:null};this.lastError=e.name+': '+e.message;this.emit();throw e;}
  }
  async switchInput(port){
   if(![1,2].includes(port))throw error('InvalidValuesError','Only PlayStation HDMI 1 and PC HDMI 2 are configured');
   const tv=supported(this.api.tvwindow,'setSource'),app=supported(this.api.application,'getAppInfo');supported(tv,'getSource');supported(app,'launch');
   // Samsung documents this viewer ID. Verify it before changing any source.
   if(app.getAppInfo('org.tizen.tv-viewer')?.id!=='org.tizen.tv-viewer')throw error('NotFoundError','Samsung native TV viewer is unavailable. Use the remote Source control.');
   const sys=supported(this.api.systeminfo,'getPropertyValue');
   const inputs=await call((ok,fail)=>sys.getPropertyValue('VIDEOSOURCE',ok,fail),this.timeout);
   const hdmi=inputs?.connected?.find(x=>x.type==='HDMI'&&x.number===port);
   if(!hdmi)throw error('NotFoundError','HDMI '+port+' is not connected. Check the device cable or use the remote Source control.');
   const before=tv.getSource('MAIN');
   await call((ok,fail)=>tv.setSource(hdmi,ok,fail,'MAIN'),this.timeout);
   try{
    const current=tv.getSource('MAIN');if(current.type!=='HDMI'||current.number!==port)throw error('InvalidStateError','HDMI source selection was not confirmed.');
    await call((ok,fail)=>app.launch('org.tizen.tv-viewer',ok,fail),this.timeout);
    return {simulated:false,accepted:true,appId:'org.tizen.tv-viewer',source:{type:'HDMI',number:port}};
   }catch(e){
    // Restore only our confirmed source change; never overwrite a later remote selection.
    try{const current=tv.getSource('MAIN');if(before&&current.type==='HDMI'&&current.number===port&&(before.type!==current.type||before.number!==current.number))await call((ok,fail)=>tv.setSource(before,ok,fail,'MAIN'),this.timeout);}catch(restore){e.message+=' Source restore failed: '+restore.name+'. Use the remote Source control.';}
    throw e;
   }
  }
  key(event){const aliases={37:'ArrowLeft',38:'ArrowUp',39:'ArrowRight',40:'ArrowDown',13:'Enter',10009:'Escape'};const named={Left:'ArrowLeft',Right:'ArrowRight',Up:'ArrowUp',Down:'ArrowDown',Return:'Escape',Back:'Escape',BrowserBack:'Escape'};return aliases[event.keyCode]||named[event.key]||event.key;}
  exit(){return supported(this.api.application,'getCurrentApplication').getCurrentApplication().exit();}
  hide(){return supported(this.api.application,'getCurrentApplication').getCurrentApplication().hide();}
  async initialize(){await Promise.allSettled([this.discover(),this.enumerateInputs()]);this.watch();return this;}
  watch(){
   // Notifications avoid background polling. Mandatory directional/Enter/Back keys need no registration.
   try{if(this.api.systeminfo?.addPropertyValueChangeListener)this.sourceWatch=this.api.systeminfo.addPropertyValueChangeListener('VIDEOSOURCE',()=>{if(this.active)this.enumerateInputs().catch(()=>{});},null,()=>{});}catch(e){this.lastError=e.name+': '+e.message;}
   try{if(this.api.application?.addAppInfoEventListener){const change=()=>{if(this.active)this.discover().catch(()=>{});};this.appWatch=this.api.application.addAppInfoEventListener({oninstalled:change,onupdated:change,onuninstalled:change});}}catch(e){this.lastError=e.name+': '+e.message;}
  }
  suspend(){this.active=false;}
  resume(){if(this.disposed)return;this.active=true;return Promise.allSettled([this.discover(),this.enumerateInputs()]);}
  dispose(){this.disposed=true;this.active=false;try{if(this.sourceWatch!==null)this.api.systeminfo.removePropertyValueChangeListener(this.sourceWatch);}catch(e){}try{if(this.appWatch!==null)this.api.application.removeAppInfoEventListener(this.appWatch);}catch(e){}this.listeners.clear();}
 };
 H.platformCall=call;
})(Home);
