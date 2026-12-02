const fs=require('node:fs');
const path=require('node:path');
const {examine}=require('./lifecycle');
const roots=process.argv.slice(2);
const out={};
for(const route of ['straight','multidirectional','antimeridian','high-latitude']){
 out[route]=roots.map(root=>{
  const file=path.join(root,route+'.json');
  if(!fs.existsSync(file))return null;
  const x=examine(JSON.parse(fs.readFileSync(file,'utf8')).data), moves=x.stages.slice(1), rows=moves.map(y=>y.preceding);
  return {root:path.basename(root),returnM:x.returnMetres,finalKeys:x.stages.at(-1).keys.length,
    maxKeys:Math.max(...x.stages.map(y=>y.keys.length)),errors:x.stages.reduce((n,y)=>n+y.errors.length,0),
    maskChanges:rows.reduce((n,y)=>n+y.masksChanged,0),rebuilt:rows.reduce((n,y)=>n+y.rebuiltGroups,0),
    expectedEvents:rows.reduce((n,y)=>n+y.expectedEvictionDisposals,0),
    actualEvents:moves.reduce((n,y)=>n+Object.values(y.actualDisposals).reduce((a,b)=>a+b,0),0),
    missing:rows.reduce((n,y)=>n+y.missingEvictionDisposals.length,0),
    unexpected:rows.reduce((n,y)=>n+y.unexpectedRetainedDisposals.length,0),
    listenersAfter:x.shutdown.afterListeners.length,repeatedEvents:x.shutdown.repeatedEvents};
 });
}
console.log(JSON.stringify(out,null,2));
