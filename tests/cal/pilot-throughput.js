'use strict';
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const {createHash, randomUUID} = require('node:crypto'), {gzipSync,gunzipSync} = require('node:zlib');
const {execFileSync} = require('node:child_process'), {performance} = require('node:perf_hooks');
const {S,Saves,Runtime,GAME,openFixture} = require('../lib.js');
const {coverage, lifeState, riskSnapshot, exposures} = require('./pilot-observation.js');
const Ledger = require(path.join(GAME,'ledger.js'));
const manifestPath = path.join(__dirname,'pilot-throughput.json');
const manifestBytes = fs.readFileSync(manifestPath), manifest = JSON.parse(manifestBytes);
const statuses = Object.freeze({COMPLETE:'COMPLETE',EXTINCT:'EXTINCT',CENSORED:'CENSORED',TIMEOUT:'TIMEOUT',ERROR:'ERROR','ENV-MISMATCH':'ENV-MISMATCH'});
const sha = value => createHash('sha256').update(value).digest('hex');
const stateHash = planet => Saves.hash({x:planet.snapshot()});
const rngHash = planet => Saves.hash({x:[planet.p.seed,planet.rs,planet._rs,planet._ws]});
const git = (...args) => execFileSync('git',['-C',GAME,...args],{encoding:'utf8'}).trim();
// openFixture reads from the test loader's fixture directory, even when GAME supplies different model modules.
const fixturePath = arm => arm.fixture ? path.join(path.dirname(require.resolve('../lib.js')), 'fixtures', arm.fixture) : null;
const fixtureHash = file => file ? sha(fs.readFileSync(file)) : null;
const writeJson = (file,data) => fs.writeFileSync(file,JSON.stringify(data,null,2)+'\n',{flag:'wx'});
const size = files => files.reduce((n,f)=>n+fs.statSync(f).size,0);
function observeLedger(emit,planet,ledger=Ledger) {
  const add=ledger.add;
  ledger.add=function(p,kind,entry) {
    const id=add.call(this,p,kind,entry);
    if(p===planet&&id){
      const recorded=ledger.get(p,id);
      if(!recorded)throw Error('New ledger ID unavailable immediately after append: '+id);
      emit(recorded);
    }
    return id;
  };
  return ()=>{ledger.add=add;};
}
function create(arm){
  const p=arm.origin==='natural'?new S.Planet({...S.DEFAULTS,seed:arm.seed}):openFixture(arm.fixture).cur;
  if(arm.fixture)p.rs=S.seedState(arm.seed);
  p.sliced=false;
  return p;
}
function run({family,output,cycles=100,resume,stopAfter=cycles,timeout=Infinity,requireQualified=false,instrument=true,checkpoints=true,stopOnExtinction=false}){
  const arm=manifest.arms[family];
  if(!arm||!output||![cycles,stopAfter].every(n=>Number.isSafeInteger(n)&&n>0)||stopAfter>cycles||!(timeout>0))throw Error('Invalid arm, horizon or limit');
  fs.mkdirSync(output);
  const summary=path.join(output,'summary.json'), events=path.join(output,'events.jsonl'), metrics=path.join(output,'throughput.jsonl');
  const observed=path.join(output,'observations.jsonl'), attemptId=randomUUID();
  fs.writeFileSync(events,'',{flag:'wx'});fs.writeFileSync(metrics,'',{flag:'wx'});
  fs.writeFileSync(observed,'',{flag:'wx'});
  const files=[events,metrics,observed], gate=Runtime.check();
  let stopObserving=()=>{}, status=statuses.ERROR, reason, p, cycle=0, lastCheckpoint=null;
  const publishedCheckpoints=[];
  let metadata, committedCycle=0, resumedFrom=null, seedProvenance=null, occupation=false, lastLife=null;
  try{
    const protectedDiff=git('diff','--name-only',manifest.modelPin,'--','.',' :(exclude)tests/cal/**'.trim(),':(exclude)AI-COLLABORATION/evidence/cal-pilot-infra/**');
    if(protectedDiff)throw Error('Protected paths differ from model pin: '+protectedDiff);
    const fixture=fixturePath(arm);
    const identity={family,arm,modelPin:manifest.modelPin,manifestSha256:sha(manifestBytes),
      runnerSha256:sha(Buffer.concat([fs.readFileSync(__filename),fs.readFileSync(require.resolve('./pilot-observation.js'))])),
      fixtureSha256:fixtureHash(fixture),plannedCycles:cycles,instrument,stopOnExtinction};
    const environment={...gate.environment,osRelease:os.release(),checkout:git('rev-parse','HEAD'),
      lineEndings:git('ls-files','--eol','--','sim.js','tests/lib.js')};
    metadata={...identity,environment,fixture,qualification:gate.ok?'QUALIFIED':'ENV-MISMATCH',checkpoints,coverage:instrument?coverage:null};
    if(requireQualified&&!gate.ok){status=statuses['ENV-MISMATCH'];reason=gate.reasons.join('; ');return;}
    if(resume){
      const bytes=fs.readFileSync(resume), saved=JSON.parse(gunzipSync(bytes).toString('utf8'));
      if(JSON.stringify(saved.identity)!==JSON.stringify(identity)||saved.runtime.node!==environment.node||
         saved.runtime.v8!==environment.v8||saved.runtime.platform!==environment.platform||saved.runtime.arch!==environment.arch||
         saved.runtime.nodeBinarySha256!==environment.nodeBinarySha256||saved.cycle>=stopAfter)throw Error('Checkpoint identity or horizon mismatch');
      p=S.Planet.restore(Saves.fromTree(saved.state,[]));p.sliced=false;
      cycle=committedCycle=saved.cycle;
      resumedFrom={attemptId:saved.attemptId,cycle,sha256:sha(bytes),digest:saved.hash,rng:saved.rng};
      seedProvenance=saved.seedProvenance;
      occupation=saved.observedOccupied;
      if(stateHash(p)!==saved.hash||rngHash(p)!==saved.rng)throw Error('Checkpoint changed authoritative or RNG state on restore');
      lastCheckpoint=resume;
    }else {
      p=create(arm);
      seedProvenance=arm.fixture
        ? {samplingUnit:'conditional-continuation',replacement:'p.rs',continuationSeed:arm.seed,worldSeed:p.p.seed,
          held:'Saved terrain, ecology, history, other saved streams and streams derived from p.seed'}
        : {samplingUnit:'natural-origin',replacement:null,worldSeed:p.p.seed,
          held:'Shared generation settings and normal succession rules'};
    }
    lastLife=lifeState(p,occupation);
    occupation=lastLife.observedOccupied;
    const start=p.step_, startYear=p.year, startGeo=p.geoYears||0, initialCycle=cycle;
    const initial={cycle,risk:instrument?riskSnapshot(p):null,step:start,year:startYear,geoYear:startGeo,digest:stateHash(p),rng:rngHash(p),pace:p.p.geo,pending:p._jd||null};
    writeJson(path.join(output,'start.json'),{...metadata,attemptId,initial,resumedFrom,seedProvenance});
    files.push(path.join(output,'start.json'));
    const startWall=performance.now(), startCpu=process.cpuUsage();
    if(instrument)stopObserving=observeLedger(event=>fs.appendFileSync(events,JSON.stringify({family,seed:arm.seed,cycle:cycle+1,step:p.step_,event})+'\n'),p);
    const checkpoint=()=>{
      const name=path.join(output,'cycle-'+cycle+'.json.gz');
      const state=p.snapshot(), hash=Saves.hash({x:state});
      const rng=rngHash(p);
      const packed=gzipSync(JSON.stringify({identity,runtime:environment,attemptId,cycle,hash,rng,seedProvenance,observedOccupied:occupation,state:Saves.toTree(state)}));
      fs.writeFileSync(name,packed,{flag:'wx'});
      files.push(name);lastCheckpoint=name;
      publishedCheckpoints.push({file:path.basename(name),cycle,sha256:sha(packed),digest:hash,rng});
    };
    const report=()=>{
      const wallMs=performance.now()-startWall, cpu=process.cpuUsage(startCpu), bytes=size(files);
      const completed=cycle-initialCycle;
      const row={family,seed:arm.seed,requestedCycles:cycle,cyclesThisAttempt:completed,successfulSteps:p.step_-start,
        calendarElapsed:p.year-startYear,geoElapsed:(p.geoYears||0)-startGeo,step:p.step_,year:p.year,geoYear:p.geoYears||0,
        pace:p.p.geo,pending:p._jd||null,wallMs,cpuMs:(cpu.user+cpu.system)/1000,
        peakRssKiB:process.resourceUsage().maxRSS,bytesWritten:bytes,bytesPerCycle:completed?bytes/completed:null,
        cyclesPerSecond:completed?completed*1000/wallMs:null};
      fs.appendFileSync(metrics,JSON.stringify(row)+'\n');
      console.log(JSON.stringify(row));
    };
    while(cycle<stopAfter){
      let steps=0;
      const updates=[];
      while(steps<manifest.stepsPerCycle){
        if(performance.now()-startWall>=timeout)break;
        const beforeYear=p.year;
        const risk=instrument && (p.step_+1)%manifest.stepsPerCycle===0 ? riskSnapshot(p) : null;
        if(p.step()!==false)steps++;
        if(instrument && p.year!==beforeYear){
          if(!risk)throw Error('Unexpected calendar year advance outside the exposure boundary');
          const years=p.year-beforeYear;
          updates.push({step:p.step_,fromYear:beforeYear,toYear:p.year,risk,exposure:exposures(risk,years)});
        }
      }
      if(steps<manifest.stepsPerCycle){status=statuses.TIMEOUT;reason='Wall limit reached before cycle '+(cycle+1);break;}
      cycle++;
      lastLife=lifeState(p,occupation);
      occupation=lastLife.observedOccupied;
      if(instrument)fs.appendFileSync(observed,JSON.stringify({cycle,updates,life:lastLife,endpoint:riskSnapshot(p)})+'\n');
      committedCycle=cycle;
      if(stopOnExtinction&&lastLife.terminal){
        status=statuses.EXTINCT;
        reason='Previously occupied; life disabled, no macro lineages or plankton, and no active succession';
      }
      const terminal=cycle===stopAfter||status===statuses.EXTINCT;
      if(terminal||manifest.samples.includes(cycle)){
        if(checkpoints)checkpoint();
        report();
      }
      if(status===statuses.EXTINCT)break;
    }
    if(status===statuses.ERROR)status=cycle===cycles?statuses.COMPLETE:statuses.CENSORED;
  }catch(e){status=statuses.ERROR;reason=String(e);}
  finally{
    stopObserving();
    const record={status,reason:reason||null,...metadata,attemptId,cycle,committedCycle,lastCheckpoint,resumedFrom,publishedCheckpoints,seedProvenance,life:lastLife,final:p?{step:p.step_,year:p.year,geoYear:p.geoYears||0,digest:stateHash(p),rng:rngHash(p)}:null};
    writeJson(summary,record);
    console.log(JSON.stringify(record));
    process.exitCode=status===statuses.ERROR?1:status===statuses.TIMEOUT||status===statuses['ENV-MISMATCH']?2:0;
  }
}
if(require.main===module){
  const [family,output,...args]=process.argv.slice(2);
  const opt=name=>{const i=args.indexOf(name);return i<0?undefined:args[i+1];};
  const number=name=>{const value=opt(name);return value===undefined?undefined:Number(value);};
  run({family,output,cycles:number('--cycles'),stopAfter:number('--stop-after'),timeout:number('--timeout-ms'),resume:opt('--resume'),
    requireQualified:args.includes('--require-qualified'),instrument:!args.includes('--no-instrument'),checkpoints:!args.includes('--no-checkpoints'),stopOnExtinction:args.includes('--stop-on-extinction')});
}
module.exports={observeLedger,statuses};
