'use strict';
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { capture } = require('./exec-parity-record.js');

function replacePinned(source, needle, replacement, count = 1) {
  assert.equal(source.split(needle).length - 1, count, 'unexpected probe anchor: ' + needle);
  return source.split(needle).join(replacement);
}

// This runs inside the intercepted loop.js response and reads the real scheduler's lexical state.
function createProbe(captureAuthority) {
  let manifest = null, transaction = null, calls = null;
  const events = [];
  const idAt = index => manifest[index]?.id ?? null;
  const log = (kind, values) => events.push({
    sequence: events.length + 1, at: performance.now(), transaction, kind, ...values,
  });
  function snapshot() {
    return {
      current: idAt(cur), preview: idAt(sel), time: system.t, bank: energyBank, creative: creativeMode,
      hold: !!window.__saveHold,
      bodies: system.bodies.map((body, index) => {
        const p = body.planet, roamer = p && roamers.get(p);
        if (body.name !== manifest[index]?.name || (p?.p.seed ?? null) !== manifest[index].seed) {
          throw new Error('body identity changed at slot ' + index);
        }
        return {
          id: idAt(index), eligible: !!(body.claimed && p), step: p?.step_ ?? null,
          half: !!p?._half, pending: p?._jd ? captureAuthority(p._jd) : null,
          energyArtifacts: p?.artifacts.filter(a => a.type === 'energy').length ?? 0,
          roamer: roamer ? { visits: roamer.visits, patchTime: roamer.patch?.t ?? null,
            bound: roamer.P === p && (!roamer.patch || roamer.patch.P === p) } : null,
        };
      }),
    };
  }
  function observeAttempt(source, run) {
    if (!manifest) return run();
    const before = snapshot();
    calls = [];
    try {
      const returned = run();
      log('attempt', { source, before, after: snapshot(), returned, roamerCalls: calls });
      return returned;
    } finally {
      calls = null;
    }
  }
  function observeRoamer(roamer, planet, argument, run) {
    if (!calls) return run();
    const priorPatch = roamer.patch, priorTime = priorPatch?.t;
    const canReusePatch = !!priorPatch && priorPatch.P === planet && priorTime <= 120 && planet.animals.length > 0;
    const returned = run();
    const p = roamer.patch;
    calls.push({ body: idAt(system.bodies.findIndex(body => body.planet === planet)), argument, returned, canReusePatch,
      advanced: !!p && p.t > (p === priorPatch ? priorTime : 0),
      bound: roamer.P === planet && (!p || p.P === planet) });
    return returned;
  }
  function observeHeldFrame(run) {
    if (!manifest) return run();
    const before = snapshot();
    const returned = run();
    log('held-frame', { before, after: snapshot() });
    return returned;
  }
  window.__execParityB = {
    configure(bodies) {
      if (bodies.length !== system.bodies.length || new Set(bodies.map(body => body.id)).size !== bodies.length) {
        throw new Error('expected one stable identity for every system body');
      }
      manifest = bodies.map(body => ({ ...body }));
      return snapshot();
    },
    bindTransaction(id) { transaction = id; },
    readEvents() { return events.slice(); },
    emit(kind, values) { if (manifest) log(kind, values); },
    snapshot,
    capture(root) { return captureAuthority(root); },
    authority() {
      const omissions = new Map();
      const bodies = system.bodies.map(body => {
        const { planet: p, ...bodyFields } = body;
        if (!p) return { bodyFields, p: null, roamer: null };
        omissions.set(p, new Set(['sliced', 'splitSteps', '_job', 'stageMs', '_noise']));
        return { bodyFields, p, roamer: roamers.get(p) ?? null };
      });
      const { bodies: ignored, ...systemFields } = system;
      return captureAuthority({
        systemFields, bodies, cur, sel, energyBank, creativeMode, unlocked,
        goals: window.Goals?.state(), speed: window.__speed?.(),
      }, new Set(), omissions);
    },
    envelope() {
      const code = fn => fn ? Function.prototype.toString.call(fn) : null;
      return system.bodies.map((body, slot) => {
        const p = body.planet;
        return { id: idAt(slot), sliced: p?.sliced, splitSteps: p?.splitSteps,
          job: p?._job?.map(stage => typeof stage === 'function'
            ? { code: code(stage), free: code(stage.free) }
            : { code: code(stage.mk), setup: code(stage.gen), started: !!stage.it }) ?? null };
      });
    },
  };
  return { observeAttempt, observeHeldFrame, observeRoamer };
}

function instrumentLoop(source) {
  // Supply the two Buffer operations used by the unchanged Stage A encoder inside this browser realm.
  const encoder = `(() => {
    const SharedArrayBuffer = globalThis.SharedArrayBuffer || class UnavailableSharedArrayBuffer {};
    const Buffer = {
      alloc() {
        const bytes = new DataView(new ArrayBuffer(8));
        return {
          writeDoubleBE(value, offset) { bytes.setFloat64(offset, value); },
          toString() { return [...new Uint8Array(bytes.buffer)].map(byte => byte.toString(16).padStart(2, '0')).join(''); },
        };
      },
      from(value) {
        return { toString() { return btoa(new Uint8Array(value).reduce((text, byte) => text + String.fromCharCode(byte), '')); } };
      },
    };
    return (${capture.toString()});
  })()`;
  source = replacePinned(source, 'function stepAll() {', `const stageBObserver = (${createProbe.toString()})(${encoder});
  function stepAll(source) { return stageBObserver.observeAttempt(source, stepAllOriginal); }
  function stepAllOriginal() {`);
  if (source.includes('function roamerOf(')) {
    /* SYSTEM-STEP-ATOMICITY-001: both paths visit through roamerOf(); each visit is observed exactly once, on the world that owns it. */
    source = replacePinned(source, '{ b.planet.step(); roamerOf(b.planet).step(6); }',
      '{ b.planet.step(); const R = roamerOf(b.planet); stageBObserver.observeRoamer(R, b.planet, 6, () => R.step(6)); }');
    source = replacePinned(source, 'roamerOf(b.planet).step(6); } /* and somewhere',
      '{ const R = roamerOf(b.planet); stageBObserver.observeRoamer(R, b.planet, 6, () => R.step(6)); } } /* and somewhere');
  } else {
    source = replacePinned(source, 'if (R) R.step(6);',
      'if (R) stageBObserver.observeRoamer(R, planet, 6, () => R.step(6));');
    source = replacePinned(source, 'R.step(6); } /* and somewhere',
      'stageBObserver.observeRoamer(R, b.planet, 6, () => R.step(6)); } /* and somewhere');
  }
  source = replacePinned(source, 'step: () => stepAll(),', "step: () => stepAll('manual'),");
  source = replacePinned(source, 'if (stepAll() !== false)', "if (stepAll('manual') !== false)");
  return replacePinned(source,
    'if (window.__saveHold) { if (window.Clock) Clock.idle(); } else if (window.Clock) Clock.frame(stepAll); else stepAll();',
    "if (window.__saveHold) { stageBObserver.observeHeldFrame(() => { if (window.Clock) Clock.idle(); }); } "
    + "else if (window.Clock) Clock.frame(() => stepAll('frame')); else stepAll('frame');");
}

function instrumentGoals(source) {
  source = replacePinned(source, 'const P = window.__planet; if (!P || !G.on) return;',
    "const P = window.__planet; window.__execParityB?.emit('goals-check', { enabled: G.on, hasPlanet: !!P }); if (!P || !G.on) return;");
  source = replacePinned(source, 'try { ok = !!ms.check(P, m, G); }',
    "try { window.__execParityB?.emit('goals-evaluate', { milestone: ms.id }); ok = !!ms.check(P, m, G); }");
  source = replacePinned(source, 'function grant(n, why) { if (window.__grant && window.__grant(n)) return n; return 0; }',
    `function grant(n, why) {
      const bankBefore = window.__sys?.().bank;
      const accepted = !!(window.__grant && window.__grant(n));
      window.__execParityB?.emit('goals-grant', { requested: n, accepted, bankBefore, bankAfter: window.__sys?.().bank });
      return accepted ? n : 0;
    }`);
  return replacePinned(source,
    'setInterval(() => { if (!document.hidden && !(window.__fingerBusy && window.__fingerBusy())) check(); }, 2000);',
    `setInterval(() => {
      const hidden = document.hidden;
      const busy = !hidden && !!(window.__fingerBusy && window.__fingerBusy());
      window.__execParityB?.emit('goals-interval', { hidden, busy });
      if (!hidden && !busy) check();
    }, 2000);`);
}

function instrumentSaves(source) {
  source = source.replaceAll('\r\n', '\n');
  source = replacePinned(source, 'function autosave(why, force) {',
    "function autosave(why, force) { window.__execParityB?.emit('autosave-call', { why, force });");
  source = replacePinned(source, 'async function saveTo(slot, why, force) {', `let stageBSaveSequence = 0;
  async function saveTo(slot, why, force) {
    const stageBSaveId = ++stageBSaveSequence;
    window.__execParityB?.emit('save-request', { id: stageBSaveId, slot, why, force });`);
  source = replacePinned(source, "if (savesInFlight.size && slot === 'auto' && !force) return false;",
    "if (savesInFlight.size && slot === 'auto' && !force) { window.__execParityB?.emit('save-coalesced', { id: stageBSaveId, slot }); return false; }");
  source = replacePinned(source, `const release = holdWorld();
      try {
        const g = snapshot(), sum = summary(g);
        return { g, sum, text: await freezeAsync(g) };
      } finally { release(); }`, `const release = holdWorld();
      window.__execParityB?.emit('save-hold-start', { id: stageBSaveId, slot });
      try {
        const g = snapshot(), sum = summary(g);
        window.__execParityB?.emit('save-capture', { id: stageBSaveId, slot });
        return { g, sum, text: await freezeAsync(g) };
      } finally {
        release();
        window.__execParityB?.emit('save-hold-end', { id: stageBSaveId, slot });
      }`);
  source = replacePinned(source, 'writeSave(slot, why, previous, snapshotReady));',
    'writeSave(slot, why, previous, snapshotReady, stageBSaveId));');
  source = replacePinned(source, 'async function writeSave(slot, why, previous, snapshotReady) {',
    'async function writeSave(slot, why, previous, snapshotReady, stageBSaveId) {');
  return replacePinned(source, `await put(slot, rec);
      if (slot === 'auto')`, `await put(slot, rec);
      window.__execParityB?.emit('save-commit', { id: stageBSaveId, slot, bytes: rec.bytes.length });
      if (slot === 'auto')`);
}

async function installSourceProbe(page, filename, expectedSourceHash, instrument) {
  const source = fs.readFileSync(path.join(__dirname, '..', filename));
  const hash = createHash('sha256').update(source).digest('hex');
  assert.equal(hash, expectedSourceHash, filename + ' differs from the pinned source');
  const body = instrument(source.toString('utf8'));
  await page.route('**/' + filename, route => route.fulfill({ contentType: 'text/javascript', body }));
}

function installLoopProbe(page, sourceHash) {
  return installSourceProbe(page, 'loop.js', sourceHash, instrumentLoop);
}

function installGoalsProbe(page, sourceHash) {
  return installSourceProbe(page, 'goals.js', sourceHash, instrumentGoals);
}

function installSavesProbe(page, sourceHash) {
  return installSourceProbe(page, 'saves.js', sourceHash, instrumentSaves);
}

module.exports = { installGoalsProbe, installLoopProbe, installSavesProbe, instrumentGoals, instrumentLoop, instrumentSaves };
