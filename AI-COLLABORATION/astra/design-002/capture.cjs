module.exports = async (page,log) => {
  let passed=0,failed=0;
  const check=(name,ok,detail='')=>{if(ok)passed++;else failed++;log(ok?'PASS':'FAIL',name,JSON.stringify(detail));};
  const ready=()=>page.waitForFunction(()=>window.__planet&&window.__startScreen&&window.__lsShell&&window.__save&&window.Saves);
  await ready();
  const fs=require('node:fs'),path=require('node:path');
  const {width,height}=page.viewportSize(), phone=height<=520||width<=520,rows=[];
  const save=name=>path.join(__dirname,width+'-'+name);
  async function capture(name){
    await page.waitForTimeout(650);
    const r=await page.evaluate(()=>{
      const map=document.querySelector('#map'), stage=document.querySelector('#stage');
      let points=0,hits=0;
      for(let y=5;y<innerHeight;y+=10)for(let x=5;x<innerWidth;x+=10){
        points++;if(document.elementFromPoint(x,y)===map)hits++;
      }
      const b=[...stage.querySelectorAll('button')].filter(el=>{
        const r=el.getBoundingClientRect();return r.width&&r.height&&el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
      });
      return {view:__sys().view,tray:__lsShell.openName(),tool:__sys().tool,phone:stage.classList.contains('ls-phone'),
        viewport:[innerWidth,innerHeight],points,hits,mapPct:+(100*hits/points).toFixed(1),buttons:b.length,
        small:b.filter(el=>el.offsetHeight<40||el.offsetWidth<40).length};
    });
    rows.push({name,...r});log(name,r.view,r.tray,r.mapPct,r.buttons,r.small);
    await page.screenshot({path:save(name+'.png'),scale:'css'});
  }
  await capture('start');
  const start=page.locator('.fr-start [data-act=start]');
  check('Start visible',await start.isVisible());
  if(await start.isVisible())await start.click({timeout:6000});
  await page.waitForFunction(()=>document.querySelector('#splash').hidden);
  await capture('first');
  await page.evaluate(async()=>{
    if(!document.querySelector('#welcome').hidden)document.querySelector('#welcomeok').click();
    document.querySelector('#views [data-v=surface]').click();
    Saves.apply(await Saves.open(await (await fetch('/tests/fixtures/mature.s2w.txt')).text()),'Review');
    if(playing)document.querySelector('#play').click();
    __lsShell.setTray(null);
  });
  await page.waitForTimeout(1600);
  await capture('surface');
  if(phone){
    for(const name of ['experiment','time','journal','atlas']){
      await page.locator('[data-dock='+name+']').click({timeout:4000});
      await capture(name);
    }
  }
  await page.evaluate(()=>{__lsShell.setTray(null);__sheet('game',true)});
  await capture('world');
  for(const v of ['close','cells']){
    await page.evaluate(v=>{__lsShell.setTray(null);document.querySelector('#views [data-v='+v+']').click()},v);
    await page.waitForTimeout(650);await capture(v);
    check('view '+v,rows.at(-1).view===v);
  }
  await page.evaluate(()=>Story.showUnrecorded('A notice with no recorded cause.'));
  await capture('why');
  fs.writeFileSync(save('review.json'),JSON.stringify(rows,null,2)+'\n');
  check('viewport',rows.every(r=>r.viewport[0]===width && r.viewport[1]===height && r.phone===phone));
  return {passed,failed};
};
