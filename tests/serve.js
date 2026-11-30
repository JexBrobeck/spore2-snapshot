// tiny static server + page runner: node tests/serve.js <test.js>
//   env: W/H viewport, CHROME_ARGS (containers: --no-sandbox), CHROME_PATH, Q (query, default ?nostart), RAF, CPU
// The exit code is the verdict, decided by tests/runner-gate.js:
//   0 every check passed · 1 a check failed, the test threw, or the page threw · 2 the browser could not start at all.
// A page test may return { passed, failed }; a test that returns nothing is read from its own final "N passed, M failed"
// line, so every page test written before that contract keeps working unchanged.
const http=require('http'),fs=require('fs'),path=require('path');const {chromium}=require('playwright');const Gate=require('./runner-gate.js');
const root=path.resolve(__dirname,'..');
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p==='/')p='/index.html';const f=path.join(root,p);fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end();return;}r.writeHead(200,{'Content-Type':f.endsWith('.html')?'text/html':f.endsWith('.js')?'text/javascript':f.endsWith('.css')?'text/css':'application/octet-stream'});r.end(d);});});
srv.listen(0,async()=>{const port=srv.address().port;const W=+process.env.W||400,H=+process.env.H||850;
 let b;
 try{ b=await chromium.launch(Object.assign(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{},process.env.CHROME_ARGS?{args:process.env.CHROME_ARGS.split(/\s+/)}:{})); }
 catch(e){ /* infrastructure, not a verdict on the game: exit 2 so a broken host never reads as a failed check */ console.log('runner launch failed (infrastructure, not a test verdict): '+String(e&&e.message||e).split('\n')[0]);srv.close();process.exit(Gate.EXIT.infra); }
 const ctx=await b.newContext({viewport:{width:W,height:H},hasTouch:true,isMobile:W<700,deviceScaleFactor:2});const page=await ctx.newPage();const errs=[],lines=[];
 page.on('pageerror',e=>errs.push(String(e)));page.on('console',m=>{if(m.type()==='error'&&!/fonts\.g|ERR_|Failed to load/.test(m.text()))errs.push('console: '+m.text());});
 await page.route(/fonts\.(googleapis|gstatic)/,r=>r.abort());
 if(process.env.RAF){const hz=+process.env.RAF;await page.addInitScript(hz=>{const iv=1000/hz;let last=0;window.requestAnimationFrame=cb=>{const t=performance.now(),w=Math.max(0,last+iv-t);last=t+w;return setTimeout(()=>cb(performance.now()),w);};},hz);}
 if(process.env.CPU){const cdp=await ctx.newCDPSession(page);await cdp.send('Emulation.setCPUThrottlingRate',{rate:+process.env.CPU});}
 await page.goto(`http://localhost:${port}/${process.env.Q===undefined?'?nostart':process.env.Q}`);let result=null,thrown=null;
 const log=(...a)=>{const line=a.map(x=>String(x)).join(' ');lines.push(line);console.log(line);};
 try{const t=require(path.resolve(process.argv[2]));result=await t(page,log);}catch(e){thrown=e;console.log('TEST ERROR',e);}
 console.log('page errors:',errs.length?errs.slice(0,5).join(' | '):'none');
 const v=Gate.verdict({result,lines,pageErrors:errs,error:thrown});
 console.log(`runner: ${v.passed} passed, ${v.failed} failed (${v.source}) — ${v.ok?'ok':'FAILED'}: ${v.reason}`);
 await b.close();srv.close();process.exit(v.code);});
