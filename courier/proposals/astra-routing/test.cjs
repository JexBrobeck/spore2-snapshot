'use strict';
const fs=require('node:fs'), cp=require('node:child_process'), path=require('node:path'), net=require('node:net'), assert=require('node:assert/strict');
const temp=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'relay-routing-'));
const repo=path.join(temp,'source'),remote=path.join(temp,'remote.git');
fs.mkdirSync(repo);
for(const file of ['relay.js','strata-lint.js']) fs.copyFileSync(path.join('queue',file),path.join(repo,file));
function run(cmd,args,input,ok=true){
 const r=cp.spawnSync(cmd,args,{input,cwd:repo,encoding:'utf8'});
 assert.equal(r.status===0,ok,cmd+' '+args+' '+r.stdout+r.stderr);
 return r.stdout;
}
const relay=(args,input,ok)=>run(process.execPath,['relay.js',...args],input,ok);
const post=(text,ok=true)=>relay(['post','-'],text,ok);
const msg=(to,n,end=to)=>'TO: '+to+'\nCHECK DUET-R'+n+' duet to '+end+'\nASK check receipt\n';
post(msg('gpt(astra)',1,'gpt'),false);
post(msg('gpt(other)',1),false);
post(msg('claude(astra)',1),false);
const addresses=['gpt(astra)','codex(astra)','gpt','codex'];
post(addresses.map((a,i)=>msg(a,i+1)).join(''));
for(const [i,a] of addresses.entries()){
 const name=a.split('(')[0], id='DUET-R'+(i+1);
 assert.equal(fs.readFileSync(path.join(repo,'inbox',name,id+'.txt'),'utf8'),msg(a,i+1));
 const open=relay(['open',a]).trim().split('\n');
 assert.equal(open.length,1);
 assert.equal(open[0].split('\t')[1],id);
 assert.ok(fs.readFileSync(path.join(repo,'BOARD.md'),'utf8').includes('Waiting for '+a+' to read: 1'));
}
post(msg('gpt(astra)',1),false);
const git=(...args)=>run('git',args);
git('init','-q','-b','relay/queue');
git('add','relay.js','strata-lint.js','BOARD.md','LEDGER.tsv','inbox');
git('-c','user.name=Fixture','-c','user.email=test@localhost','commit','-qm','fixture');
git('clone','-q','--bare',repo,remote);
console.log('PASS aliases, mismatches, duplicates, byte preservation, open filters and board');
const sock=net.createServer();
sock.listen(0,'127.0.0.1',()=>{const port=sock.address().port;sock.close(()=>test(port).catch(e=>{console.error(e);process.exitCode=1}));});
async function test(port){
 const env={...process.env,COURIER_PORT:String(port),COURIER_REMOTE:remote,COURIER_DATA:path.join(temp,'data'),COURIER_POLL_MS:'600000'};
 const child=cp.spawn(process.execPath,['console/courier/server.js'],{env,windowsHide:true,stdio:['ignore','pipe','inherit']});
 try{
 await new Promise((resolve,reject)=>{const t=setTimeout(()=>reject(Error('startup timeout')),15000);child.stdout.on('data',s=>{if(s.toString().includes('console at')){clearTimeout(t);resolve()}})});
 const api=async (url,body)=>{const r=await fetch('http://127.0.0.1:'+port+'/api/'+url,body?{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)}:{});const j=await r.json();assert.ok(r.ok,JSON.stringify(j));return j};
 const banners=await api('banners');
 assert.deepEqual(banners.map(b=>b.to).sort(),[...addresses].sort());
 const code=fs.readFileSync('console/console/console.js','utf8');
 const group=code.slice(code.indexOf('function relayGroups()'),code.indexOf('function mailText('));
 const groups=Function('state',group+';return relayGroups()')({banners});
 assert.equal(groups.length,3);
 assert.equal(groups.find(g=>g.to==='Astra').items.length,2);
 for(const [i,name] of ['gpt','codex'].entries()){
  const b=banners.find(x=>x.to===name+'(astra)');
  assert.equal(b.message,msg(name+'(astra)',i+1).trim());
  assert.ok(b.link.endsWith('/inbox/'+name+'/DUET-R'+(i+1)+'.txt'));
  await api('banner/'+b.id+'/ack',{});
  assert.equal((await api('board')).replyExpected[0].to,name+'(astra)');
  const res=await api('agent/'+name+'/say',{text:'TO: duet\nRECORD '+name.toUpperCase()+'-ASTRA-R1 '+name+' to duet\nREPLY DUET-R'+(i+1)+'\nASK none\nNOTE signed '+name+'(astra)\n'});
  assert.ok(res.posted);
  assert.equal((await api('board')).replyExpected.length,0);
 }
 assert.deepEqual((await api('banners')).map(b=>b.to).sort(),['codex','gpt']);
 console.log('PASS one Astra group, two ordinary groups, links, copy, delivery and reply accounting through local HTTP and Git');
 }finally{child.kill()}
}
