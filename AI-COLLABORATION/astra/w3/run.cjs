'use strict';
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process'), crypto=require('node:crypto');
const {surface,snapshot}=require('./instrument.cjs');
const root=path.resolve(__dirname,'../../..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8').replaceAll('\r\n','\n');
const local=f=>fs.readFileSync(path.join(__dirname,f),'utf8').replaceAll('\r\n','\n');
const sha=data=>crypto.createHash('sha256').update(data).digest('hex');
const git=(...a)=>execFileSync('git',a,{cwd:root,encoding:'utf8'}).trim();
const scripts=read('index.html').split('<script src="vis3d-core.js">')[1].split('<script src="cells.js">')[0];
const deps=['vis3d-core.js',...Array.from(scripts.matchAll(/<script src="([\w-]+\.js)">/g),m=>m[1]),'vis3d-surface-core.js'];
const files=Object.fromEntries([...deps,'vis3d.js','vis3d-surface.js','vis3d-models.js',
  'vis3d-frame-record.js','vendor/three/three.module.min.js'].map(f=>['/'+f,read(f)]));
// Use the save reader's Node entry in the isolated page. Never bind to live saves or boot UI.
files['/reader.js']='((document,module)=>{'+read('saves.js')+'\nwindow.Saves=module.exports;})(undefined,{});';
files['/snapshot.js']=snapshot(read('vis3d-loader.js'));
files['/browser.js']=local('browser.js');
files['/world']=read('tests/fixtures/mature.s2w.txt');
for(const n of [8,16]) files['/A'+n]=local('A'+n+'.json');
const patched=surface(files['/vis3d-surface.js']);
const manifest=Object.fromEntries(Object.entries({...files,'/instrumented.js':patched,
  '/run.cjs':local('run.cjs'),'/instrument.cjs':local('instrument.cjs'),'/report.cjs':local('report.cjs')})
  .map(([k,v])=>[k,sha(v)]));
const html='<body style="margin:0"><canvas width="960" height="540"></canvas>'+
  [...deps,'reader.js','snapshot.js','browser.js'].map(s=>'<script src="/'+s+'"></script>').join('');
function schedule(){
  const jobs=[];
  for(let block=0;block<10;block++){
    const arms=Array.from({length:5},(_,i)=>1+(block+i)%5);
    if(block>=5) arms.reverse();
    for(const n of block%2?[16,8]:[8,16]) for(const arm of arms) jobs.push({n,arm,block,replay:false});
  }
  return jobs;
}
async function run(host,dir,admission){
  assert.deepEqual(manifest,JSON.parse(local('manifest.json')));
  const pin=git('rev-parse','HEAD');
  assert.equal(admission,pin,'supply the independently admitted SHA');
  assert.equal(git('status','--porcelain'),'','use a clean checkout');
  const profiles={linux:['linux','SwiftShader'],windows:['win32','UHD Graphics 630']};
  const [platform,renderer]=profiles[host];
  assert.equal(process.platform,platform);
  const {chromium}=require('playwright');
  const meta=JSON.parse(process.env.W3_HOST_INFO);
  for(const k of ['driver','refreshHz','power','thermals','display']) assert.ok(meta[k],k);
  fs.mkdirSync(dir);
  const put=(name,x)=>fs.writeFileSync(path.join(dir,name+'.json'),JSON.stringify(x),{flag:'wx'});
  const args=host==='linux'?['--use-angle=swiftshader','--enable-unsafe-swiftshader']:[];
  const browser=await chromium.launch({headless:false,args});
  try{
    put('environment',{pin,host,meta,args,manifest,os:require('node:os').release(),
      node:process.version,playwright:require('playwright/package.json').version,browser:browser.version()});
    const reference={};
    const jobs=[8,16].flatMap(n=>[1,2,3,4,5].map(arm=>({n,arm,replay:true,block:-1}))).concat(schedule());
    for(const job of jobs){
      const {n,arm,replay,block}=job, name=[block,n,arm].join('_');
      const page=await browser.newPage({viewport:{width:960,height:540},deviceScaleFactor:1});
      const errors=[];
      page.on('pageerror',e=>errors.push(String(e)));
      await page.route('**/*',route=>{
        const u=new URL(route.request().url()), key=u.pathname;
        if(u.origin!=='http://localhost') return route.abort();
        if(key==='/') return route.fulfill({contentType:'text/html',body:html});
        if(!Object.hasOwn(files,key)) return route.abort();
        return route.fulfill({contentType:key.endsWith('.js')?'text/javascript':'text/plain',
          body:arm!==1 && key==='/vis3d-surface.js'?patched:files[key]});
      });
      try{
        await page.goto('http://localhost/');
        await page.evaluate(x=>{window.expectedRenderer=x;},renderer);
        const data=await page.evaluate(x=>window.runCell(x),job);
        put(name,{...job,...data,errors});
        assert.deepEqual(errors,[]);
        if(replay && arm===1) reference[n]=data;
        if(replay) assert.deepEqual(data.hashes,reference[n].hashes);
        assert.equal(data.final,reference[n].final);
        assert.equal(data.renderer,reference[n].renderer);
      }catch(e){
        put('incomplete',{job,errors,reason:String(e).slice(0,1500),verdict:'INCONCLUSIVE'});
        throw e;
      }finally{await page.close();}
    }
    put('report',require('./report.cjs').analyse(dir));
  }finally{await browser.close();}
}
module.exports={manifest,files,patched,schedule,sha,html};
if(require.main===module){
  const [mode,host,dir,pin]=process.argv.slice(2);
  if(mode==='--manifest') console.log(JSON.stringify(manifest,null,2));
  else if(mode==='--admitted' && dir && pin) run(host,dir,pin).catch(e=>{console.error(e);process.exitCode=1;});
  else throw Error('review only: use check.cjs before admission');
}
