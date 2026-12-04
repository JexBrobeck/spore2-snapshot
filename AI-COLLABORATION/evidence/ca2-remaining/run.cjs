'use strict';
const fs=require('fs'),path=require('path'),assert=require('assert/strict'),{spawn,execFileSync}=require('child_process');
const root=path.resolve(__dirname,'../../..');
const output=path.resolve(process.argv[2]||__dirname);
const git=(...a)=>execFileSync('git',['-C',root,...a],{encoding:'utf8'}).trim();
const pin=git('rev-parse','HEAD');
assert.equal(pin,'c901ab89116c6135627f7c175d3f9ad5c46d5ec5');
assert.equal(git('status','--porcelain','--untracked-files=no'),'');
fs.mkdirSync(output,{recursive:true});
const original=fs.readFileSync(path.join(__dirname,'full-tier.txt'),'utf8').trim().split(/\r?\n/);
const prior=new Set(['t_loadorder','t_runner_gate','t_rendered_frame','t_saves_model','t_determinism','t_health','t_climate','t_icesea','ref_planets','t_slices','t_herds','t_knowhow','t_towns']);
const plan=original.filter(n=>!prior.has(n));
assert.equal(plan.length,27);
fs.writeFileSync(path.join(output,'environment.json'),JSON.stringify({pin,node:process.version,v8:process.versions.v8,platform:process.platform,arch:process.arch,tier:'full',plan},null,2)+'\n',{flag:'wx'});
const env={...process.env,TIER:'full',GAME:root,KO_RAW:path.join(output,'knockouts-raw.json'),KO_REPORT:path.join(output,'knockouts-report.json')};
for(const k of ['ONLY','SEEDS','REF_CHILD','KO_FROM','KO_CHILD','NODE_OPTIONS'])delete env[k];
const journal=path.join(output,'suite-results.jsonl');
const plans=plan.filter(n=>n!=='knockouts');
plans.sort((a,b)=>(a==='t_env'?-2:a==='t_peoples'?-1:0)-(b==='t_env'?-2:b==='t_peoples'?-1:0));
async function run(name){
  const log=path.join(output,name+'.log'), fd=fs.openSync(log,'wx'), t=Date.now();
  const script=path.join(root,'tests',name+'.js');
  const child=spawn(process.execPath,[script],{cwd:root,env,stdio:['ignore',fd,fd],windowsHide:true});
  fs.closeSync(fd);
  const end=await new Promise(resolve=>{
    child.once('error',error=>resolve({exit:null,error:error.message}));
    child.once('close',(exit,signal)=>resolve({exit,signal}));
  });
  const body=fs.readFileSync(log,'utf8'), counts=[...body.matchAll(/(\d+) passed, (\d+) failed/g)].at(-1);
  const passed=counts?+counts[1]:null, failed=counts?+counts[2]:null;
  const status=end.exit===1&&failed>0?'FAIL':end.exit===0&&passed>0&&failed===0?'PASS':'INCOMPLETE';
  const row={suite:name,status,passed,failed,elapsedMs:Date.now()-t,...end};
  fs.appendFileSync(journal,JSON.stringify(row)+'\n');
  console.log(JSON.stringify(row));
}
async function worker(){
  while(plans.length)await run(plans.shift());
}
(async()=>{
  await Promise.all([run('knockouts'),worker(),worker()]);
  const rows=fs.readFileSync(journal,'utf8').trim().split('\n').map(JSON.parse);
  assert.equal(rows.length,27);
  const total=rows.reduce((x,r)=>({passed:x.passed+(r.passed||0),failed:x.failed+(r.failed||0)}),{passed:0,failed:0});
  console.log('TOTAL',JSON.stringify(total));
  process.exitCode=rows.some(r=>r.status==='FAIL')?1:rows.some(r=>r.status==='INCOMPLETE')?2:0;
})().catch(e=>{console.error(e);process.exitCode=2;});
