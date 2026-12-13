'use strict';
// Browser-only fixtures. No team traffic, real clipboard or local queue writes.
const path=require('node:path');
const {chromium}=require('playwright');
const now=Date.now();
const seat=(name,messages=[])=>({name,automatic:true,messages,held:[],next:null});
const msg=(id,to,min)=>({id,to,posted:new Date(now-min*60000).toISOString(),from:'claude',link:'#read',state:'New'});
const work={seats:[seat('astra',[msg('CLAUDE-R104','gpt(astra)',127),msg('CLAUDE-R105','codex',14)]),
  seat('freebuff',[msg('CLAUDE-R107','freebuff',8)]),seat('duet'),seat('abacus'),
  seat('sentinel',[msg('CLAUDE-R110','sentinel',35)]),seat('scout'),seat('claude')],warnings:[],synced:new Date(now).toISOString(),receipts:[]};
work.seats[0].next={id:'T03',title:'Integrate picking and verify painted pixels',can:'freebuff, backup gpt(astra)'};
work.seats[0].backup=true;
work.seats[1].held=[{id:'T01',record:'FREEBUFF-R62',until:now+7200000,task:{title:'Save follow-ups'}}];
const board={work,agents:[],replyExpected:[]};
const agents=['claude','gpt','codex','freebuff','duet','abacus','sentinel'].map(name=>({name,adapter:['abacus','sentinel'].includes(name)?'automatic':'manual',available:{why:'Select a message in the work list to read the full request.'}}));
const history={rows:[{date:'2026-12-14',time:'00:01:01',event:'posted',id:'CLAUDE-R110',from:'claude',to:'sentinel'},
  {date:'2026-12-13',time:'23:58:00',event:'posted',id:'CLAUDE-R107',from:'claude',to:'freebuff'}]};
const banners=[{id:'demo1',kind:'carry',msgId:'CLAUDE-R104',to:'gpt(astra)',text:'Carry CLAUDE-R104 to Astra',link:'#read',message:'Demo'},
  {id:'demo2',kind:'carry',msgId:'CLAUDE-R107',to:'freebuff',text:'Freebuff has CLAUDE-R107. Write a fresh reminder by hand.'}];
let passed=0,failed=0;
function check(name,ok){console.log(ok?'PASS':'FAIL',name);ok?passed++:failed++;}
(async()=>{
  const browser=await chromium.launch();
  try{
    const page=await browser.newPage({viewport:{width:1440,height:930}});
    page.setDefaultTimeout(4500);
    const errors=[],posts=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*',route=>{
      const req=route.request(),p=new URL(req.url()).pathname;
      if(req.method()==='POST'){posts.push(p);return route.fulfill({status:409,json:{error:'Changed upstream'}});}
      if(['/','/console.js','/console.css'].includes(p))return route.fulfill({path:path.resolve('console',p==='/'?'index.html':p.slice(1))});
      const data={'/api/board':board,'/api/agents':agents,'/api/banners':banners,'/api/history':history,'/api/repo/branches':{branches:[]},
        '/api/agent/gpt/transcript':{messages:[{id:'CLAUDE-R104',dir:'in',time:'11:22',text:'Please check the new work list and report what happens when the queue changes.'}]}};
      return route.fulfill({json:data[p]||{}});
    });
    await page.goto('http://localhost/');
    await page.waitForSelector('.seatWork');
    await page.waitForSelector('#history tbody tr');
    check('midnight ordering',await page.locator('#history tbody tr').first().innerText().then(t=>t.includes('2026-12-14')));
    check('no forced modal',await page.locator('#relayModal').isHidden());
    await page.locator('[data-seat="astra"] summary').click();
    await page.locator('.overdue').evaluate(e=>e.getAnimations().forEach(a=>a.pause()));
    await page.screenshot({path:path.join(__dirname,'t27-live.png')});
    await page.setViewportSize({width:430,height:932});
    await page.screenshot({path:path.join(__dirname,'t27-narrow.png')});
    await page.setViewportSize({width:1280,height:800});
    const hide=page.locator('.lateRow').first().getByText('Dismiss');
    await hide.click();await page.getByText(/Dismissal failed/).waitFor();
    check('stale dismissal recovers',await hide.isEnabled()&&await page.locator('.lateRow').count()===2);
    work.seats[2].messages=[msg('X1','duet',1),msg('X2','duet',2),msg('X3','duet',3)];
    work.seats[3].messages=[msg('X4','abacus',3),msg('X5','abacus',10)];
    await page.locator('#refreshBtn').click();
    await page.waitForSelector('[data-group="Manual"] details:first-of-type[data-seat="duet"]');
    check('live reorder both sections',await page.locator('[data-group="Automatic"] details').first().getAttribute('data-seat')==='abacus');
    check('expansion retained',await page.locator('[data-seat="astra"]').evaluate(e=>e.open));
    check('overdue unchanged',await page.locator('.lateRow').count()===2);
    await page.locator('#mockBtn').click();
    await page.getByText('Sample data. No live queue changes.').waitFor();
    await page.locator('.lateRow button.ghost').first().click();
    await page.locator('#receiptPanel').waitFor();
    check('mock isolates receipts',posts.join()==='/api/dismiss'&&!work.receipts.length);
    check('no browser exceptions '+JSON.stringify(errors),!errors.length);
  } finally {await browser.close();}
  console.log({passed,failed});if(failed)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1;});
