// LAYOUT-SHELL-001 — the shared behavioural oracle module (DIR-D175 §3).
//
// One set of behavioural predicates, two observation sources:
//   * the qualification fixture (gesture-fixture.html, window.__fx), where every behaviour is instrumented exactly, and
//   * the real game page, through a production adapter that reads only what the app actually exposes.
//
// The point of this file is that the fixture and the game harness call the SAME functions (`cameraMoved`, `descendedTo`,
// `exactlyOnce`, `guardLasted`, `noSelection`), so a probe that discriminates a defect on the fixture cannot quietly
// degrade into "the year changed" on the game page. Anything the game page does not expose is listed in
// `observation.missing` and the predicates return `null` for it. `null` is never a pass: the caller must turn it into
// FAIL or INCONCLUSIVE. There is deliberately no fallback to a world hash or a year change — that is the defect
// DIR-D175 §3 names.
//
// Usage (identical in both harnesses):
//   const O = ORACLES(page, { source: 'game' });      // or 'fixture'; auto-detected when omitted
//   await O.arm();
//   const a = await O.collect();
//   await driver.pinch({ ... });
//   const b = await O.collect();
//   O.cameraMoved(a, b, { axis: 'z' })                // true / false / null (unobservable)
//   await O.disarm();

'use strict';

const DEFAULTS = { sampleMs: 20, maxFrames: 4000 };

module.exports = function ORACLES(page, opts) {
  const o = opts || {};
  const cfg = Object.assign({}, DEFAULTS, o);
  const sleep = ms => new Promise(r => setTimeout(r, ms));

  /* ---------------------------------------------------------------------------------------------------------------
     In-page instrumentation. Installed once per document; a real reload needs it again (arm() is idempotent and the
     caller re-arms after every reload, exactly like the plants).
     It records: time-stamped frames of camera/view/layer/selection/finger-guard, and a selection activation counter.
     The counter counts LOGICAL SELECTIONS (a transition into a selection with a content digest that differs from the
     previous one), not renders and not clicks: the game page exposes no click counter, and counting renders would count
     the writer's own repaints. A tap that selects the same cell twice with a close between them still counts twice,
     because the selection ends and begins again.
     --------------------------------------------------------------------------------------------------------------- */
  async function instrument() {
    try {
      await page.evaluate(c => {
        const key = c.key;
        if (window.__lsOr && window.__lsOr.key === key) return;
        const txt = e => e ? String(e.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 200) : '';
        const digest = s => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return String(h); };
        const camOf = () => {
          const cm = window.__cam || (window.__fx && window.__fx.cam);
          if (!cm) return null;
          return { cx: Math.round(cm.cx), cy: Math.round(cm.cy), z: +(+cm.z).toFixed(4), tz: +(+((cm.tz == null ? cm.z : cm.tz))).toFixed(4) };
        };
        const viewOf = () => { try { return window.__sys ? window.__sys().view : (window.__fx ? window.__fx.view : null); } catch (e) { return null; } };
        const layerOf = () => {
          if (window.__fx) return window.__fx.layer || null;
          const b = document.querySelector('#layers [aria-pressed="true"], [data-layer][aria-pressed="true"], .fr-laybtn[aria-pressed="true"]');
          return b ? String(b.getAttribute('data-layer') || b.textContent || '').replace(/\s+/g, ' ').trim() : null;
        };
        const selOf = () => {
          if (window.__fx) {
            const s = window.__fx.state();
            const d = s.lastDescent || null;
            return { probe: !!s.trayOpen, place: !!s.trayOpen, text: (window.__fx.trays ? Object.keys(window.__fx.trays).filter(k => window.__fx.trays[k]).join(',') : ''), descent: d ? { cell: d.cell, which: d.which } : null };
          }
          const probe = document.getElementById('probe');
          const org = document.getElementById('orgcard');
          const tray = [...document.querySelectorAll('[role="dialog"],[data-tray]')].find(e => !e.hidden && /place/i.test(e.getAttribute('aria-label') || e.textContent || ''));
          const shown = e => !!(e && !e.hidden && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden');
          /* the probe card exists from boot and shows a placeholder: a SELECTION is its structural content
             ([data-org] / button / details, the same signal PHONE-FIT uses) or text that is not the placeholder */
          const PH = /Tap the map to read the climate/i;
          const pv = shown(probe) && (!!probe.querySelector('[data-org], button, details') || (txt(probe).length > 0 && !PH.test(txt(probe))));
          const ov = shown(org) && txt(org).length > 0;
          const tv = shown(tray) && txt(tray).length > 0;
          const body = pv ? txt(probe) : (ov ? txt(org) : (tv ? txt(tray) : ''));
          return { probe: !!pv, place: !!(ov || tv), text: body, descent: window.__lastDescent || null };
        };
        const st = window.__lsOr = { key, frames: [], armed: false, timer: null, act: 0, actAt: [], lastSel: '', prevBusy: null, guard: [] };
        const frame = () => {
          const t = +performance.now().toFixed(1);
          const cam = camOf();
          const sel = selOf();
          const busy = typeof window.__fingerBusy === 'function' ? !!window.__fingerBusy() : null;
          const sig = (sel.probe ? 'p' : '') + (sel.place ? 'o' : '') + '|' + sel.text;
          if (sig !== st.lastSel && (sel.probe || sel.place)) { st.act += 1; st.actAt.push(t); }
          st.lastSel = (sel.probe || sel.place) ? sig : '';
          if (busy !== null && busy !== st.prevBusy) { st.guard.push({ t, down: busy }); st.prevBusy = busy; }
          if (st.frames.length < c.maxFrames) st.frames.push({ t, z: cam ? cam.z : null, cx: cam ? cam.cx : null, cy: cam ? cam.cy : null, view: viewOf(), layer: layerOf(), probe: !!sel.probe, place: !!sel.place, digest: digest(sig), fingerBusy: busy });
        };
        st.start = () => { if (st.armed) return; st.armed = true; frame(); st.timer = setInterval(frame, c.sampleMs); };
        st.stop = () => { st.armed = false; if (st.timer) clearInterval(st.timer); st.timer = null; frame(); };
        st.set = x => { try { if (window.__fx) { window.__fx.cam.z = x; window.__fx.paint && window.__fx.paint(); } } catch (e) {} };
      }, { key: 'ls-oracles-v1', sampleMs: cfg.sampleMs, maxFrames: cfg.maxFrames });
    } catch (e) { /* the caller sees null observations, which is INCONCLUSIVE, not a pass */ }
  }

  async function arm() { await instrument(); try { await page.evaluate(() => window.__lsOr && window.__lsOr.start()); } catch (e) {} }
  async function disarm() { try { await page.evaluate(() => window.__lsOr && window.__lsOr.stop()); } catch (e) {} }

  async function sample(ms) {
    await instrument();
    const t0 = Date.now();
    const out = [];
    while (Date.now() - t0 < ms) {
      try {
        const f = await page.evaluate(() => {
          const st = window.__lsOr;
          if (!st || !st.frames.length) return null;
          return st.frames[st.frames.length - 1];
        });
        if (f) out.push(f);
      } catch (e) {}
      await sleep(Math.max(20, cfg.sampleMs * 2));
    }
    return out;
  }

  /* ---------------------------------------------------------------------------------------------------------------
     collect(): one observation in the contract shape. `missing` names every field this page could not provide.
     --------------------------------------------------------------------------------------------------------------- */
  async function collect() {
    await instrument();   /* collect() works whether or not the caller armed the sampler */
    let raw = null;
    try {
      raw = await page.evaluate(() => {
        const txt = e => e ? String(e.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 200) : '';
        const st = window.__lsOr || { frames: [], act: 0, actAt: [], guard: [] };
        const frame = st.frames.length ? st.frames[st.frames.length - 1] : null;
        if (window.__fx) {
          const f = window.__fx, s = f.state();
          return {
            source: 'fixture',
            camera: { cx: s.cam.cx, cy: s.cam.cy, z: s.cam.z, tz: s.cam.z },
            view: f.view || null, layer: f.layer || null,
            selected: { digest: 'fx:' + s.activations + ':' + (s.lastDescent ? s.lastDescent.cell.i + ',' + s.lastDescent.cell.j : 'n'),
              probe: !!s.trayOpen, place: !!s.trayOpen, kind: 'fixture', id: null, descent: s.lastDescent || null,
              descentObservable: true },   /* the fixture records every descent, so "no descent" is a measured false */
            guard: { down: !!s.guardActive, transitions: (s.guardLog || []).map(e => ({ t: e.at, down: !!e.on })), lastReleaseAt: null, heldMs: null },
            activations: { count: s.activations, at: (s.selections || []).map(x => Math.round(x.at)) },
            trays: f.trays ? Object.keys(f.trays).filter(k => f.trays[k]) : (s.trayOpen ? ['place'] : []),
            year: null, hash: null
          };
        }
        const cam = window.__cam ? { cx: Math.round(window.__cam.cx), cy: Math.round(window.__cam.cy), z: +(+window.__cam.z).toFixed(4), tz: +(+((window.__cam.tz == null ? window.__cam.z : window.__cam.tz))).toFixed(4) } : null;
        const view = (() => { try { return window.__sys ? window.__sys().view : null; } catch (e) { return null; } })();
        const layerBtn = document.querySelector('#layers [aria-pressed="true"], [data-layer][aria-pressed="true"], .fr-laybtn[aria-pressed="true"]');
        const layer = layerBtn ? String(layerBtn.getAttribute('data-layer') || layerBtn.textContent || '').replace(/\s+/g, ' ').trim() : null;
        const probe = document.getElementById('probe'), org = document.getElementById('orgcard');
        const placeTray = [...document.querySelectorAll('[role="dialog"],[data-tray]')].find(e => !e.hidden && /place/i.test(e.getAttribute('aria-label') || e.textContent || ''));
        const shown = e => !!(e && !e.hidden && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden');
        const PH = /Tap the map to read the climate/i;
        const pv = shown(probe) && (!!probe.querySelector('[data-org], button, details') || (txt(probe).length > 0 && !PH.test(txt(probe))));
        const ov = shown(org) && txt(org).length > 0, tv = shown(placeTray) && txt(placeTray).length > 0;
        const body = pv ? txt(probe) : (ov ? txt(org) : (tv ? txt(placeTray) : ''));
        let hash = null; try { hash = window.Saves ? Saves.hash(Saves.snapshot()) : null; } catch (e) {}
        return {
          source: 'game',
          camera: cam, view, layer,
          selected: { digest: 'g:' + (pv ? 'p' : '') + (ov ? 'o' : '') + (tv ? 't' : '') + ':' + body.slice(0, 60), probe: !!pv, place: !!(ov || tv), kind: body ? 'subject' : null, id: null, descent: window.__lastDescent || null,
            descentObservable: typeof window.__lastDescent !== 'undefined' },
          guard: st.guard && st.guard.length ? { down: !!(frame && frame.fingerBusy), transitions: st.guard.slice(-40), lastReleaseAt: (st.guard.filter(g => !g.down).slice(-1)[0] || {}).t || null, heldMs: null } : null,
          /* LS-R4-04: the page publishes a read-only activation count (input.js), so exactlyOnce is MEASURED instead of
             being inferred from what is left on screen. A build that does not publish it leaves null, and every claim
             built on it stays INCONCLUSIVE. */
          activations: window.__activations && typeof window.__activations.count === 'number'
            ? { count: window.__activations.count, at: (window.__activations.at || []).slice(-60) }
            : null,
          activationsProxy: { count: st.act, at: (st.actAt || []).slice(-60), kind: 'selection-signature changes' },
          trays: [...document.querySelectorAll('[role="dialog"],[data-tray]')].filter(e => !e.hidden && e.getClientRects().length).map(e => String(e.getAttribute('aria-label') || e.dataset.tray || e.id || 'tray')).slice(0, 6),
          year: window.__planet ? +window.__planet.year.toFixed(3) : null,
          hash
        };
      });
    } catch (e) { raw = null; }
    if (!raw) return { camera: null, view: null, layer: null, selected: null, guard: null, activations: null, year: null, hash: null, missing: ['page'], source: 'none', trays: [] };
    const missing = [];
    if (!raw.camera) missing.push('camera');
    if (!raw.view) missing.push('view');
    if (!raw.layer) missing.push('layer');
    if (!raw.selected) missing.push('selection');
    if (!raw.guard) missing.push('guard');
    if (!raw.activations) missing.push('activations');
    if (raw.selected && raw.selected.descentObservable === false) missing.push('selection.descent');
    return {
      camera: raw.camera, view: raw.view, layer: raw.layer, selected: raw.selected,
      guard: raw.guard, activations: raw.activations, year: raw.year, hash: raw.hash,
      trays: raw.trays || [], missing, source: raw.source
    };
  }

  /* ---------------------------------------------------------------------------------------------------------------
     Predicates. Each is a pure function of observations. `null` means "this observation is missing" and must be
     surfaced as FAIL or INCONCLUSIVE by the caller — never treated as true.
     --------------------------------------------------------------------------------------------------------------- */
  const num = v => (typeof v === 'number' && isFinite(v) ? v : null);

  function cameraMoved(a, b, opt) {
    const c = opt || {};
    const axis = c.axis || 'z';
    const min = c.min == null ? 1e-6 : c.min;
    if (!a || !b || !a.camera || !b.camera) return null;
    const x = num(a.camera[axis]), y = num(b.camera[axis]);
    if (x === null || y === null) return null;
    return Math.abs(y - x) >= min;
  }

  function cameraDelta(a, b, axis) {
    if (!a || !b || !a.camera || !b.camera) return null;
    const x = num(a.camera[axis || 'z']), y = num(b.camera[axis || 'z']);
    if (x === null || y === null) return null;
    return +(y - x).toFixed(6);
  }

  function descendedTo(obs, cell) {
    if (!obs || !obs.selected || !cell) return null;
    /* "no descent at all" is a measured false wherever descent is observable, and unobservable (null) where it is not */
    if (obs.selected.descentObservable === false) return null;
    const d = obs.selected.descent;
    if (!d) return false;
    const c = d.cell || d;
    if (!c || c.i == null) return false;
    return !!(d.which === 'first' && c.i === cell.i && c.j === cell.j);
  }

  function exactlyOnce(before, after) {
    if (!before || !after || !before.activations || !after.activations) return null;
    return after.activations.count - before.activations.count === 1;
  }

  function activationDelta(before, after) {
    if (!before || !after || !before.activations || !after.activations) return null;
    return after.activations.count - before.activations.count;
  }

  /* LS-R3-03: the guard's lifetime for THIS gesture. Only transitions at or after `sinceMs` (the page clock when the
     gesture was dispatched) count, so an older interval in the accumulated log cannot answer for this one. The bar is
     300 ms after the final release; `aboveThreshold` reports the 350 ms mark separately instead of folding it in. */
  function guardForGesture(obs, sinceMs, finalReleaseMs, ms) {
    if (!obs || !obs.guard || !Array.isArray(obs.guard.transitions) || typeof sinceMs !== 'number') return null;
    const threshold = ms == null ? 350 : ms;
    const tr = obs.guard.transitions.filter(t => typeof t.t === 'number' && t.t >= sinceMs);
    const raised = tr.find(t => t.down === true) || null;
    const cleared = raised ? (tr.filter(t => t.down === false && t.t > raised.t).slice(-1)[0] || null) : null;
    if (!raised) return { ok: tr.length ? false : null, raised: false, cleared: !!cleared, scoped: tr.length, threshold };
    const afterFinal = cleared && typeof finalReleaseMs === 'number' ? +(cleared.t - finalReleaseMs).toFixed(1) : null;
    return { ok: afterFinal === null ? null : afterFinal >= threshold - 50, raised: true, cleared: !!cleared,
      afterFinalReleaseMs: afterFinal, threshold, aboveThreshold: afterFinal === null ? null : afterFinal >= threshold,
      scoped: tr.length };
  }

  function guardLasted(obs, ms) {
    if (!obs || !obs.guard || !obs.guard.transitions || !obs.guard.transitions.length) return null;
    const tr = obs.guard.transitions;
    const raised = tr.find(t => t.down === true);
    const cleared = raised && tr.find(t => t.down === false && t.t >= raised.t);
    if (!raised || !cleared) return null;
    return (cleared.t - raised.t) >= (ms == null ? 300 : ms);
  }

  function noSelection(obs) {
    if (!obs || !obs.selected) return null;
    return !obs.selected.probe && !obs.selected.place;
  }

  function openTrays(obs) {
    if (!obs) return null;
    return Array.isArray(obs.trays) ? obs.trays.slice() : null;
  }

  return {
    page, options: cfg,
    instrument, arm, disarm, collect, sample,
    cameraMoved, cameraDelta, descendedTo, exactlyOnce, activationDelta, guardLasted, guardForGesture, noSelection, openTrays,
    /* the fixture adapter needs a camera it can set; the game page ignores this (no __fx) */
    async setFixtureZoom(z) { try { await page.evaluate(v => { if (window.__fx) { window.__fx.cam.z = v; window.__fx.paint && window.__fx.paint(); } }, z); } catch (e) {} }
  };
};
