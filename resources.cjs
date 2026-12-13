const p=require('./tests/lib').openFixture('mature.s2w.txt').cur,geo=require('./terrain.cjs')
const a=p.animals.find(x=>x.tools?.some(t=>t.use==='dig'))
const {id,name,g,L,color,diet,land,born,speed}=a
const data={seed:p.p.seed,W:p.W,species:{id,name,g,L,color,diet,land,born,speed},history:a.tools.find(t=>t.use==='dig').history.slice().reverse(),frames:[]}
p.sliced=true
for(let i=0;i<6;i++){
  const towns=p.settlements.filter(t=>t.sp===id).map(t=>({id:t.id,name:t.name,site:geo.site(p,t.k),before:{...t.stock}}))
  const year=p.year,map=geo.map(p)
  let production={}
  for(let n=0;n<48;){
    if(p.step()!==false)n++
    const c=p._jd?.soc
    if(c?.prod&&c.ph===3)c.prod.forEach((v,j)=>production[p.settlements[j].id]=v)
  }
  while(p._job?.length){
    p._jobStep()
    const c=p._jd?.soc
    if(c?.prod&&c.ph===3)c.prod.forEach((v,j)=>production[p.settlements[j].id]=v)
  }
  p.flushYear()
  for(const t of towns){
    t.output=production[t.id]
    t.after={...p.settlements.find(x=>x.id===t.id)?.stock}
  }
  data.frames.push({year,map,towns})
}
console.log(data.frames.map(f=>[f.year,f.towns[0]?.output?.timber]))
require('fs').writeFileSync('resources.json',JSON.stringify(data)+'\n')

