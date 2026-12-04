'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { spawn, execFileSync } = require('node:child_process');
const workspace = path.resolve(__dirname, '../../..');
const output = process.argv[2] ? path.resolve(process.argv[2]) : __dirname;
fs.mkdirSync(output,{recursive:true});
const arms = [
  ['base', 'bl-main', '5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5'],
  ['merged', 'fd-ver-01', '9c17548ae26d0cf06ff28f275d94bbfb1a48294a']
];
const git = (cwd, ...args) => execFileSync('git', ['-C', cwd, ...args], {encoding:'utf8'}).trim();
async function run([name, dir, pin]) {
  const cwd = path.join(workspace, dir);
  if (git(cwd,'rev-parse','HEAD') !== pin || git(cwd,'status','--porcelain')) throw Error('Unexpected checkout state: '+name);
  const env = {...process.env, TIER:'full', KO_RAW:path.join(output,name+'-raw.json'), KO_REPORT:path.join(output,name+'-report.json')};
  for (const key of ['GAME','ONLY','SEEDS','KO_FROM','KO_CHILD','NODE_OPTIONS']) delete env[key];
  const log = fs.openSync(path.join(output,name+'.log'),'w');
  const start = Date.now();
  const child = spawn(process.execPath,['tests/knockouts.js'], {cwd,env,stdio:['ignore',log,log],windowsHide:true});
  fs.closeSync(log);
  const meta = {name,pin,node:process.version,executable:process.execPath,platform:process.platform,arch:process.arch,tier:env.TIER,pid:child.pid};
  console.log('START',JSON.stringify(meta));
  const result = await new Promise((resolve,reject) => {child.once('error',reject);child.once('close',(exit,signal)=>resolve({exit,signal}));});
  const info = {...meta,...result,elapsedMs:Date.now()-start};
  fs.writeFileSync(path.join(output,name+'-run.json'), JSON.stringify(info,null,2)+'\n');
  console.log('COMPLETE',JSON.stringify(info));
}
(async()=>{
  const results = await Promise.allSettled(arms.map(run));
  for(const r of results) if(r.status==='rejected'){console.error(r.reason);process.exitCode=1;}
})();
