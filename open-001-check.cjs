// Standalone developer check. Supply Playwright on NODE_PATH. Optional pinned HTTPS URL.
const fs=require('node:fs'),assert=require('node:assert/strict'),pw=require('playwright');
const world=require('./tests/lib').openFixture('mature.s2w.txt').cur;
const people=world.animals.find(a=>a.id===16);
assert.equal(world.year,148);
assert.equal(people.name,'Gripper');
assert.equal(people.gripBy,'hands');
assert(people.skills.tools && people.skills.language);
assert(people.persons.some(a=>a.nm==='Eshimi'&&a.stName==='Zelverholm'&&a.role==='maker'));
const allowed=['open-001.html','shore.js','shore-art.js','vendor/three/three.module.min.js'];
const server=require('node:http').createServer((q,r)=>{
  const f=q.url.slice(1);
  if(!allowed.includes(f))return r.writeHead(404).end();
  r.setHeader('Content-Type',f.endsWith('js')?'text/javascript':'text/html');
  r.end(fs.readFileSync(f));
});
const cases={aaa:[9,0],aab:[6,3],aba:[9,2],abb:[6,5],baa:[10,0],bab:[5,3],bba:[10,4],bbb:[5,7]};
async function check(engine,width,height,all){
  const browser=await pw[engine].launch({args:engine==='chromium'?['--enable-unsafe-swiftshader']:[]});
  try{
    const page=await browser.newPage({viewport:{width,height},hasTouch:width<1000,isMobile:width<1000,reducedMotion:'reduce'});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.type()==='error'&&!m.text().includes('404'))errors.push(m.text())});
    const url=process.argv[2]||'http://127.0.0.1:'+server.address().port+'/open-001.html';
    const res=await page.goto(url);
    assert.equal(res.status(),200);
    if(new URL(url).hostname==='raw.githack.com' && (await page.title()).startsWith('External Content Notice')){
      await page.getByRole('button',{name:'Open the page',exact:true}).click();
    }
    await page.waitForSelector('canvas[aria-label*="clams"]',{timeout:12000});
    const press=async selector=>width<1000?page.tap(selector):page.click(selector);
    await press('#look');
    assert.equal(await page.textContent('#look'),'See village');
    await press('#look');
    for(const [key,[count,next]] of Object.entries(cases)){
      if(!all&&key!=='abb')continue;
      for(const letter of key){
        const bounds=await page.locator('#actions').boundingBox();
        assert(bounds.y+bounds.height<=height+1,'Choices below fold');
        assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
        await press('#actions button:'+(letter==='a'?'first':'last')+'-child');
      }
      assert.equal(page.url(),url+'#'+key);
      assert.equal(await page.textContent('#stats'),count+' / 6 clams');
      assert((await page.textContent('#story')).includes(next?('gathers '+next):'depends on Eshimi'));
      await press('#ask');await press('#entries button');
      assert((await page.textContent('#entries')).includes(count>=6?'enough':'1 more'));
      await press('form button');
      assert.equal(page.url(),url+'#'+key);
      await press('#actions button:first-child');
      assert((await page.textContent('#entries')).includes(count>=6?'All three':'short by 1'));
      await press('form button');
      if(key==='abb'){
        await page.reload();
        await page.waitForSelector('canvas[aria-label*="planted bed"]');
        assert.equal(await page.textContent('#stats'),'6 / 6 clams');
        await page.goBack();
        assert.equal(await page.textContent('#stats'),'4 / 6 clams');
        await page.goForward();
      }
      await press('#actions button:last-child');
      assert.equal(page.url(),url);
    }
    assert.deepEqual(errors,[]);
    console.log(engine,width,height,all?'8 paths':'abb','PASS');
  }finally{await browser.close()}
}
server.listen(0,'127.0.0.1',async()=>{
  try{
    for(const args of [['chromium',400,820,true],['chromium',1400,850,true],['webkit',390,844,true],['webkit',844,390,false],['webkit',375,667,false]]){
      try{await check(...args)}catch(e){console.error(args,e.message.slice(0,330));process.exitCode=1}
    }
  }finally{server.close()}
})
