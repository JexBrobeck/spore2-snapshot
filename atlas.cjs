// Read-only annual observations of a full planet. Run from repository root.
const S=require(process.cwd()+'/sim.js'),fs=require('node:fs')
const seed=12,world=new S.Planet({...S.DEFAULTS,seed,geo:1000,mutRate:3},48,24)
const geo=require('./terrain.cjs'),maps=[],species={},years=[]
for(let i=1;i<=130;i++){
  world.runYears(1)
  maps.push(geo.map(world))
  years.push(world.animals.map(({id,name,parent,g,L,color,diet,land,born,share,speed,cover})=>{
    if(!species[id])species[id]={id,name,parent,g,L,color,diet,land,born,speed}
    return [id,share,geo.site(world,cover.indexOf(Math.max(...cover)))]
  }))
}
fs.writeFileSync(process.argv[2]||'atlas.json',JSON.stringify({seed,species,years,maps,W:world.W})+'\n')

