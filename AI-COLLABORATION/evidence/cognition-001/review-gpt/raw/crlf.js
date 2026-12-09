// AD-D014: run the suite with CRLF working-tree bytes in a scratch copy (repository untouched)
const fs=require('fs'),path=require('path'),os=require('os'),cp=require('child_process');
const SRC='C:/Users/Brendan/AppData/Local/Temp/cog-r1a';
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'cogcrlf-'));
for(const f of ['sim.js','closeup.js','persons.js']){
  const t=fs.readFileSync(path.join(SRC,f),'utf8').replace(/\r\n/g,'\n').replace(/\n/g,'\r\n');
  fs.writeFileSync(path.join(tmp,f),t);
}
fs.cpSync(path.join(SRC,'research'),path.join(tmp,'research'),{recursive:true});
// re-convert every JS under research too? No: only the product files decide lineEnding.
const r=cp.spawnSync(process.execPath,[path.join(tmp,'research','cognition-001','lib','tests-r1a.js')],{encoding:'utf8'});
console.log((r.stdout||'').split('\n').slice(-25).join('\n'));
console.log('exit',r.status);
console.log((r.stderr||'').split('\n').slice(0,6).join('\n'));
