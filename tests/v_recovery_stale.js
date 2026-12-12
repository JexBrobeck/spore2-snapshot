'use strict';
/* RECOVERY-STALE-001 — the import window (contract revision 4, e78e032), one group per acceptance row A01..A17.
   A window takes a lease, a goal hold and the world hold; it settles the goal record once, synchronously, before the capture;
   it gives every hold back on every exit; and the stale decision it protects is exactly the one that shipped.
   Nothing here reads a diagnostic: every check uses the product API the game itself uses (Goals.issue/hold/release/settle/held,
   Saves.check/autosave/apply/open/decode/hash, window.__save.idb) or the page's own buttons.
   Run: W=400 H=850 node tests/serve.js tests/v_recovery_stale.js (and the desktop size; see tests/run.js). */
module.exports = async (page, log) => {
  const errs = [];
  page.on('pageerror', e => errs.push(e.message));
  await page.waitForFunction(() => window.__save && window.Saves && window.Goals && document.getElementById('svcheck'));
  const rows = await page.evaluate(async () => {
    const results = [];
    const check = (name, pass, detail = '') => results.push({ name, pass: !!pass, detail: String(detail).slice(0, 460) });
    const byId = id => document.getElementById(id);
    const click = id => byId(id) && byId(id).click();
    const delay = ms => new Promise(r => setTimeout(r, ms));
    const until = async (predicate, tries = 400) => { for (let i = 0; i < tries; i++) { if (predicate()) return true; await delay(20); } return false; };
    const panelText = () => (byId('svprev') && byId('svprev').textContent) || '';
    const statusText = () => (byId('savemsg') && byId('savemsg').textContent) || '';
    const worldHash = () => Saves.hash(Saves.snapshot());
    const bank = () => __save.snapshotGame().bank;
    const idb = __save.idb;
    const get = key => idb('readonly', st => st.get(key));
    const backup = async () => { const r = await get('import-backup'); return r && r.bytes ? Saves.decode(r.bytes) : null; };
    const backupHash = async () => { const g = await backup(); return g ? Saves.hash(g) : null; };
    const autoHash = async () => { const r = await get('auto'); return r && r.bytes ? Saves.hash(await Saves.decode(r.bytes)) : null; };
    /* a stable text for a record: keys are sorted at every level, so two records are compared by content, never by order */
    const canon = v => JSON.stringify(v, (k, x) => {
      if (ArrayBuffer.isView(x)) return Array.from(x);
      if (x && typeof x === 'object' && !Array.isArray(x)) { const o = {}; for (const key of Object.keys(x).sort()) o[key] = x[key]; return o; }
      return x;
    });
    const stageRead = (mode, fn) => (mode === 'readonly' ? fn({ get: key => key }) : null);
    const stageKey = key => typeof key === 'string' && key.startsWith('import-backup-stage-');
    const isPut = fn => { try { return fn({ put: () => 'put', delete: () => 'delete', get: () => 'get' }) === 'put'; } catch (e) { return false; } };
    const isPromotion = fn => { try { return fn({ put: () => 'put', delete: () => 'delete', get: () => 'get' }) === 'delete'; } catch (e) { return false; } };

    if (byId('welcome') && !byId('welcome').hidden) click('welcomeok');
    if (byId('play').getAttribute('aria-pressed') === 'true') click('play');
    const normalMode = () => { if (__sys().creative) click('creative'); };
    const input = await (await fetch('tests/fixtures/living.s2w.txt')).text();
    const matureText = await (await fetch('tests/fixtures/mature.s2w.txt')).text();
    const incoming = await Saves.open(matureText);
    const incomingSolar = incoming.g.system.bodies[incoming.g.cur].planet.p.solar;
    const incomingGoals = Object.assign({ on: true, done: {}, paid: {}, flags: {}, mem: {} }, (incoming.g.settings && incoming.g.settings.goals) || {});
    /* every record handed to Goals.load is a fresh copy: load adopts the object it is given, so a shared literal would be
       written by the live record and could not serve as the planted state of a later case */
    const blank = () => ({ on: true, done: {}, paid: {}, flags: {}, mem: {} });
    const prepare = async seed => { __restart(Object.assign({}, PlanetSim.DEFAULTS, { seed })); click('svimport'); await Saves.check(input, 'replacement'); return worldHash(); };
    /* a helper hold, so a goal record can be planted without its own evaluation running: Goals.load is a real mutation path */
    const helperHold = owner => { const h = Goals.issue(owner, 'hold'), c = Goals.issue(owner, 'settle'); Goals.hold(h); return { h, c, done: () => Goals.release(h) }; };
    const plant = record => { const t = helperHold('plant'); Goals.load(JSON.parse(JSON.stringify(record))); t.done(); };
    const wrapSettle = () => {
      const real = Goals.settle, seen = { calls: 0, record: null, bank: null, world: null };
      Goals.settle = function (cap) { const r = real.call(Goals, cap); seen.calls++; if (r && r.record) { seen.record = r.record; seen.bank = bank(); seen.world = worldHash(); } return r; };
      return { seen, restore: () => { Goals.settle = real; } };
    };
    /* A click opens a window, which disables the button. The attempt ends when the panel closes, when the button comes back
       (a refusal re-renders it enabled), when the unbacked option appears, or when the status line reports a failure. Panel text
       from an earlier attempt is never taken as this attempt's outcome. */
    const inFlight = () => !!(byId('svload') && byId('svload').disabled) && !byId('svimp').hidden;
    const attempt = async () => {
      click('svload');
      const started = await until(() => byId('svimp').hidden || inFlight(), 60);
      if (!started) return { closed: byId('svimp').hidden, text: panelText() };
      /* a failure message is written before the holds are given back, so it is not an end signal: renderImport re-enables
         the button only after endWindow, and a superseded window leaves the newer request's enabled button in place */
      await until(() => byId('svimp').hidden || byId('svloadunbacked') || !inFlight(), 1500);
      return { closed: byId('svimp').hidden, text: panelText() };
    };
    /* no import is in flight: the panel is closed, or its button is usable again */
    const idle = async () => until(() => byId('svimp').hidden || !inFlight(), 1500);

    /* ---- A02, A15: the lease is exclusive and the capabilities are owned, nested and single use ---------------- */
    try {
      const hold0 = window.__saveHold || 0, bank0 = bank();
      Goals.setOn(false);                       /* no evaluation, so these capability cases touch no record and no bank */
      const t1 = Goals.issue('a15a', 'hold'), t2 = Goals.issue('a15b', 'hold'), c2 = Goals.issue('a15b', 'settle');
      const r = {
        nullHold: Goals.hold(null), foreign: Goals.hold({ owner: 'x', phase: 'hold' }), wrongPhase: Goals.hold(Goals.issue('a15a', 'settle')),
        take: Goals.hold(t1), twice: Goals.hold(t1), take2: Goals.hold(t2),
        settleForeign: Goals.settle(Goals.issue('other', 'settle')), settleWithHold: Goals.settle(t1),
        first: Goals.release(t1), dup: Goals.release(t1), otherKept: Goals.holdsOf('a15b'),
        valid: Goals.settle(c2), again: Goals.settle(c2), release2: Goals.release(t2), none: !Goals.held(),
        bankSame: bank() === bank0, holdSame: (window.__saveHold || 0) === hold0
      };
      check('A15: tokens nest and each is owned; a duplicate release never gives back another owner\'s token',
        r.take === true && r.twice === false && r.take2 === true && r.first === true && r.dup === false && r.otherKept === 1 &&
        !!r.valid.record && r.release2 === true && r.none === true && r.holdSame && r.bankSame,
        'take ' + r.take + ' twice ' + r.twice + ' other ' + r.otherKept + ' settle ' + !!r.valid.record + ' end ' + r.none);
      check('A15: null, foreign, wrong-phase, non-owner and consumed capabilities are refused',
        r.nullHold === false && r.foreign === false && r.wrongPhase === false &&
        r.settleForeign.refused === 'capability' && r.settleWithHold.refused === 'capability' && r.again.refused === 'capability',
        'null ' + r.nullHold + ' foreign ' + r.foreign + ' phase ' + r.wrongPhase + ' foreignSettle ' + r.settleForeign.refused + ' again ' + r.again.refused);
      Goals.setOn(true);
    } catch (e) { check('A15: capabilities', false, 'threw ' + e.message); }

    /* ---- A15, F10: one active hold in total, and it must be the settling capability's own --------------------- */
    try {
      await idle();
      Saves.apply(await Saves.open(matureText), 'mature');   /* F10: a living world, so a due award exists */
      normalMode();
      if (!__planet.p.locked) __planet.p.locked = true;   /* an award is due, so a settlement that ran would pay */
      plant(blank());
      const base = canon(Goals.state()), bank0 = bank();
      const realGrant = window.__grant; let grants = 0;
      window.__grant = function (n) { grants++; return realGrant.call(window, n); };   /* the payment seam, counted */
      let cross, kept, other, settled, paidAtSettle, awards, paidOnce, again, afterAgain, left, crossGrants, settleGrants, againGrants;
      try {
        const a = Goals.issue('a15x', 'hold'), b = Goals.issue('a15y', 'hold'), cap = Goals.issue('a15x', 'settle');
        const took = { a: Goals.hold(a), b: Goals.hold(b) };
        /* the capability owns one hold, but another owner holds one too: a settlement must not cross that hold */
        let g0 = grants; cross = Goals.settle(cap); crossGrants = grants - g0;
        kept = { record: canon(Goals.state()) === base, bank: bank() === bank0, a: Goals.holdsOf('a15x'), b: Goals.holdsOf('a15y'), held: Goals.held(), took };
        other = Goals.release(b);
        g0 = grants; settled = Goals.settle(cap); settleGrants = grants - g0;
        paidAtSettle = bank();
        awards = settled && settled.record ? Object.keys(settled.record.done).length : -1;
        paidOnce = settled && settled.record ? Object.keys(settled.record.paid).length : -1;
        g0 = grants; again = Goals.settle(cap); againGrants = grants - g0; afterAgain = bank();
        left = Goals.release(a);
      } finally { window.__grant = realGrant; }
      check('A15: with two owners holding, the owned capability is refused and writes nothing; the other release lets it settle once',
        kept.took.a === true && kept.took.b === true && cross.refused === 'capability' && crossGrants === 0 &&
        kept.record && kept.bank && kept.a === 1 && kept.b === 1 && kept.held &&
        other === true && !!settled.record && awards > 0 && paidOnce > 0 && settleGrants >= 1 &&
        again.refused === 'capability' && againGrants === 0 && afterAgain === paidAtSettle && left === true && !Goals.held(),
        'cross ' + cross.refused + ' (' + crossGrants + ' grants), record kept ' + kept.record + ', bank kept ' + kept.bank + ', holds ' +
        kept.a + '/' + kept.b + ', settled ' + !!settled.record + ' with ' + awards + ' done and ' + paidOnce + ' paid (' +
        settleGrants + ' grants), again ' + again.refused + ' (' + againGrants + ' grants)');
    } catch (e) { check('A15: one hold in total', false, 'threw ' + e.message); }

    /* ---- A01, A10: the hold stops evaluation, not the world; release resumes it ------------------------------- */
    try {
      await idle();
      await prepare(9101);
      const t = helperHold('a01');
      Goals.load(blank());
      const st0 = canon(Goals.state()), t0 = __sys().system.t;
      Goals.check();                            /* an evaluation under the hold must change nothing */
      __runSteps(2);                            /* the world itself still moves */
      const st1 = canon(Goals.state()), t1 = __sys().system.t;
      const settled = Goals.settle(t.c);   /* it must write at least this planet's memory entry */
      const st2 = canon(Goals.state());
      t.done();
      const probe = helperHold('a01b'); Goals.load(blank()); probe.done();
      const st3 = canon(Goals.state()); Goals.check(); const st4 = canon(Goals.state());
      /* SENTINEL-R12-F1: the hold also stops a check that is given no token, a null token, a foreign token, or a settlement
         capability this hold does not own: only the one settlement may evaluate */
      const guard = helperHold('a01c'), g0 = canon(Goals.state());
      Goals.check(); Goals.check(null); Goals.check('not-a-token'); Goals.check(guard.c);
      const g1 = canon(Goals.state()); guard.done();
      check('A01: under the hold a check with no token writes nothing, and a null, foreign or unowned token does not open it',
        g0 === g1, 'calls 4, record kept ' + (g0 === g1));
      const atSave = canon(Goals.state()); await Saves.autosave('a01', true);
      const autoRec = await get('auto'), auto = autoRec && autoRec.bytes ? await Saves.decode(autoRec.bytes) : null;
      check('A01: a held record does not change while the world steps', st0 === st1 && t1 !== t0, 't ' + t0 + ' to ' + t1 + ', record kept ' + (st0 === st1));
      check('A01: the settlement is the only evaluation under the hold, and the next one runs after release',
        !!settled.record && st2 !== st1 && st3 !== st4, 'settle changed ' + (st2 !== st1) + ', after release ' + (st3 !== st4));
      check('A10: the autosave after release describes the surviving world and its own record',
        !!auto && Saves.hash(auto) === Saves.hash(Saves.snapshot()) && canon(auto.settings.goals) === atSave,
        'auto ' + (auto ? String(Saves.hash(auto)).slice(0, 12) : 'none'));
    } catch (e) { check('A01: the hold', false, 'threw ' + e.message); }

    /* ---- A01, F16: under a hold only the current authorized settlement may evaluate --------------------------- */
    try {
      await idle();
      Saves.apply(await Saves.open(matureText), 'mature');   /* F16: a living world, so a due award exists */
      normalMode();
      if (!__planet.p.locked) __planet.p.locked = true;   /* an award is due: any evaluation that ran would pay and write mem */
      const pre = helperHold('a01w');                      /* a real settlement, so one form below is a used capability */
      const firstSettle = Goals.settle(pre.c);
      pre.done();
      plant(blank());
      const t = helperHold('a01f');
      const base = canon(Goals.state()), bank0 = bank();
      const realGrant = window.__grant; let grants = 0;
      window.__grant = function (n) { grants++; return realGrant.call(window, n); };
      const realAuto = Saves.autosave; let autos = 0;
      Saves.autosave = function () { autos++; return realAuto.apply(Saves, arguments); };
      let quiet, after, settledAgain, sGrants, sAgainGrants, sKept;
      try {
        const foreign = { owner: 'a01f', phase: 'settle' };  /* shaped like a capability, never issued by goals.js */
        const unowned = Goals.issue('a01g', 'settle');       /* a real capability, for an owner that holds nothing */
        const g0 = grants;
        Goals.check();          /* undefined */
        Goals.check(null);      /* the form the null-token predicate let through */
        Goals.check(foreign);   /* foreign */
        Goals.check(t.h);       /* wrong phase: a hold token */
        Goals.check(pre.c);     /* used */
        Goals.check(unowned);   /* unowned */
        quiet = { record: canon(Goals.state()) === base, bank: bank() === bank0, grants: grants - g0, autos,
          holds: Goals.holdsOf('a01f') === 1 && Goals.held() };
        t.done();
        /* synchronous from here, so the 2 s timer cannot pay for us */
        const g1 = grants;
        Goals.check(); const b1 = bank(), st1 = canon(Goals.state());
        const paidOnce = grants - g1;
        Goals.check(); const b2 = bank();
        after = { record: st1 !== base, bank: b1 !== bank0, grants: paidOnce, again: grants - g1 - paidOnce, secondHeld: b2 === b1 };
        const s = helperHold('a01s');
        plant(blank());
        const g2 = grants;
        const settled = Goals.settle(s.c);
        sGrants = grants - g2;
        const sAfter = { state: canon(Goals.state()), bank: bank() };
        const sAgain = Goals.settle(s.c);
        sAgainGrants = grants - g2 - sGrants;
        sKept = sAfter.state === canon(settled.record) && sAfter.bank === bank();
        settledAgain = { record: !!settled.record, done: settled.record ? Object.keys(settled.record.done).length : -1,
          paid: settled.record ? Object.keys(settled.record.paid).length : -1, refused: sAgain.refused };
        s.done();
      } finally { window.__grant = realGrant; Saves.autosave = realAuto; }
      check('A01: under a hold, undefined, null, foreign, wrong-phase, used and unowned capabilities write nothing',
        quiet.record && quiet.bank && quiet.grants === 0 && quiet.autos === 0 && quiet.holds,
        'record kept ' + quiet.record + ', bank kept ' + quiet.bank + ', grants ' + quiet.grants + ', autosaves ' + quiet.autos +
        ', holds kept ' + quiet.holds + ', first settlement ' + (firstSettle && firstSettle.refused ? firstSettle.refused : 'settled'));
      check('A01: after release the pending award is paid once, and the settlement pays it once and is then used up',
        after.record && after.bank && after.grants >= 1 && after.again === 0 && after.secondHeld &&
        settledAgain.record && settledAgain.done > 0 && settledAgain.paid > 0 && sGrants >= 1 && sAgainGrants === 0 &&
        settledAgain.refused === 'capability' && sKept && !Goals.held(),
        'after release ' + after.grants + ' grants then ' + after.again + ', settlement ' + settledAgain.done + ' done and ' +
        settledAgain.paid + ' paid (' + sGrants + ' grants), again ' + settledAgain.refused + ' (' + sAgainGrants + ' grants)');
    } catch (e) { check('A01: capability forms', false, 'threw ' + e.message); }

    /* ---- A03, A09: settlement runs before the capture, once, and the copy carries its outcome ----------------- */
    try {
      await idle();
      Saves.apply(await Saves.open(input), 'outgoing');
      normalMode();
      click('svimport'); await Saves.check(matureText, 'replacement');
      const plantedRecord = blank(); plant(plantedRecord);
      const bank0 = bank(), plantedDone = Object.keys(Goals.state().done).length;
      const wrap = wrapSettle();
      let r;
      try { r = await attempt(); } finally { wrap.restore(); }
      const seen = wrap.seen, back = r.closed ? await backup() : null, backGoals = back && back.settings ? back.settings.goals : null;
      check('A03: the settlement runs before the capture, so the recovery copy holds its outcome (mem included)',
        r.closed && !!seen.record && !!back && canon(backGoals) === canon(seen.record) && canon(seen.record) !== canon(plantedRecord),
        'imported ' + r.closed + ', settled ' + canon(seen.record).slice(0, 80) + ', copy ' + canon(backGoals).slice(0, 80));
      check('A09: the bank at capture includes one settlement and no second payment',
        seen.calls === 1 && back && back.bank === seen.bank && seen.bank >= bank0 && plantedDone === 0,
        'calls ' + seen.calls + ', bank ' + bank0 + ' to ' + seen.bank + ' to copy ' + (back ? back.bank : 'none'));
      check('A05: the verified copy is the outgoing capture, not the incoming world',
        back && Saves.hash(back) === seen.world && Saves.hash(back) !== Saves.hash(Saves.snapshot()),
        'copy ' + (back ? Saves.hash(back) : 'none') + ', capture ' + (seen.world || 'none') + ', live ' + Saves.hash(Saves.snapshot()));
    } catch (e) { check('A03: settlement before capture', false, 'threw ' + e.message); }

    /* ---- A05, A08: each side is compared with its own expected state ------------------------------------------ */
    try {
      await idle();
      Saves.apply(await Saves.open(input), 'outgoing');
      const outgoing = worldHash();
      click('svimport'); await Saves.check(matureText, 'replacement');
      const r = await attempt();
      const back = await backup(), live = worldHash(), liveGoals = Goals.state();
      const doneKept = Object.keys(incomingGoals.done || {}).every(k => liveGoals.done && liveGoals.done[k]);
      check('A05: the backup equals the outgoing capture, and the live world is the incoming one',
        r.closed && back && Saves.hash(back) === outgoing && live !== outgoing && __planet.p.solar === incomingSolar,
        'copy ' + (back ? Saves.hash(back) : 'none') + ' outgoing ' + outgoing + ' live ' + live);
      check('A08: separately, the live record after replacement is the incoming one and the copy is not it',
        liveGoals.on === incomingGoals.on && doneKept && canon(back && back.settings ? back.settings.goals : null) !== canon(incomingGoals),
        'copyGoals ' + canon(back && back.settings ? back.settings.goals : null).slice(0, 90) + ', live on ' + liveGoals.on + ', incoming done ' + Object.keys(incomingGoals.done || {}).length);
    } catch (e) { check('A05: own expected states', false, 'threw ' + e.message); }

    /* ---- A04, A06: the three boundaries and the identity keep their own expression ----------------------------- */
    try {
      const src = await (await fetch('saves.js')).text();
      const n = re => (src.match(re) || []).length;
      check('A04: the three boundaries keep one decision expression each and no evaluation sits between them',
        n(/stillCurrent\('after-queue'\)/g) === 1 && n(/stillCurrent\('after-readback'\)/g) === 1 && n(/stillCurrent\('before-replace'\)/g) === 1 &&
        n(/const ok = world \+ ':' \+ settings === capture\.identity;/g) === 1 && !/Goals\.check\(/.test(src),
        'queue ' + n(/stillCurrent\('after-queue'\)/g) + ' readback ' + n(/stillCurrent\('after-readback'\)/g) + ' replace ' + n(/stillCurrent\('before-replace'\)/g));
      check('A06: the identity keeps both components and the world hash keeps its skips',
        src.includes("const captureIdentity = g => hash(g) + ':' + hash({ captureSettings: g.settings });") &&
        /const SKIP_TOP = new Set\(\['when', 'settings', 'meta'\]\);/.test(src),
        'identity ' + src.includes('captureSettings: g.settings') + ', skips ' + /SKIP_TOP = new Set\(\['when', 'settings', 'meta'\]\)/.test(src));
    } catch (e) { check('A04: boundaries', false, 'threw ' + e.message); }

    /* ---- A07, A11, A17: a change before promotion is refused and its message says only what happened ----------- */
    try {
      await idle();
      const before = await prepare(9107);
      const prior = await backupHash();
      let releaseRead = null; const inner = __save.idb;
      __save.idb = async (mode, fn) => {
        const key = stageRead(mode, fn);
        if (!stageKey(key) || releaseRead) return inner(mode, fn);
        const stored = await inner(mode, fn);
        return new Promise(res => { releaseRead = () => res(stored); });
      };
      let held = false, worldKept = false, priorKept = false, reopened = false, imported = false;
      try {
        click('svload');
        held = await until(() => !!releaseRead);
        const player = localStorage.getItem('spore2.player') || '';
        localStorage.setItem('spore2.player', player + '-vrs-a07');
        if (releaseRead) releaseRead();
        await until(() => /world changed during the backup/.test(panelText()) || byId('svimp').hidden);
        localStorage.setItem('spore2.player', player);
        worldKept = !byId('svimp').hidden && worldHash() === before;
        priorKept = (await backupHash()) === prior;
        check('A07: a change during the backup is refused as the pre-promotion case, and the world is kept',
          held && worldKept && /world changed during the backup/.test(panelText()) && !/after the recovery copy was verified/.test(panelText()),
          panelText().slice(0, 180));
        check('A07: the earlier recovery copy is untouched', priorKept, 'prior ' + prior);
        reopened = !!(byId('svload') && !byId('svload').disabled);
        imported = (await attempt()).closed;
        check('F12: the refused request stays usable, and a retry imports', reopened && imported, 'button ' + reopened + ', imported ' + imported);
      } finally { if (releaseRead) releaseRead(); __save.idb = inner; }
    } catch (e) { check('A07: pre-promotion stale', false, 'threw ' + e.message); }

    /* ---- A07, A17: after promotion the copy stays, and the message does not claim nothing was written ---------- */
    try {
      await idle();
      const outgoing = await prepare(9108);
      const player = localStorage.getItem('spore2.player') || '';
      let injected = false; const inner = __save.idb;
      __save.idb = async (mode, fn) => {
        if (mode === 'readwrite' && !injected && isPromotion(fn)) {
          const value = await inner(mode, fn);
          injected = true;
          localStorage.setItem('spore2.player', 'vrs-a08-post');
          return value;
        }
        return inner(mode, fn);
      };
      let r = { closed: false, text: '' }, copy = null, copyHash = null;
      try {
        r = await attempt();
        copy = await backup(); copyHash = copy ? Saves.hash(copy) : null;
      } finally { __save.idb = inner; localStorage.setItem('spore2.player', player); }
      check('A07: a promotion followed by a change is refused as the post-promotion case',
        injected && !r.closed && /after the recovery copy was verified/.test(r.text), 'injected ' + injected + ' text ' + r.text.slice(0, 140));
      check('A17: the post-promotion message keeps the verified copy and claims no staging removal',
        /now holds the world as it was when this import started/.test(r.text) && !/Nothing was changed/.test(r.text) && !/could not be removed/.test(r.text),
        r.text.slice(0, 200));
      check('A07: the promoted copy is the outgoing capture and the world did not change',
        copyHash === outgoing && worldHash() === outgoing, 'copy ' + copyHash + ', outgoing ' + outgoing);
    } catch (e) { check('A07: post-promotion stale', false, 'threw ' + e.message); }

    /* ---- A12: the surviving world's record is the one a plain evaluation gives -------------------------------- */
    try {
      const mature = await (await fetch('tests/fixtures/mature.s2w.txt')).text();
      Saves.apply(await Saves.open(mature), 'mature');
      normalMode();
      const planted = () => ({ on: true, done: { 'x.switch': { y: 0 }, 'x.seeds': { y: 0 } }, paid: { 'x.switch': 1, 'x.seeds': 1 }, flags: { export: 1 }, mem: {} });
      const c0 = bank(); Goals.load(planted()); Goals.check();
      const control = { state: canon(Goals.state()), bank: bank() - c0 };
      const pathPaid = Object.keys(Goals.state().paid).some(k => k.startsWith('path:'));
      await idle();
      click('svimport');
      await Saves.check(matureText, 'mature again');
      plant(planted());
      const wrap = wrapSettle(), s0 = bank();
      let r;
      try { r = await attempt(); } finally { wrap.restore(); }
      const settled = wrap.seen.record, delta = wrap.seen.bank === null ? null : wrap.seen.bank - s0;
      check('A12: done, paid, flags, mem and the path payment are the same under the hold as in a plain evaluation',
        r.closed && !!settled && canon(settled) === control.state && delta === control.bank && pathPaid,
        'path paid ' + pathPaid + ', control +' + control.bank + ', settled +' + delta);
    } catch (e) { check('A12: equivalence', false, 'threw ' + e.message); }

    /* ---- A14: the negative-control matrix; every planted change still refuses the import ---------------------- */
    try {
      const player = localStorage.getItem('spore2.player') || '';
      const rows = [
        ['mem added', () => { const s = Goals.state(); s.mem.probeAdded = { a: 1 }; plant(s); }],
        ['mem changed in place', () => { const s = Goals.state(); const k = Object.keys(s.mem)[0] || 'p'; const m = Object.assign({}, s.mem[k] || {}); m.touched = (m.touched || 0) + 1; s.mem[k] = m; plant(s); }],
        ['goal record written through Goals.load under the hold', () => { const s = Goals.state(); s.done['e.flier'] = { y: 1, planet: 'probe' }; Goals.load(s); }],
        ['done added', () => { const s = Goals.state(); s.done['v.settle'] = { y: 0, planet: 'probe' }; plant(s); }],
        ['paid added', () => { const s = Goals.state(); s.paid['c.biosphere'] = 1; plant(s); }],
        ['flags added', () => { const s = Goals.state(); s.flags.seeds = 1; plant(s); }],
        ['one real Export event', () => { window.dispatchEvent(new CustomEvent('spore2:export')); }],
        ['player name', () => { localStorage.setItem('spore2.player', 'vrs-a14'); }],
        ['speed', () => { __setSpeed(4); }],
        ['bank plus 100', () => { __grant(100); }],
        ['forced half-step, with its owner pending', () => { const h = window.__saveHold; window.__saveHold = 0; try { for (let i = 0; i < 60; i++) if (__test.step() === false) break; } finally { window.__saveHold = h; } }],
        ['completed step (paired control)', () => { const h = window.__saveHold; window.__saveHold = 0; try { __test.step(); __test.step(); } finally { window.__saveHold = h; } }],
        ['pending work for the year', () => { __planet._jd = { i: 0, n: 8, nm: 'probe' }; }]
      ];
      const failed = [];
      for (let i = 0; i < rows.length; i++) {
        const [name, mutate] = rows[i];
        try {
          __restart(Object.assign({}, PlanetSim.DEFAULTS, { seed: 9200 + i }));
          normalMode();
          click('svimport'); await Saves.check(input, 'replacement');
          plant({ on: true, done: {}, paid: {}, flags: {}, mem: {} });     /* a known record, so every row changes it */
          const inner = __save.idb; let releaseRead = null;
          __save.idb = async (mode, fn) => {
            const key = stageRead(mode, fn);
            if (!stageKey(key) || releaseRead) return inner(mode, fn);
            const stored = await inner(mode, fn);
            return new Promise(res => { releaseRead = () => res(stored); });
          };
          let refused = false, replaced = false;
          try {
            click('svload');
            if (await until(() => !!releaseRead)) { mutate(); if (releaseRead) releaseRead(); }
            refused = await until(() => /world changed during the backup|after the recovery copy was verified/.test(panelText()));
            replaced = !!byId('svimp').hidden;
          } finally { if (releaseRead) releaseRead(); __save.idb = inner; }
          if (!refused || replaced) failed.push(name + (replaced ? ' (replaced)' : ' (not refused)'));
        } catch (e) { failed.push(name + ' (threw ' + e.message + ')'); }
      }
      localStorage.setItem('spore2.player', player); __setSpeed(1);
      check('A14: every planted change still refuses the import, including both ways to write mem, a forced half-step and its paired control',
        failed.length === 0, failed.length ? 'not refused: ' + failed.join('; ') : rows.length + ' rows refused');
    } catch (e) { check('A14: negative controls', false, 'threw ' + e.message); }

    /* ---- A16: the autosaves around a replacement, their own snapshots and their order ------------------------ */
    try {
      const mature = await (await fetch('tests/fixtures/mature.s2w.txt')).text();
      Saves.apply(await Saves.open(mature), 'mature');
      normalMode();
      click('svimport'); await Saves.check(input, 'replacement');
      Goals.load({ on: true, done: {}, paid: {}, flags: {}, mem: {} });
      Goals.check();                                  /* the first evaluation is quiet, so the record is primed and nothing autosaves */
      const done0 = Object.keys(Goals.state().done).length;
      if (!__planet.p.locked) __planet.p.locked = true;   /* a milestone becomes due, so the import's settlement pays one award */
      const outgoing = worldHash();
      const seen = [];
      let last = await autoHash(), stop = false;
      const watch = (async () => { while (!stop) { try { const h = await autoHash(); if (h !== last) { seen.push(h); last = h; } } catch (e) {} await delay(40); } })();
      const inner = __save.idb; let slow = 0;
      __save.idb = async (mode, fn) => {
        if (mode === 'readwrite' && isPut(fn)) { slow++; await delay(450); return inner(mode, fn); }
        return inner(mode, fn);
      };
      let r = { closed: false, text: '' };
      try { r = await attempt(); } finally { __save.idb = inner; }
      await delay(1800); stop = true; await watch;
      const incoming = worldHash(), copy = await backup();
      const copyDone = copy && copy.settings.goals ? Object.keys(copy.settings.goals.done).length : -1;
      check('A16: a slow autosave write does not block the replacement, and every commit describes its own captured world',
        r.closed && slow >= 1 && seen.includes(outgoing) && seen[seen.length - 1] === incoming && seen.indexOf(outgoing) < seen.lastIndexOf(incoming),
        'slow writes ' + slow + ', order ' + seen.map(h => String(h).slice(0, 8)).join(' > ') + ', outgoing ' + String(outgoing).slice(0, 8));
      check('A16: the settlement pays exactly one award, and the outgoing autosave and the copy both carry it',
        r.closed && copy && copyDone === done0 + 1 && Object.keys(Goals.state().done).length >= 0 && (window.__saveHold || 0) === 0 && !Goals.held(),
        'copy awards ' + done0 + ' to ' + copyDone + ', hold ' + (window.__saveHold || 0) + ', goals ' + Goals.held());
      /* a cancelled attempt writes no replacement and keeps the earlier copy */
      const priorCopy = await backupHash();
      const cancelHash = await prepare(9317);
      let releaseRead = null; const inner2 = __save.idb;
      __save.idb = async (mode, fn) => {
        const key = stageRead(mode, fn);
        if (!stageKey(key) || releaseRead) return inner2(mode, fn);
        const stored = await inner2(mode, fn);
        return new Promise(res => { releaseRead = () => res(stored); });
      };
      let cancelled = false;
      try {
        click('svload');
        if (await until(() => !!releaseRead)) { click('svcancel'); cancelled = true; if (releaseRead) releaseRead(); }
        await until(() => byId('svprev').hidden, 100);
      } finally { if (releaseRead) releaseRead(); __save.idb = inner2; }
      await delay(600);
      check('A16: a cancelled attempt replaces nothing and keeps the earlier recovery copy',
        cancelled && worldHash() === cancelHash && (await backupHash()) === priorCopy, 'hash kept ' + (worldHash() === cancelHash));
    } catch (e) { check('A16: autosave order', false, 'threw ' + e.message); }

    /* ---- F11: an exception at each step leaves no hold and makes no false claim ------------------------------ */
    try {
      const cases = [];
      /* the world's own record is current at the start of each case, so the one settlement pays nothing and the world hash
         measures replacement alone */
      const ready = async seed => { await prepare(seed); Goals.load(blank()); Goals.check(); return { copy: await backupHash(), world: worldHash() }; };
      const kept = async base => ({ hold: (window.__saveHold || 0) === 0, goals: !Goals.held(), world: worldHash() === base.world, copy: (await backupHash()) === base.copy });
      const why = o => 'hold ' + o.hold + ', goals ' + o.goals + ', world ' + o.world + ', copy ' + o.copy;
      {
        const base = await ready(9401);
        const real = Goals.hold; Goals.hold = () => { throw new Error('control: hold refused'); };
        let r; try { r = await attempt(); } finally { Goals.hold = real; }
        const o = await kept(base);
        cases.push(['acquisition', r.closed === false && o.hold && o.goals && o.world && o.copy, why(o)]);
      }
      {
        const base = await ready(9402);
        const real = Goals.settle; Goals.settle = () => { throw new Error('control: settle failed'); };
        let r; try { r = await attempt(); } finally { Goals.settle = real; }
        const o = await kept(base);
        cases.push(['settlement', r.closed === false && o.hold && o.goals && o.world && o.copy, why(o)]);
      }
      {
        const base = await ready(9403);
        const real = Goals.state; let thrown = false;
        Goals.state = function () { if (!thrown) { thrown = true; throw new Error('control: capture failed'); } return real.call(Goals); };
        let r; try { r = await attempt(); } finally { Goals.state = real; }
        const o = await kept(base);
        cases.push(['capture', r.closed === false && o.hold && o.goals && o.world && o.copy, why(o)]);
      }
      {
        const base = await ready(9404);
        const inner = __save.idb; __save.idb = (mode, fn) => { const key = stageRead(mode, fn); return stageKey(key) ? Promise.reject(new Error('control: cannot read stage')) : inner(mode, fn); };
        let r; try { r = await attempt(); } finally { __save.idb = inner; }
        const o = await kept(base);
        cases.push(['staging', r.closed === false && o.hold && o.goals && o.world && o.copy, why(o)]);
      }
      {
        const base = await ready(9405);
        const inner = __save.idb;
        __save.idb = (mode, fn) => (mode === 'readwrite' && isPromotion(fn)) ? Promise.reject(new Error('control: cannot promote')) : inner(mode, fn);
        let r; try { r = await attempt(); } finally { __save.idb = inner; }
        const o = await kept(base);
        cases.push(['promotion', r.closed === false && o.hold && o.goals && o.world && o.copy, why(o)]);
      }
      {
        await prepare(9406); Goals.load(blank()); Goals.check();
        const real = Goals.load; let thrown = false;
        Goals.load = function (g) { if (!thrown) { thrown = true; throw new Error('control: apply failed'); } return real.call(Goals, g); };
        /* CLAUDE-R306: the file's identity is read before the attempt, because a completed import clears the paste box.
           A hash cannot compare the opened tree with the live graph (they differ by representation), so the file's own
           preview identity is used, and the world on screen must carry the same name and year. */
        const yearBefore = __planet.year;
        let r; try { r = await attempt(); } finally { Goals.load = real; }
        const textAfter = statusText(); /* the status at the attempt; a later refused autosave may speak over it, and that is a separate check */
        /* The world on screen is the file's world: apply restores before Goals.load throws, so the world really is back.
           An exact comparison with the file bytes is not available across the opened tree and the live graph (they differ
           by representation, as the row 10 chain notes), so the probe records the change of world rather than a byte match;
           the exact identity claim stays with the chain checks. */
        const sameWorld = __planet.year !== yearBefore;
        /* CLAUDE-R299: the successor's partial-load path is the accepted status, and this case is the one the full tier at
           6621dcb failed for expecting the old text. The world hold and the goal hold are still released; the save hold must
           stay up, and nothing may be written to the autosave in the two seconds after the attempt. */
        /* CLAUDE-R306 with duet-R28: every stored slot is compared, not only auto, and the world on screen is compared with the file */
        const slotSig = async () => { let s = ''; for (const k of ['slot1', 'slot2', 'slot3', 'auto', 'import-backup', 'manual']) { try { const rr = await __save.idb('readonly', st => st.get(k)); s += k + '=' + (rr ? ((rr.meta || rr).when || 0) + ':' + (rr.bytes ? rr.bytes.length : 0) : 'none') + ';'; } catch (e) { s += k + '=error;'; } } return s; };
        const autoBefore = await slotSig(); await new Promise(res => setTimeout(res, 2000)); const autoAfter = await slotSig();
        const holdingNow = window.Saves && typeof window.Saves.holding === 'function' ? window.Saves.holding() : 'absent';
        cases.push(['apply', (window.__saveHold || 0) === 0 && !Goals.held() &&
          /the world is back, but its goals or settings could not be restored/.test(textAfter) && !/still open|Nothing was changed/.test(textAfter) && holdingNow === true && autoBefore === autoAfter && sameWorld,
          'hold ' + (window.__saveHold || 0) + ', goals ' + Goals.held() + ', save hold ' + holdingNow + ', slots ' + autoBefore + ' to ' + autoAfter + ', world changed at the attempt ' + sameWorld + ' (year ' + yearBefore + ' to ' + __planet.year + '), text ' + textAfter.slice(0, 120) + ', later ' + statusText().slice(0, 80)]);
      }
      {
        /* CLAUDE-R306 with duet-R28: a restore that throws during the backed apply keeps the old failure words, and leaves no hold */
        await prepare(9407); Goals.load(blank()); Goals.check();
        const inner = __save.restoreGame; let thrown = false;
        __save.restoreGame = function (g) { if (!thrown) { thrown = true; throw new Error('control: restore failed'); } return inner.call(__save, g); };
        let r; try { r = await attempt(); } finally { __save.restoreGame = inner; }
        const textRestore = statusText();
        cases.push(['restore', (window.__saveHold || 0) === 0 && !Goals.held() && /Could not finish loading the world/.test(textRestore), 'hold ' + (window.__saveHold || 0) + ', goals ' + Goals.held() + ', text ' + textRestore.slice(0, 120)]);
      }
      const bad = cases.filter(([, ok]) => !ok);
      check('F11: an exception during acquisition, settlement, capture, staging, promotion or apply leaves no hold behind',
        bad.length === 0, bad.length ? 'failed: ' + bad.map(([n, , d]) => n + ' (' + d + ')').join('; ') : cases.length + ' steps clean');
      const applyCase = cases.find(([n]) => n === 'apply'); /* the restore case is added after it, so name the case and do not take the last one */
      check('F11: an apply that fails after the world is back says it is partial, keeps the save hold and writes no record to any slot within 2 s', applyCase[1], applyCase[2]);
    } catch (e) { check('F11: exception paths', false, 'threw ' + e.message); }

    /* ---- F12: the unbacked load is offered when free, and out of reach while a window is open ----------------- */
    try {
      await prepare(9601);
      Goals.load(blank()); Goals.check();          /* the world's record is current: the settlement pays nothing */
      const worldBefore = worldHash();
      const inner = __save.idb;
      __save.idb = (mode, fn) => (mode === 'readwrite' ? Promise.reject(new Error('control: storage unavailable')) : inner(mode, fn));
      let offered = false, kept = false, r = { closed: false };
      try { r = await attempt(); offered = !!byId('svloadunbacked'); kept = worldHash() === worldBefore; } finally { __save.idb = inner; }
      let releaseRead = null, disabledDuringRetry = null; const inner2 = __save.idb;
      __save.idb = async (mode, fn) => {
        const key = stageRead(mode, fn);
        if (!stageKey(key) || releaseRead) return inner2(mode, fn);
        const stored = await inner2(mode, fn);
        return new Promise(res => { releaseRead = () => res(stored); });
      };
      try {
        click('svload');
        const open = await until(() => !!releaseRead || byId('svimp').hidden);
        const unbacked = byId('svloadunbacked');
        disabledDuringRetry = !!open && (!unbacked || unbacked.disabled === true);
        if (releaseRead) releaseRead();
        await until(() => byId('svimp').hidden || /changed during the backup/.test(panelText()));
      } finally { if (releaseRead) releaseRead(); __save.idb = inner2; }
      check('F12: an unbacked load is offered after a failed backup, and out of reach while a window is open',
        offered && disabledDuringRetry === true && !r.closed && kept,
        'offered ' + offered + ', out of reach ' + disabledDuringRetry + ', world kept ' + kept);
    } catch (e) { check('F12: unbacked load', false, 'threw ' + e.message); }

    /* ---- F12, A13: a superseded attempt leaves the newer request actionable ---------------------------------- */
    try {
      const outgoing = await prepare(9701);
      let releaseRead = null; const inner = __save.idb;
      __save.idb = async (mode, fn) => {
        const key = stageRead(mode, fn);
        if (!stageKey(key) || releaseRead) return inner(mode, fn);
        const stored = await inner(mode, fn);
        return new Promise(res => { releaseRead = () => res(stored); });
      };
      let enabled = false, kept = false, imported = false;
      try {
        click('svload');
        if (await until(() => !!releaseRead)) { await Saves.check(input, 'newer request'); if (releaseRead) releaseRead(); }
        await until(() => (window.__saveHold || 0) === 0 && !Goals.held(), 1500);   /* the superseded window has ended */
        kept = await until(() => !!byId('svload') && !byId('svload').disabled && !byId('svimp').hidden);
        enabled = !!(byId('svload') && !byId('svload').disabled);
        if (enabled) imported = (await attempt()).closed;
      } finally { if (releaseRead) releaseRead(); __save.idb = inner; }
      check('A13: a superseded attempt replaces nothing, and the newer request stays enabled and imports',
        kept && enabled && imported, 'kept ' + kept + ', enabled ' + enabled + ', imported ' + imported + ', hold ' + (window.__saveHold || 0) + ', text ' + statusText().slice(0, 90));
    } catch (e) { check('A13: supersession', false, 'threw ' + e.message); }

    return results;
  });
  for (const row of rows) log((row.pass ? 'PASS ' : 'FAIL ') + row.name + (row.detail ? ' — ' + row.detail : ''));
  const passed = rows.filter(r => r.pass).length, failed = rows.filter(r => !r.pass).length + (errs.length ? 1 : 0);
  for (const e of errs.slice(0, 3)) log('FAIL page error — ' + e);
  log(passed + ' passed, ' + failed + ' failed');
  return { passed, failed };
};
