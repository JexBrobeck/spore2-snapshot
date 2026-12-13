'use strict';
// Read only a local export of the active board, never start the delivery loop.
const cp=require('child_process'),fs=require('fs'),path=require('path');
const {work}=require('../work');
const dir=fs.mkdtempSync(path.join(require('os').tmpdir(),'work-screen-'));
const git=(...args)=>cp.execFileSync('git',args,{encoding:'utf8'});
const ref=git('rev-parse','origin/relay/queue').trim();
console.log('queue',ref);
git('archive',ref,'-o',path.join(dir,'queue.tar'));
cp.execFileSync('tar',['-xf','queue.tar'],{cwd:dir});
const read=f=>fs.readFileSync(path.join(dir,f),'utf8');
const rows=read('LEDGER.tsv').trim().split('\n').map(l=>{
  const [time,event,id,from,to,extra]=l.split('\t');return {time,event,id,from,to,extra};
});
const now=Date.parse(rows.at(-1).time);
const board=work({rows,md:read('TASKS.md'),names:['gpt','codex','freebuff','duet','abacus','sentinel','claude'],
  read:id=>read('inbox/claude/'+id+'.txt'),now,
  mail:[{to:'codex(astra)',id:'TEST-R1',state:'Read',from:'claude',link:'#pin'}]});
let failed=0,passed=0;
function check(label,ok){if(ok)passed++;else failed++; console.log(ok?'PASS':'FAIL',label);}
console.log(board.warnings.slice(0,4));
check('live snapshot claim integrity',!board.warnings.length);
console.log(board.seats.map(s=>[s.name,s.held.map(c=>c.id),s.next?.id]));
(async()=>{
 const browser=await require('playwright').chromium.launch();
 try{
  const page=await browser.newPage(), errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',route=>{
    const p=new URL(route.request().url()).pathname;
    if(['/','/console.js','/console.css'].includes(p))return route.fulfill({path:path.resolve('console',p==='/'?'index.html':p.slice(1))});
    const data={'/api/board':{work:board,agents:[{name:'freebuff',waiting:[{id:'TEST-R2',link:'#test'}]}]},
      '/api/agents':[], '/api/banners':[{id:'b1',kind:'carry',to:'freebuff',msgId:'TEST-R2',text:'Freebuff manual only'}],
      '/api/history':{rows:[]},'/api/repo/branches':{branches:[]}};
    return route.fulfill({json:data[p]||{}});
  });
  await page.goto('http://localhost/');
  page.setDefaultTimeout(4000);
  await page.locator('#relayBtn').click();
  await page.locator('#relayClose').waitFor();
  check('no freebuff template in modal',await page.locator('#relayList button').count()===1&&await page.locator('#relayList').getByText('Sent').isVisible());
  await page.locator('#relayClose').click();
  check('no freebuff template on board',!await page.locator('#board button,.banner.carry button:has-text("Copy")').count());
  for(const width of [430,1400]){
    await page.setViewportSize({width,height:850});
    const row=page.locator('[data-seat="astra"]');
    if(!await row.evaluate(e=>e.open))await row.locator('summary').click();
    check('combined mail '+width,(await row.innerText()).includes('TEST-R1'));
    check('task and role '+width,/Next eligible|Backup only/.test(await row.innerText())&&await row.evaluate(e=>e.scrollWidth<=e.clientWidth+1));
    check('resume with expiry '+width,(await row.innerText()).includes('expires'));
  }
  check('page errors '+JSON.stringify(errors),!errors.length);
 }finally{await browser.close();}
 console.log({passed,failed});if(failed)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1;});
