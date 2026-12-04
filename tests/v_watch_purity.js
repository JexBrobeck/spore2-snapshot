'use strict';
module.exports = async (page, log) => {
  let passed=0,failed=0;
  const check=(name,ok,details)=>{ok?passed++:failed++;log((ok?'PASS ':'FAIL ')+name+' — '+JSON.stringify(details));};
  await page.waitForFunction(()=>window.__save && window.__sys && window.Cells && window.CloseUp);
  async function run(watch) {
    return await page.evaluate(async watch=>{
      const q=s=>document.querySelector(s);
      const view=name=>q('#views [data-v="'+name+'"]').click();
      const state=()=>Saves.hash({x:__planet.snapshot()});
      q('#welcomeok')?.click();
      if(q('#play').getAttribute('aria-pressed')==='true')q('#play').click();
      view('surface');
      Saves.apply(await Saves.open(await fetch('/tests/fixtures/mature.s2w.txt').then(r=>r.text())),'watch purity');
      if(q('#play').getAttribute('aria-pressed')==='true')q('#play').click();
      const initial=state();
      let waves=0, cellsTime=0;
      if(watch){
        view('close');
        const p=__sys().patch,sp=__planet.animals.find(a=>a.id===12);
        p.lineages=[sp];p.agents=[];
        for(let i=0;i<4;i++){p.spawn(sp);const a=p.agents.at(-1);a.x=50+i*110;a.y=130;a.e=a.max*.9;a.talkCool=10;}
        for(let i=0;i<3;i++){
          for(let j=0;j<3;j++)p.agents[j].insight='tools';
          p.t=2+91*i;
          p.step(.01);
        }
        waves=p.took;
        view('surface');
        for(let i=0;i<3;i++){
          view('cells');
          if(i===2){
            const stage=window.__stage;
            for(let j=0;j<2400;j++)stage.step(.05);
            cellsTime=stage.t;
          }
          view('surface');
        }
      }
      const afterWatching=state(), random=Saves.hash({x:__planet.rs});
      __runSteps(48);
      return {initial,afterWatching,random,final:state(),waves,cellsTime};
    },watch);
  }
  const control=await run(false), observed=await run(true);
  check('Three real Close-up insight-processing waves executed',observed.waves===3,observed.waves);
  check('Three Cells entries and 120 simulated seconds executed',observed.cellsTime>=119.99,observed.cellsTime);
  check('Watching both views preserves the authoritative snapshot and RNG',control.initial===observed.initial&&observed.initial===observed.afterWatching&&control.random===observed.random,observed);
  check('Watched and unwatched continuations match after 48 successful steps',control.final===observed.final,{control:control.final,observed:observed.final});
  const interaction=await page.evaluate(async ()=>{
    const q=s=>document.querySelector(s);
    q('#views [data-v="surface"]').click();
    Saves.apply(await Saves.open(await fetch('/tests/fixtures/mature.s2w.txt').then(r=>r.text())),'watch purity interaction');
    q('#views [data-v="close"]').click();
    const p=__sys().patch, sp=__planet.animals.find(a=>a.id===12);
    p.lineages=[sp];p.agents=[];p.selected=null;
    for(let i=0;i<4;i++){p.spawn(sp);const a=p.agents.at(-1);a.x=50+i*110;a.y=130;a.e=a.max*.9;a.talkCool=10;a.insight=i<3?'tools':null;}
    p.t=2;p.step(.01);patchCard();
    const button=q('[data-intervene]');
    const before=Saves.hash({x:__planet.snapshot()});
    if(button)button.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));
    return {button:!!button,pending:p.pendingIdeas?.size,project:sp.learning?.id,advanced:Saves.hash({x:__planet.snapshot()})!==before};
  });
  check('Intervene is available without a selected creature and commits the idea',interaction.button&&interaction.pending===0&&interaction.project==='tools'&&interaction.advanced,interaction);
  const story=await page.evaluate(async ()=>{
    const q=s=>document.querySelector(s);
    q('#views [data-v="surface"]').click();
    Saves.apply(await Saves.open(await fetch('/tests/fixtures/mature.s2w.txt').then(r=>r.text())),'predation control');
    q('#views [data-v="close"]').click();
    const patch=__sys().patch;
    const sp=__planet.animals.find(a=>a.skills?.language && __planet.settlements.some(town=>town.sp===a.id));
    patch.agents=[];patch.selected=null;
    patch.spawn(sp);patch.spawn(sp);
    const [victim,witness]=patch.agents;
    witness.x=victim.x;witness.y=victim.y;
    const before=JSON.stringify(sp.memory);
    patch.die(victim,'caught by a test predator');
    const stayedLocal=JSON.stringify(sp.memory)===before;
    patchCard();
    const button=q('[data-intervene]');
    const offered=!!button && /share a story of a hunt/.test(button.parentElement.textContent);
    button?.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));
    return {offered,stayedLocal,shared:JSON.stringify(sp.memory)!==before,pending:patch.hasPendingPredationMemory};
  });
  check('WP-F04 a witnessed story is offered without selection and written only on Intervene',
    story.offered&&story.stayedLocal&&story.shared&&!story.pending,story);
  return {passed,failed};
};
