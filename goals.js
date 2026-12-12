/* goals.js — build 59: optional goals. Six paths (Create, Evolve, Civilise, Survive, Experiment, Chaos), each a short list of milestones the game notices by itself.
   Goals are for players who want direction; the sandbox stays a sandbox:
   - they never change the simulation (they only read it), never unlock anything, and can be hidden or switched off;
   - a minor milestone gives a badge; a major one gives a modest energy reward in Normal mode; finishing a whole path gives a larger one;
   - nothing pays twice: each reward is recorded the moment it is paid, and the record is saved with the world (outside its fingerprint). */
(function () {
  'use strict';
  const $ = id => document.getElementById(id), esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const MAJOR = 150, PATH = 600;
  const alive = P => (P.species || []).length + (P.animals || []).length > 0;
  const nSpecies = P => (P.species || []).length + (P.fungi || []).length + (P.animals || []).length;
  const hasSkill = (P, id) => (P.animals || []).some(a => a.skills && a.skills[id]);
  const directed = a => (a.log || []).some(l => /^saw .+ over |woke from a dream/.test(l.text || ''));
  /* m: this planet's memory for goals that span time (kept with the goal record, keyed by planet) */
  const PATHS = [
    { id: 'create', name: 'Create', blurb: 'Shape a world fit for life.', ms: [
      { id: 'c.balanced', name: 'A balanced world', major: false, how: 'Mean temperature 5–25 °C and 30–85% ocean, for five years running.',
        check: P => { const H = P.hist || []; if (H.length < 5) return false; const o = P.p.ocean || 0; return o >= 0.3 && o <= 0.85 && H.slice(-5).every(e => e.T >= 5 && e.T <= 25); } },
      { id: 'c.comets', name: 'Seas from comets', major: true, how: 'Give a dry world (under 2% ocean) seas of at least 10% with icy comets.',
        check: (P, m) => { if ((P.p.ocean || 0) < 0.02 && !m.dry) m.dry = Math.max(1, Math.round(P.year)); if (m.dry) for (const e of P.events || []) if (/bringing water/.test(e.text || '') && e.year >= m.dry) m.comet = 1; return !!m.comet && (P.p.ocean || 0) >= 0.1; } },
      { id: 'c.life', name: 'First life', major: false, how: 'Living things on the planet.', check: P => alive(P) },
      { id: 'c.biosphere', name: 'A full biosphere', major: true, how: 'Plants, fungi, land animals and sea animals all alive, and plants over 30% of the land.',
        check: P => (P.species || []).length && (P.fungi || []).length && (P.animals || []).some(a => a.land) && (P.animals || []).some(a => !a.land) && (P.plantCover || 0) >= 0.3 } ] },
    { id: 'evolve', name: 'Evolve', blurb: 'Watch life branch out.', ms: [
      { id: 'e.25', name: '25 species at once', major: true, how: 'Plants, fungi and animals together: 25 lineages alive at the same time.', check: P => nSpecies(P) >= 25 },
      { id: 'e.flier', name: 'A flier', major: false, how: 'An animal that can move through the air.', check: P => (P.animals || []).some(a => a.speed && a.speed.air > 0) },
      { id: 'e.landfall', name: 'From sea to land', major: true, how: 'A land animal descended from a sea animal.',
        check: P => (P.animals || []).some(a => { if (!a.land || !a.parent) return false; const par = (P.animals || []).find(x => x.id === a.parent); const k = par ? { land: par.land } : P.histDiet && P.histDiet[a.parent]; return k && !k.land; }) },
      { id: 'e.brain', name: 'A big brain', major: false, how: 'An animal with a large brain.', check: P => (P.animals || []).some(a => a.L && a.L.brain >= 3) } ] },
    { id: 'civilise', name: 'Civilise', blurb: 'From the first word to a world of cities.', ms: [
      { id: 'v.speech', name: 'First speech', major: false, how: 'A people learns language.', check: P => hasSkill(P, 'language') },
      { id: 'v.settle', name: 'First settlement', major: false, how: 'A people settles down in one place.', check: P => (P.settlements || []).length > 0 },
      { id: 'v.city', name: 'First city', major: true, how: 'A settlement grows into a city.', check: P => (P.settlements || []).some(s => s.tier >= 3) },
      { id: 'v.realm', name: 'A realm', major: false, how: 'Settlements join under one rule.', check: P => (P.realms || []).length > 0 },
      { id: 'v.wonder', name: 'A wonder', major: true, how: 'A great work is finished and stands.', check: P => (P.wonders || []).some(w => w.state === 'standing') },
      { id: 'v.clean', name: 'Clean energy', major: true, how: 'A people learns clean energy, without being sent omens or dreams.', check: P => (P.animals || []).some(a => a.skills && a.skills.clean && !directed(a)) } ] },
    { id: 'survive', name: 'Survive', blurb: 'Keep life going through the worst a planet can do.', ms: [
      { id: 's.snowball', name: 'Through a snowball', major: true, how: 'Life lives on while ice covers 80% of the planet, and is still there when the ice falls below half.',
        check: (P, m) => { const ice = (P.stats && P.stats.ice) || 0; if (alive(P) && ice >= 0.8) m.snow = 1; if (!alive(P)) m.snow = 0; return !!m.snow && ice < 0.5 && alive(P); } },
      { id: 's.hothouse', name: 'Through a hothouse', major: true, how: 'Life lives on through a mean of 30 °C or more, and is still there when it cools below 25 °C.',
        check: (P, m) => { const T = P.stats && P.stats.meanT; if (alive(P) && T >= 30) m.hot = 1; if (!alive(P)) m.hot = 0; return !!m.hot && T < 25 && alive(P); } },
      { id: 's.impact', name: 'After a large impact', major: true, how: 'Life is still alive 20 years after a large comet or meteor strikes.',
        check: (P, m) => { for (const e of P.events || []) if (/^A large (comet|meteor) struck/.test(e.text || '') && !(m.hit >= e.year)) m.hit = e.year; if (!alive(P)) m.hit = 0; return m.hit > 0 && P.year - m.hit >= 20 && alive(P); } },
      { id: 's.plague', name: 'Through a pandemic', major: false, how: 'A great sickness reaches three or more towns, and people still live in towns ten years after it ends.',
        check: P => (P.plagues || []).some(x => x.places >= 3 && P.year - x.end >= 10) && (P.settlements || []).length > 0 } ] },
    { id: 'experiment', name: 'Experiment', blurb: 'Use the Lab like a scientist.', ms: [
      { id: 'x.switch', name: 'A switch-off experiment', major: false, how: 'In the Lab, switch a system off in a copy of your world and compare.', check: (P, m, G) => !!G.flags.switchoff },
      { id: 'x.seeds', name: 'Two seeds compared', major: false, how: 'In the Lab, generate two worlds from different seeds and compare them.', check: (P, m, G) => !!G.flags.seeds },
      { id: 'x.export', name: 'A world exported', major: false, how: 'Save your world as a file (Game › Saves › Export).', check: (P, m, G) => !!G.flags.export } ] },
    { id: 'chaos', name: 'Chaos', blurb: 'Push a living planet to extremes.', ms: [
      { id: 'h.lock', name: 'Lock a living world', major: false, how: 'Tidally lock a planet that has life.', check: P => !!P.p.locked && alive(P) },
      { id: 'h.sea', name: 'Move the sea', major: false, how: 'Change a living planet’s ocean by a quarter of its surface or more.',
        check: (P, m) => { const o = P.p.ocean || 0; if (m.o0 === undefined) m.o0 = o; return Math.abs(o - m.o0) >= 0.25 && alive(P); } },
      { id: 'h.low', name: 'Sea at −400 m, and back', major: true, how: 'Let the sea fall 400 m below where it started, then rise back within 100 m.',
        check: (P, m) => { const s = P.seaLevelM || 0; if (s <= -400) m.low = 1; return !!m.low && s >= -100; } } ] }
  ];
  const ALL = PATHS.flatMap(p => p.ms.map(x => Object.assign({ path: p.id }, x)));

  // ---------- the record ----------
  let G = fresh(true), primed = false;
  /* RECOVERY-STALE-001 (F10): the live hold tokens and the one settlement. Declared with the record, before any check() call. */
  const holds = [], issued = new WeakSet(), releasedTokens = new WeakSet(), settledCaps = new WeakSet();
  let settleToken = null;
  function fresh(on) { return { on: on !== false, done: {}, paid: {}, flags: {}, mem: {} }; }
  function planetKey() { const s = window.__sys && __sys(); if (!s) return 'p'; const b = s.system && s.system.bodies && s.system.bodies[s.cur]; return 'p' + (b ? (b.name || s.cur) : s.cur); }
  function grant(n, why) { if (window.__grant && window.__grant(n)) return n; return 0; }
  /* UX01-F2: the cause a goal can really show is the cause the game wrote down when it happened — a cause-ledger entry.
     Only such an entry is wired. A goal with no ledger entry keeps the truthful fallback ("cause not recorded for this
     notice"): the yearly record can describe the thing the goal is about, but it does not say why life first appeared or
     why a world became balanced, and a guessed cause would be worse than the honest sentence. The ledger's own kinds
     decide: founded, wonder, learned, split, plague. */
  function subjectOf(ms, P) {
    if (!P || !ms || !window.Ledger || !P.ledger) return null;
    const L = window.Ledger, ev = (f) => { const e = L.last(P, f); return e && e.id !== undefined && e.id !== null ? { type: 'event', id: e.id } : null; };
    const one = (Arr, f) => (Arr || []).filter(f || (() => true))[0] || null;
    switch (ms.id) {
      case 'v.settle': return ev(x => x.k === 'founded');
      case 'v.city': { const st = one(P.settlements, s => s.tier >= 3); return st ? ev(x => x.k === 'founded' && x.t === st.id) : null; }
      case 'v.wonder': return ev(x => x.k === 'wonder');
      case 'v.speech': return ev(x => x.k === 'learned' && x.d && x.d.skill === 'language');
      case 'v.clean': return ev(x => x.k === 'learned' && x.d && x.d.skill === 'clean');
      case 's.plague': return ev(x => x.k === 'plague');
      case 'e.landfall': { const a = one(P.animals, x => x.land && x.parent); return a ? ev(x => x.k === 'split' && x.p === a.id) : null; }
      case 'e.flier': { const a = one(P.animals, x => x.speed && x.speed.air > 0); return a ? ev(x => x.k === 'split' && x.p === a.id) : null; }
      case 'e.brain': { const a = one(P.animals, x => x.L && x.L.brain >= 3); return a ? ev(x => x.k === 'split' && x.p === a.id) : null; }
      default: return null; /* First life, a balanced world, a count, the player's own act: nothing was written down */
    }
  }
  function award(ms, quiet) {
    if (G.done[ms.id]) return;
    const P = window.__planet; G.done[ms.id] = { y: P ? Math.round(P.year) : 0, planet: planetKey() };
    const sub = subjectOf(ms, P); /* UX01-F2: carried with the notice, so the Journal's Why? opens that subject */
    let got = 0; if (ms.major && !G.paid[ms.id]) { G.paid[ms.id] = 1; got = grant(MAJOR); }
    const path = PATHS.find(p => p.id === ms.path), whole = path.ms.every(x => G.done[x.id]);
    let pathGot = 0; if (whole && !G.paid['path:' + path.id]) { G.paid['path:' + path.id] = 1; pathGot = grant(PATH); }
    if (!quiet && G.on && window.__banner) window.__banner(`Goal reached: ${ms.name}${got ? ` (+${got} energy)` : ''}${whole ? ` · the ${path.name} path is complete${pathGot ? ` (+${pathGot} energy)` : ''}` : ''}`, 'goal', sub || null);
    if (!quiet && window.Saves && Saves.autosave) try { Saves.autosave('', true); } catch (e) {} /* build 53's promise: an autosave after a goal, never blocking */
    render();
  }
  function check(token) {
    /* RECOVERY-STALE-001 (F16): settleToken is null outside a settlement, so a plain token !== settleToken test lets check(null)
       through. Under a hold the only capability that may evaluate is the settlement that is running at this moment. */
    if (holds.length && (settleToken === null || token !== settleToken)) return;
    const P = window.__planet; if (!P || !G.on) return;
    const m = G.mem[planetKey()] || (G.mem[planetKey()] = {});
    for (const ms of ALL) { if (G.done[ms.id]) continue; let ok = false; try { ok = !!ms.check(P, m, G); } catch (e) { ok = false; } if (ok) award(ms, !primed); }
    primed = true; /* what was already true when goals started is marked quietly: no banner, no autosave */
    chip();
  }
  // ---------- the hold and the one settlement (RECOVERY-STALE-001, F10) ----------
  /* A hold token is made here, so a token from anywhere else is refused. Tokens nest and each is owned: a release gives back
     only its own token, and a second release of the same token changes nothing. Settlement is allowed once, and only for the
     lease owner that owns the only hold; only that settlement's own evaluation runs. There is no general settling switch. */
  function issue(owner, phase) {
    const token = Object.freeze({ owner: String(owner), phase: phase === 'settle' ? 'settle' : 'hold' });
    issued.add(token); return token;
  }
  function held() { return holds.length > 0; }
  function holdsOf(owner) { let n = 0; for (const h of holds) if (h.owner === owner) n++; return n; }
  function hold(token) {
    if (!token || typeof token !== 'object' || !issued.has(token) || token.phase !== 'hold') return false;
    if (releasedTokens.has(token) || holds.includes(token)) return false;
    holds.push(token); return true;
  }
  function release(token) {
    const i = token && typeof token === 'object' ? holds.indexOf(token) : -1;
    if (i < 0) return false; /* null, foreign, used or already released: harmless, and it gives back nothing else */
    holds.splice(i, 1); releasedTokens.add(token); return true;
  }
  function settle(token) {
    if (!token || typeof token !== 'object' || !issued.has(token) || token.phase !== 'settle') return { refused: 'capability' };
    if (settledCaps.has(token)) return { refused: 'capability' };              /* a capability settles once */
    /* RECOVERY-STALE-001 (F10): contract 3.2 and 5.3 ask for exactly one active hold in total, owned by this capability,
       so counting only the caller's own tokens would let it settle across another owner's hold. */
    if (holds.length !== 1 || holds[0].owner !== token.owner) return { refused: 'capability' };
    settledCaps.add(token); settleToken = token;
    try { check(token); } finally { settleToken = null; }
    return { record: JSON.parse(JSON.stringify(G)) };
  }
  // ---------- the chip and the panel ----------
  let chipEl = null, ov = null;
  function chip() {
    const host = document.querySelector('.fr-status'); if (!host) return;
    if (!chipEl) { chipEl = document.createElement('button'); chipEl.type = 'button'; chipEl.className = 'gl-chip'; chipEl.addEventListener('click', ev => { ev.stopPropagation(); open(); });
      const clock = host.querySelector('.clock'); if (clock) { const row = document.createElement('div'); row.className = 'gl-row'; clock.parentNode.insertBefore(row, clock); row.appendChild(clock); row.appendChild(chipEl); } else host.appendChild(chipEl); } /* on the year's line, so the status card keeps its height */
    chipEl.hidden = !G.on; const n = ALL.filter(x => G.done[x.id]).length; chipEl.innerHTML = `<span class="gl-w">Goals </span><span class="gl-s" aria-hidden="true">★ </span>${n}/${ALL.length}`; chipEl.setAttribute('aria-label', `Goals: ${n} of ${ALL.length} reached. Open the goals.`);
  }
  function render() {
    if (!ov || ov.hidden) return;
    const s = window.__sys && __sys(), creative = s && s.creative;
    ov.innerHTML = `<div class="gl-card"><div class="st-head"><h3>Goals</h3><button type="button" class="st-close" data-gl="close">Close</button></div>
      <p class="st-lead">Optional milestones the game notices by itself. ${creative ? 'In Unlimited mode they give badges only.' : `Major ones give ${MAJOR} energy; finishing a path gives ${PATH} more. Nothing pays twice.`}</p>
      ${PATHS.map(p => { const d = p.ms.filter(x => G.done[x.id]).length; return `<details class="gl-path"${d < p.ms.length ? ' open' : ''}><summary><b>${p.name}</b> <span>${d}/${p.ms.length}</span>${d === p.ms.length ? ' <i class="gl-badge">complete</i>' : ''}<small>${esc(p.blurb)}</small></summary>
        <ul>${p.ms.map(x => `<li class="${G.done[x.id] ? 'done' : ''}"><span class="gl-mark" aria-hidden="true">${G.done[x.id] ? '★' : x.major ? '◆' : '○'}</span><div><b>${esc(x.name)}</b>${x.major ? ' <small class="gl-major">major</small>' : ''}<br><small>${esc(x.how)}${G.done[x.id] ? ` Reached in year ${G.done[x.id].y}.` : ''}</small></div></li>`).join('')}</ul></details>`; }).join('')}
      <div class="row gl-foot"><button type="button" data-gl="hide">Hide goals</button></div><p class="st-foot">Hidden goals stop checking; Game › Goals shows them again.</p></div>`;
  }
  function open() {
    if (!ov) { ov = document.createElement('div'); ov.className = 'st-why gl-why'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', 'Goals'); (document.getElementById('stage') || document.body).appendChild(ov);
      ov.addEventListener('click', e => { const b = e.target.closest('[data-gl]'); if (e.target === ov || (b && b.dataset.gl === 'close')) ov.hidden = true; else if (b && b.dataset.gl === 'hide') { setOn(false); ov.hidden = true; } }); }
    ov.hidden = false; render();
  }
  function setOn(on) { G.on = !!on; chip(); const t = $('glshow'); if (t) { t.setAttribute('aria-pressed', String(G.on)); t.textContent = 'Goals: ' + (G.on ? 'shown' : 'hidden'); } if (G.on) check(); }
  /* Game panel: a switch to show or hide them */
  (function gamePanel() { const game = document.querySelector('[data-tabpanel="game"]'); if (!game) { setTimeout(gamePanel, 400); return; }
    const box = document.createElement('div'); box.className = 'ctl'; box.innerHTML = '<h2>Goals</h2><p class="note">Optional milestones in six paths. They never change the world.</p><div class="row"><button type="button" id="glshow" aria-pressed="true">Goals: shown</button><button type="button" id="glopen">Open the goals</button></div>';
    const after = game.querySelector('.ctl'); game.insertBefore(box, after ? after.nextSibling : null);
    $('glshow').addEventListener('click', () => setOn(!G.on)); $('glopen').addEventListener('click', () => { if (!G.on) setOn(true); if (window.__sheet) __sheet(null); open(); }); setOn(G.on); })();
  // the Lab and the save box tell us what the player did
  window.addEventListener('spore2:lab', e => { const k = e.detail && e.detail.kind; if (k === 'switchoff' || k === 'seeds') { G.flags[k] = 1; check(); } });
  window.addEventListener('spore2:export', () => { G.flags.export = 1; check(); });
  setInterval(() => { if (!document.hidden && !(window.__fingerBusy && window.__fingerBusy())) check(); }, 2000);
  window.Goals = { PATHS, ALL, subjectOf, check, open, setOn, state: () => JSON.parse(JSON.stringify(G)), load: g => { primed = false; G = g && typeof g === 'object' ? Object.assign(fresh(true), g) : fresh(true); setOn(G.on); render(); }, reset: on => { primed = false; G = fresh(on); setOn(G.on); }, MAJOR, PATH, issue, hold, release, settle, held, holdsOf };
})();
