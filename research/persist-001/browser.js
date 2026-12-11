'use strict';

function browserHarness({ replay }) {
  const nativeNow = performance.now.bind(performance);
  const nativeFrame = requestAnimationFrame.bind(window);
  let tick, clockTime, activeFrame, pendingAttempts = [], patchSteps = 0, patchSeconds = 0;
  let totals = new Float64Array(6);
  let phaseRows = new Float64Array(262144 * 11), phaseCount = 0;
  let rows = new Float64Array(20000 * 15), rowCount = 0, lastFrame = null;
  let start, previousClock, firstPatch, spec, collecting = false, clockMs = 0;
  let done = false, hidden = false;
  let budgetCharge = 0, probeEvaluations = 0, probeSteps = 0;
  const widths = new Set();

  const check = (pass, message) => { if (!pass) throw new Error(message); };
  const play = on => {
    const button = document.querySelector('#play');
    if ((button.getAttribute('aria-pressed') === 'true') !== on) button.click();
  };
  const patch = () => spec.path === 'close' ? __sys().patch : __roamers.get(__planet())?.patch;
  const clockState = () => ({ owed: Clock.owed, last: Clock.last, dropped: Clock.dropped, steps: Clock.steps, speed: Clock.speed,
    pending: __sys().system.bodies.map((b, i) => b.planet?._half ? i : null).filter(i => i !== null) });

  if (replay) {
    window.requestAnimationFrame = callback => {
      if (callback.name !== 'tick') return nativeFrame(callback);
      tick = callback;
      return -1;
    };
    Object.defineProperty(performance, 'now', { configurable: true,
      value: () => clockTime === undefined ? nativeNow() : clockTime });
  }

  function observe() {
    const originalStep = CloseUp.Patch.prototype.step;
    CloseUp.Patch.prototype.step = function (dt) {
      const live = this.agents.reduce((count, a) => count + Number(a.alive), 0);
      patchSteps++;
      patchSeconds += dt;
      if (activeFrame) {
        activeFrame.steps.push([patchSteps, dt, live, this.k, Number(this === firstPatch)]);
      } else if (collecting) {
        check(phaseCount < phaseRows.length / 11, 'Patch telemetry overflow');
        const offset = phaseCount++ * 11;
        phaseRows[offset] = rowCount;
        phaseRows[offset + 1] = dt;
        phaseRows[offset + 2] = live;
        phaseRows[offset + 3] = Number(this === firstPatch);
        const stepStart = nativeNow();
        const result = originalStep.call(this, dt);
        phaseRows[offset + 10] = nativeNow() - stepStart;
        for (let i = 0; i < 6; i++) phaseRows[offset + 4 + i] = totals[i];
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
      pendingAttempts.push([result, owners, budgetCharge]);
      clockTime += budgetCharge;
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
  function encodeGraph(root) {
    const refs = new Map(), objects = [], bits = new DataView(new ArrayBuffer(8));
    const visit = value => {
      if (typeof value === 'number') {
        bits.setFloat64(0, value);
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
      if (ArrayBuffer.isView(value)) payload = [visit(value.buffer), value.byteOffset, value.byteLength];
      else if (value instanceof ArrayBuffer) payload = Array.from(new Uint8Array(value));
      else if (value instanceof Map) payload = [...value].map(([k, v]) => [visit(k), visit(v)]);
      else if (value instanceof Set) payload = [...value].map(visit);
      else payload = Object.entries(value).map(([key, item]) => [key, visit(item)]);
      objects[index] = [value.constructor?.name, Array.isArray(value) ? value.length : null, payload];
      return ['ref', index];
    };
    return JSON.stringify([visit(root), objects]);
  }

  async function digest(text) {
    const value = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
    return Array.from(new Uint8Array(value), b => b.toString(16).padStart(2, "0")).join("");
  }

  function checkpoint() {
    const sys = __sys();
    return encodeGraph({ system: sys.system, selected: sys.sel, bank: sys.bank, creative: sys.creative,
      owned: sys.owned, roamer: __roamers.get(__planet()) ?? null, patch: sys.patch,
      clock: clockState(), history: Clock.hist, away: Clock.away, patchSteps, patchSeconds });
  }

  async function ready() {
    document.querySelector('#welcomeok')?.click();
    play(false);
  }

  async function prepare(options) {
    spec = options;
    await ready();
    const text = await fetch(spec.world).then(response => {
      check(response.ok, 'Fixture unavailable');
      return response.text();
    });
    const opened = await Saves.open(text);
    const body = opened.g.system.bodies[opened.g.cur];
    opened.g.system = { ...opened.g.system, bodies: [{ ...body, claimed: true, home: true }], home: 0 };
    opened.g.cur = 0;
    Saves.apply(opened, 'PERSIST-001');
    Goals.setOn(false);
    play(false);
    setView('surface');
    const planet = __planet();
    const species = planet.animals.find(a => a.id === spec.lineage);
    check(species?.brain, 'Frozen fixture lineage missing');
    // The fixture uses the existing full-width evaluator at every population.
    species.nh = spec.hiddenWidth;
    planet.rs = PlanetSim.seedState(spec.seed);
    const tile = species.cover.reduce((best, value, k) =>
      planet.elev[k] > 0 && value > (best < 0 ? 0 : species.cover[best]) ? k : best, -1);
    check(tile >= 0 && planet.animTot[tile] >= 0.02, 'Frozen tile unavailable');
    probeAt = { i: tile % planet.W, j: (tile / planet.W) | 0 };
    if (spec.path === 'close') {
      setView('close');
    } else {
      const roamer = new CloseUp.Roamer(planet);
      roamer.patch = new CloseUp.Patch(planet, tile);
      __roamers.set(planet, roamer);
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
    __setSpeed(1);
    if (spec.speed === 16) document.querySelector('#fast').click();
    check(Clock.speed === spec.speed && Clock.owed === 0 && !clockState().pending.length, 'Unexpected initial clock state');
    observe();
    document.addEventListener('visibilitychange', () => { if (document.hidden) hidden = true; });
    return { tile, fixture: await digest(checkpoint()) };
  }

  function replayFrame(time, charge) {
    check(tick && replay, 'Expected scheduled product tick');
    activeFrame = { time, charge, before: clockState(), steps: [], visits: [] };
    pendingAttempts = [];
    budgetCharge = charge;
    clockTime = time;
    try { tick(time); }
    finally { clockTime = undefined; }
    const record = { ...activeFrame, after: clockState(), attempts: pendingAttempts };
    activeFrame = undefined;
    return record;
  }

  async function runReplay(schedule, startPlaying) {
    play(startPlaying);
    const checkpoints = [[0, await digest(checkpoint())]], frames = [];
    for (const [time, charge] of schedule) {
      const record = replayFrame(time, charge);
      frames.push(record);
      if (frames.length === 1 || frames.length % 16 === 0 || frames.length === schedule.length)
        checkpoints.push([frames.length, await digest(checkpoint())]);
    }
    check(!startPlaying || frames.some(frame => frame.steps.length), 'Zero work in purity replay');
    return { frames, checkpoints, coverage: [probeSteps, probeEvaluations] };
  }

  function sample(timestamp) {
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

  function startSample() {
    play(true);
    nativeFrame(sample);
  }

  async function save() {
    play(false);
    if (replay) replayFrame(16000, 0);
    else await new Promise(resolve => nativeFrame(() => nativeFrame(resolve)));
    const state = clockState();
    check(!state.pending.length && state.owed >= 0 && state.owed <= 1 && state.last === 0, 'Save checkpoint is not idle and settled');
    check(await __save.saveGame('manual'), 'Manual save failed');
    const record = await __save.idb('readonly', store => store.get('slot1'));
    check(record?.bytes?.length > 0, 'Missing stored payload bytes');
    return { state, bytes: record.bytes.length, hasOpenPatch: !!__sys().patch };
  }

  async function load() {
    await ready();
    const from = nativeNow();
    check(await __save.loadGame('manual'), 'Manual load failed');
    await new Promise(resolve => nativeFrame(() => { __draw(); resolve(); }));
    const elapsedMs = nativeNow() - from;
    const roamer = __roamers.get(__planet());
    spec = { path: 'roamer' };
    if (replay) observe();
    return { elapsedMs, close: !!__sys().patch, roamer: roamer?.patch?.agents?.length ?? null,
      identityBound: !roamer || roamer.P === __planet() && roamer.patch?.P === __planet(),
      state: replay ? await digest(checkpoint()) : null };
  }

  window.__persist = {
    ready, prepare, runReplay, startSample, save, load, sampleDone: () => done && !clockState().pending.length,
    result: () => ({ rows: Array.from(rows.slice(0, rowCount * 15)), phases: Array.from(phaseRows.slice(0, phaseCount * 11)),
      hidden, widths: [...widths] }),
    probeNow: () => collecting ? nativeNow() : 0,
    probeAgent(sense, neighbours, brain, width) {
      if (activeFrame) probeEvaluations++;
      if (!collecting) return;
      totals[0] += sense;
      totals[1] += neighbours;
      totals[2] += brain;
      totals[4]++;
      widths.add(width);
    },
    probePatch(begin) {
      if (activeFrame) probeSteps++;
      if (collecting) {
        totals[3] += nativeNow() - begin;
        totals[5]++;
      }
    }
  };
}

module.exports = { browserHarness };
