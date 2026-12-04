'use strict';
const fs=require('node:fs');
const path=require('node:path');
const {execFileSync}=require('node:child_process');
const Module=require('node:module');
const checkout=path.resolve(process.argv[2]);
const pin=execFileSync('git',['-C',checkout,'rev-parse','HEAD'],{encoding:'utf8'}).trim();
const local=path.join(checkout,'tests/cal/fate_hash_cause.js');
if(fs.existsSync(local)){require(local);}
else{
  if(pin!=='b11e7f9aab349564991d7b01232bc36bfcd81bee')throw Error('The committed diagnostic is missing on '+pin);
  const src=execFileSync('git',['-C',checkout,'show','b63eb2e:tests/cal/fate_hash_cause.js'],{encoding:'utf8'});
  const mod=new Module(local,module);
  mod.filename=local;
  mod.paths=Module._nodeModulePaths(path.dirname(local));
  mod._compile(src,local);
}
