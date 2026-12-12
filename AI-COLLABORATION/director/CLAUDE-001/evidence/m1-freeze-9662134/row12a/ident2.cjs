const fs=require('fs'),cp=require('child_process'),crypto=require('crypto');
const src=process.argv[2];
const sh=(c)=>cp.execSync(c,{cwd:src,maxBuffer:1<<28}).toString('utf8');
const files=sh('git ls-tree -r --name-only 9662134').split('\n').filter(Boolean);
const prefix='https://jexbrobeck.github.io/spore2-snapshot/';
const out=[];
let i=0;
async function one(f){
  const buf=cp.execFileSync('git',['show','9662134:'+f],{cwd:src,maxBuffer:1<<28});
  const h=crypto.createHash('sha256').update(buf).digest('hex');
  try{
    const r=await fetch(prefix+f);
    if(!r.ok){out.push([f,'missing('+r.status+')',h,'']);return;}
    const b=Buffer.from(await r.arrayBuffer());
    const ph=crypto.createHash('sha256').update(b).digest('hex');
    out.push([f, ph===h?'match':'differ', h, ph]);
  }catch(e){out.push([f,'error',h,e.message.slice(0,60)]);}
}
(async()=>{
  const workers=Array.from({length:16},async()=>{while(i<files.length){const k=i++;await one(files[k]);}});
  await Promise.all(workers);
  out.sort((a,b)=>a[0]<b[0]?-1:1);
  fs.writeFileSync('ident.json',JSON.stringify(out));
  const c={};for(const o of out){const k=o[1].startsWith('missing')?'missing':o[1];c[k]=(c[k]||0)+1;}
  console.log('files',files.length,JSON.stringify(c));
  for(const o of out) if(o[1]!=='match') console.log(o[0],o[1],String(o[2]).slice(0,12),String(o[3]).slice(0,12));
})();
