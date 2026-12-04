'use strict';
const fs=require('fs'), path=require('path'), http=require('http'), os=require('os'), {spawn}=require('child_process');
const root=path.resolve(process.argv[3]||path.join(__dirname,'../../..'));
const width=Number(process.argv[2]), height=850, dpr=width<700?2:1;
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const server=http.createServer((req,res)=>{
  const p=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);
  if(!p.startsWith(root+path.sep)){res.writeHead(404).end();return;}
  res.setHeader('Content-Type',({'.html':'text/html','.css':'text/css','.js':'text/javascript'})[path.extname(p)]||'application/octet-stream');
  fs.createReadStream(p).on('error',()=>{res.statusCode=404;res.end();}).pipe(res);
});
(async()=>{
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'save-safety-chrome-'));
  const chrome=spawn(process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',
    ['--headless=new','--no-sandbox','--disable-background-networking','--remote-debugging-port=0','--user-data-dir='+dir,'about:blank'],{stdio:'ignore',windowsHide:true});
  const closed=new Promise(resolve=>{chrome.once('exit',resolve);chrome.once('error',resolve);});
  let ws;
  try{
    let port;
    for(let i=0;i<120&&!port;i++){
      try{port=fs.readFileSync(path.join(dir,'DevToolsActivePort'),'utf8').split('\n')[0].trim();}
      catch(e){if(!['ENOENT','EBUSY'].includes(e.code))throw e;}
      if(!port)await wait(250);
    }
    if(!port)throw Error('Chrome CDP unavailable');
    const tab=(await fetch('http://127.0.0.1:'+port+'/json/list').then(r=>r.json())).find(t=>t.type==='page');
    ws=new WebSocket(tab.webSocketDebuggerUrl);
    const pending=new Map(),errors=[];
    let id=0;
    ws.onmessage=e=>{
      const m=JSON.parse(e.data);
      if(m.id&&pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id);}
      if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);
    };
    await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j;});
    const send=(method,params={})=>new Promise(resolve=>{
      const n=++id;
      pending.set(n,resolve);
      ws.send(JSON.stringify({id:n,method,params}));
    }).then(m=>{if(m.error)throw Error(JSON.stringify(m.error));return m.result;});
    const evaluate=async (fn,args)=>{
      const r=await send('Runtime.evaluate',{expression:'('+fn.toString()+')('+JSON.stringify(args)+')',awaitPromise:true,returnByValue:true});
      if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);
      return r.result.value;
    };
    const page={evaluate,waitForFunction:async fn=>{
      for(let i=0;i<150;i++){if(await evaluate(fn))return;await wait(200);}
      throw Error('Page boot timeout');
    }};
    await send('Runtime.enable');
    await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:dpr,mobile:width<700});
    await send('Emulation.setTouchEmulationEnabled',{enabled:width<700});
    await send('Page.navigate',{url:'http://127.0.0.1:'+server.address().port+'/index.html?nostart'});
    console.log(JSON.stringify({width,height,dpr,chrome:await send('Browser.getVersion')}));
    const suite = process.argv[4] === 'recovery' ? '../../v_save_safety_recovery.js' : '../../v_save_safety.js';
    const r=await require(suite)(page,console.log);
    console.log(JSON.stringify({result:r,pageErrors:errors}));
    process.exitCode=r.failed||errors.length?1:0;
  }finally{
    ws?.close();chrome.kill();server.close();
    await Promise.race([closed,wait(2000)]);
    try{fs.rmSync(dir,{recursive:true,force:true,maxRetries:2});}catch(e){console.error('Profile cleanup: '+e.message);}
  }
})().catch(e=>{console.error(e);process.exitCode=2;server.close();});
