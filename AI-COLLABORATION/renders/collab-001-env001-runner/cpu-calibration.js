module.exports=async(page,log)=>{
  await page.goto('about:blank');
  const cdp=await page.context().newCDPSession(page);
  const kernel=()=>page.evaluate(()=>{
    const start=performance.now();
    let acc=733;
    for(let i=0;i<15_000_000;i++)acc=Math.imul(acc^(acc>>>13),1103515245)+12345|0;
    return {elapsed:performance.now()-start,acc};
  });
  try {
    await cdp.send('Emulation.setCPUThrottlingRate',{rate:1});
    await kernel();
    const normal=[];
    for(let i=0;i<3;i++)normal.push(await kernel());
    await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
    const throttled=[];
    for(let i=0;i<3;i++)throttled.push(await kernel());
    const middle=xs=>xs.map(x=>x.elapsed).sort((a,b)=>a-b)[1];
    const ratio=middle(throttled)/middle(normal);
    const valid=normal.concat(throttled).every(x=>x.acc===normal[0].acc)&&ratio>2;
    log(JSON.stringify({normal,throttled,ratio}));
    return {passed:Number(valid),failed:Number(!valid)};
  } finally {
    await cdp.send('Emulation.setCPUThrottlingRate',{rate:1});
    await cdp.detach();
  }
};
