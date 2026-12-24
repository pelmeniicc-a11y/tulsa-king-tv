'use strict';
async function studioPlayerUrl(env=window){
   const controller=new AbortController();
   const deadline=setTimeout(()=>controller.abort(),10000);
   const loadPage=async url=>{
    const response=await env.fetch(url,{signal:controller.signal,credentials:'omit'});
    if(!response.ok)throw Error('Studio page unavailable');
    return new env.DOMParser().parseFromString(await response.text(),'text/html');
   };
   try{
    const event=await loadPage('https://dod.pieci.lv/');
    const frame=event.querySelector('iframe[title="Stikla studijas tiešraide"][src]');
    const wrapper=new URL(frame.getAttribute('src'),'https://dod.pieci.lv/');
    if(wrapper.origin!=='https://ltv.lsm.lv'||wrapper.pathname!=='/embed/live'||wrapper.username||wrapper.password)throw Error('Unexpected studio source');
    const page=await loadPage(wrapper.href);
    const config=JSON.parse(page.querySelector('live').getAttribute(':embed-data'));
    // Use the standalone iframe supplied by LSM for this stream.
    const embed=new env.DOMParser().parseFromString(config.source.embed_code,'text/html');
    const url=new URL(embed.querySelector('iframe').getAttribute('src'));
    if(url.origin==='https://telpa.lsm.lv'&&!url.username&&!url.password&&
       /^\/player\/redge-media-player\/[\d.]+\/index\.html$/.test(url.pathname)&&
       url.searchParams.get('assetId')===String(config.source.item_id))return url.href;
   }catch(e){/* Show the same retry message for a timeout or an unavailable page. */}
   finally{clearTimeout(deadline);}
   throw Object.assign(new Error('Studio unavailable. Press OK to retry.'),{name:'NotFoundError'});
  }

if(typeof module!=='undefined')module.exports=studioPlayerUrl;
