// Dedicated worker. No game storage or changes to the engine.
importScripts('ledger.js','names.js','sim.js','culture.js','language.js','memory.js','tellings.js','wealth.js','works.js','persons.js','disease.js','diplomacy.js','campaign.js','design.js','tools.js','wonders.js','insight.js','omens.js','boats.js','buildings.js','society.js','thought.js')
onmessage=({data:seed})=>{
 try{
  const S=self.PlanetSim,p=new S.Planet({...S.DEFAULTS,seed,geo:1000,mutRate:3},48,24)
  const years=[],maps=[],species={}
  for(let year=1;year<=80;year++){
    p.runYears(1)
    maps.push(btoa(String.fromCharCode(...p.elev.map((h,k)=>h<=0?Math.max(1,90+Math.floor(h/80)):p.ice[k]>.5?255:
      100+Math.min(7,Math.floor(h/700))*16+Math.min(15,Math.floor(p.veg[k]*15))))))
    years.push(p.animals.map(({id,name,parent,g,L,color,diet,land,born,share,speed,cover})=>{
      if(!species[id])species[id]={id,name,parent,g,L,color,diet,land,born,speed}
      const k=cover.indexOf(Math.max(...cover))
      return [id,share,{k,temp:Math.round(p.Tmean[k]),height:Math.round(p.elev[k]),veg:Math.round(p.veg[k]*100),rain:Math.round(p.rain[k])}]
    }))
    if(year%2===0)postMessage({year})
  }
  postMessage({world:{seed,years,maps,species,W:p.W}})
 }catch(e){postMessage({error:e.stack||e.message})}
}

