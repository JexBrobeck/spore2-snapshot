// T10 (ABACUS-R81): node side of the page-versus-emulation bisection. Steps the fixture on the page's step path exactly as part1page.js r2
// (sliced half steps, then the saved Roamer's step(6) per whole step) and prints a state digest at each step count asked for, so the
// page probe tests/v_a5_digest.js can be compared line by line. The first count where the two digests differ brackets the divergence.
// Usage: node digest.js <repo at 21abb50> <fixture> <count,count,...>   (counts are whole steps from load, ascending)
const path=require('path');const repo=path.resolve(process.argv[2]);process.chdir(repo);
const T=require(path.resolve('tests/lib.js'));
const o=T.openFixture(process.argv[3]+'.s2w.txt'),p=o.cur,b=o.g.system.bodies[o.g.cur],snap=b.planet;
const R=b.roamer;for(const x of [R,R.patch]) if(x&&x.P===snap) x.P=p;
const counts=process.argv[4].split(',').map(Number);
function digest(P,R,s){const q=P.animals.find(a=>a.id===51);
  return {s,step_:P.step_,year:+P.year.toFixed(4),rs:Array.from(P.rs),n:P.animals.length,towns:(P.settlements||[]).length,
    p51:q?{learning:q.learning?{id:q.learning.id,prog:+q.learning.prog.toFixed(6)}:null,skills:Object.keys(q.skills).sort()}:null,
    roamer:R?{visits:R.visits,k:R.patch?R.patch.k:null,t:R.patch?+R.patch.t.toFixed(4):null}:null};}
let steps=0;const out=[];
for(const c of counts){ while(steps<c){ p.sliced=true; p.splitSteps=true; if(p.step()===false) p.step(); R.step(6); steps++; } out.push(digest(p,R,steps)); }
for(const d of out) console.log(JSON.stringify(d));
