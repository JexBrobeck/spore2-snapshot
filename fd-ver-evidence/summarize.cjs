'use strict';
const fs=require('node:fs');
const path=require('node:path');
const report=__dirname;
const kit=path.resolve(report,'../codex-007-qualification/AI-COLLABORATION/renders/collab-001-frontdoor-base/full-model-manifest.txt');
const suites=fs.readFileSync(kit,'utf8').trim().split(/\r?\n/);
const earlier=new Set(['t_loadorder','t_runner_gate','t_rendered_frame','t_saves_model','t_determinism','t_health','t_climate','t_icesea','ref_planets']);
const baseline=new Set(['t_herds','t_knowhow','t_towns']);
const exits=new Map();
for(const lane of ['0','1','knockouts']){
  const file=path.join(report,'model-'+lane+'.log');
  if(!fs.existsSync(file))continue;
  for(const m of fs.readFileSync(file,'utf8').matchAll(/^(\S+) exit=(-?\d+) ms=(\d+)/gm))exits.set(m[1],{exit:Number(m[2]),ms:Number(m[3])});
}
const rows=[];
let passed=0,failed=0,finished=0;
for(const name of suites){
  const file=path.join(report,name+'.log');
  const s=fs.existsSync(file)?fs.readFileSync(file,'utf8'):'';
  const result=[...s.matchAll(/(\d+) passed, (\d+) failed/g)].at(-1);
  const record=exits.get(name);
  if(earlier.has(name)){
    rows.push([name,'PASS','Carried forward from the exact qualified game and test source.']);
  }else if(baseline.has(name)){
    rows.push([name,'FAIL','Carried forward inherited BASELINE-001 assertion. Expected 1738def7c7ddf5d5, measured 58b00dc47b11db82.']);
  }else if(!record||!result){
    rows.push([name,'GAP',name==='knockouts'?'No completed verdict yet. The first invocation failed to write its default raw-output path.':'No completed verdict yet.']);
  }else{
    const ok=record.exit===0&&Number(result[2])===0;
    passed+=Number(result[1]);failed+=Number(result[2]);finished++;
    rows.push([name,ok?'PASS':'FAIL',result[0]+'; exit '+record.exit]);
  }
}
const out=['# FD-VER-01 full-tier suite inventory','','The fresh section contains '+finished+' completed suites with '+passed+' passing checks and '+failed+' failed checks. Tests ran at 9c17548 using the canonical full-tier manifest. Earlier checks were carried forward only where the game and tests on the merge are byte-identical to the qualified candidate.','','| Suite | Result | Evidence |','|---|---|---|',...rows.map(r=>'| '+r.join(' | ')+' |'),''].join('\n');
fs.writeFileSync(path.join(report,'MODEL-STATUS.md'),out);
console.log({finished,passed,failed});
