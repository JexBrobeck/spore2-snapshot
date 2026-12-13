'use strict';
// Self-contained relay trial. No GitHub posts, chat automation or production state.
const fs=require('node:fs'), path=require('node:path'), cp=require('node:child_process');
const root=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'work-trial-'));
const src=path.join(root,'src'), bare=path.join(root,'test.git'), data=path.join(root,'private');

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
  for(const [who,id] of [['sentinel',973],['sentinel',974],['abacus',975]])
    post('TO: '+who+'\nRECORD CLAUDE-R'+id+' claude to '+who+'\nITEM T90\nASK Check the pin.\n');
  const ledger=path.join(src,'LEDGER.tsv');
  fs.writeFileSync(ledger,fs.readFileSync(ledger,'utf8').replace(/^\S+(?=\tposted\tCLAUDE-R(97[0-5]))/gm,(_,id)=>new Date(Date.now()-[135,10,115,43,18,27][+id-970]*60000).toISOString()));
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
    const head=()=>git(root,'--git-dir='+bare,'rev-parse','relay/queue');
    const before=head();
    browser=await require('playwright').chromium.launch();
    const page=await browser.newPage({viewport:{width:1440,height:930},reducedMotion:'reduce'});
    const errors=[],writes=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('request',r=>{if(r.method()==='POST')writes.push(new URL(r.url()).pathname);});
    page.setDefaultTimeout(5500);
    await page.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:async t=>window.copied=t}}));
    const shot=name=>page.screenshot({path:path.join(__dirname,'t27-'+name+'.png')});
    await page.goto(url);
    await page.waitForSelector('.seatWork');
    const order=g=>page.locator('[data-group="'+g+'"] details').evaluateAll(ds=>ds.map(d=>d.dataset.seat).join(','));
    check('manual sort, unified Astra',await order('Manual')==='astra,freebuff,duet');
    check('automatic sort with idle seats',await order('Automatic')==='sentinel,abacus,scout');
    const late=page.locator('.lateRow');
    check('two alerts above lists at 120 and 30 min',await late.count()===2&&await late.nth(0).innerText().then(t=>t.includes('R970')));
    check('reduced motion',await page.locator('.overdue').evaluate(e=>getComputedStyle(e).animationName==='none'));
    await page.locator('#copyWake').click();
    check('exact wake',await page.evaluate(()=>window.copied==='You have mail'));
    await page.locator('[data-seat="astra"] summary').click();
    await page.waitForSelector('#agentList button');
    await shot('desktop');
    await page.locator('#relayBtn').click();
    check('manual Freebuff only',await page.locator('.relayRow').filter({hasText:'To freebuff'}).locator('button').count()===1);
    await page.keyboard.press('Escape');
    check('escape restores focus',await page.locator('#relayBtn').evaluate(b=>document.activeElement===b));
    await page.locator('#sayText').fill('test draft');
    await page.locator('[data-focus="pane-codex"]').click();
    check('separate drafts',await page.locator('#sayText').inputValue()==='');
    await page.locator('[data-focus="pane-gpt"]').click();
    check('draft recovered',await page.locator('#sayText').inputValue()==='test draft');
    await page.locator('#sayText').fill('');
    await page.evaluate(()=>window.scrollTo(0,0));
    for(const width of [1280,1024,430,360]){
      await page.setViewportSize({width,height:850});
      check('no page overflow '+width,await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      if(width===430)await shot('phone');
    }
    await page.setViewportSize({width:1400,height:850});
    // Break only the temporary clone's remote, then restart this isolated process.
    await stop();
    git(path.join(data,'queue'),'remote','set-url','origin',path.join(root,'absent.git'));
    await start();await page.reload();
    await page.waitForSelector('.lateRow');
    check('offline snapshot',await page.locator('#syncStamp').innerText()==='Offline snapshot');
    await late.first().getByText('Copy for Director').click();
    const text=await page.evaluate(()=>window.copied);
    check('offline note includes id recipient and age',text.includes('CLAUDE-R970')&&text.includes('gpt(astra)')&&text.includes('2 h'));
    await late.first().getByText('Dismiss').click();
    await page.waitForFunction(()=>document.querySelectorAll('.lateRow').length===1);
    const repeat=await fetch(url+'/api/dismiss',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:'CLAUDE-R970',to:'gpt(astra)'})});
    check('idempotent duplicate',repeat.ok&&(await api('board')).work.receipts.length===1);
    await stop();await start();await page.reload();await page.waitForSelector('.seatWork');
    check('persistent, no delivery',(await seats()).astra.messages.length===2&&await late.count()===1);
    await page.locator('#receiptPanel summary').click();
    await page.locator('#copyHistory').click();
    check('director history',await page.evaluate(()=>window.copied.includes('CLAUDE-R970')&&window.copied.includes('dismissed')));
    await page.locator('#receipts button').first().click();
    await page.waitForFunction(()=>document.querySelectorAll('.lateRow').length===2);
    check('restore and audit trail',(await api('board')).work.receipts.length===2);
    for(let i=2;i>0;i--){
      await late.first().getByText('Dismiss').click();
      await page.waitForFunction(n=>document.querySelectorAll('.lateRow').length===n,i-1);
    }
    check('empty alert group removed',await page.locator('.overdue').count()===0);
    await page.evaluate(()=>window.scrollTo(0,0));
    await shot('offline');
    check('no relay mutation',before===head()&&writes.length===4&&writes.every(p=>p==='/api/dismiss'));
    check('no page errors '+JSON.stringify(errors),!errors.length);
  } finally{await browser?.close();await stop();}
  console.log({passed,failed});if(failed)process.exitCode=1;
}
run().catch(e=>{console.error(e);process.exitCode=1;});
