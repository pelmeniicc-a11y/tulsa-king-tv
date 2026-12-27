const fs=require('fs');
fs.mkdirSync('pages',{recursive:true});
(async()=>{for(const n of [...Array.from({length:152},(_,i)=>370-i),...Array.from({length:219},(_,i)=>218-i)]){
 const path='pages/page'+n;
 if(fs.existsSync(path))continue;
 try{
 const r=await fetch('https://api.tvmaze.com/shows?page='+n,{signal:AbortSignal.timeout(12000)});
 if(r.ok){let d=await r.json();if(Array.isArray(d))fs.writeFileSync(path,JSON.stringify(d))}
 else if(r.status===429)await new Promise(r=>setTimeout(r,12000));
 }catch{}
 await new Promise(r=>setTimeout(r,570))
}})()
