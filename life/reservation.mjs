// LIFE-F6. One homogeneous cohort and one scheduled slot, for the first lineage.
// No reference to a viewport, wall clock, live planet RNG, or persistence layer.
export function cohort({world,region,lineage,count,stock,energy,water,program,G}){
  for(const n of [world,region,lineage,count,stock,energy,water]){
    if(!Number.isSafeInteger(n))throw Error('integer required');
  }
  if(count<1||region<0||lineage<0||stock<1||energy<0||water<0)throw Error('invalid cohort');
  const genome=G.compile(structuredClone(program));
  let epoch=0,active=null,returning=null,pinned=false;
  const pool={count,mass:count*stock,energy:count*energy,water:count*water};
  if(!Object.values(pool).every(Number.isSafeInteger))throw Error('unsafe balance');
  const key=()=>JSON.stringify([world,region,epoch,0,lineage]);
  function share(b){
    return {count:Number(!b.dead),mass:b.stock+b.debris+G.contents(b).reduce((u,v)=>u+v,0),
      energy:b.energy+b.construction+b.upkeep+b.heat,water:b.water+b.vapour};
  }
  function totals(){
    const result={...pool};
    if(active){
      const s=share(active.body);
      for(const f in result)result[f]+=s[f];
    }
    return result;
  }
  function project(){
    if(returning)return {...structuredClone(returning),reservation:key()};
    if(!pool.count)return null;
    const reservation=key();
    // The tuple is the persistent resident key. A numeric id is local to slot zero.
    return {reservation,identity:reservation,body:G.create(genome,0,stock,energy,water)};
  }
  function preview(){
    return structuredClone(active||project());
  }
  function activate(expected){
    if(expected!==key())throw Error('expired reservation');
    if(active)return preview();
    if(!pool.count)return null;
    const debit=returning?share(returning.body):{count:1,mass:stock,energy,water};
    for(const f in pool)if(pool[f]<debit[f])throw Error('insufficient '+f);
    // Commit only a complete debit. Roll back if the genome cannot be paid.
    const previous={...pool};
    for(const f in pool)pool[f]-=debit[f];
    try{
      if(returning)active={...returning,reservation:key()};
      else active={reservation:key(),identity:key(),body:G.create(genome,0,stock,energy,water)};
    }catch(e){Object.assign(pool,previous);throw e;}
    returning=null;
    return preview();
  }
  function step(delta){
    if(!active)throw Error('inactive slot');
    G.step(active.body,genome,delta);
  }
  function demote(){
    if(!active)return false;
    if(pinned)throw Error('unresolved contact');
    const s=share(active.body);
    for(const f in pool)pool[f]+=s[f];
    returning=active.body.dead?null:active;
    active=null;
    epoch++;
    return true;
  }
  function invalidate(){
    if(active)throw Error('slot occupied');
    epoch++;
  }
  function pin(value){
    if(!active)throw Error('inactive slot');
    pinned=Boolean(value);
  }
  function state(){
    return structuredClone({epoch,pool,active,returning,pinned});
  }
  return Object.freeze({key,preview,activate,step,demote,invalidate,pin,totals,state});
}
