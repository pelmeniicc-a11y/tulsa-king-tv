/* Browser preview is explicitly browser-only; a partial native environment fails closed. */
(function(H){
 H.selectPlatform=function(env,storage){if(!H.browserOnly&&typeof env.tizen!=='undefined')return new H.TizenAdapter(env.tizen,storage,env);return H.createBrowserAdapter();};
 let storage;try{storage=window.localStorage;if(!storage||typeof storage.getItem!=='function')throw Error('Storage unavailable');}catch(e){storage={getItem(){return null},setItem(){throw Error('Storage unavailable')}};}
 H.device=H.selectPlatform(window,storage);
})(Home);
