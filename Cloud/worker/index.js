const headers = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'POST, OPTIONS',
  'access-control-allow-headers': 'authorization, content-type',
  'cache-control': 'no-store', 'x-content-type-options': 'nosniff',
  'referrer-policy': 'no-referrer'
}
const json = (obj,status=200)=>Response.json(obj,{headers,status})
const deny = ()=>json({error:'Unauthorized'},401)
const random = ()=>crypto.randomUUID().replaceAll('-','')+crypto.randomUUID().replaceAll('-','')
async function hash(value){
  const bytes = await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))
  return Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,'0')).join('')
}
async function api(req,env){
  const sql=(q,...args)=>env.DB.prepare(q).bind(...args)
  const now=Date.now()
  if(!env.BOOT_HASH)return deny()
  const key=(req.headers.get('authorization')||'').match(/^Bearer ([\w-]{40,128})$/)
  if(!key)return deny()
  const digest=await hash(key[1])
  const device=digest===env.BOOT_HASH?{admin:1,id:'owner'}:
    await sql('SELECT id,admin,seen FROM devices WHERE hash=? AND revoked=0',digest).first()
  if(!device){
    const t=await sql('DELETE FROM tickets WHERE hash=? AND expires>? RETURNING used',digest,now).first()
    if(!t)return deny()
    const token=random()
    await sql('INSERT INTO devices(hash,id,label,admin,seen) VALUES(?,?,?,?,?)',
      await hash(token),crypto.randomUUID(),['Samsung','Mac','Dashboard'][t.used],Number(t.used===2),now).run()
    return json({token})
  }
  if(now-device.seen>60000)await sql('UPDATE devices SET seen=? WHERE hash=?',now,digest).run()
  const raw=await req.text()
  if(raw.length>1500000)return json({},413)
  const {op,type,id,rev,data,restore,taste}=JSON.parse(raw)
  const legacy=!device.admin&&taste!==true
  if(device.admin){
    if(op==='ticket'&&[0,1,2].includes(type)){
      const ticket=random()
      await sql('DELETE FROM tickets WHERE expires<=?',now).run()
      await sql('INSERT INTO tickets VALUES(?,?,?)',await hash(ticket),now+300000,type).run()
      return json({ticket})
    }
    if(op==='devices')return json({devices:(await env.DB.prepare('SELECT id,label,seen,revoked FROM devices').all()).results,
      backups:(await env.DB.prepare('SELECT rev,stamp FROM revisions WHERE length(payload)>32 ORDER BY rev DESC LIMIT 20').all()).results})
    if(op==='revoke'){
      await sql('UPDATE devices SET revoked=1 WHERE id=?',id).run()
      return json({ok:true})
    }
  }
  if(op==='probe')return json({ok:true,id:device.id})
  if(op==='catalogue')return catalogue(env)
  if(op!=='sync')return deny()
  let next=data
  if(restore&&device.admin)next=JSON.parse((await sql('SELECT payload FROM revisions WHERE rev=?',restore).first()).payload)
  if(next){
    if(!Number.isSafeInteger(rev)||rev<0||(!rev&&!device.admin))return deny()
    const library=JSON.parse(next['library.v1'])
    if(!library||typeof library!=='object'||Array.isArray(library)||!Object.keys(library).length||
      Object.values(library).some(item=>!item?.show)||typeof next['library.v1']!=='string'||!Object.keys(next).every(k=>
      /^(settings\.taste62|library\.v1|activity\.v1|feedback\.v1|netflix\.(extra|v1)|maze:m?\d+:(last|(?:duration|position|watched)-\d+-\d+))$/.test(k)&&typeof next[k]==='string'))return json({},400)
    for(const k of Object.keys(next)){
      if(k.startsWith('maze:'))continue
      const value=JSON.parse(next[k])
      if(k==='settings.taste62'&&!validTaste(value))return json({},400)
      if(!value||typeof value!=='object'||Array.isArray(value)!==(k==='netflix.extra'))return json({},400)
    }
    // A pre-6.5 client only knows the viewing keys. Preserve the matching revision's adjustments.
    if(legacy){
      const base=await sql('SELECT payload FROM revisions WHERE rev=?',rev).first()
      const saved=base&&JSON.parse(base.payload)['settings.taste62']
      if(saved)next['settings.taste62']=saved
      else delete next['settings.taste62']
    }
    const result=await sql('INSERT OR IGNORE INTO revisions SELECT ?,?,?,? WHERE (SELECT COALESCE(MAX(rev),0) FROM revisions)=?',
      rev+1,JSON.stringify(next),now,device.id,rev).run()
    if(result.meta.changes){
      await sql('DELETE FROM revisions WHERE rev<=?',rev-19).run()
      return json({rev:rev+1,accepted:true})
    }
  }
  const last=await env.DB.prepare('SELECT rev,payload FROM revisions ORDER BY rev DESC LIMIT 1').first()
  if(!last)return json({rev:0})
  const payload=rev===last.rev?undefined:JSON.parse(last.payload)
  if(legacy&&payload)delete payload['settings.taste62']
  return json({rev:last.rev,data:payload})
}
function validTaste(value){
 return !!value&&typeof value==='object'&&!Array.isArray(value)&&Object.entries(value).every(([id,x])=>
  /^(?:m?\d+|nf[\w-]+)$/.test(id)&&x&&['more','less','seen','hide'].includes(x.what)&&
  Number.isSafeInteger(x.until)&&x.until>=0&&Object.keys(x).length===2)
}
export default {async fetch(req,env){
  const path=new URL(req.url).pathname
  if(path==='/api'&&req.method==='OPTIONS')return new Response(null,{status:204,headers})
  if(path==='/api'&&req.method==='POST'){
    try{return await api(req,env)}catch{return json({error:'Request failed'},400)}
  }
  if(path!=='/'||req.method!=='GET')return deny()
  return new Response(page,{headers:{...headers,'content-type':'text/html;charset=utf-8',
    'content-security-policy':"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"}})
}}
const page=`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Series · Cloud</title>
<style>
body{background:radial-gradient(ellipse at top right,#313532,transparent 58%),#0e1114;color:#f8f6ef;margin:8vh auto;padding:0 6vw;max-width:980px;font:17px/1.6 system-ui;min-height:90vh}
header{color:#edc47a;font-weight:700;letter-spacing:.35em}h1{font:normal clamp(40px,6vw,74px) Georgia;margin:50px 0 15px}
button,input{font:inherit;background:#282c31;color:inherit;padding:10px 18px;border:0;border-radius:8px;margin:6px 6px 6px 0;max-width:85%}
button{cursor:pointer}button:hover,button:first-of-type{background:#f2cc89;color:#131512}p,small{color:#c3cdd5}article{padding:14px 0;border-bottom:1px solid #ffffff24}strong{display:block;font-size:21px}
</style><header>SERIES &nbsp; / &nbsp; CLOUD</header>
<section id="login"><h1>Your library</h1><p>Open Series Cloud on your Mac to get a one-time dashboard code.</p>
<input id="code" type="password" placeholder="Dashboard code" autocomplete="off"><button id="enter">Connect</button></section>
<p id="msg" role="status"></p><main></main>
<script>
const $=s=>document.querySelector(s), root=$('main')
async function post(op,extra={},key=sessionStorage.key6){
 const res=await fetch('/api',{method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify({op,...extra})})
 if(!res.ok)throw Error(res.status===400?'Invalid request or backup.':'Check your code or connection.')
 return res.json()
}
window.onunhandledrejection=e=>$('#msg').textContent=e.reason.message
function add(tag,t,parent=root){let el=document.createElement(tag);el.textContent=t;parent.appendChild(el);return el}
function button(t,f,p){add('button',t,p).onclick=f}
async function render(){
 const {devices,backups}=await post('devices'), {rev,data}=await post('sync')
 $('#login').hidden=true;root.replaceChildren();$('#msg').textContent=''
 const lib=JSON.parse(data?.['library.v1']||'{}'), votes=JSON.parse(data?.['feedback.v1']||'{}')
 add('h1','Your library')
 add('p',Object.values(lib).filter(x=>x.saved).length+' saved   ·   '+Object.keys(votes).length+' ratings   ·   Revision '+rev)
 button('Refresh',render)
 button('Export backup',()=>{if(!data)return;const a=document.createElement('a');a.download='series-'+rev+'.json';a.href=URL.createObjectURL(new Blob([JSON.stringify(data)]));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)})
 button('Import backup',()=>{
  const input=document.createElement('input');input.type='file';input.accept='.json'
  input.onchange=async()=>{
   const source=input.files[0];if(!source)return
   if(source.size>1500000)return alert('Backup exceeds the import limit.')
   let backup
   try{backup=JSON.parse(await source.text())}catch{return alert('Invalid JSON file.')}
   if(backup?.['library.v1']&&data?.['settings.taste62']&&backup['settings.taste62']===undefined)backup['settings.taste62']=data['settings.taste62']
   if(!backup?.['library.v1']||!Object.keys(data||{}).filter(k=>!k.startsWith('maze:')).every(k=>typeof backup[k]==='string'))return alert('Use a complete Series Cloud export.')
   if(!confirm('Replace the synced library on all devices with this backup?'))return
   const response=await post('sync',{rev,data:backup})
   if(!response.accepted)alert('Library changed. Refresh and retry.')
   await render()
  }
  input.click()
 })
 button('Sign out',()=>{sessionStorage.clear();location.reload()})
 add('h2','Devices')
 for(const d of devices){
  const row=add('article',d.label+' · '+new Date(d.seen).toLocaleString()+' ')
  if(d.revoked)add('small','Disconnected',row)
  else button('Disconnect',async()=>{if(confirm('Disconnect '+d.label+'?')){await post('revoke',{id:d.id});location.reload()}},row)
 }
 if(backups.length>1){
  const panel=add('details','');add('summary','Recent backups',panel)
  for(const b of backups.slice(1))button(new Date(b.stamp).toLocaleString(),async()=>{
   if(confirm('Restore this snapshot across all devices?')){const r=await post('sync',{rev,restore:b.rev});if(!r.accepted)alert('Library changed. Refresh and retry.');await render()}
  },panel)
 }
 add('h2','History, My List & ratings')
 const search=add('input','');search.placeholder='Find a title'
 const list=add('div','')
 search.oninput=()=>{
 list.replaceChildren()
 for(const id of new Set([...Object.keys(lib),...Object.keys(votes)])){
  const item=lib[id]||{},show=item.show||votes[id]?.show,title=show?.name||show?.title||id
  if(!title.toLowerCase().includes(search.value.toLowerCase()))continue
  const row=add('article','',list);add('strong',title,row)
  add('small',[item.saved?'My List':'',item.next?.where,item.next?.title,({'2':'Loved','1':'Liked','-1':'Disliked','-2':'Not interested'})[votes[id]?.vote]].filter(Boolean).join(' · '),row)
 }}
 search.oninput()
}
$('#enter').onclick=async()=>{const c=$('#code').value.trim();$('#code').value='';const r=await post('pair',{},c);if(r.token){sessionStorage.key6=r.token;await render()}}
if(sessionStorage.key6)render()
</script></html>`

// Fetch only fixed public feeds. No household data, search terms or device IDs leave this service.
async function catalogue(env){
 const now=Date.now()
 const date=offset=>new Date(now+offset*86400000).toISOString().slice(0,10)
 async function get(url,headers={}){
  const c=new AbortController(),timer=setTimeout(()=>c.abort(),6500)
  try{
   const r=await fetch(url,{headers,signal:c.signal,redirect:'error',cf:{cacheTtl:10800,cacheEverything:true}})
   return r.ok?await r.json():null
  }catch{return null}finally{clearTimeout(timer)}
 }
 // Prefer the nearest upcoming episode. Yesterday only fills gaps.
 const days=[0,1,2,3,-1]
 const schedules=days.map(day=>get('https://api.tvmaze.com/schedule/web?date='+date(day)))
 const movies=env.TMDB_TOKEN?['trending/movie/week','discover/movie?sort_by=popularity.desc&include_adult=false&primary_release_date.gte='+date(-60)+'&primary_release_date.lte='+date(0),'discover/movie?sort_by=popularity.desc&include_adult=false&primary_release_date.gte='+date(1)+'&primary_release_date.lte='+date(60)].map(path=>get('https://api.themoviedb.org/3/'+path,{Authorization:'Bearer '+env.TMDB_TOKEN})):[]
 const pages=await Promise.all([...schedules,...movies])
 const series=new Map(),films=new Map()
 for(const ep of pages.slice(0,days.length).flat()){
  const s=ep?._embedded?.show
  if(!s?.id||!s.name||!ep.airdate||series.has(s.id)||!s.image?.medium)continue
  series.set(s.id,{id:s.id,name:s.name,genres:s.genres,language:s.language,rating:s.rating,premiered:s.premiered,
   averageRuntime:s.averageRuntime,networkName:s.webChannel?.name,externals:{imdb:s.externals?.imdb},
   image:{medium:s.image.medium},summary:(s.summary||'').replace(/<[^>]+>/g,'').slice(0,380),
   airing:ep.airdate,episode:[ep.season,ep.number]})
 }
 for(const [i,page] of pages.slice(days.length).entries())for(const s of page?.results||[]){
  if(s.adult||!s.id||!s.title||films.has(s.id))continue
  films.set(s.id,{id:'m'+s.id,movie:s.id,name:s.title,premiered:s.release_date,genres:[],rating:{average:s.vote_average},
   trending:i===0,summary:s.overview?.slice(0,350),posterPath:s.poster_path,backdropPath:s.backdrop_path})
 }
 if(!series.size&&!films.size)return json({error:'Feeds unavailable'},503)
 return json({date:date(0),series:[...series.values()].slice(0,400),movies:[...films.values()]})
}
