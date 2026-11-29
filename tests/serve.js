// tiny static server + page runner: node tests/serve.js <test.js>
const http=require('http'),fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p==='/')p='/index.html';const f=path.join(root,p);fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end();return;}r.writeHead(200,{'Content-Type':f.endsWith('.html')?'text/html':f.endsWith('.js')?'text/javascript':f.endsWith('.css')?'text/css':'application/octet-stream'});r.end(d);});});
srv.listen(0,async()=>{const port=srv.address().port;const b=await chromium.launch(Object.assign(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{},process.env.CHROME_ARGS?{args:process.env.CHROME_ARGS.split(/\s+/)}:{})); /* build 108: containers without a sandbox set CHROME_ARGS=--no-sandbox; CHROME_PATH selects a browser build if the bundled one cannot start */const W=+process.env.W||400,H=+process.env.H||850;
 const ctx=await b.newContext({viewport:{width:W,height:H},hasTouch:true,isMobile:W<700,deviceScaleFactor:2});const page=await ctx.newPage();const errs=[];
 page.on('pageerror',e=>errs.push(String(e)));page.on('console',m=>{if(m.type()==='error'&&!/fonts\.g|ERR_|Failed to load/.test(m.text()))errs.push('console: '+m.text());});
 await page.route(/fonts\.(googleapis|gstatic)/,r=>r.abort());
 if(process.env.RAF){const hz=+process.env.RAF;await page.addInitScript(hz=>{const iv=1000/hz;let last=0;window.requestAnimationFrame=cb=>{const t=performance.now(),w=Math.max(0,last+iv-t);last=t+w;return setTimeout(()=>cb(performance.now()),w);};},hz);}
 if(process.env.CPU){const cdp=await ctx.newCDPSession(page);await cdp.send('Emulation.setCPUThrottlingRate',{rate:+process.env.CPU});}
 await page.goto(`http://localhost:${port}/${process.env.Q===undefined?'?nostart':process.env.Q}`);let code=0;
 try{const t=require(path.resolve(process.argv[2]));await t(page,(...a)=>console.log(...a));}catch(e){console.log('TEST ERROR',e);code=1;}
 console.log('page errors:',errs.length?errs.slice(0,5).join(' | '):'none');if(errs.length)code=1;await b.close();srv.close();process.exit(code);});
