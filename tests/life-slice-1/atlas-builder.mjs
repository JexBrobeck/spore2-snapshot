import {pack,buffers} from '../../life/pack.mjs';
import {shadowMap} from '../../life/shadow.mjs';
import {advance,snapshot,startTrial,limit} from './descent.mjs';

function entry(row){
  const {id,parent,edit,slot,result,generation=0}=row;
  return {id,parent,edit,slot,result,generation};
}

// A bounded timeline. Only the chosen family's numerical records leave it.
// Rewinding changes the view, never the parent pool, seed or subsequent draws.
export function atlasBuilder(G){
  let key=null,history=[];
  function family({variant,seed,gap,generation,slot,parent}){
    if(!Number.isSafeInteger(generation)||generation<1||generation>limit)throw RangeError('generation');
    const id=[variant,seed,gap].join('/');
    if(key!==id){
      history=[startTrial(G,variant,gap,seed)];key=id;
    }
    while(history.length<=generation&&!history.at(-1).halt)history.push(advance(G,history.at(-1)));
    const t=history[Math.min(history.length-1,generation)],a=t.records;
    const child=a[t.members[slot]];
    if(!child)throw RangeError(t.halt==='technical limit'?'technical limit':'unknown offspring');
    const origin=a[child.parent];
    const chain=[];
    for(let q=child;q;q=a[q.parent])chain.push(entry(q));
    return {program:(parent?origin:child).program,compare:(parent?child:origin).program,
      trial:{generation:t.generation,gap:t.gap,seed:t.seed,members:t.members.map(i=>entry(a[i])),
        child:entry(child),source:entry(origin),survived:t.parents.length,chain,
        attempts:t.attempts,nearCap:t.nearCap,rejected:t.rejected.length,halt:t.halt,
        timeline:history.slice(1,1+t.generation).map(x=>x.parents.length)}};
  }
  return function build(input){
    const start=performance.now();
    const line=input.generation?family(input):null;
    const state=snapshot(G,line?{program:line.program,compare:line.compare,age:32}:input);
    const developed=performance.now();
    const mesh=pack(state.body);
    const packed=performance.now();
    const shadow=mesh.tier==='branches'?null:shadowMap(mesh,input.small?128:256);
    const done=performance.now();
    return {input,...state,trial:line?.trial??null,mesh,shadow,
      timing:{develop:developed-start,geometry:packed-developed,shadow:done-packed,total:done-start}};
  };
}

export function transferable(result){
  const out=buffers(result.mesh);
  if(result.shadow)out.push(result.shadow.data.buffer);
  return out;
}
