'use strict';
// Own the full headless Chrome for Testing process and its temporary profile.
// No remote port. Default automation focus emulation can mask visibility changes.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {spawn,execFileSync}=require('node:child_process');
const {once}=require('node:events');
const {browserConfig}=require('./browser.cjs');
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));

async function runChrome(run){
  const {options,descriptor}=browserConfig('cft');
  const base=fs.realpathSync(os.tmpdir());
  const profile=fs.mkdtempSync(path.join(base,'t36-cft-'));
  const cp=spawn(options.executablePath,[
    '--headless=new','--remote-debugging-pipe','--no-first-run','--no-default-browser-check',
    '--disable-background-networking','--disable-extensions','--user-data-dir='+profile,
    ...options.args,'about:blank'
  ],{windowsHide:true,stdio:['ignore','ignore','ignore','pipe','pipe']});
  const exit=once(cp,'exit');
  const pending=new Map(),exceptions=[];
  let sequence=0,buffer='',workerSession;
  cp.stdio[4].setEncoding('utf8').on('data',chunk=>{
    const frames=(buffer+chunk).split('\0');
    buffer=frames.pop();
    for(const frame of frames){
      const message=JSON.parse(frame);
      if(message.method==='Target.attachedToTarget'&&message.params.targetInfo.type==='worker')
        workerSession=message.params.sessionId;
      if(message.method==='Runtime.exceptionThrown'){
        const detail=message.params.exceptionDetails;
        exceptions.push(detail.exception?.description||detail.text);
      }
      if(message.id)pending.get(message.id)?.(message);
    }
  });
  function call(method,params={},sessionId){
    return new Promise((resolve,reject)=>{
      const id=++sequence;
      const timeout=setTimeout(()=>{pending.delete(id);reject(Error(method+' timeout'));},method==='Runtime.evaluate'?200000:20000);
      pending.set(id,msg=>{
        clearTimeout(timeout);pending.delete(id);
        if(msg.error)reject(Error(method+' '+msg.error.message));
        else resolve(msg.result);
      });
      cp.stdio[3].write(JSON.stringify({id,method,params,sessionId})+'\0');
    });
  }
  try{
    const {product}=await call('Browser.getVersion');
    const {targetInfos}=await call('Target.getTargets');
    const {targetId}=targetInfos.find(t=>t.type==='page');
    const {sessionId}=await call('Target.attachToTarget',{targetId,flatten:true});
    const send=(method,params)=>call(method,params,sessionId);
    const {windowId}=await call('Browser.getWindowForTarget',{targetId});
    const windowState=state=>call('Browser.setWindowBounds',{windowId,bounds:{windowState:state}});
    const viewport=(width=1400,height=850)=>send('Emulation.setDeviceMetricsOverride',
      {width,height,deviceScaleFactor:1,mobile:false});
    const evaluate=async expression=>{
      const {result,exceptionDetails}=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});
      if(exceptionDetails)throw Error(exceptionDetails.exception?.description||exceptionDetails.text);
      return result.value;
    };
    const until=async expression=>{
      const start=Date.now();
      do{
        if(await evaluate(expression))return;
        await wait(35);
      }while(Date.now()-start<12000);
      throw Error('timed out waiting for '+expression);
    };
    // Query only this disposable browser. Summed working sets can include shared pages.
    async function memory(){
      if(process.platform!=='win32')return null;
      const {processInfo}=await call('SystemInfo.getProcessInfo');
      const ids=processInfo.map(p=>p.id).filter(n=>Number.isSafeInteger(n)&&n>0);
      const cmd='$p=Get-Process -Id '+ids.join(',')+' -ErrorAction SilentlyContinue;'+
        '[pscustomobject]@{processes=$p.Count;workingSet=($p.WorkingSet64|Measure-Object -Sum).Sum;'+
        'privateBytes=($p.PrivateMemorySize64|Measure-Object -Sum).Sum}|ConvertTo-Json -Compress';
      const values=execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-Command',cmd],
        {encoding:'utf8',windowsHide:true,timeout:15000});
      return {...JSON.parse(values),expected:ids.length};
    }
    await viewport();
    await send('Runtime.enable');
    await send('Page.enable');
    await send('Target.setAutoAttach',{autoAttach:true,waitForDebuggerOnStart:false,flatten:true});
    await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
    return await run({descriptor,product,send,evaluate,until,viewport,windowState,memory,exceptions,
      graphics:(method,args)=>call('Runtime.'+method,args,workerSession||sessionId)});
  }finally{
    if(cp.exitCode===null)await call('Browser.close').catch(()=>cp.kill());
    await exit;
    const actual=fs.realpathSync(profile);
    if(actual!==profile||path.dirname(actual)!==base||!/^t36-cft-[a-z0-9]{6}$/i.test(path.basename(actual)))
      throw Error('unexpected temporary profile path');
    fs.rmSync(actual,{recursive:true,maxRetries:5,retryDelay:150});
  }
}
module.exports={runChrome,wait};
