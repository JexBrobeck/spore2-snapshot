'use strict';

function browserHarness({ replay, passive, frameOnly, instrumented }) {
  const nativeNow = performance.now.bind(performance);
  const browserFrame = window.requestAnimationFrame;
  const nativeFrame = browserFrame.bind(window);
  let scheduledTick, clockTime, activeFrame, pendingAttempts = [], patchSteps = 0, patchSeconds = 0;
  let totals = new Float64Array(7);
  let phaseRows = new Float64Array(262144 * 12), phaseCount = 0;
  let rows = new Float64Array(20000 * 15), rowCount = 0, lastFrame = null;
  let start, previousClock, firstPatch, spec, collecting = false, clockMs = 0;
  let done = false, hidden = false;
  let budgetCharge = 0, probeEvaluations = 0, probeSteps = 0, firstTransaction = false;
  const widths = new Set();
  let engineCaptures = 0, engineCalls = 0, rendererProbe = null;
  let fixtureTile = null, bodyAfterApply = null, bodyAfterLoad = null;
  const setupClock = {};
  const passiveIntervals = new Float64Array(20000), passiveRows = new Float64Array(20000 * 12);
  let passiveCount = 0, passiveStart, passiveEnd, passiveBefore, passiveAfter, passiveSteps = 0, passiveEligible = 0, passiveOtherSteps = 0, replayPartial, stage = 'initialization';
  let activeProbeEligible = 0, activeProbeEvaluations = 0, activeProbeSteps = 0;

  const check = (pass, message) => { if (!pass) throw new Error(message); };
  const play = on => {
    const button = document.querySelector('#play');
    if ((button.getAttribute('aria-pressed') === 'true') !== on) button.click();
  };
  const patch = () => spec.path === 'close' ? __sys().patch : __roamers.get(window.__planet)?.patch;
  const clockState = () => ({ owed: Clock.owed, last: Clock.last, dropped: Clock.dropped, steps: Clock.steps, speed: Clock.speed,
    pending: __sys().system.bodies.map((b, i) => b.planet?._half ? i : null).filter(i => i !== null) });

  // Hold only the engine tick during fixture setup. Other animation callbacks stay native.
  window.requestAnimationFrame = callback => {
    if (callback !== window.tick) {
      if (rendererProbe && callback.name === 'tick') {
        const probe = rendererProbe;
        probe.nativeRequests++;
        return nativeFrame(timestamp => {
          probe.nativeCalls++;
          callback(timestamp);
        });
      }
      return nativeFrame(callback);
    }
    engineCaptures++;
    scheduledTick = callback;
    return -1;
  };
  if (replay) {
    Object.defineProperty(performance, 'now', { configurable: true,
      value: () => clockTime === undefined ? nativeNow() : clockTime });
  }

  function releaseLiveClock() {
    check(!replay && scheduledTick && scheduledTick === window.tick, 'Native clock needs the held production tick');
    const tick = scheduledTick;
    scheduledTick = undefined;
    window.requestAnimationFrame = browserFrame;
    nativeFrame(tick);
  }

  function continuity() {
    const planet = window.__planet;
    check(firstPatch && patch() === firstPatch && firstPatch.P === planet &&
      (spec.path === 'close' || __roamers.get(planet)?.P === planet), 'Focal patch changed');
  }
  function observePassiveSteps() {
    const step = CloseUp.Patch.prototype.step;
    CloseUp.Patch.prototype.step = function (dt) {
      continuity();
      if (passiveStart !== undefined && !done) {
        passiveSteps++;
        if (this !== firstPatch) passiveOtherSteps++;
        else {
          let live = 0;
          for (const animal of this.agents) if (animal.alive) live++;
          if (live >= spec.count) passiveEligible++;
        }
      }
      return step.call(this, dt);
    };
  }

  function observe() {
    const originalStep = CloseUp.Patch.prototype.step;
    CloseUp.Patch.prototype.step = function (dt) {
      continuity();
      const live = this.agents.reduce((count, a) => count + Number(a.alive), 0);
      patchSteps++;
      patchSeconds += dt;
      if (activeFrame) {
        const record = { index: patchSteps, dt, live, tile: this.k, focal: this === firstPatch };
        activeFrame.steps.push(record);
        activeProbeEligible = activeProbeEvaluations = activeProbeSteps = 0;
        const result = originalStep.call(this, dt);
        record.probe = instrumented ? { eligible: activeProbeEligible, evaluations: activeProbeEvaluations,
          steps: activeProbeSteps } : null;
        return result;
      } else if (collecting) {
        check(phaseCount < phaseRows.length / 12, 'Patch telemetry overflow');
        const offset = phaseCount++ * 12;
        phaseRows[offset] = rowCount;
        phaseRows[offset + 1] = dt;
        phaseRows[offset + 2] = live;
        phaseRows[offset + 3] = Number(this === firstPatch);
        const stepStart = nativeNow();
        const result = originalStep.call(this, dt);
        phaseRows[offset + 11] = nativeNow() - stepStart;
        for (let i = 0; i < 7; i++) phaseRows[offset + 4 + i] = totals[i];
        totals.fill(0);
        return result;
      }
      return originalStep.call(this, dt);
    };
    const roamer = CloseUp.Roamer.prototype.step;
    if (replay) CloseUp.Roamer.prototype.step = function (n) {
      const result = roamer.call(this, n);
      if (activeFrame) activeFrame.visits.push([n, result, this.visits, this.patch?.k ?? null]);
      return result;
    };
    const frame = Clock.frame;
    if (replay) Clock.frame = step => frame(() => {
      const result = step();
      const owners = clockState().pending;
      // End the frame after the first completed transaction, including the clock's debit.
      const charge = firstTransaction ? budgetCharge : 13;
      if (result !== false) firstTransaction = true;
      pendingAttempts.push([result, owners, charge]);
      clockTime += charge;
      return result;
    });
    else Clock.frame = step => {
      const begin = nativeNow();
      const result = frame(step);
      clockMs = nativeNow() - begin;
      return result;
    };
  }

  // Numbers retain their bit patterns, while the reference table preserves ordering and aliases.
  function encodeGraph(root, saveSemantics = false, substitutions = new Map()) {
    const refs = new Map(), objects = [], bits = new DataView(new ArrayBuffer(8));
    const visit = value => {
      if (substitutions.has(value)) return ['save-reference', substitutions.get(value)];
      if (typeof value === 'number') {
        bits.setFloat64(0, saveSemantics && Object.is(value, -0) ? 0 : value);
        return ['number', bits.getUint32(0), bits.getUint32(4)];
      }
      if (value === undefined) return ['undefined'];
      if (typeof value === 'function') return ['function', value.name];
      if (value === null || typeof value !== 'object') return value;
      if (refs.has(value)) return ['ref', refs.get(value)];
      const index = objects.length;
      refs.set(value, index);
      objects.push(null);
      let payload;
      if (ArrayBuffer.isView(value)) payload = saveSemantics
        ? Array.from(new Uint8Array(value.buffer, value.byteOffset, value.byteLength))
        : [visit(value.buffer), value.byteOffset, value.byteLength];
      else if (value instanceof ArrayBuffer) payload = Array.from(new Uint8Array(value));
      else if (value instanceof Map) payload = [...value].map(([k, v]) => [visit(k), visit(v)]);
      else if (value instanceof Set) payload = [...value].map(visit);
      else if (saveSemantics && Array.isArray(value)) payload = Array.from(value, visit);
      else payload = Object.entries(value).filter(([, item]) => !saveSemantics || typeof item !== 'function')
        .map(([key, item]) => [key, visit(item)]);
      objects[index] = [value.constructor?.name, Array.isArray(value) ? value.length : null, payload];
      return ['ref', index];
    };
    return JSON.stringify([visit(root), objects]);
  }

  async function checkpoint(label, plant = false) {
    const sys = __sys();
    const state = { setupRoamer: label === 'fixture' ? setupClock.roamer ?? null : null, system: sys.system, current: sys.cur, selected: sys.sel, bank: sys.bank, creative: sys.creative,
      owned: sys.owned, roamer: __roamers.get(window.__planet) ?? null, patch: sys.patch,
      clock: clockState(), history: Clock.hist, away: Clock.away, patchSteps, patchSeconds };
    // Change the real authoritative bank field on a checkpoint copy, before canonical encoding.
    if (plant) state.bank += 1;
    return window.__persistEvidence(label, encodeGraph(state));
  }

  async function retainedRoamer(label) {
    const planet = window.__planet, roamer = __roamers.get(planet);
    if (!roamer) return null;
    const substitutes = new Map([[planet, 'focal planet']]);
    for (const group of ['species', 'fungi', 'animals']) {
      for (const lineage of planet[group] ?? []) substitutes.set(lineage, 'live lineage:' + group + ':' + lineage.id);
    }
    // Preserve binding checks separately. An unbound object will serialize as a graph, not a token.
    const retained = { roamer, rng: planet.rs, bindings: { planet: roamer.P === planet,
      patch: roamer.patch?.P === planet } };
    return window.__persistEvidence(label, encodeGraph(retained, true, substitutes));
  }

  function checkEngineGlobals() {
    const requiredFunctions = {
      __sys: window.__sys, __draw: window.__draw, __camFly: window.__camFly,
      __setSpeed: window.__setSpeed, tick: window.tick, setView: window.setView,
      'CloseUp.Patch': window.CloseUp?.Patch, 'CloseUp.Patch.step': window.CloseUp?.Patch?.prototype.step,
      'CloseUp.Patch.spawn': window.CloseUp?.Patch?.prototype.spawn,
      'CloseUp.Roamer': window.CloseUp?.Roamer, 'CloseUp.Roamer.step': window.CloseUp?.Roamer?.prototype.step,
      'Clock.frame': window.Clock?.frame, 'Goals.setOn': window.Goals?.setOn,
      'PlanetSim.seedState': window.PlanetSim?.seedState,
      'Saves.open': window.Saves?.open, 'Saves.apply': window.Saves?.apply,
      '__save.saveGame': window.__save?.saveGame, '__save.loadGame': window.__save?.loadGame,
      '__save.idb': window.__save?.idb
    };
    for (const [name, value] of Object.entries(requiredFunctions))
      check(typeof value === 'function', 'Engine contract requires callable ' + name);
    check(window.__roamers instanceof WeakMap, 'Engine contract requires a WeakMap at __roamers');
    check(Array.isArray(window.Clock.hist), 'Engine contract requires a clock history array');
    for (const field of ['speed', 'owed', 'last', 'dropped', 'steps', 'away'])
      check(typeof window.Clock[field] === 'number', 'Engine contract requires numeric Clock.' + field);
    checkBodyIdentity('initial engine state');
    // probeAt is a shared lexical binding. Null is a valid initial value.
    check(probeAt === null || typeof probeAt === 'object', 'Unexpected engine probeAt shape');
  }

  function checkBodyIdentity(stage) {
    const sys = window.__sys(), current = window.__planet;
    const body = sys.system?.bodies?.[sys.cur];
    check(current && typeof current === 'object' && current === body?.planet,
      stage + ': current system body does not own window.__planet');
    check(sys.sel === sys.cur, stage + ': selected body differs from current body');
    return { current: sys.cur, selected: sys.sel, name: body.name, planetBound: true };
  }

  async function rendererDispatch() {
    await ready();
    check(replay && scheduledTick === window.tick && engineCaptures > 0, 'Production engine tick was not captured');
    check(typeof window.__vis3d?.enable === 'function' && typeof window.__vis3d?.disable === 'function',
      'Renderer lifecycle API unavailable');
    stage = 'renderer native dispatch';
    const probe = { nativeRequests: 0, nativeCalls: 0, engineCaptures, enabled: false, active: false };
    rendererProbe = probe;
    const previousView = __sys().view;
    try {
      setView('globe');
      probe.enabled = await window.__vis3d.enable();
      if (probe.enabled) {
        for (let i = 0; i < 4 && !probe.nativeCalls; i++) await new Promise(resolve => nativeFrame(resolve));
        probe.active = window.__vis3d.active();
      }
      return probe;
    } finally {
      window.__vis3d.disable();
      setView(previousView);
      rendererProbe = null;
    }
  }

  async function ready() {
    checkEngineGlobals();
    document.querySelector('#welcomeok')?.click();
    play(false);
  }

  async function prepare(options) {
    stage = 'prepare';
    spec = options;
    await ready();
    setupClock.beforeApply = clockState();
    const text = await fetch(spec.world).then(response => {
      check(response.ok, 'Fixture unavailable');
      return response.text();
    });
    const opened = await Saves.open(text);
    const body = opened.g.system.bodies[opened.g.cur];
    opened.g.system = { ...opened.g.system, bodies: [{ ...body, claimed: true, home: true }], home: 0 };
    opened.g.cur = 0;
    Saves.apply(opened, 'PERSIST-001');
    bodyAfterApply = checkBodyIdentity('after fixture apply');
    setupClock.afterApply = clockState();
    Goals.setOn(false);
    play(false);
    setView('surface');
    const planet = window.__planet;
    const species = planet.animals.find(a => a.id === spec.lineage);
    check(species?.brain, 'Frozen fixture lineage missing');
    const widths = { native: species.nh, maximum: PlanetSim.BRAIN.NH };
    check(widths.native === 6 && spec.hiddenWidth === 6 && widths.maximum === 8, 'Unexpected evaluator width');
    planet.rs = PlanetSim.seedState(spec.seed);
    const tile = species.cover.reduce((best, value, k) =>
      (planet.elev[k] > 0) === species.land && value > (best < 0 ? 0 : species.cover[best]) ? k : best, -1);
    check(tile >= 0, 'No positive frozen lineage cover in its habitat');
    fixtureTile = { tile, land: species.land, cover: species.cover[tile],
      elevation: planet.elev[tile], animTot: planet.animTot[tile] };
    check(planet.animTot[tile] >= 0.02, 'Frozen tile animal total below 0.02: ' + planet.animTot[tile]);
    probeAt = { i: tile % planet.W, j: (tile / planet.W) | 0 };
    if (spec.path === 'close') {
      diveExact = true;
      try { setView('close'); } finally { diveExact = false; }
    } else {
      const prior = __roamers.get(planet);
      const roamer = new CloseUp.Roamer(planet);
      setupClock.roamer = { origin:'new', replaced:!!prior, visits:roamer.visits };
      roamer.patch = new CloseUp.Patch(planet, tile);
      __roamers.set(planet, roamer);
      setupClock.roamer.registered = __roamers.get(planet) === roamer && roamer.P === planet;
      check(setupClock.roamer.registered && !roamer.visits, 'Roamer registration');
      __camFly(Math.floor(tile / planet.W) * planet.W + (tile % planet.W + Math.floor(planet.W / 2)) % planet.W, 4, true);
    }
    firstPatch = patch();
    check(firstPatch?.k === tile, 'Wrong focal patch');
    firstPatch.rs = PlanetSim.seedState(spec.seed);
    firstPatch.agents.length = 0;
    firstPatch.lineages = [species];
    firstPatch.selected = null;
    for (let i = 0; i < spec.count; i++) firstPatch.spawn(species, null);
    check(firstPatch.agents.length === spec.count && firstPatch.agents.every(a => a.alive && a.nh === spec.hiddenWidth)
      && new Set(firstPatch.agents.map(a => a.id)).size === spec.count, 'Roster mismatch');
    widths.spawned = firstPatch.agents.map(a => a.nh);
    check(species.nh === widths.native, 'Width changed during spawn');
    setupClock.beforeSpeed = clockState();
    __setSpeed(1);
    if (spec.speed === 4) __setSpeed(4);
    if (spec.speed === 16) document.querySelector('#fast').click();
    setupClock.afterSpeed = clockState();
    const failures = [];
    const { speed, owed, pending, last, steps, dropped } = setupClock.afterSpeed;
    if (speed !== spec.speed) failures.push('Clock.speed expected ' + spec.speed + ', got ' + speed);
    if (owed !== 0) failures.push('Clock.owed expected 0, got ' + owed);
    if (pending.length) failures.push('pending bodies expected [], got ' + JSON.stringify(pending));
    if (last !== 0) failures.push('Clock.last expected 0, got ' + last);
    if (steps !== 0) failures.push('Clock.steps expected 0, got ' + steps);
    if (dropped !== 0) failures.push('Clock.dropped expected 0, got ' + dropped);
    setupClock.failures = failures;
    check(failures.length === 0, 'Unexpected initial clock state: ' + failures.join('; '));
    if (passive) observePassiveSteps();
    else if (!frameOnly) observe();
    document.addEventListener('visibilitychange', () => { if (document.hidden) hidden = true; });
    return { widths, tile, fixtureTile, setupClock, identity: bodyAfterApply, fixture: await checkpoint("fixture") };
  }

  function replayFrame(time, charge) {
    continuity();
    check(scheduledTick === window.tick && replay, 'Expected captured production engine tick');
    engineCalls++;
    activeFrame = { time, charge, before: clockState(), steps: [], visits: [] };
    pendingAttempts = [];
    budgetCharge = charge;
    clockTime = time;
    try { scheduledTick(time); }
    finally { clockTime = undefined; }
    const record = { ...activeFrame, after: clockState(), attempts: pendingAttempts };
    activeFrame = undefined;
    return record;
  }

  async function runReplay(schedule, label, plant = false) {
    stage = label;
    play(true);
    const checkpoints = [], frames = [], callsBefore = engineCalls;
    replayPartial = { label, frames, checkpoints, coverage: null };
    checkpoints.push([0, await checkpoint(label + '-0')]);
    if (plant) replayPartial.planted = await checkpoint(label + '-bank-plant', true);
    let firstCompletion = null;
    for (const [time, charge] of schedule) {
      const record = replayFrame(time, charge);
      frames.push(record);
      const complete = firstCompletion === null && record.after.steps > record.before.steps;
      if (complete) firstCompletion = frames.length;
      if (complete || frames.length === 1 || frames.length % 16 === 0 || frames.length === schedule.length)
        checkpoints.push([frames.length, await checkpoint(label + '-' + frames.length)]);
    }
    replayPartial.firstCompletion = firstCompletion;
    replayPartial.engineTick = { captures: engineCaptures, calls: engineCalls - callsBefore };
    replayPartial.completedTransactions = frames.at(-1).after.steps - frames[0].before.steps;
    replayPartial.patchSteps = frames.reduce((total, frame) => total + frame.steps.length, 0);
    replayPartial.coverage = instrumented ? { steps: probeSteps, evaluations: probeEvaluations } : null;
    check(frames.some(frame => frame.steps.length), 'Zero work in purity replay');
    return replayPartial;
  }

  function passiveState(timestamp) {
    const current = patch();
    let live = 0;
    for (const animal of current?.agents ?? []) if (animal.alive) live++;
    return { timestamp, live, focal: current === firstPatch, patchTime: current?.t ?? null,
      transactions: Clock.steps, clockLast: Clock.last, debt: Clock.owed, dropped: Clock.dropped,
      visible: !document.hidden };
  }

  function pulse(timestamp) {
    continuity();
    if (start === undefined) start = timestamp + spec.warmupMs;
    if (timestamp >= start) {
      const state = passive ? passiveState(timestamp) : null;
      passiveAfter = state;
      if (passiveStart === undefined) {
        passiveBefore = state;
        passiveStart = timestamp;
        passiveEnd = timestamp + spec.sampleMs;
      } else {
        check(passiveCount < passiveIntervals.length, 'Passive frame buffer overflow');
        if (state) {
          passiveRows.set([state.timestamp, state.live, Number(state.focal), state.patchTime, state.transactions,
            state.clockLast, state.debt, state.dropped, Number(state.visible), passiveSteps, passiveEligible,
            passiveOtherSteps], passiveCount * 12);
          if (!state.focal || !state.visible) passiveBefore.invalidFrame = true;
        }
        passiveIntervals[passiveCount++] = timestamp - lastFrame;
        if (timestamp >= passiveEnd) done = true;
      }
    }
    lastFrame = timestamp;
    if (!done) nativeFrame(pulse);
    else play(false);
  }

  function timerResolution() {
    const deltas = [];
    const origin = nativeNow();
    let previous = origin;
    while (deltas.length < 128 && nativeNow() - origin < 100) {
      const now = nativeNow();
      if (now === previous) continue;
      deltas.push(now - previous);
      previous = now;
    }
    return { samples: deltas.length, minimumPositiveMs: deltas.length ? Math.min(...deltas) : null, deltas };
  }

  function sample(timestamp) {
    continuity();
    if (start === undefined) start = timestamp + spec.warmupMs;
    const now = nativeNow();
    const timeSinceClock = previousClock && previousClock.last ? now - previousClock.last : 0;
    const state = clockState();
    if (timestamp >= start && !done) {
      if (collecting) {
        check(rowCount < rows.length / 15, 'Frame telemetry overflow');
        rows.set([timestamp, timestamp - lastFrame, state.steps, state.owed, state.dropped,
          state.last, timeSinceClock, state.last && previousClock.last ? Math.max(0, state.last - previousClock.last - 250) : 0,
          state.pending[0] ?? -1, patchSteps, patchSeconds, Number(patch() === firstPatch), Number(document.hidden), phaseCount, clockMs], rowCount++ * 15);
      }
      collecting = timestamp < start + spec.sampleMs;
      if (!collecting) done = true;
      totals.fill(0);
    }
    previousClock = state;
    lastFrame = timestamp;
    if (!done || state.pending.length) nativeFrame(sample);
    else play(false);
  }

  function startSample(inactive = false) {
    stage = frameOnly ? "frame-only baseline" : passive ? "passive frames" : "detailed frames";
    play(!inactive);
    releaseLiveClock();
    nativeFrame(passive || frameOnly ? pulse : sample);
  }

  async function save() {
    stage = "save";
    play(false);
    if (replay) replayFrame(16000, 0);
    else await new Promise(resolve => nativeFrame(() => nativeFrame(resolve)));
    const state = clockState();
    check(!state.pending.length && state.owed >= 0 && state.owed < 1 && state.last === 0, 'Save checkpoint is not idle and settled');
    const retained = replay ? await retainedRoamer('before-save-roamer') : null;
    check(await __save.saveGame('manual'), 'Manual save failed');
    const record = await __save.idb('readonly', store => store.get('slot1'));
    check(record?.bytes?.length > 0, 'Missing stored payload bytes');
    return { state, retained, bytes: record.bytes.length, hasOpenPatch: !!__sys().patch,
      identity: checkBodyIdentity('manual save checkpoint') };
  }

  async function load() {
    stage = "load";
    await ready();
    const from = nativeNow();
    check(await __save.loadGame('manual'), 'Manual load failed');
    bodyAfterLoad = checkBodyIdentity('after manual load');
    if (!replay) releaseLiveClock();
    await new Promise(resolve => nativeFrame(() => { __draw(); resolve(); }));
    const loadToNextDrawMs = nativeNow() - from;
    const roamer = __roamers.get(window.__planet);
    spec = { path: 'roamer' };
    firstPatch = undefined;
    if (replay) observe();
    return { loadToNextDrawMs, identity: bodyAfterLoad, close: !!__sys().patch, roamer: roamer?.patch?.agents?.length ?? null,
      identityBound: !roamer || roamer.P === window.__planet && (!roamer.patch || roamer.patch.P === window.__planet),
      retained: replay ? await retainedRoamer("after-load-roamer") : null,
      state: replay ? await checkpoint("restored-world") : null };
  }

  window.__persist = {
    boundary() {
      continuity();
      return { steps:Clock.steps, time:patch().t, same:patch()===firstPatch };
    },
    async idleHz() {
      const times = [];
      do {
        const stamp = await new Promise(resolve=>nativeFrame(resolve));
        check(!document.hidden && (!times.length || stamp>times.at(-1)), 'Invalid idle frame');
        times.push(stamp);
      } while(times.at(-1)-times[0]<2000);
      const dt=times.slice(1).map((t,i)=>t-times[i]).sort((a,b)=>a-b);
      return 2000/(dt[Math.floor(dt.length/2)]+dt[Math.floor((dt.length-1)/2)]);
    },
    acceptRestore() {
      firstPatch = patch();
      continuity();
      const live = window.__planet.animals;
      const bound = group => group.every(x => live.includes(x));
      check(!bound([{ ...firstPatch.lineages[0] }]), 'Copied lineage control accepted');
      check(bound(firstPatch.lineages) &&
        firstPatch.agents.every(a => live.includes(a.sp)), 'Copied lineage on reload');
      return { copiedRejected:true, agents:firstPatch.agents.length, visits:__roamers.get(window.__planet).visits };
    },
    ready, prepare, runReplay, startSample, save, load, rendererDispatch,
    progress: () => ({ patchTime: patch()?.t ?? null, transactions: Clock.steps }),
    sampleDone: () => done && (passive || frameOnly || !clockState().pending.length), timerResolution,
    result: () => ({ rows: Array.from(rows.slice(0, rowCount * 15)), phases: Array.from(phaseRows.slice(0, phaseCount * 12)),
      stage, hidden, widths: [...widths], passiveIntervals: Array.from(passiveIntervals.slice(0, passiveCount)),
      passiveWork: { before: passiveBefore, after: passiveAfter, steps: passiveSteps, eligible: passiveEligible, otherSteps: passiveOtherSteps,
        rows: Array.from(passiveRows.slice(0, passiveCount * 12)) },
      replayPartial, activeFrame, fixtureTile, bodyAfterApply, bodyAfterLoad, setupClock, engineCaptures, engineCalls }),
    probeEligible() {
      if (activeFrame) activeProbeEligible++;
      if (collecting) totals[6]++;
    },
    probeNow: () => collecting ? nativeNow() : 0,
    probeAgent(sense, neighbours, brain, width) {
      if (activeFrame) { probeEvaluations++; activeProbeEvaluations++; }
      if (!collecting) return;
      totals[0] += sense;
      totals[1] += neighbours;
      totals[2] += brain;
      totals[4]++;
      widths.add(width);
    },
    probePatch(begin) {
      if (activeFrame) { probeSteps++; activeProbeSteps++; }
      if (collecting) {
        totals[3] += nativeNow() - begin;
        totals[5]++;
      }
    }
  };
}

module.exports = { browserHarness };
