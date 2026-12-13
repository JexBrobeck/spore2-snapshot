'use strict';
// Self-contained relay trial. No GitHub posts, chat automation or production state.
const fs=require('node:fs'), path=require('node:path'), cp=require('node:child_process');
const root=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'work-trial-'));
const src=path.join(root,'src'), bare=path.join(root,'test.git'), data=path.join(root,'private');
const {work}=require('../work');
const net=require('node:net');
const git=(cwd,...args)=>cp.execFileSync('git',args,{cwd,encoding:'utf8',windowsHide:true});
let passed=0,failed=0;
function check(label,ok){console.log(ok?'PASS':'FAIL',label);ok?passed++:failed++;}
const fixture='## Open tasks, in priority order\n| T90 | Check the pin | gpt(astra), sentinel | disposable |\n| T91 | Second | codex | |\n| T92 | Reserved | Director only | |\n## Done\n| T93 | Old | sentinel | |\n';
const pin='21abb50b13cd59fc2c147c20161c0e650763c529';
const delay=ms=>new Promise(r=>setTimeout(r,ms));
async function run(){
  fs.mkdirSync(src);fs.mkdirSync(data);
  for(const f of ['relay.js','strata-lint.js'])fs.writeFileSync(path.join(src,f),git(process.cwd(),'show','origin/relay/queue:'+f));
  fs.writeFileSync(path.join(src,'TASKS.md'),fixture);
  fs.writeFileSync(path.join(src,'LEDGER.tsv'),'time\tevent\tid\tfrom\tto\textra\n');
  const post=input=>cp.execFileSync(process.execPath,['relay.js','post','-'],{cwd:src,input,windowsHide:true});
  post('TO: gpt(astra)\nRECORD CLAUDE-R970 claude to gpt(astra)\nITEM T90\nPIN '+pin+'\nASK Confirm the pin.\n');
  post('TO: codex\nRECORD CLAUDE-R971 claude to codex\nITEM T90\nNOTE Read the task.\nASK none\n');
  post('TO: freebuff\nRECORD CLAUDE-R972 claude to freebuff\nITEM T90\nASK Test fixture only.\n');
  git(src,'init','-q','-b','relay/queue');git(src,'add','.');
  git(src,'-c','user.name=Trial','-c','user.email=trial@localhost','commit','-qm','fixture');
  git(root,'clone','-q','--bare',src,bare);
  fs.writeFileSync(path.join(data,'local-agents.json'),JSON.stringify({freebuff:{enabled:false,model:'openrouter/test'}}));
  const socket=net.createServer();
  await new Promise(r=>socket.listen(0,'127.0.0.1',r));
  const port=socket.address().port;
  await new Promise(r=>socket.close(r));
  const url='http://127.0.0.1:'+port;
  let proc,browser;
  async function start(){
    proc=cp.spawn(process.execPath,[path.resolve(__dirname,'../server.js')],{windowsHide:true,
      env:{...process.env,COURIER_DATA:data,COURIER_REMOTE:bare,COURIER_PORT:String(port),COURIER_POLL_MS:'60000'}});
    proc.stderr.on('data',b=>console.error(String(b)));
    for(let i=0;i<100;i++){try{if((await fetch(url+'/api/board')).ok)return;}catch{}await delay(100);}
    throw Error('trial startup');
  }
  const stop=async()=>{if(proc?.exitCode===null){const exit=new Promise(r=>proc.once('exit',r));proc.kill();await exit;}};
  const api=async (p,text)=>{const r=await fetch(url+'/api/'+p,text?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text})}:{});const v=await r.json();if(!r.ok)throw Error(JSON.stringify(v));return v;};
  const seats=async()=>Object.fromEntries((await api('board')).work.seats.map(s=>[s.name,s]));
  try{
    await start();
    let s=await seats();
    check('one seat for both inboxes',s.astra.messages.length===2&&!s.codex&&!s.gpt);
    check('same wake, two eligible seats',s.astra.next?.id==='T90'&&s.sentinel.next?.id==='T90');
    check('no owner or director reservations',!s.claude.next);
    check('manual Freebuff', (await api('agents')).find(a=>a.name==='freebuff').adapter==='self');
    const claim=(who,id)=>'TO: claude\nRECORD '+id+' '+who+' to claude\nITEM T90\nNOTE claimed by '+who+'\nASK none\n';
    // Simulate a non-pushing teammate carried through the console and a second stale claimant.
    await api('agent/sentinel/say',claim('sentinel','SENTINEL-R970'));
    await api('agent/codex/say',claim('codex','CODEX-R970'));
    s=await seats();
    check('exactly one start after remote confirmation',s.sentinel.held[0]?.record==='SENTINEL-R970'&&!s.astra.held.length&&s.astra.next?.id==='T91'&&!s.sentinel.next);
    await stop();await start();
    s=await seats();
    check('restart recovers winning record',s.sentinel.held[0]?.record==='SENTINEL-R970');
    const reply='TO: claude\nRECORD GPT-ASTRA-R970 gpt to claude\nREPLY CLAUDE-R970\nITEM T90\nPIN '+pin+'\nNOTE Confirmed.\nASK none\nNOTE signed gpt(astra)\n';
    await api('agent/gpt/say',reply);
    let rejected=false;
    try{await api('agent/gpt/say',reply.replace('GPT-ASTRA-R970','GPT-ASTRA-R971'));}catch(e){rejected=/already answered/.test(e.message);}
    const remote=f=>git(root,'--git-dir='+bare,'show','relay/queue:'+f);
    const rows=remote('LEDGER.tsv').trim().split('\n').map(line=>{
      const [time,event,id,from,to,extra]=line.split('\t');return {time,event,id,from,to,extra};
    });
    check('one answer with correct pin and no repeat',rejected&&rows.filter(r=>r.event==='answered'&&r.id==='CLAUDE-R970').length===1&&remote('inbox/claude/GPT-ASTRA-R970.txt').includes('PIN '+pin));
    const until=s.sentinel.held[0].until;
    const scan=(now,read=id=>remote('inbox/claude/'+id+'.txt'))=>work({md:fixture,mail:[],names:['gpt','codex','sentinel'],rows,now,read});
    check('24 h boundary',scan(until-1).seats[1].held.length===1&&scan(until).seats[0].next?.id==='T90');
    const broken=scan(Date.now(),()=>{throw Error('missing');});
    check('unresolved suppresses recommendations',broken.warnings.length&&!broken.seats.some(x=>x.next));
    browser=await require('playwright').chromium.launch();
    const page=await browser.newPage();
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.goto(url);await page.waitForSelector('.seatWork');
    await page.locator('#relayBtn').click();
    await page.locator('#relayClose').click({timeout:5000});
    for(const [width,height] of [[430,932],[1400,850]]){
      await page.setViewportSize({width,height});
      const row=page.locator('[data-seat="sentinel"]');
      if(!await row.evaluate(e=>e.open))await row.locator('summary').click();
      check('visible resume and fit '+width,(await row.innerText()).includes('Resume T90')&&await row.evaluate(e=>e.scrollWidth<=e.clientWidth+1));
    }
    check('manual banner has no template copy',await page.locator('.banner.carry').filter({hasText:'Freebuff'}).getByText(/Copy/).count()===0);
    check('no page errors',!errors.length);
  } finally{await browser?.close();await stop();}
  console.log({passed,failed});if(failed)process.exitCode=1;
}
run().catch(e=>{console.error(e);process.exitCode=1;});
