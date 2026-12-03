// tiny static server + page runner: node tests/serve.js <test.js>
//   env: W/H viewport, CHROME_ARGS (containers: --no-sandbox), CHROME_PATH, Q (query, default ?nostart), RAF, CPU
// The exit code is the verdict, decided by tests/runner-gate.js:
//   0 every check passed · 1 a check failed, the test threw, or the page threw · 2 the browser could not start at all.
// A page test may return { passed, failed }; a test that returns nothing is read from its own final "N passed, M failed"
// line, so every page test written before that contract keeps working unchanged.
const http=require('http'),fs=require('fs'),path=require('path');const {chromium}=require('playwright');const Gate=require('./runner-gate.js');
const Env=require('./page-environment.js'),{execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..');
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p==='/')p='/index.html';const f=path.join(root,p);fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end();return;}r.writeHead(200,{'Content-Type':f.endsWith('.html')?'text/html':f.endsWith('.js')?'text/javascript':f.endsWith('.css')?'text/css':'application/octet-stream'});r.end(d);});});
srv.listen(0,'127.0.0.1',async()=>{
 const port=srv.address().port;
 let cfg;
 try {cfg=Env.config(process.env);} catch(error){console.log('runner configuration failed:',error.message);srv.close();process.exit(Gate.EXIT.infra);}
 const {width:W,height:H,dpr}=cfg;
 let b;
 try{ b=await chromium.launch(cfg.launch); }
 catch(e){ /* infrastructure, not a verdict on the game: exit 2 so a broken host never reads as a failed check */ console.log('runner launch failed (infrastructure, not a test verdict): '+String(e&&e.message||e).split('\n')[0]);srv.close();process.exit(Gate.EXIT.infra); }
 const ctx=await b.newContext({viewport:{width:W,height:H},hasTouch:true,isMobile:W<700,deviceScaleFactor:dpr});const page=await ctx.newPage();const errs=[],lines=[];
 page.on('pageerror',e=>errs.push(String(e)));page.on('console',m=>{if(m.type()==='error'&&!/fonts\.g|ERR_|Failed to load/.test(m.text()))errs.push('console: '+m.text());});
 await page.route(/fonts\.(googleapis|gstatic)/,r=>r.abort());
 if(process.env.RAF){const hz=+process.env.RAF;await page.addInitScript(hz=>{const iv=1000/hz;let last=0;window.requestAnimationFrame=cb=>{const t=performance.now(),w=Math.max(0,last+iv-t);last=t+w;return setTimeout(()=>cb(performance.now()),w);};},hz);}
 let throttle,identity,sha;
 try{
   throttle=await Env.prepare(b,page,cfg);
   await page.goto(`http://127.0.0.1:${port}/${process.env.Q===undefined?'?nostart':process.env.Q}`);
   identity=await Env.identify(b,page,cfg);
   sha=execFileSync('git',['-C',root,'rev-parse','HEAD'],{encoding:'utf8'}).trim();
   if(cfg.profile!=='legacy'&&execFileSync('git',['-C',root,'status','--porcelain','--untracked-files=no'],{encoding:'utf8'}).trim()) throw Error('Tracked source changed');
   console.log('PAGE_ENV '+JSON.stringify({...identity,sha,profile:cfg.profile,browser:b.version(),args:cfg.launch.args,requestedViewport:[W,H],requestedDpr:dpr,requestedRate:cfg.rate,appliedRate:throttle.applied,raf:cfg.raf}));
   Env.verify(identity,cfg);
 }catch(error){
   console.log('runner environment failed:',error.message);
   try{await throttle?.reset();}finally{await b.close();srv.close();}
   process.exit(Gate.EXIT.infra);
 }
 let result=null,thrown=null;
 const log=(...a)=>{const line=a.map(x=>String(x)).join(' ');lines.push(line);console.log(line);};
 try{const t=require(path.resolve(process.argv[2]));result=await t(page,log);}catch(e){thrown=e;console.log('TEST ERROR',e);}
 console.log('page errors:',errs.length?errs.slice(0,5).join(' | '):'none');
 const v=Gate.verdict({result,lines,pageErrors:errs,error:thrown});
 console.log(`runner: ${v.passed} passed, ${v.failed} failed (${v.source}) — ${v.ok?'ok':'FAILED'}: ${v.reason}`);
 try { await throttle.reset(); } catch(error) { console.log('runner throttle reset failed:',error.message); await b.close();srv.close();process.exit(Gate.EXIT.infra); }
 await b.close();srv.close();process.exit(v.code);});
