// The planted control on the page path with the saved roamer: people 16 set to learn healers at the given progress before the first step;
// prints the step healers lands at, or what the plant was set aside for. Usage: node plantcheck.js <repo at 21abb50> <fixture> <prog>
const path=require('path');process.chdir(process.argv[2]);const T=require(path.resolve('tests/lib.js'));
const fx=process.argv[3],prog=+process.argv[4];const o=T.openFixture(fx+'.s2w.txt'),p=o.cur,b=o.g.system.bodies[o.g.cur],snap=b.planet,R=b.roamer;for(const x of [R,R.patch]) if(x&&x.P===snap)x.P=p;
const s=p.animals.find(a=>a.id===16);s.learning={id:'healers',prog};let i=0;
for(i=1;i<=400;i++){p.sliced=true;p.splitSteps=true;if(p.step()===false)p.step();R.step(6);if(s.skills.healers||!s.learning||s.learning.id!=='healers')break;}
console.log(fx,prog,i,s.skills.healers?'HAS '+s.skills.healers.year:'lost to '+JSON.stringify(s.learning));
