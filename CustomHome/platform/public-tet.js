/* Tet's anonymous public catalog startup. No existing account/session is read. */
(function(H){
 'use strict';
 const API='https://ott-reverse-proxy-prd.tet.plus/api/datalayer';
 // Public tenant identifier from the provider's public frontend, not an API key.
 const TENANT='cd1899f3-3bfa-40c8-9fe0-d0450c8c891b';
 function uuid(){const bytes=new Uint8Array(16);crypto.getRandomValues(bytes);bytes[6]=(bytes[6]&15)|64;bytes[8]=(bytes[8]&63)|128;const hex=Array.from(bytes,x=>x.toString(16).padStart(2,'0')).join('');return hex.slice(0,8)+'-'+hex.slice(8,12)+'-'+hex.slice(12,16)+'-'+hex.slice(16,20)+'-'+hex.slice(20);}
 function publicToken(value){
  if(typeof value!=='string'||value.length>20000)throw Error('Tet public session unavailable');
  try{const payload=value.split('.')[1].replace(/-/g,'+').replace(/_/g,'/');if(JSON.parse(atob(payload)).anonymous!==true)throw Error('Not anonymous');}catch(e){throw Error('Tet session is not a verified anonymous session');}
  return value;
 }
 function index(page){
  const rows=page?.contentLibraryV1fetchCategoryCollection?.items;
  const row=rows?.find(x=>x.style?.isTop10===true&&/TOP\s*10/i.test(x.title||''));
  if(!row||!/^[-a-f0-9]{36}$/.test(row.id))throw Error('Tet public weekly Top 10 absent');return row;
 }
 function detail(data,entry,row,rank){
  const value=entry.__typename==='Series'?data.contentLibraryV1fetchSeries:data.contentLibraryV1fetchVods?.[0];
  if(!value||value.id!==entry.id)throw Error('Tet public title mismatch');
  const item=H.PublicCatalogParsers.validate({provider:'tet',rank,chartName:row.title.trim(),title:value.title?.localized||value.title?.original,synopsis:value.description,image:value.image?.image,providerUrl:'https://www.tet.plus/',retrievedAt:new Date().toISOString()});
  if(!item)throw Error('Tet public title metadata incomplete');return item;
 }
 async function load(fetcher,signal){
  const device={app:{name:'TET+',version:'0.33.4'},tenantId:TENANT,duid:uuid(),sid:uuid(),manufacturer:'',model:'',os:{name:'Tizen',version:'9.0'},browser:{name:'Chrome',version:'108.0.0.0'},platform:'web',type:'web'};
  const headers={'Content-Type':'application/json','Accept-Language':'lav','X-Device-ID':JSON.stringify(device),'x-accept-language':'lav'};
  async function request(operation,query,variables={}){
   const response=await fetcher(API,{method:'POST',credentials:'omit',signal,headers,body:JSON.stringify({operationName:operation,query,variables})});
   if(!response.ok)throw Error('Tet public catalog HTTP '+response.status);
   const body=await response.json();if(body.errors?.length||!body.data)throw Error('Tet '+operation+' unavailable');return body.data;
  }
  try{
   const auth=await request('GetPublicTokenV1','mutation GetPublicTokenV1($tenantId:String!){getPublicTokenV1(tenantId:$tenantId){access_token}}',{tenantId:TENANT});
   headers.Authorization='Bearer '+publicToken(auth.getPublicTokenV1?.access_token);
   const profiles=(await request('FetchUserProfilesList','query FetchUserProfilesList { listUserProfilesV1 { id isDefault } }')).listUserProfilesV1;
   const profile=profiles?.find(x=>x.isDefault)||profiles?.[0];if(!profile?.id)throw Error('Tet new anonymous session has no default profile');
   headers['x-user-profile']=profile.id;
   const config=await request('PublicMenu','query PublicMenu { getTenantConfigurationV2 { appConfig { menuEntries { isHome slug action { parameters } } } } }');
   const menu=config.getTenantConfigurationV2?.appConfig?.menuEntries;
   const home=(menu?.find(x=>x.slug==='movies')||menu?.find(x=>x.isHome))?.action?.parameters?.[0];
   if(typeof home!=='string')throw Error('Tet public home absent');
   const page=await request('PublicHome','query PublicHome($id:String!){contentLibraryV1fetchCategoryCollection(id:$id){items{__typename ... on ContentCategory{id title style{isTop10}} ... on DynamicCategory{id title style{isTop10}}}}}',{id:home}),row=index(page);
   const selection='__typename id title{localized original}';
   const category=await request('PublicTop10','query PublicTop10($id:String!){contentLibraryV1fetchCategory(id:$id){... on ContentCategory{id title items{...PublicSeries ...PublicVod}} ... on DynamicCategory{id title items{...PublicSeries ...PublicVod}}}} fragment PublicSeries on Series {'+selection+'} fragment PublicVod on Vod {'+selection+'}',{id:row.id});
   const entries=category.contentLibraryV1fetchCategory?.items;
   if(entries?.length!==10||entries.some(x=>!['Series','Vod'].includes(x.__typename)))throw Error('Tet public Top 10 incomplete');
   const fields='id title{localized original} description image{image(tag:[BACKGROUND],fallback:true,width:1920,height:1080)}';
   if(entries.every(entry=>entry.__typename==='Vod')){
    const details=await request('PublicDetails','query PublicDetails($ids:[String]!){contentLibraryV1fetchVods(vodIds:$ids){'+fields+'}}',{ids:entries.map(entry=>entry.id)});
    return entries.map((entry,position)=>detail({contentLibraryV1fetchVods:details.contentLibraryV1fetchVods?.filter(value=>value.id===entry.id)},entry,row,position+1));
   }
   return await H.PublicCatalogParsers.mapTwo(entries,async(entry,position)=>{
    const series=entry.__typename==='Series';
    const query=series?'query PublicDetail($id:String!){contentLibraryV1fetchSeries(seriesId:$id){'+fields+'}}':'query PublicDetail($ids:[String]!){contentLibraryV1fetchVods(vodIds:$ids){'+fields+'}}';
    return detail(await request('PublicDetail',query,series?{id:entry.id}:{ids:[entry.id]}),entry,row,position+1);
   });
  }finally{delete headers.Authorization;delete headers['x-user-profile'];}
 }
 H.PublicCatalogs.tet={validate:H.PublicCatalogParsers.validate,load};
 H.PublicTetParsers={publicToken,index,detail};
})(Home);
