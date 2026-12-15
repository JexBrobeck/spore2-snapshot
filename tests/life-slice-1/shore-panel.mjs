// Fixed exploratory design in T44-PANEL.md. No search for a preferred seed.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import G from '../../life-growth.js';
import {nursery,season} from '../../life/nursery.mjs';
import {audit,digest} from './shore-ledger.mjs';

const plans={
  reference:{delta:3,current:0,food:295,energy:2140,water:102400},
  cold:{delta:15,current:0,food:295,energy:2140,water:102400},
  scarce:{delta:3,current:0,food:148,energy:1070,water:51200},
  crossflow:{delta:3,current:2,food:295,energy:2140,water:102400},
  copies:{delta:3,current:0,food:295,energy:2140,water:102400,mutation:false}
};
const generations=100;
const cwd=fileURLToPath(new URL('../..',import.meta.url));
const git=(...args)=>execFileSync('git',args,{cwd,encoding:'utf8'}).trim();
const file=process.argv[2];
if(!file||git('status','--porcelain'))throw Error('Use a clean checkout and a new output path');
const sha=git('rev-parse','HEAD');
const out=fs.openSync(file,'wx');
const record=row=>fs.writeSync(out,JSON.stringify(row)+'\n');
const header={sha,plans,generations,worlds:[1,24],region:100,node:process.version};
record(header);
const clock=process.cpuUsage();
for(let world=1;world<=24;world++)for(const [condition,c] of Object.entries(plans)){
  const pop=nursery({G,world,region:100,mutation:c.mutation!==false});
  const tape={delta:c.delta,current:c.current,supply:[c.food,c.energy*G.Q,c.water]};
  const initial=[6144,90000*G.Q,36*G.Q];
  const track=[];
  let transitions=0,different=0,matchedEdits=0,expressed=0,neutral=0;
  try{
    for(let year=1;year<=generations;year++){
      let end=false;
      for(let i=0;i<season;i++)if(!pop.step(tape)){end=true;break;}
      const s=pop.state();
      audit(s,initial.map((v,i)=>v+tape.supply[i]*s.tick));
      if(s.halt||end)break;
      assert.equal(s.tick,year*season);
      const cohort=s.years.at(-1);
      const rows=s.reserved.map(a=>{
        const b=a.saved;
        assert(b.age>=32&&a.ancestor.age>=32);
        const shape=b.zones.map((z,i)=>[z.parent===null?-1:b.zones.findIndex(u=>u.path===z.parent),
          ...z.pos,z.tissue.reduce((x,y)=>x+y,0),i===0?-1:Number(z.path.split('.').at(-2))]);
        const changed=JSON.stringify(shape)!==JSON.stringify(a.ancestor.points);
        transitions++;if(changed)different++;
        if(a.edit?.changed){
          matchedEdits++;
          if(shape.some(z=>z[5]===a.edit.rule))expressed++;
          if(!changed)neutral++;
        }
        return [a.id,a.parent,a.line,b.age,shape.length,b.damage,b.heat,+changed];
      });
      track.push([cohort.young,rows]);
    }
    const s=pop.state();
    record({world,condition,completed:track.length,tick:s.tick,halt:s.halt,census:s.census,
      transitions,different,matchedEdits,expressed,neutral,final:digest(s),track});
  }catch(e){
    record({world,condition,error:e.message,state:pop.state()});throw e;
  }
}
const cpu=process.cpuUsage(clock);
record({cpuUs:cpu.user+cpu.system,peakKiB:process.resourceUsage().maxRSS});
fs.closeSync(out);
console.log('Completed 24 seeds × 5 conditions at',sha);
