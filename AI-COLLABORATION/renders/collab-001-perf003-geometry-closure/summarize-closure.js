const args=require('node:path').resolve(process.argv[2] || __dirname), sum=require('./summarize-native.js');
for(const p of [1,2,3])for(const k of ['baseline','candidate']){
 const r=require(args+'/'+k+'-'+p+'.json'), w=r.windows[0], times=sum.summarize(r)[0].observations;
 const round=x=>+x.toFixed(1);
 const rows=w.observations.map((o,i)=>({type:o.entry,hash:o.before.hash,ids:o.geometry.ids.length,
  reused:o.entry==='warm'?new Set(o.geometry.ids.filter(id=>w.observations[0].geometry.ids.includes(id))).size:0,
  terrain:round((times[i].first['terrain-construction']||times[i].trigger['terrain-construction']).inclusive),
  vegetation:round((times[i].first['vegetation-and-fungi']||times[i].trigger['vegetation-and-fungi']).inclusive),
  first:round(times[i].firstMs),trigger:round(times[i].triggerMs),max:round(Math.max(...o.stamps.slice(1).map((x,i)=>x-o.stamps[i])))}));
 console.log(JSON.stringify({p,k,rows,errors:w.errors,network:w.network,
   cycles:w.resourceCycles.map(c=>[c.active.resident,c.exited.geometries,c.reentered.resident,c.exited.textures]),
   disposed:w.afterDispose,hashes:[w.activeFingerprint,w.finalFingerprint]}));
}

