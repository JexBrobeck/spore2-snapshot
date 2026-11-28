// model test (build 46): ice sheets on land lower the sea, melting raises it; new sliders work; defaults change nothing
global.window=global; global.self=global; const fs=require('fs'),vm=require('vm');
for(const f of ['sim.js','culture.js','language.js','memory.js','wealth.js','works.js','persons.js','disease.js','campaign.js','design.js','tools.js','wonders.js','insight.js','omens.js','boats.js','buildings.js','society.js']) vm.runInThisContext(fs.readFileSync((process.env.GAME||__dirname+'/..')+'/'+f,'utf8'),{filename:f});
const {Planet}=global.PlanetSim; let pass=0,fail=0; const check=(n,ok,x)=>{ok?pass++:fail++;console.log((ok?'PASS ':'FAIL ')+n+(x!==undefined?' — '+x:''));};
const land=p=>{let n=0;for(let k=0;k<p.N;k++)if(p.elev[k]>0)n++;return n;};
const finite=p=>[p.T,p.rain,p.elev].every(a=>a.every(Number.isFinite))&&Number.isFinite(p.stats.meanT);
let p=new Planet({seed:7}); p.runYears(3);
check('Baseline set, sea level near 0',p.iceShare0!==undefined&&Math.abs(p.seaLevelM)<15,`${p.seaLevelM} m, ice sheets on ${(p.iceShare*100).toFixed(2)}% of the planet`);
const o0=p.p.ocean,l0=land(p),T0=p.stats.meanT;
p.set('surfaceAlbedo',1.35); p.runYears(40);
const o1=p.p.ocean,l1=land(p),T1=p.stats.meanT;
check('Brighter ground: colder',T1<T0-1.5,`${T0.toFixed(1)} → ${T1.toFixed(1)} °C`);
check('Ice sheets grow and the sea falls',p.iceShare>(p.iceShare0||0)&&o1<o0&&l1>l0&&p.seaLevelM<0,`ice ${(p.iceShare0*100).toFixed(1)}% → ${(p.iceShare*100).toFixed(1)}%, ocean ${(o0*100).toFixed(1)}% → ${(o1*100).toFixed(1)}%, sea ${p.seaLevelM} m, land tiles ${l0} → ${l1}`);
check('A note says so',(p.events||[]).some(e=>/sea fell/.test(e.text)),(p.events||[]).filter(e=>/sea/.test(e.text)).map(e=>e.text)[0]);
check('Sea level stays within snowball range',p.seaLevelM>=-500,p.seaLevelM+' m');
const snap=p.snapshot(), q=Planet.restore(structuredClone(snap)); check('Save keeps the sea level',q.iceShare0===p.iceShare0&&q.seaLevelM===p.seaLevelM);
p.set('surfaceAlbedo',1); p.runYears(150);
check('Back to natural: warmer, ice melts, sea rises',p.stats.meanT>T1+1&&p.p.ocean>o1,`${p.stats.meanT.toFixed(1)} °C, ocean ${(p.p.ocean*100).toFixed(1)}%, sea ${p.seaLevelM} m`);
check('Returns close to where it began',Math.abs(p.p.ocean-o0)<0.015,`${(o0*100).toFixed(1)}% vs ${(p.p.ocean*100).toFixed(1)}%`);
check('All values finite',finite(p));
let sb=new Planet({seed:7}); sb.runYears(2); sb.set('surfaceAlbedo',1.4); sb.set('solar',1150); sb.runYears(30); const Ts=sb.stats.meanT, Ls=sb.seaLevelM; sb.set('surfaceAlbedo',1); sb.set('solar',1361); sb.set('co2',20000); sb.runYears(60);
check('A snowball (dim sun, bright ground) freezes and drops the sea, and lots of CO2 thaws it again',Ts<-10&&Ls<-300&&sb.stats.meanT>Ts+15&&sb.seaLevelM>Ls+150,`${Ts.toFixed(0)} °C at ${Ls} m, then ${sb.stats.meanT.toFixed(0)} °C at ${sb.seaLevelM} m`);
// rain sliders
let r=new Planet({seed:7}); r.runYears(3); const rain0=r.stats.rainGlobal!==undefined?'rainGlobal':Object.keys(r.stats).find(k=>/rain/i.test(k)); const R0=r.stats[rain0];
const dry=(pl)=>{let n=0,t=0;for(let k=0;k<pl.N;k++)if(pl.elev[k]>0){t++;if(pl.rain[k]<250)n++;}return n/t;};const d0=dry(r);
r.set('rainArea',2.5); r.runYears(4); const d1=dry(r); check('Wider rain area: less desert',d1<d0-0.03,`desert ${(d0*100).toFixed(0)}% → ${(d1*100).toFixed(0)}% of land`);
r.set('rainArea',0.4); r.runYears(4); const d2=dry(r); check('Narrow rain area: more desert',d2>d0+0.03,`${(d2*100).toFixed(0)}%`);
r.set('rainArea',1); r.set('rainRate',2.5); r.runYears(4); check('Faster rain-out stays finite and changes the rain',finite(r)&&Math.abs(r.stats[rain0]-R0)/R0>0.02,`${rain0} ${R0.toFixed(0)} → ${r.stats[rain0].toFixed(0)}`);
// tidal lock
let t=new Planet({seed:7}); t.runYears(2); t.set('locked',1); t.runYears(15);
const W=t.W,H=t.H,j=(H/2)|0; const day=t.Tmean[j*W+((W/2)|0)], night=t.Tmean[j*W+1];
check('Tidally locked: hot day side, frozen night side',day>night+30&&finite(t),`noon ${day.toFixed(0)} °C, midnight ${night.toFixed(0)} °C`);
// defaults leave the climate exactly as before
const OLD=process.env.OLD; if(OLD){const ctx={window:{},self:{},console,structuredClone,performance};ctx.window=ctx;ctx.self=ctx;ctx.globalThis=ctx;vm.createContext(ctx);vm.runInContext(fs.readFileSync(OLD,'utf8'),ctx);for(const f of ['culture.js','language.js','memory.js','wealth.js','works.js','persons.js','disease.js','campaign.js','design.js','tools.js','wonders.js','insight.js','omens.js','boats.js','buildings.js','society.js'])vm.runInContext(fs.readFileSync(__dirname+'/../'+f,'utf8'),ctx);const a=new ctx.PlanetSim.Planet({seed:11}),b=new Planet({seed:11});a.runYears(2);b.runYears(2);let md=0;for(let k=0;k<a.N;k++)md=Math.max(md,Math.abs(a.T[k]-b.T[k]));check('Default sliders: climate identical to version 83 (first 2 years)',md<1e-9,'max diff '+md);}
console.log(pass+' passed, '+fail+' failed');
