// Deterministic patch-only control. No browser, timings or host admission.
const T=require('../../tests/lib'), {Patch,Roamer}=require('../../closeup')
const assert=require('node:assert/strict'),spec=require('./fixture.json')
for(const seed of spec.seeds)for(const count of spec.population){
  const p=T.openFixture('mature.s2w.txt').cur,sp=p.animals.find(a=>a.id===spec.lineage)
  p.rs=T.S.seedState(seed)
  const tile=sp.cover.reduce((b,v,k)=>(p.elev[k]>0)===sp.land&&v>(b<0?0:sp.cover[b])?k:b,-1)
  const r=new Roamer(p),q=r.patch=new Patch(p,tile)
  q.rs=T.S.seedState(seed)
  q.agents.length=0
  q.lineages=[sp]
  q.selected=null
  for(let i=0;i<count;i++)q.spawn(sp,null)
  const deaths={},die=q.die
  q.die=function(a,why){deaths[why]=(deaths[why]||0)+1;return die.call(this,a,why)}
  const live=[]
  for(let n=0;n<1920;n++){
    live.push(q.agents.filter(a=>a.alive).length)
    r.step(1)
    assert.equal(r.patch,q)
  }
  const eligible=rate=>live.slice(2*rate*6,5*rate*6).filter(x=>x>=count).length/(3*rate*6)
  assert.equal(eligible(4),1)
  assert.equal(eligible(16),1)
  assert.equal(eligible(64),0)
  assert(deaths.starved>0)
  console.log(JSON.stringify({seed,count,firstBelow:live.findIndex(x=>x<count),normal:eligible(4),menu4:eligible(16),menu16:eligible(64),deaths}))
}
