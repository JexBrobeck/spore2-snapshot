const fs=require('node:fs');
const path=require('node:path');
const read=(dir,name)=>JSON.parse(fs.readFileSync(path.join(dir,name+'.json'),'utf8'));
const result={};
for(const dir of process.argv.slice(2)){
 const review=read(dir,'geometry-review');
 const rows=[];
 for(const route of ['straight','multidirectional','antimeridian']){
  const {stages}=read(dir,route).data;
  for(let i=1;i<stages.length;i++){
   const before=new Map(stages[i-1].tiles.map(r=>[r.tile.key,r]));
   const entries=[];
   const neighbors=(s,k)=>Object.entries(s.seams.neighbors).filter(([name])=>name.startsWith(k+'|')).sort(([a],[b])=>a.localeCompare(b));
   for(const r of stages[i].tiles){
     const old=before.get(r.tile.key);
     if(!old||JSON.stringify(r.tile.holes)!==JSON.stringify(old.tile.holes))continue;
     if(JSON.stringify(neighbors(review[route][i-1],r.tile.key))===JSON.stringify(neighbors(review[route][i],r.tile.key)))continue;
     entries.push({key:r.tile.key,rebuilt:r.direct.group!==old.direct.group});
   }
   rows.push({route,stage:stages[i].label,entries});
  }
 }
 result[path.basename(dir)]={rows,count:rows.reduce((n,r)=>n+r.entries.length,0),
   rebuilt:rows.reduce((n,r)=>n+r.entries.filter(e=>e.rebuilt).length,0)};
}
console.log(JSON.stringify(result,null,2));
