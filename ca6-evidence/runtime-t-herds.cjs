'use strict';
const fs=require('node:fs');
const path=require('node:path');
const {execFileSync,spawnSync}=require('node:child_process');
const root=path.resolve(process.argv[2]);
const git=(...a)=>execFileSync('git',['-C',root,...a],{encoding:'utf8'}).trim();
const pin=git('rev-parse','HEAD');
if(pin!=='61b09cdb61d834e1af5ff11ba3599bfeef07932b'||git('status','--porcelain'))throw Error('Expected clean 61b09cd');
const env={...process.env};
for(const k of ['GAME','TIER','ONLY','SEEDS','NODE_OPTIONS','NODE_PATH'])delete env[k];
const only=process.argv[3]||'t_herds';
const conf=(...a)=>{try{return git(...a);}catch{return '(unset)';}};
console.log(JSON.stringify({
 pin,node:process.version,platform:process.platform,arch:process.arch,
 config:conf('config','--show-origin','--get','core.autocrlf'),
 eol:git('ls-files','--eol','--','sim.js','saves.js','tests/run.js','tests/t_herds.js','tests/fixtures/mature.s2w.txt').split('\n'),
 command:'node tests/run.js --only '+only,
 fixtureSha256:require('node:crypto').createHash('sha256').update(fs.readFileSync(path.join(root,'tests/fixtures/mature.s2w.txt'))).digest('hex')
},null,2));
const result=spawnSync(process.execPath,['tests/run.js','--only',only],{cwd:root,env,stdio:'inherit',windowsHide:true});
if(result.error)throw result.error;
console.log('Test exit',result.status,'cleanAfter',git('status','--porcelain')==='');
process.exitCode=result.status;
