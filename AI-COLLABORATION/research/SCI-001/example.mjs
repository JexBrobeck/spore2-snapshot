// Only synthetic data. Not a run of Spore2's simulation.
import fs from 'node:fs';
import {inspectPlanet,evaluatePairs,planFingerprint} from './sci001.mjs';
const W=2,H=4,N=W*H,field=x=>Array(N).fill(x),revision='0'.repeat(40);
const p={W,H,N,year:0,Tmean:[-30,-30,22,22,22,22,-30,-30],Tmin:field(-40),Tmax:field(30),elev:[10,10,-10,-10,-10,-10,10,10],ice:[1,1,0,0,0,0,1,1],rain:field(.5),species:[],fungi:[],animals:[],settlements:[],seaLevelM:0};
const plan={id:'SYNTHETIC-ONLY',revision,metric:'meanTemperatureC',direction:'decrease',minEffect:2,seeds:[1,2,3,4,5],minSupporting:4,steps:48,fixture:'synthetic',environment:'synthetic',intervention:'synthetic-cooling'};
const observations=plan.seeds.flatMap((seed,i)=>['control','intervention'].map(arm=>({seed,arm,planHash:planFingerprint(plan),revision,steps:48,fixture:plan.fixture,environment:plan.environment,startFingerprint:'synthetic-start-'+seed,endFingerprint:'synthetic-end-'+seed+'-'+arm,health:'pass',intervention:arm==='control'?'none':plan.intervention,metrics:{meanTemperatureC:14+(arm==='control'?0:[-3,-2,-4,-5,1][i])}})));
const report={scope:'SYNTHETIC ONLY — no game observations',node:process.version,planet:inspectPlanet(p),paired:evaluatePairs(plan,observations)};
for(const [name,value] of Object.entries({'synthetic-planet.json':p,'synthetic-plan.json':plan,'synthetic-observations.json':observations,'synthetic-report.json':report}))fs.writeFileSync(new URL(name,import.meta.url),JSON.stringify(value,null,2)+'\n');
console.log(JSON.stringify({scope:report.scope,planet:report.planet.status,iceFraction:report.planet.metrics.iceFraction,paired:report.paired.hypothesis,supporting:report.paired.supporting,medianDelta:report.paired.medianDelta},null,2));
