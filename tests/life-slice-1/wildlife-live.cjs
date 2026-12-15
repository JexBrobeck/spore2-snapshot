'use strict';
// node tests/life-slice-1/wildlife-live.cjs [touch]
// T38 support probe: the Wildlife lens over a RUNNING world and a PAUSED, progressed world.
// guide.cjs checks a paused world at year 1. This probe checks the boundary the game
// keeps for T37: opening Wildlife, using it, and closing it must not pause, change
// speed, change view, create a Close-up patch, or touch a paused world's save state.
// Offline local fixture only (the game page runs its normal clock).
const assert=require('node:assert/strict');
const {runGame,snapshot}=require('./game-fixture.cjs');
const {verifyGPU}=require('./browser.cjs');
const touch=process.argv[2]==='touch';
const results=[];
const check=(name,ok,detail)=>{
  results.push({name,ok:!!ok,detail:detail===undefined?'':String(detail)});
  if(!ok)throw new Error('FAIL '+name+(detail===undefined?'':': '+detail));
};
const ready=(p,key)=>p.waitForFunction(key=>{
  const i=__wildlife.info();
  return i?.visible&&i.displayed===key&&i.frame?.record===key;
},key,{timeout:12000});
const info=p=>p.evaluate(()=>__wildlife.info());
const world=p=>p.evaluate(()=>({play:document.getElementById('play').getAttribute('aria-pressed'),
  speed:Clock.speed,steps:Clock.steps,view:__sys().view,patch:!!window.__patch,
  covers:__wildlife.coversMap(),active:__wildlife.active(),owed:+Clock.owed.toFixed(4)}));
const waitSteps=(p,n,timeout=6000)=>p.waitForFunction(n=>Clock.steps>=n,n,{timeout});
async function test(p){
  p.setDefaultTimeout(9000);
  const act=s=>touch?p.tap(s):p.click(s);
  const tray=async name=>{if(touch)await act('[data-dock="'+name+'"]');};
  const closeTray=async()=>{if(touch)await p.evaluate(()=>window.__sheet&&window.__sheet(null));};
  const setPlaying=async on=>{
    if(touch)await tray('time');
    await act('#play');
    await closeTray();
    await p.waitForFunction(v=>document.getElementById('play').getAttribute('aria-pressed')===v,on?'true':'false',{timeout:3000});
  };
  const openWildlife=async()=>{await tray('atlas');await act('#watchLife');};
  const leave=async()=>{if(touch)await act('#wl-back');else await p.keyboard.press('Escape');
    await p.waitForFunction(()=>!__wildlife.active());};

  // 1. Paused start at year 1, nothing open, no patch.
  let w=await world(p);
  check('starts paused at x1 on the surface with no patch',w.play==='false'&&w.speed===1&&w.steps===0&&w.view==='surface'&&!w.patch&&!w.active&&!w.covers);

  // 2. Run the world, then count explicit __draw calls.
  await setPlaying(true);
  await waitSteps(p,3,5000);
  await p.evaluate(()=>{
    const d=window.__draw; window.__drawCount=0;
    window.__draw=()=>{window.__drawCount++;return d();};
  });

  // 3. Open Wildlife while the world runs. Opening must not pause it or change the view or speed.
  const opening=await world(p);
  await openWildlife();
  await ready(p,'guide/0/32');
  const first=await info(p);
  verifyGPU(first.gpu);
  check('opens on the worker backend',first.workerFailed===false,first.workerFailed);
  w=await world(p);
  check('opening keeps playing at the surface on x1',w.play==='true'&&w.view==='surface'&&w.speed===1&&w.active&&w.covers);
  check('opening creates no Close-up patch',w.patch===false);
  check('the world clock keeps running under Wildlife',await p.waitForFunction(n=>Clock.steps>=n,w.steps+4,{timeout:5000}).then(()=>true).catch(()=>false),'steps '+w.steps);

  // 4. Interact while the world runs: motion, trace, related site, orbit, pick, vary, scrub.
  if(first.animating)await act('#wl-motion');
  await act('#wl-trace');
  check('trace marks the rule',(await info(p)).trace===true);
  await act('#wl-related button:nth-child(2)');
  check('related link picks site 19',(await info(p)).site===19);
  await act('#wl-prev');
  check('previous site returns to 18',(await info(p)).site===18);
  const box=await p.locator('#wl-canvas').boundingBox(),x=box.x+box.width/2,y=box.y+box.height/2;
  if(!touch){
    await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+110,y+15,{steps:4});await p.mouse.up();
    check('drag turns the example camera',(await info(p)).view.yaw!==first.view.yaw);
    await p.mouse.click(x,y);
    check('a pick on the geometry selects a site',(await info(p)).site!==18);
  }
  await act('[data-form="1"]');await ready(p,'guide/1/32');
  check('form switch loads Current',(await info(p)).frame.sites===44);
  await act('[data-form="0"]');await ready(p,'guide/0/32');
  await p.locator('#wl-age').fill('13');await ready(p,'guide/0/13');
  check('scrub to step 13 shows 19 sites or more',(await info(p)).frame.sites>=19);
  await p.locator('#wl-age').fill('32');await ready(p,'guide/0/32');
  w=await world(p);
  check('all interactions keep play, view, speed and no patch',w.play==='true'&&w.view==='surface'&&w.speed===1&&!w.patch);
  check('clock advanced during interactions',w.steps>opening.steps,'from '+opening.steps+' to '+w.steps);

  // 5. The Wildlife speed selector drives the world clock.
  await p.selectOption('#wl-speed','16');
  await p.waitForFunction(()=>Clock.speed===16,{timeout:3000});
  const at16=await world(p);
  check('wildlife speed selector sets x16 while playing',at16.speed===16&&at16.play==='true'&&at16.view==='surface');
  check('x16 advances at least 8 steps',await p.waitForFunction(n=>Clock.steps>=n,at16.steps+8,{timeout:5000}).then(()=>true).catch(()=>false));
  await p.selectOption('#wl-speed','1');
  await p.waitForFunction(()=>Clock.speed===1,{timeout:3000});

  // 6. Pause and resume from the Wildlife bar.
  await act('#wl-run');
  await p.waitForFunction(()=>document.getElementById('play').getAttribute('aria-pressed')==='false',{timeout:3000});  await p.waitForTimeout(450);
  const paused0=await p.evaluate(()=>Clock.steps);
  await p.waitForTimeout(650);
  const paused1=await p.evaluate(()=>Clock.steps);
  check('pause from Wildlife stops the world clock',paused1===paused0,paused0+' -> '+paused1);
  await act('#wl-run');
  await p.waitForFunction(()=>document.getElementById('play').getAttribute('aria-pressed')==='true',{timeout:3000});
  check('play from Wildlife resumes the world clock',await waitSteps(p,paused1+2,5000).then(()=>true).catch(()=>false));

  // 7. Exit returns to the same live world and frees its GL objects.
  const drawsBefore=(await p.evaluate(()=>window.__drawCount));
  await leave();
  const off=await info(p);
  w=await world(p);
  check('exit keeps playing at the surface on x1 with no patch',w.play==='true'&&w.view==='surface'&&w.speed===1&&!w.patch&&!w.covers&&!w.active);
  check('exit releases every GL object',off.memory.geometries+off.memory.textures+off.memory.programs===0,JSON.stringify(off.memory));
  check('builds equal releases',off.builds===off.releases,off.builds+'/'+off.releases);
  check('exit requests a map redraw',(await p.evaluate(()=>window.__drawCount))>drawsBefore);
  check('the world keeps running after exit',await p.waitForFunction(n=>Clock.steps>=n,w.steps+2,{timeout:5000}).then(()=>true).catch(()=>false));

  // 8. Pause on the progressed world, then check a whole Wildlife visit leaves the save state identical.
  await setPlaying(false);
  await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  const frozen=await p.evaluate(snapshot);
  await openWildlife();await ready(p,'guide/0/32');
  if((await info(p)).animating)await act('#wl-motion');
  await act('#wl-trace');await act('#wl-related button:nth-child(2)');
  await act('[data-form="2"]');await ready(p,'guide/2/32');
  await p.locator('#wl-age').fill('6');await ready(p,'guide/2/6');
  await act('[data-form="0"]');await ready(p,'guide/0/32');
  const held=await world(p);
  check('a paused world stays paused under Wildlife',held.play==='false'&&held.steps===frozen.clock);
  await leave();
  const after=await p.evaluate(snapshot);
  check('paused save state is identical after the visit',JSON.stringify(after)===JSON.stringify(frozen),JSON.stringify(frozen)+' vs '+JSON.stringify(after));
  const closed=await info(p);
  check('the second visit also releases every GL object',closed.memory.geometries+closed.memory.textures+closed.memory.programs===0&&closed.builds===closed.releases);

  return {mode:touch?'touch':'desktop',viewport:touch?'400x820':'1400x850',gpu:first.gpu,backend:first.workerFailed?'fallback':'worker',
    clock:{firstRunFrom:opening.steps,firstRunTo:w.steps},frozen,after,bank:off.bank,builds:off.builds,releases:off.releases,
    checks:{passed:results.length,failed:0},results};
}
runGame(test,{width:touch?400:1400,height:touch?820:850,touch,motion:touch?'reduce':'no-preference'})
  .then(r=>console.log(JSON.stringify(r,null,2))).catch(e=>{console.error(e.stack||e);process.exitCode=1;});
