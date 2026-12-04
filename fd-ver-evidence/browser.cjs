const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const {spawn, execFileSync} = require('node:child_process');
const {tmpdir} = require('node:os');
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
const [checkout, widthText, only] = process.argv.slice(2);
const width = Number(widthText);
const root = path.resolve(checkout);
const pin = execFileSync('git',['-C',root,'rev-parse','HEAD'],{encoding:'utf8'}).trim();
if (!['5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5','9c17548ae26d0cf06ff28f275d94bbfb1a48294a'].includes(pin)) throw Error(pin);
if (execFileSync('git',['-C',root,'status','--porcelain'],{encoding:'utf8'}).trim()) throw Error('Dirty checkout');
const profile = fs.mkdtempSync(path.join(tmpdir(),'fd-ver-01-'));
const server = http.createServer((req,res)=>{
  const file=path.join(root,new URL(req.url,'http://localhost').pathname);
  res.setHeader('Content-Type',({'.html':'text/html','.css':'text/css','.js':'text/javascript'})[path.extname(file)]||'application/octet-stream');
  fs.createReadStream(file).on('error',()=>{res.statusCode=404;res.end();}).pipe(res);
});
const log=(key,value)=>console.log(key,JSON.stringify(value));
(async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const chrome=spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--no-sandbox','--remote-debugging-port=0','--user-data-dir='+profile,'--no-first-run','--disable-background-networking','about:blank'],{stdio:'ignore'});
  let ws;
  try {
    const active=path.join(profile,'DevToolsActivePort');
    let activeText;
    for(let i=0;i<100&&!activeText;i++){
      try{activeText=fs.readFileSync(active,'utf8');}
      catch(e){if(!['ENOENT','EBUSY'].includes(e.code))throw e;}
      if(!activeText)await delay(250);
    }
    if(!activeText)throw Error('Chrome debug port unavailable');
    const port=activeText.split('\n')[0].trim();
    const tab=(await fetch('http://127.0.0.1:'+port+'/json/list').then(r=>r.json())).find(t=>t.type==='page');
    ws=new WebSocket(tab.webSocketDebuggerUrl);
    let id=0;
    const pending=new Map(), errors=[];
    ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id);}if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);};
    await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j;});
    const send=(method,params={})=>new Promise(r=>{pending.set(++id,r);ws.send(JSON.stringify({id,method,params}));}).then(m=>{if(m.error)throw Error(JSON.stringify(m.error));return m.result;});
    const ev=async expression=>{const r=await send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value;};
    const check=async(name,run)=>{if(only&&only!==name)return;try{log(name,await run());}catch(e){log(name+' GAP',String(e));}};
    const shot=async name=>{const r=await send('Page.captureScreenshot',{format:'png'});fs.writeFileSync(path.join(__dirname,pin.slice(0,7)+'-'+width+'-'+name+'.png'),Buffer.from(r.data,'base64'));};
    await send('Runtime.enable');
    await send('Emulation.setDeviceMetricsOverride',{width,height:850,deviceScaleFactor:width<700?2:1,mobile:width<700});
    await send('Emulation.setTouchEmulationEnabled',{enabled:width<700});
    await send('Page.navigate',{url:'http://127.0.0.1:'+server.address().port+'/index.html?nostart'});
    for(let i=0;i<100;i++){await delay(300);if(await ev('Boolean(window.__planet && window.__sys && window.__editor && window.__banner)'))break;}
    log('run',{pin,width,title:await ev('document.title')});
    await ev(`(async()=>{
      document.querySelector('#welcomeok')?.click();
      const bytes=await fetch('/tests/fixtures/mature.s2w.txt').then(r=>r.text());
      Saves.apply(await Saves.open(bytes),'mature');
      window.__sheet?.(null);
      if(document.querySelector('#play').getAttribute('aria-pressed')==='true')document.querySelector('#play').click();
      window.rbox=n=>{if(!n||!n.getClientRects().length)return null;const r=n.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,right:r.right,bottom:r.bottom};};
      window.inter=(a,b)=>a&&b?Math.max(0,Math.min(a.right,b.right)-Math.max(a.x,b.x))*Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.y,b.y)):0;
    })()`);
    await delay(1000);
    if(only==='LOAD-T1') await check('LOAD-T1',async()=>{
      const result=await ev(`(async()=>{
        const read=s=>document.querySelector(s);
        const text=await fetch('/tests/fixtures/wartorn.s2w.txt').then(r=>r.text());
        const parsed=await Saves.open(text);
        const saved=parsed.g.system.bodies[parsed.g.cur].planet;
        const detached=Saves.scratch(parsed.g)[parsed.g.cur];
        const view=p=>({year:p.year,step:p.step_,pending:p._jd||null,towns:p.settlements.map(t=>[t.id,t.sp,t.k,t.size,t.target,t.tier]),
          events:p.events,townLog:p.animals.map(a=>[a.id,a.log]),ledger:p.ledger?.e?.map(e=>[e.id,e.k,e.y])||[]});
        const before=view(saved), expected=view(detached);
        window.__sheet?.('game');
        const wait=async predicate=>{for(let i=0;i<80;i++){if(predicate())return;await new Promise(r=>setTimeout(r,100));}throw Error('Import UI did not become ready');};
        await wait(()=>read('#svimport'));
        read('#svimport').click();
        read('#svpaste').value=text;
        read('#svcheck').click();
        await wait(()=>read('#svload')&&!read('#svload').disabled);
        const old=__planet;
        read('#svload').click();
        await wait(()=>__planet!==old);
        const immediate=view(__planet);
        await new Promise(r=>setTimeout(r,750));
        const observed=view(__planet);
        const diffs=(a,b)=>Object.keys(a).filter(k=>JSON.stringify(a[k])!==JSON.stringify(b[k]));
        return {paused:read('#play').getAttribute('aria-pressed')!=='true',year:immediate.year,step:immediate.step,pending:immediate.pending,towns:immediate.towns.length,
          storedToScratch:diffs(before,expected),scratchToUI:diffs(expected,immediate),whilePaused:diffs(immediate,observed),
          storedLedgerCount:before.ledger.length,importedLedgerCount:immediate.ledger.length};
      })()`);
      await shot('paused-wartorn-import');
      return result;
    });
    await check('FD-POST-03',async()=>{
      const values=await ev(`(()=>{
        __editor.open();
        const out={};
        for(const king of ['plant','fungus','animal']){
          document.querySelector('.ed [data-k="'+king+'"]').click();
          out[king]=[];
          for(const node of document.querySelectorAll('#edgrid [data-line]')){
            document.querySelector('#edgrid [data-line="'+node.dataset.line+'"]').click();
            out[king].push({part:node.dataset.line,buttons:[...document.querySelectorAll('.ed-btns button')].map(rbox),leftWidth:document.querySelector('.ed-left').clientWidth});
          }
        }
        return out;
      })()`);
      await shot('editor');
      await ev('__editor.close()');
      return values;
    });
    if(width<700) await check('FD-POST-04',async()=>{
      const read=()=>ev(`(()=>{
        const advice=document.querySelector('#advice'), a=rbox(advice);
        const candidates=[...document.querySelectorAll('#stage button,#stage summary,#minimap,#sheet')].filter(n=>!advice.contains(n));
        return {advice:a,text:advice.innerText,overlap:candidates.map(n=>({node:n.id||n.className,label:n.getAttribute('aria-label')||n.textContent.trim(),area:inter(a,rbox(n)),box:rbox(n)})).filter(x=>x.area>0),view:__sys().view,rail:document.querySelector('#stage').className};
      })()`);
      const resting=await read();await shot('next-resting');
      await ev(`document.querySelector('#play').click()`);await delay(800);
      const playing=await read();await shot('next-playing');
      await ev(`document.querySelector('#play').click()`);
      const toggle=await ev(`(()=>{const b=document.querySelector('.fr-railtoggle');if(!b||!rbox(b))return false;b.click();return true;})()`);
      await delay(350);
      const railToggled=toggle?await read():null;if(toggle)await shot('next-rail');
      return {resting,playing,railToggled};
    });
    if(checkout==='fd-ver-01'&&width<700)await check('longPress',async()=>{
      const targets=await ev(`(()=>{
        window.__sheet?.(null);
        const t=document.querySelector('.fr-railtoggle');if(t&&t.getAttribute('aria-expanded')==='false')t.click();
        return [...document.querySelectorAll('.fr-tool')].flatMap((n,index)=>{
          const r=rbox(n);if(!r||r.x<0||r.right>innerWidth||r.y<0||r.bottom>innerHeight)return [];
          const x=r.x+r.w/2,y=r.y+r.h/2;
          return [{index,x,y,label:n.getAttribute('aria-label'),tool:n.dataset.ftool,hit:n.contains(document.elementFromPoint(x,y)),disabled:n.disabled}];
        });
      })()`);
      const results=[];
      for(const target of targets){
        if(!target.hit||target.disabled){results.push({target});continue;}
        await ev(`window.fdPress=document.querySelectorAll('.fr-tool')[${target.index}]`);
        await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:target.x,y:target.y}]});
        await delay(575);
        const held=await ev(`({active:fdPress.classList.contains('lp'),content:getComputedStyle(fdPress,'::after').content})`);
        if(results.length===0)await shot('long-press');
        await send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});
        results.push({target,held,cleared:await ev("!fdPress.classList.contains('lp')")});
      }
      return results;
    });
    if(checkout==='fd-ver-01')await check('killConfirm',async()=>{
      return ev(`(()=>{
        window.__sheet?.(null);
        const b=document.querySelector('#tools [data-tool="kill"]');
        if(!b)throw Error('Kill control missing');
        const p=__planet, counts=()=>[p.species.length,p.fungi.length,p.animals.length,p.deadLines?.deathsTotal||0];
        const before=counts();
        b.click();
        const cancel=document.querySelector('.fr-confirm [data-cf="no"]');
        const focus=document.activeElement===cancel, prompt=cancel?.closest('.fr-confirm').innerText;
        cancel?.click();
        const afterCancel={armed:b.getAttribute('aria-pressed'),counts:counts()};
        b.click();
        document.querySelector('.fr-confirm [data-cf="yes"]')?.click();
        const armed=b.getAttribute('aria-pressed');
        if(armed==='true')b.click();
        return {before,prompt,focus,afterCancel,armed,afterArm:counts(),disarmed:b.getAttribute('aria-pressed')};
      })()`);
    });
    if(checkout==='fd-ver-01'&&width===1400)await check('importBoundary',async()=>ev(`(async()=>{
      const text=await fetch('/tests/fixtures/mature.s2w.txt').then(r=>r.text());
      const max=Saves.MAX_FILE;
      const sha=await Saves.open(text);
      const encoded=text.trim();
      const rows=[];
      for(const size of [max-1,max,max+1]){
        const value=encoded.slice(0,4)+' '.repeat(size-encoded.length)+encoded.slice(4);
        for(const type of ['paste','file']){
          try{const opened=await Saves.open(type==='paste'?value:new Blob([value]));rows.push({size,type,ok:true,summary:Saves.hash(opened.g)===Saves.hash(sha.g)});}
          catch(e){rows.push({size,type,error:e.message});}
        }
      }
      return rows;
    })()`));
    if(checkout==='fd-ver-01'||width===400)await check('toastMatrix',async()=>{
      const results=[];
      for(const [view,mode] of [['Map','surface'],['Globe','globe'],['Close-up','close'],['Solar system','system'],['Cells','cells']]){
        await ev(`(()=>{
          const button=document.querySelector('#views [data-v="'+${JSON.stringify(mode)}+'"]');
          if(!button)throw Error('View control missing');
          button.click();
        })()`);
        await delay(view==='Solar system'?4200:500);
        for(const kind of ['goal','life']){
        await ev(`__banner('Verified '+${JSON.stringify(kind)}+' banner in '+${JSON.stringify(view)}, ${JSON.stringify(kind)})`);
        await delay(425);
        const row=await ev(`(()=>{
          const toast=document.querySelector('.fr-banner.in'), box=rbox(toast);
          const controls=['#btn3d','#zin','#zout','#minimap','.fr-railtoggle','#advice','.fr-recent-btn','#views','.fr-layers'].map(sel=>({sel,box:rbox(document.querySelector(sel))}));
          return {banner:toast?.innerText,view:__sys().view,box,overlap:controls.filter(c=>inter(box,c.box)>0).map(c=>({sel:c.sel,area:inter(box,c.box)}))};
        })()`);
        results.push({...row,requestedView:view,kind});
        if(row.box)await shot('toast-'+view.toLowerCase().replace(' ','-')+'-'+kind);
        await delay(kind==='life'?5400:3600);
        }
      }
      return results;
    });
    log('pageErrors',errors);
  } finally {ws?.close();chrome.kill();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;server.close();});
