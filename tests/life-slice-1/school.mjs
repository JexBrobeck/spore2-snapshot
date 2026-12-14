// More demanding mixed-scene fixture. No viewport-dependent births. Every
// proposed study member keeps its ID, even if it later dies of exposure.
import {skinStream} from '../../life/stream.mjs';
import {coat} from '../../life/coat.mjs';
import {grownBody} from '../../life/programs.mjs';
import {startTrial,advance,develop} from './descent.mjs';

export function school(profile,phone){
  if(!['shared','offspring'].includes(profile))throw RangeError('unknown crowd profile');
  function residents(G,count){
    if(count>40)throw RangeError('unbudgeted crowd');
    if(profile==='shared'){
      const bodies=[0,1,2].map(v=>grownBody(G,32,v));
      return Array.from({length:count},(_,id)=>({id,body:bodies[id%3]}));
    }
    const rows=[];
    let families=[0,1,2].map(v=>startTrial(G,v));
    while(rows.length<count){
      families=families.map(t=>advance(G,t));
      for(let i=0;i<8;i++)for(const family of families){
        if(rows.length===count)return rows;
        const child=family.records[family.members[i]];
        const id=rows.length;
        rows.push({id,body:develop(G,child.program,32,5,id)});
      }
    }
    return rows;
  }
  return {stream:skinStream({capacity:(phone?4:12)*1024**2}),material:coat(),residents};
}
