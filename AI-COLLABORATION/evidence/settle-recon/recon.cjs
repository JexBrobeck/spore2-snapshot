'use strict';
const fs = require('fs');
const path = require('path');
const {createHash} = require('crypto');
const {openFixture, fp} = require('../../../tests/lib.js');
const names = ['settled','mature','wartorn','realms','ancient'];
const horizons = [0,1,5,10,30];
const csv = rows => rows.map(row=>row.map(v=>v===null||v===undefined?'':(/[,"]/.test(String(v))?'"'+String(v).replace(/"/g,'""')+'"':String(v))).join(',')).join('\n')+'\n';
const timing = ['fixture','requested_years','calendar_year','calendar_elapsed','geo_year','geo_elapsed','step','steps_elapsed','catchment_basis'];
const metrics = ['lineage_population','settled_headcount','food_target_sum','town_count','productive_tiles','overlap_tiles','DM-E05','DM-E07','missing_targets','unresolved_town_owners'];
const lineage = [[...timing,'lineage_id','lineage_name',...metrics]];
const totals = [[...timing,'town_lineages',...metrics]];
const facts = {};
const ratio=(a,b)=>b>0?a/b:null;
function addCells(p,st,sp,map){
  const radius = Math.round(Math.min(7,2+Math.sqrt(Math.max(0,st.size||0))/30));
  const w=p.W, cx=st.k%w, cy=Math.floor(st.k/w);
  for(let dy=-radius;dy<=radius;dy++){
    if(cy+dy<0||cy+dy>=p.H)continue;
    for(let dx=-radius;dx<=radius;dx++){
      if(dx*dx+dy*dy>radius*radius)continue;
      const k=(cy+dy)*w+(cx+dx+w)%w;
      if((p.elev[k]>0)!==sp.land || !((p.npp[k]||(sp.land?0:p.plank?.[k]))>0))continue;
      map.set(k,(map.get(k)||0)+1);
    }
  }
}
function traceTargets(p) {
  const original = p.growSettlements;
  let last = null;
  Object.defineProperty(p, 'growSettlements', { configurable:true, value() {
    const candidates = new Map();
    for (const town of p.settlements) {
      const sp = p.animals.find(a=>a.id===town.sp);
      if (!sp) continue;
      const cells = new Map();
      addCells(p,town,sp,cells);
      candidates.set(town,cells);
    }
    original.call(p);
    last = new Map(p.settlements.filter(t=>candidates.has(t) && Number.isFinite(t.target)).map(t=>[t.id,candidates.get(t)]));
  }});
  return () => last;
}
function result(sp,towns,map,missingOwners=0){
  const settled=towns.reduce((n,t)=>n+(t.size||0),0);
  const food=towns.reduce((n,t)=>n+(t.target||0),0);
  return [sp,settled,food,towns.length,map.size,[...map.values()].filter(n=>n>1).length,ratio(settled,sp),ratio(food,sp),towns.filter(t=>!Number.isFinite(t.target)).length,missingOwners];
}
for(const name of names){
  const file=name+'.s2w.txt', p=openFixture(file).cur;
  const {year,geoYears,step_}=p;
  p.sliced=false;
  const lastTargets=traceTargets(p);
  const requested=[...horizons,...(name==='mature'?[28]:name==='wartorn'?[27]:[])].sort((a,b)=>a-b);
  facts[name]={sha256:createHash('sha256').update(fs.readFileSync(path.join(__dirname,'../../../tests/fixtures',file))).digest('hex'),geoPace:p.p.geo,horizons:requested};
  for(const target of requested){
    while(p.year-year<target)p.step();
    const measured=lastTargets();
    const clock=[name,target,p.year,p.year-year,p.geoYears||0,(p.geoYears||0)-(geoYears||0),p.step_,p.step_-step_,measured?'last target update':'saved-state reconstruction'];
    const groups=new Map();
    for(const st of p.settlements){
      if(!groups.has(st.sp))groups.set(st.sp,[]);
      groups.get(st.sp).push(st);
    }
    const all=new Map(), valid=[];
    let missing=0;
    for(const [id,towns] of groups){
      const sp=p.animals.find(a=>a.id===id);
      if(!sp){missing+=towns.length;continue;}
      const cells=new Map();
      for(const st of towns){
        if(measured){
          for(const k of measured.get(st.id)?.keys()||[])cells.set(k,(cells.get(k)||0)+1);
        }else if(Number.isFinite(st.target))addCells(p,st,sp,cells);
      }
      for(const [k,n] of cells)all.set(k,(all.get(k)||0)+n);
      valid.push(sp);
      lineage.push([...clock,id,sp.name,...result(sp.pop,towns,cells)]);
    }
    totals.push([...clock,valid.length,...result(valid.reduce((n,sp)=>n+sp.pop,0),p.settlements,all,missing)]);
  }
  console.log('PASS '+name+' horizons '+requested.join(', '));
}
{
  const observed=openFixture('mature.s2w.txt').cur, control=openFixture('mature.s2w.txt').cur;
  observed.sliced=control.sliced=false;
  traceTargets(observed);
  observed.runYears(1);
  control.runYears(1);
  if(fp(observed)!==fp(control))throw Error('Catchment observation changed the authoritative state');
  console.log('PASS catchment observation preserves the mature one-year control fingerprint');
}
fs.writeFileSync(path.join(__dirname,'lineages.csv'),csv(lineage));
fs.writeFileSync(path.join(__dirname,'fixtures.csv'),csv(totals));
fs.writeFileSync(path.join(__dirname,'inputs.json'),JSON.stringify({node:process.version,platform:process.platform,arch:process.arch,facts},null,2)+'\n');
console.log('PASS '+(totals.length-1)+' fixture observations, '+(lineage.length-1)+' lineage observations');
