'use strict';

module.exports = async (page, log) => {
  let passed = 0, failed = 0;
  const check = (name, ok, details) => {
    ok ? passed++ : failed++;
    log((ok ? 'PASS ' : 'FAIL ') + name + ' — ' + JSON.stringify(details));
  };
  await page.waitForFunction(() => window.__test && window.__save && window.Story && window.Goals);
  await page.evaluate(async () => {
    const q = s => document.querySelector(s);
    window.watchQual = {
      q,
      view: name => q('#views [data-v="' + name + '"]').click(),
      play: () => q('#play').getAttribute('aria-pressed') === 'true',
      fixture: await fetch('/tests/fixtures/mature.s2w.txt').then(r => {
        if (!r.ok) throw new Error('Missing mature fixture');
        return r.text();
      }),
    };
    const W = window.watchQual;
    W.reset = async () => {
      if (W.play()) q('#play').click();
      W.view('surface');
      Saves.apply(await Saves.open(W.fixture), 'watch qualification');
      Goals.setOn(false);
      if (W.play()) q('#play').click();
    };
    W.state = () => ({
      hash: Saves.hash(Saves.snapshot()),
      bank: __sys().bank,
      rng: Array.from(__planet.rs),
      planetStep: __planet.step_,
      clockSteps: Clock.steps,
      systemTime: __sys().system.t,
    });
    W.tick = () => new Promise(resolve => requestAnimationFrame(resolve));
    q('#welcomeok')?.click();
    await W.reset();
  });
  const passive = await page.evaluate(async () => {
    const W = window.watchQual, { q } = W, p = __planet;
    const before = W.state(), visits = [], why = [], panels = [];
    const openWhy = async (selector, type, id) => {
      await W.tick(); // The production MutationObserver decorates newly opened cards.
      const whySheet = '.st-why[aria-label="Why?"]';
      const overlay = q(whySheet);
      if (overlay && !overlay.hidden) throw new Error('Prior Why sheet is still open');
      q(selector)?.click();
      const sheet = q(whySheet), subject = window.__lastWhy?.sub;
      const matched = !!sheet && !sheet.hidden && subject?.type === type && subject?.id === id;
      why.push({ type, id, matched });
      sheet?.querySelector('.st-close')?.click();
    };
    const watch = async (k, sp, town) => {
      // Point the real Close-up control at the selected map tile without screen-coordinate ambiguity.
      probeAt = { i: k % p.W, j: Math.floor(k / p.W) };
      W.view('close');
      const patch = __sys().patch, t0 = patch.t;
      let witnessed = false;
      if (town) {
        const [victim, witness] = patch.agents.filter(a => a.alive && a.sp === sp);
        if (!witness) throw new Error('Town visit lacks two residents');
        witness.x = victim.x;
        witness.y = victim.y;
        patch.die(victim, 'caught by the qualification predator');
        witnessed = !victim.alive && patch.traumas > 0 && patch.hasPendingPredationMemory;
      }
      for (let i = 0; i < 900; i++) {
        patch.step(0.05);
        if (i % 150 === 149) {
          patchCard();
          await W.tick();
        }
      }
      visits.push({ k: patch.k, expected: k, lineage: sp.id, town: town?.id,
        exposed: patch.lineages.includes(sp), witnessed, seconds: patch.t - t0 });
      W.view('surface');
    };

    for (const id of [12, 13, 15]) {
      const sp = p.animals.find(a => a.id === id);
      const k = sp.cover.indexOf(Math.max(...sp.cover));
      await watch(k, sp);
      __test.openOrg(id);
      await openWhy('#ochead .st-wb', 'animal', id);
    }
    for (const town of p.settlements.slice(0, 3)) {
      await watch(town.k, p.animals.find(sp => sp.id === town.sp), town);
      __test.openTown(town.id);
      await openWhy('#legend .st-wb', 'town', town.id);
      W.view('surface');
    }
    for (const name of ['tools', 'life', 'planet', 'peoples', 'powers', 'game']) {
      q('#tabs [data-tab="' + name + '"]').click();
      await W.tick();
      const panel = q('[data-tabpanel="' + name + '"]');
      panel.scrollTop = panel.scrollHeight;
      await W.tick();
      panels.push({ name, open: !panel.hidden && q('#tabs [data-tab="' + name + '"]').getAttribute('aria-selected') === 'true' });
      __sheet(null);
    }
    return { before, after: W.state(), visits, why, panels, paused: !W.play() };
  });
  check('Paused watch traversed three lineage and three town close-ups for 270 local seconds',
    passive.paused && passive.visits.length === 6 &&
    passive.visits.every(v => v.k === v.expected && v.exposed && v.seconds >= 44.99) &&
    passive.visits.filter(v => v.town && v.witnessed).length === 3, passive.visits);
  check('All six panels and six fresh Why sheets opened on their expected subjects',
    passive.why.length === 6 && passive.why.every(w => w.matched) &&
    passive.panels.length === 6 && passive.panels.every(p => p.open), { why: passive.why, panels: passive.panels });
  const { before, after } = passive;
  check('Whole-world Saves.hash(Saves.snapshot()) stayed exact', before.hash === after.hash, [before.hash, after.hash]);
  check('Exact energy and per-word planet RNG stayed unchanged',
    Object.is(before.bank, after.bank) && JSON.stringify(before.rng) === JSON.stringify(after.rng),
    { bank: [before.bank, after.bank], rng: [before.rng, after.rng] });
  check('No planet, system or clock steps elapsed during passive watch',
    before.planetStep === after.planetStep && Object.is(before.systemTime, after.systemTime) &&
    before.clockSteps === after.clockSteps, { before, after });

  async function playArm(suppress) {
    await page.evaluate(async suppress => {
      const W = window.watchQual, { q } = W;
      await W.reset();
      const p = __planet, sp = p.animals.find(a => a.id === 12);
      const town = p.settlements[0], speaker = p.animals.find(a => a.id === town.sp);
      const roamer = new CloseUp.Roamer(p);
      const patch = new CloseUp.Patch(p, town.k);
      roamer.patch = patch;
      __test.roamers.set(p, roamer);
      patch.lineages = [sp, speaker];
      patch.agents = [];
      for (let i = 0; i < 4; i++) {
        patch.spawn(sp);
        const a = patch.agents.at(-1);
        Object.assign(a, { x: 50 + i * 110, y: 130, e: a.max * 0.9, talkCool: 10, insight: i < 3 ? 'tools' : null });
      }
      patch.spawn(speaker);
      patch.spawn(speaker);
      const [victim, witness] = patch.agents.slice(-2);
      victim.x = witness.x = 60;
      victim.y = witness.y = 80;
      const reason = 'caught by the autonomous qualification predator';
      const story = 'the tale of #' + victim.id + ', ' + reason;
      sp.learning = { id: 'tools', prog: 0.11 };
      patch.t = 2;
      const initial = { progress: sp.learning.prog, story: !!speaker.memory?.some(m => m.text === story), step: p.step_,
        time: __sys().system.t, bank: __sys().bank, hash: W.state().hash, clock: Clock.steps };
      let attempted = 0, completed = 0, roamCalls = 0, events = 0;
      const localStep = patch.step;
      patch.step = function (dt) {
        if (events++ === 0) this.die(victim, reason);
        return localStep.call(this, dt);
      };
      const roamStep = roamer.step;
      roamer.step = function (n) {
        roamCalls++;
        if (!suppress) return roamStep.call(this, n);
      };
      const frame = Clock.frame;
      Clock.setSpeed(1);
      Clock.idle();
      Clock.frame = step => frame(() => {
        if (completed === 8) return false;
        attempted++;
        const result = step();
        if (result !== false) completed++;
        return result;
      });
      W.active = { result: null };
      q('#play').click();
      const finish = () => {
        if (completed < 8) return requestAnimationFrame(finish);
        q('#play').click();
        Clock.frame = frame;
        delete patch.step;
        delete roamer.step;
        W.active.result = { initial, attempted, completed, roamCalls, events, took: patch.took, traumas: patch.traumas,
          final: { progress: sp.learning?.prog, project: sp.learning?.id, story: !!speaker.memory?.some(m => m.text === story),
            step: p.step_, time: __sys().system.t, bank: __sys().bank, clock: Clock.steps }, suppressed: suppress };
      };
      requestAnimationFrame(finish);
    }, suppress);
    await page.waitForFunction(() => window.watchQual.active.result !== null);
    return page.evaluate(() => window.watchQual.active.result);
  }
  const active = await playArm(false);
  const control = await playArm(true);
  const matched = [active, control].every(r => r.completed === 8 && r.roamCalls === 8 &&
    r.final.step - r.initial.step === 8 && r.final.clock - r.initial.clock === 8 &&
    r.final.time > r.initial.time) &&
    active.initial.hash === control.initial.hash && active.attempted === control.attempted &&
    active.final.time === control.final.time && Object.is(active.final.bank, control.final.bank) &&
    !active.initial.story && !control.initial.story;
  check('Real running clock completed eight matched steps with the same Roamer calls', matched, { active, control });
  check('Only the active autonomous Roamer advanced research and wrote the witnessed memory',
    matched && active.events > 0 && active.took === 1 && active.traumas > 0 &&
    active.final.project === 'tools' && active.final.progress > active.initial.progress && active.final.story &&
    control.events === 0 && control.took === 0 && control.final.progress === control.initial.progress && !control.final.story,
    { active, control });
  return { passed, failed };
};
