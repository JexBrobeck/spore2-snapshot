// P-A5 r2 section 3 (CLAUDE-R378): the page's completed-step rate per permitted speed, and the production-page confirmation.
// Probe only: it reads the page and presses the production controls; it changes no product file and writes nothing to the world,
// except in the planted control CONTROL=edited, which edits the loaded world on purpose so the step check can be seen to fail.
//
// Modes (env):
//   FX       settled | realms | mature (default mature)
//   MODE     rate (default) | confirm
//   SPEEDS   rate mode: the speeds to measure, default 1,4,16,64; each from a fresh load
//   SECS     rate mode: seconds sampled per speed, default 180; the mean is over seconds 30 to SECS
//   SPEED    confirm mode: the one speed to run at, default 64
//   CAPS     confirm mode: wall-clock cap in seconds, default 1200 (the playable window)
//   CONTROL  none (default) | stall (the clock is stalled after Play: the rate must fail) |
//            edited (the people's learning is set close to the expected skill before Play: the step check must fail)
// Runs, phone and desktop layouts (P-A5 r2 section 1):
//   FX=mature node tests/serve.js tests/v_a5_rate.js                       (400x850, DPR 2)
//   FX=mature W=1400 H=850 node tests/serve.js tests/v_a5_rate.js
//   FX=mature MODE=confirm SPEED=64 node tests/serve.js tests/v_a5_rate.js
//   FX=mature SPEEDS=64 SECS=60 CONTROL=stall node tests/serve.js tests/v_a5_rate.js     (must FAIL the rate)
//   FX=mature SPEEDS=64 SECS=60 CONTROL=edited node tests/serve.js tests/v_a5_rate.js    (must FAIL the step check)
//
// Expected values are Part 1 at the frozen pin 21abb50 on the page's own step path, r4 (CLAUDE-R424 F3): loop.js stepAll for the one
// claimed world, sliced half steps then Roamer.step(6) per whole step, with the roamer SAVED IN THE FIXTURE carried on as powers.js
// restoreGame does (part1page.js r2 and p1r2-*.txt in AI-COLLABORATION/duet/m3-fixture-inventory). r3's figures (pageR1*) came from a
// fresh new Roamer(p), which the page never makes after a load; nodeSkill/nodeSteps/nodeYear keep the first Part 1 (planet.step() alone).
// Each row: the fixture's sha256, its step_ at load, and the first new skill of ANY people after load, with that people and the steps to it.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const PART1 = {
  settled: { sha: 'ae9964246946508b2887c4ea8c96cebe589238c083689ef5c70b387d0dfa1961', step0: 2180, year0: 45, sp: 16, skill: 'healers', steps: 15558, year: 369, pageR1Steps: 9222, pageR1Year: 237, nodeSkill: 'writing', nodeSteps: 12198, nodeYear: 299 },
  realms: { sha: '43539b9b299693d51591b60e615245e72dd18257ab3aed5c179bcfe83fd8d65e', step0: 74036, year0: 1542, sp: 150, skill: 'healers', steps: 10042, year: 1751, pageR1Steps: 9082, pageR1Year: 1731, nodeSkill: 'healers', nodeSteps: 5867, nodeYear: 1664 },
  mature: { sha: 'a2649aaedbe243c39021ddd7540f4b156c9e5f415ec1cf597f4b2735a2af2bd6', step0: 7124, year0: 148, sp: 51, skill: 'writing', steps: 11191, year: 381, pageR1Steps: 9126, pageR1Year: 338, nodeSkill: 'healers', nodeSteps: 5000, nodeYear: 252 }
};
const WINDOW_S = 1200;
/* the planted control (r4): people 16 set to learn healers at 0.999. At 0.98 the plant is set aside at the next ten-year choice (spear) before
   it finishes, on all three fixtures, which is what ABACUS-R71 and R74 saw; at 0.999 healers lands within 11 steps of load on all three
   (part1page.js r2 notes in V_A5_RATE.md). People 16 is in every fixture. */
const PLANT = { sp: 16, skill: 'healers', prog: 0.999 };
module.exports = async (page, log) => {
  let pass = 0, fail = 0;
  const check = (n, ok, d) => { ok ? pass++ : fail++; log((ok ? 'PASS ' : 'FAIL ') + n + (d === undefined ? '' : ' ' + JSON.stringify(d))); };
  const wait = ms => page.waitForTimeout(ms);
  const FX = process.env.FX || 'mature', MODE = process.env.MODE || 'rate', CONTROL = process.env.CONTROL || 'none';
  const E = PART1[FX]; if (!E) throw new Error('FX must be settled, realms or mature');
  const layout = `${+process.env.W || 400}x${+process.env.H || 850}`;
  log(`A5 ${MODE} on ${FX}, layout ${layout}, control ${CONTROL}`);
  /* basis check first (GPT-R53 ruling 2): the exact fixture bytes are Part 1's */
  const text = fs.readFileSync(path.join(__dirname, 'fixtures', FX + '.s2w.txt'), 'utf8');
  const sha = crypto.createHash('sha256').update(fs.readFileSync(path.join(__dirname, 'fixtures', FX + '.s2w.txt'))).digest('hex');
  check('basis: the fixture bytes are the ones Part 1 measured', sha === E.sha, { want: E.sha, got: sha });
  const errs = []; page.on('pageerror', e => errs.push(String(e)));

  /* one fresh load: paused, the fixture applied, the expected start checked, then the speed set with the speed menu */
  async function freshLoad(speed) {
    await page.reload(); await page.waitForFunction(() => window.__planet && window.Saves && window.Clock && document.getElementById('play') && document.querySelector('.fr-speed [data-x]'), null, { timeout: 60000 });
    await page.evaluate(() => { if (window.__startScreen) __startScreen.close(); const w = document.getElementById('welcomeok'); if (w && !document.getElementById('welcome').hidden) w.click(); });
    const pause = () => page.evaluate(() => { const pl = document.getElementById('play'); if (pl.getAttribute('aria-pressed') === 'true') pl.click(); return pl.getAttribute('aria-pressed'); });
    await pause();
    await page.evaluate(async t => { Saves.apply(await Saves.open(t), 'A5 rate'); }, text);
    await wait(1500); await pause(); await wait(500);
    const s = await page.evaluate(sp => { const P = window.__planet, p = P.animals.find(a => a.id === sp);
      window.__a5 = { P, step0: P.step_, clock0: Clock.steps, known: p ? Object.keys(p.skills) : [], kin: Object.fromEntries(P.animals.filter(a => a.skills && Object.keys(a.skills).length).map(a => [a.id, Object.keys(a.skills)])), any: [], plantAtStep: undefined, samples: [], adv: null, prev: P.step_, frames: 0, replaced: false, backwards: false };
      return { step0: P.step_, year0: P.year, people: p ? p.name : null, known: window.__a5.known.length, paused: document.getElementById('play').getAttribute('aria-pressed') !== 'true' }; }, PLANT.sp); /* r4: Part 1's people may be born after load (mature 51, realms 150), so the load checks the planted control's people 16, present in all three */
    check(`load ${FX}: paused, people ${PLANT.sp} present, and the start is Part 1's (step_ ${E.step0}, year ${E.year0})`, s.paused && s.step0 === E.step0 && s.year0 === E.year0 && !!s.people, s);
    /* the speed, with the production speed menu (frame.js .fr-speed [data-x]); Saves.apply sets the fixture's own speed first, so this comes after it */
    const sp = await page.evaluate(x => { const b = document.querySelector(`.fr-speed [data-x="${x}"]`); if (b) b.click(); return { speed: Clock.speed, pressed: b ? b.getAttribute('aria-pressed') : null }; }, speed);
    check(`speed x${speed} set with the speed menu`, sp.speed === speed && sp.pressed === 'true', sp);
    if (CONTROL === 'edited') {
      /* PLANTED CONTROL: knowledge edited so the expected skill comes far sooner than Part 1 says; the step check must fail */
      const ed = await page.evaluate(o => { const p = __planet.animals.find(a => a.id === o.sp); if (!p) return null; p.learning = { id: o.skill, prog: o.prog }; return p.learning; }, PLANT);
      log('PLANTED CONTROL edited: learning set to ' + JSON.stringify(ed));
    }
  }
  /* the page-side watch: every animation frame reads step_, the people's skills and the planet's identity, so the step an advance is
     first seen at is bracketed between two frames; every second it keeps a wall-clock sample. It writes nothing to the world. */
  async function startWatch() {
    await page.evaluate(([psp, pskill]) => {
      const A = window.__a5, t0 = performance.now();
      A.year0 = A.P.year; A.t0 = t0; A.timer = setInterval(() => A.samples.push({ t: (performance.now() - t0) / 1000, s: A.P.step_ - A.step0 }), 1000);
      const f = () => { if (A.stop) return; A.frames++;
        if (window.__planet !== A.P) A.replaced = true;
        const s = A.P.step_; if (s < A.prev) A.backwards = true;
        if (A.plantAtStep === undefined && s > A.step0) { const p = A.P.animals.find(a => a.id === psp); A.plantAtStep = p ? { learning: p.learning ? { id: p.learning.id, prog: p.learning.prog } : null, has: !!p.skills[pskill] } : null; }
        /* r4 (CLAUDE-R421-F2): every people is watched and judged alike. A people's new skill counts when its record year is at or after the
           load year; a daughter people's inherited skills carry their old record years and are skipped. The first such skill on any people is
           the advance, bracketed by the two frames around it; later ones are kept, up to 16, as evidence. */
        for (const q of A.P.animals) { if (!q.skills) continue; const k0 = A.kin[q.id] || (A.kin[q.id] = []); const nu = [];
          for (const k of Object.keys(q.skills)) { if (k0.includes(k)) continue; k0.push(k); const r = q.skills[k]; if (r && r.year >= Math.floor(A.year0)) nu.push(k); }
          if (!nu.length) continue;
          const e = { sp: q.id, name: q.name, skills: nu, after: s - A.step0, before: A.prev - A.step0, year: A.P.year, t: (performance.now() - t0) / 1000, rec: q.skills[nu[0]] };
          if (!A.adv) A.adv = e; if (A.any.length < 16) A.any.push(e); }
        A.prev = s; requestAnimationFrame(f); };
      requestAnimationFrame(f);
    }, [PLANT.sp, PLANT.skill]);
  }
  const press = () => page.evaluate(() => { const pl = document.getElementById('play'); if (pl.getAttribute('aria-pressed') !== 'true') pl.click(); return pl.getAttribute('aria-pressed'); });
  const stall = () => page.evaluate(() => { /* PLANTED CONTROL: the clock no longer steps the world */ Clock.frame = () => 0; });
  const readWatch = () => page.evaluate(() => { const A = window.__a5; return { samples: A.samples, adv: A.adv, any: A.any, plantAtStep: A.plantAtStep, steps: A.P.step_ - A.step0, clockSteps: Clock.steps - A.clock0, replaced: A.replaced, backwards: A.backwards, frames: A.frames }; });
  const stopWatch = () => page.evaluate(() => { const A = window.__a5; A.stop = true; clearInterval(A.timer); const pl = document.getElementById('play'); if (pl.getAttribute('aria-pressed') === 'true') pl.click(); });
  /* the advance, if seen, must be Part 1's: the first new skill on ANY people is Part 1's people and skill, Part 1's step lies inside the
     two frames that bracket it, and its record year is Part 1's. r4 (CLAUDE-R421-F1): in the planted control an unseen advance FAILS, so
     the control cannot pass for a plain run; in other runs no advance passes only while Part 1's step has not been reached. */
  function judgeAdvance(tag, w) {
    if (!w.adv) {
      if (CONTROL === 'edited') { check(`${tag}: the planted advance was seen (people ${PLANT.sp} ${PLANT.skill}, early)`, false, { stepsFromLoad: w.steps, plantAtStep: w.plantAtStep }); return false; }
      check(`${tag}: no advance on any people before Part 1's step was reached`, w.steps < E.steps, { stepsFromLoad: w.steps, part1: E.steps });
      return false;
    }
    const ok = w.adv.sp === E.sp && w.adv.skills.length === 1 && w.adv.skills[0] === E.skill && w.adv.before < E.steps && E.steps <= w.adv.after && !!w.adv.rec && w.adv.rec.year === E.year;
    check(`${tag}: the advance is Part 1's (${E.skill} on people ${E.sp} at step ${E.steps} from load, year ${E.year})`, ok, w.adv);
    return ok;
  }
  function judgeIdentity(tag, w) {
    check(`${tag}: the world changed only by stepping (same planet, step_ never went back, every step_ is a clock step, within the one half step a frame may hold)`, !w.replaced && !w.backwards && Math.abs(w.steps - w.clockSteps) <= 1, { replaced: w.replaced, backwards: w.backwards, steps: w.steps, clockSteps: w.clockSteps });
  }
  /* the edited control is only a control if the plant is still there once the world steps: ABACUS-R71 saw no advance with it, so
     the first frame after Play reads the planted learning back, and a lost plant fails here instead of passing for a plain run */
  function judgePlant(tag, w) {
    if (CONTROL !== 'edited') return;
    const h = w.plantAtStep, ok = !!h && (h.has || (!!h.learning && h.learning.id === PLANT.skill));
    check(`${tag}: the planted ${PLANT.skill} learning on people ${PLANT.sp} held on the first stepped frame`, ok, h);
  }
  /* every new skill seen on any people, in order (the first is the advance judged above) */
  const logAny = (tag, w) => log(`${tag}: new skills on any people since load ${JSON.stringify(w.any)}`);
  const out = { fx: FX, layout, mode: MODE, control: CONTROL, part1: E, results: [] };

  if (MODE === 'rate') {
    const SECS = +process.env.SECS || 180, speeds = (process.env.SPEEDS || '1,4,16,64').split(',').map(Number);
    if (SECS <= 40) throw new Error('SECS must be over 40: the mean starts at second 30 and the narrowest window is 10 s');
    for (const x of speeds) {
      const e0 = errs.length;
      await freshLoad(x); await startWatch(); await press(); if (CONTROL === 'stall') { await stall(); log('PLANTED CONTROL stall: Clock.frame steps nothing'); }
      await wait(SECS * 1000 + 1500);
      const w = await readWatch(); await stopWatch();
      const S = w.samples.length ? w.samples : [{ t: 0, s: 0 }], at = sec => S.reduce((b, q) => (Math.abs(q.t - sec) < Math.abs(b.t - sec) ? q : b), S[0]);
      const a = at(30), b = at(SECS), mean = b.t > a.t ? (b.s - a.s) / (b.t - a.t) : 0;
      let minW = Infinity, minAt = null;
      for (const q of S) { if (q.t < 30 || q.t + 10 > SECS + 0.5) continue; const r = at(q.t + 10), v = r.t > q.t ? (r.s - q.s) / (r.t - q.t) : 0; if (v < minW) { minW = v; minAt = +q.t.toFixed(1); } }
      const need = E.steps / WINDOW_S, projected = mean > 0 ? E.steps / mean : Infinity;
      const res = { speed: x, samples: S.length, meanStepsPerSec: +mean.toFixed(3), min10sStepsPerSec: +minW.toFixed(3), min10sAt: minAt, asked: 4 * x,
        part1Steps: E.steps, projectedSeconds: +projected.toFixed(1), feasible: projected <= WINDOW_S, need: +need.toFixed(3), pageErrors: errs.slice(e0), frames: w.frames, adv: w.adv };
      out.results.push(res);
      log(`RATE x${x}: mean ${res.meanStepsPerSec} steps/s over s30-s${SECS}, narrowest 10 s ${res.min10sStepsPerSec} at s${minAt}; Part 1 needs ${res.need}; projected ${res.projectedSeconds} s, ${res.feasible ? 'feasible' : 'not feasible'} in this layout`);
      check(`x${x}: the clock advanced (a mean and every 10 s window above 0)`, mean > 0 && minW > 0 && minW !== Infinity && w.samples.length >= SECS - 2, { mean: res.meanStepsPerSec, min10s: res.min10sStepsPerSec, samples: S.length });
      check(`x${x}: no page errors in the window`, errs.length === e0, errs.slice(e0, e0 + 3));
      judgeIdentity(`x${x}`, w); judgePlant(`x${x}`, w); judgeAdvance(`x${x}`, w); logAny(`x${x}`, w);
    }
  } else if (MODE === 'confirm') {
    /* the full production-page confirmation (GPT-R53 ruling 3): from the frozen fixture at one speed to the recorded advance */
    const x = +process.env.SPEED || 64, CAP = +process.env.CAPS || WINDOW_S, e0 = errs.length;
    await freshLoad(x); await startWatch(); await press(); if (CONTROL === 'stall') { await stall(); log('PLANTED CONTROL stall: Clock.frame steps nothing'); }
    let w = null; const t0 = Date.now();
    while ((Date.now() - t0) / 1000 < CAP + 2) { await wait(1000); w = await readWatch(); if (w.adv) break; if (w.steps > E.steps + 480) break; }
    await stopWatch();
    const res = { speed: x, capSeconds: CAP, seconds: w.adv ? +w.adv.t.toFixed(1) : +((Date.now() - t0) / 1000).toFixed(1), stepsFromLoad: w.steps, adv: w.adv, pageErrors: errs.slice(e0) };
    out.results.push(res);
    log(`CONFIRM x${x}: ${w.adv ? 'advance ' + w.adv.skills.join(',') + ' on people ' + w.adv.sp + ' seen between steps ' + w.adv.before + ' and ' + w.adv.after + ' at ' + res.seconds + ' s' : 'no advance in ' + res.seconds + ' s'}`);
    check(`confirm x${x}: the advance was reached within ${CAP} s`, !!w.adv && w.adv.t <= CAP, { seconds: res.seconds, stepsFromLoad: w.steps });
    judgePlant(`confirm x${x}`, w); judgeAdvance(`confirm x${x}`, w); judgeIdentity(`confirm x${x}`, w); logAny(`confirm x${x}`, w);
    check(`confirm x${x}: no page errors`, errs.length === e0, errs.slice(e0, e0 + 3));
  } else throw new Error('MODE must be rate or confirm');
  log('A5 ' + JSON.stringify(out));
  log(pass + ' passed, ' + fail + ' failed');
  return { passed: pass, failed: fail };
};
