/* Optional repository adapter, based on tests/lib.js at main 5011a3c. Runs in a fresh Node process.
 * Does not write game files. Evolves only a scratch fixture restored in memory. */
import {createRequire} from 'node:module';
import {execFileSync} from 'node:child_process';
import path from 'node:path';
import {inspectPlanet,inspectSeries} from './sci001.mjs';
const require=createRequire(import.meta.url);
try{
  const [rootArg,revision,fixture,stepsArg='48',intervalArg='12']=process.argv.slice(2);
  if(!rootArg||!/^[0-9a-f]{40}$/.test(revision||'')||!/^[\w.-]+\.s2w\.txt$/.test(fixture||''))throw Error('usage: node collect-fixture.mjs REPO FULL_SHA FIXTURE [steps<=480] [interval]');
  const root=path.resolve(rootArg),steps=Number(stepsArg),interval=Number(intervalArg);
  if(!Number.isSafeInteger(steps)||steps<0||steps>480||!Number.isSafeInteger(interval)||interval<1)throw Error('invalid bounded run length');
  const git=(...args)=>execFileSync('git',['-C',root,...args],{encoding:'utf8'}).trim();
  if(git('rev-parse','HEAD')!==revision||git('status','--porcelain','--untracked-files=no'))throw Error('revision mismatch or tracked checkout dirty');
  process.env.GAME=root;
  const T=require(path.join(root,'tests','lib.js'));
  if(!T.fixtures().includes(fixture))throw Error('fixture not listed by pinned helper');
  const {cur:p}=T.openFixture(fixture);if(!p)throw Error('no current planet');
  const start=T.fp(p),worldId=fixture+':'+start,samples=[];
  const capture=step=>{const before=T.fp(p);const inspection=inspectPlanet(p);const after=T.fp(p);if(before!==after)throw Error('inspection mutated saved state');samples.push({worldId,revision,step,fingerprint:before,inspection});};
  capture(0);
  for(let i=1;i<=steps;i++){p.step();if(i%interval===0||i===steps)capture(i);}
  const series=steps?inspectSeries(samples):null;
  const report={revision,fixture,worldId,environment:{node:process.version,platform:process.platform,arch:process.arch},observedAt:new Date().toISOString(),requestedSteps:steps,interval,readOnlyScope:'inspection is read-only; scratch simulation advanced explicitly in memory',samples,series};
  console.log(JSON.stringify(report,null,2));
  const state=series?.status??samples[0].inspection.status;process.exitCode=state==='pass'?0:state==='fail'?1:2;
}catch(e){console.error(e.stack||e.message);process.exitCode=1;}
