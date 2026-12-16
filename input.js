/* input.js — build 60: part of the game page, moved out of index.html.
   Controls: the buttons, sliders and taps, so that no tap is lost.
   Contract — Owns: the control wiring (play, speed, layers, sliders, tools on the map).
   Reads and writes: game.js state through its setters; calls Planet methods the player asked for. Runs: on input events.
   The parts share one scope: they are classic scripts loaded in order by the page (see index.html, BOOT), so a name declared here is visible to the parts after it.
   The order is load-bearing: game, render, closeview, places, ui, input, powers, view, loop. */
'use strict';
  // ---- controls -----------------------------------------------------------
  const lg = (a, b) => ({ to: t => a * Math.pow(b / a, t), from: v => Math.log(v / a) / Math.log(b / a) });
  const ln = (a, b) => ({ to: t => a + (b - a) * t, from: v => (v - a) / (b - a) });
  const CO2MAP = lg(10, 100000);
  const onoff = { to: t => (t > 0.5 ? 1 : 0), from: v => (v ? 1 : 0) };
  /* [tab, key, label, scale, format, what it does (shown while you move it; the planet panel's tooltips, as in Planetary Life)] */
  const SL = [
    ['g-geo', 'core', 'Core heat', ln(0, 3), v => v.toFixed(2) + '× Earth', 'How hot the planet is inside. More heat means more volcanoes and earthquakes, faster drifting plates, and a little warmth at the surface.'],
    ['g-geo', 'tilt', 'Axial tilt', ln(0, 90), v => v.toFixed(1) + '°', 'The lean of the spin axis against the orbit. It sets the seasons: little tilt, mild seasons and cold poles; a great tilt, fierce summers and winters everywhere.'],
    ['g-geo', 'day', 'Day length', lg(4, 400), v => (v < 20 ? v.toFixed(1) : Math.round(v)) + ' hours', 'How fast the planet spins. A fast spin makes many narrow wind belts; a slow one makes a few wide ones.'],
    ['g-geo', 'locked', 'Tidal locking', onoff, v => (v ? 'locked: one face to the sun' : 'spinning'), 'Locked, one side faces the sun for ever: a scorching day side, a frozen night side, and life only near the ring between them.'],
    ['g-geo', 'ocean', 'Ocean cover', ln(0, 1), v => Math.round(v * 100) + '%', 'How much of the surface the sea covers. Ice sheets on land also take water from the sea, so this moves by itself as ice grows and melts.'],
    ['g-geo', 'relief', 'Highest peaks', ln(500, 12000), v => Math.round(v).toLocaleString() + ' m', 'How tall the mountains stand. High ground is colder and catches rain on its windward side.'],
    ['g-atmo', 'cloudAlbedo', 'Cloud albedo', ln(0.1, 0.6), v => v.toFixed(2), 'How much sunlight clouds reflect. Higher cools the planet, but only where there are clouds.'],
    ['g-atmo', 'surfaceAlbedo', 'Surface albedo', ln(0.6, 1.4), v => v.toFixed(2) + '× natural', 'How much light the ground and sea reflect. Higher cools the whole planet: ice spreads, the sea falls as water is locked in ice, and coasts reach out. Push it far and the world can freeze over (a snowball), which only a lot of warming (carbon dioxide) will undo.'],
    ['g-atmo', 'rainArea', 'Rainfall area', lg(0.4, 2.5), v => v.toFixed(2) + '×', 'How widely rain spreads. Higher, even the dry belts get showers and deserts shrink; lower, rain gathers in fewer places and deserts widen.'],
    ['g-atmo', 'rainRate', 'Rainfall rate', lg(0.4, 2.5), v => v.toFixed(2) + '×', 'How fast moist air rains out where it rains. Higher, coasts and windward slopes are drenched and less reaches far inland.'],
    ['g-atmo', 'pressure', 'Air pressure', lg(0.01, 10), v => v.toFixed(2) + ' atm', 'How thick the air is. Thin air holds little heat or water; thick air warms the planet and evens out its temperatures.'],
    ['g-atmo', 'o2', 'Oxygen', ln(0, 40), v => v.toFixed(0) + '%', 'Oxygen in the air. Animals need it to breathe; plants make it.'],
    ['g-atmo', 'co2', 'Carbon dioxide', CO2MAP, v => Math.round(v).toLocaleString() + ' ppm', 'The main greenhouse gas. More warms the planet: ice melts and the sea rises. Plants and weathering rock slowly draw it down; volcanoes put it back.'],
    ['g-atmo', 'ch4', 'Methane', lg(0.01, 1000), v => (v < 10 ? v.toFixed(2) : Math.round(v)) + ' ppm', 'A strong greenhouse gas that breaks down in the air within years.'],
    ['g-bio', 'mutRate', 'Mutation rate', ln(0, 3), v => v.toFixed(2) + '×', 'The chances of a mutation when life reproduces. Higher, new species appear faster, and so do failures.'],
    ['g-bio', 'repRate', 'Reproduction rate', lg(0.2, 3), v => v.toFixed(2) + '×', 'How fast life breeds and spreads across the planet.'],
    ['g-sky', 'solar', 'Sunlight', ln(700, 2200), v => Math.round(v) + ' W/m² (' + Math.round(v / 13.61) + '% of Earth)', 'How much light reaches the planet from its star. The strongest control on temperature there is.'],
    ['g-sky', 'ecc', 'Orbit eccentricity', ln(0, 0.4), v => v.toFixed(3), 'How stretched the orbit is. A long oval brings a hot season near the star and a cold one far away.'],
    ['g-sky', 'moonMass', 'Moon size', ln(0, 5), v => v < 0.02 ? 'no moon' : v.toFixed(2) + '× our Moon', 'A bigger moon raises bigger tides on the coasts.'],
    ['g-sky', 'moonDist', 'Moon distance', lg(0.3, 3), v => v.toFixed(2) + '× our Moon', 'A nearer moon raises far bigger tides (they grow with the cube of nearness).']
  ];
  function buildSliders() {
    for (const g of ['g-geo', 'g-atmo', 'g-bio', 'g-sky']) $(g).innerHTML = '';
    for (const [g, key, label, map, fmt, tip] of SL) {
      const d = document.createElement('div'); d.className = 'slider'; d.dataset.key = key; if (tip) d.dataset.tip = tip;
      d.innerHTML = `<label for="s-${key}">${label}</label><output id="o-${key}">${fmt(planet.p[key])}</output><input type="range" id="s-${key}" min="0" max="1" step="0.001" value="${map.from(planet.p[key])}"${owned() ? '' : ' disabled'}>`;
      $(g).appendChild(d);
      d.querySelector('input').addEventListener('input', ev => {
        const v = map.to(+ev.target.value); planet.set(key, v); $('o-' + key).textContent = fmt(v); if (window.__ppMoved) window.__ppMoved(key, tip);
        if (key === 'ocean' || key === 'relief') { planet.classify(); draw(); }
        if (key === 'moonMass' || key === 'moonDist' || key === 'core') { planet.computeStats(); readouts(); draw(); }
      });
    }
  }
  $('layers').innerHTML = LAYERS.map(l => `<button data-l="${l[0]}" aria-pressed="${l[0] === layer}">${l[1]}</button>`).join('');
  /* seventeen layers, in four groups: pick what to look at (the land, the weather, life, or people), then which picture of it */
  const LGROUPS = [['land', 'Land', ['biome', 'elev', 'plates', 'ground']], ['air', 'Weather', ['temp', 'rain', 'cloud', 'albedo', 'wind', 'cur', 'tide']], ['life', 'Life', ['plants', 'fungi', 'animals']], ['folk', 'People', ['peoples', 'realms', 'disease']]];
  const groupOf = l => (LGROUPS.find(g => g[2].includes(l)) || LGROUPS[0])[0];
  function showGroup(gid) { for (const b of $('layers').children) b.hidden = groupOf(b.dataset.l) !== gid; for (const b of $('layergroups').children) b.setAttribute('aria-pressed', b.dataset.g === gid); }
  $('layergroups').innerHTML = LGROUPS.map(g => `<button data-g="${g[0]}" aria-pressed="false">${g[1]}</button>`).join(''); showGroup(groupOf(layer));
  $('layergroups').addEventListener('click', ev => { const b = ev.target.closest('button'); if (!b) return; showGroup(b.dataset.g); const g = LGROUPS.find(x => x[0] === b.dataset.g); if (!g[2].includes(layer)) $('layers').querySelector(`[data-l="${g[2][0]}"]`).click(); });
  $('layers').addEventListener('click', ev => {
    const b = ev.target.closest('button'); if (!b) return; layer = b.dataset.l;
    for (const x of $('layers').children) x.setAttribute('aria-pressed', x === b);
    showGroup(groupOf(layer)); legendCard(); draw();
  });
  $('play').addEventListener('click', () => { playing = !playing; $('play').textContent = playing ? 'Pause' : 'Play'; $('play').setAttribute('aria-pressed', playing); });
  function setSpeed(x) { if (window.Clock) Clock.setSpeed(x); fastOn = x > 1; $('fast').setAttribute('aria-pressed', fastOn); if (window.__onSpeed) window.__onSpeed(x); }
  window.__setSpeed = setSpeed; window.__speed = () => (window.Clock ? Clock.speed : fastOn ? 16 : 1);
  $('fast').addEventListener('click', () => setSpeed(fastOn ? 1 : 16)); /* the old Fast forward button: x16 or back to x1 (the speed menu offers x4 and x64 too) */
  function geoBtn() { for (const b of $('geoRow').querySelectorAll('button')) b.setAttribute('aria-pressed', +b.dataset.g === planet.p.geo); }
  $('geoRow').addEventListener('click', ev => { const b = ev.target.closest('button'); if (!b) return; planet.p.geo = +b.dataset.g; geoBtn(); readouts(); });
  $('seedall').addEventListener('click', () => { planet.seedAll(); linYear = -1; readouts(); lineageList(); draw(); });
  $('wipe').addEventListener('click', () => { planet.wipePlants(); linYear = -1; readouts(); lineageList(); draw(); });
  $('primordial').addEventListener('click', () => { planet.primordial(); linYear = -1; readouts(); lineageList(); draw(); });
  /** Show the busy screen while slow work runs, so the page never looks frozen. */
  function busy(msg, fn) { const sp = $('splash'); sp.querySelector('span').textContent = msg; sp.hidden = false; requestAnimationFrame(() => setTimeout(() => { try { fn(); } finally { sp.hidden = true; } }, 30)); }
  /* SSA-GUARD (SSA-A02, DIR-D212, AUD-D212): while any claimed world has an unfinished system step (a pending _half), the set of worlds and
     their identities must not change: claiming adds a participant mid-transaction, and replacing a planet drops its _half (the surviving worlds
     then step twice for one calendar step). Those two actions are refused with a plain reason, before any spend, allocation or mutation, and the
     refusal changes nothing. Selection, observation, pause, save and reload stay legal; a whole new system ends the old lifecycle. A half resolves
     on the next running tick, so the refusal is brief; when paused, resuming for a moment completes it. */
  const stepOwed = () => system.bodies.some(b => b.claimed && b.planet && b.planet._half);
  const owedMsg = () => `<b>This year is still finishing.</b> ${playing ? 'Let it run a moment, then try again.' : 'Resume for a moment, then try again.'}`;
  const refuseOwed = () => { if (!stepOwed()) return false; say(owedMsg()); return true; };
  function restart(params) { /* a truly new planet from its settings (build 52): regenerating the old one in place kept its random stream and counters, so the same seed did not give the same world */
    if (refuseOwed()) return false; /* SSA-GUARD: checked here, at the mutation, because every caller reaches it through busy()'s deferred frame */
    const b = system.bodies[cur], np = new Planet(Object.assign({}, planet.p, params)); np.runYears(1); if (b) b.planet = np; planet = np; window.__planet = np; probeAt = null; buildSliders(); geoBtn(); linYear = -1; readouts(); lineageList(); draw(); return true; }
  /* GPT-R64-F1: a confirmed New Planet is a replacement the player committed, so it ends the resume hold by saying so here,
     after the restart really happened. Reset to Earth-like and New barren planet below replace the contents of the same
     world and do not say it. */
  $('newp').addEventListener('click', () => busy('Making a new planet…', () => { if (refuseOwed()) return; if (restart({ seed: (Math.random() * 1e6) | 0 }) && window.Saves && Saves.commitReplacement) Saves.commitReplacement('a confirmed New Planet'); })); /* SSA-F01: no seed is drawn for a refused replacement */
  /* GPT-R68: Reset to Earth-like and New barren planet replace the contents of the same world. Their confirmation says in
     plain words that autosave will then replace the waiting world, so a confirmed replacement ends the resume hold - and only
     after the replacement really happened. A cancel, a refusal or a failure keeps the hold. */
  $('earth').addEventListener('click', () => busy('Resetting to Earth-like…', () => { if (restart(Object.assign({}, DEFAULTS, { seed: planet.p.seed })) && window.Saves && Saves.commitReplacement) Saves.commitReplacement('a confirmed Reset to Earth-like'); }));
  $('barren').addEventListener('click', () => busy('Making a barren world…', () => { if (refuseOwed() || restart({ seed: (Math.random() * 1e6) | 0, ocean: 0, geo: 0 }) === false) return; planet.wipePlants(); linYear = -1; readouts(); lineageList(); draw(); say('<b>A dry, lifeless world.</b> Bring water with the Comet tool, shape the land, then start life with First cells only or Design a plant.'); if (window.Saves && Saves.commitReplacement) Saves.commitReplacement('a confirmed New barren planet'); }));
  function switchTo(i) {
    /* M1-L02: a caller guard, not a stand-in planet. Looking at an unclaimed body builds nothing and opens no surface:
       the system card stays a preview, and only a claim, below, builds that body's world. */
    if (!system.bodies[i].claimed) { sel = i; setView('system'); sel = i; legendCard(); draw(); return false; }
    cur = sel = i; planet = ensurePlanet(system.bodies[i]); window.__planet = planet; probeAt = null; held = false; buildSliders(); geoBtn(); linYear = -1; readouts(); lineageList(); designerParts(); legendCard(); draw(); $('probe').textContent = 'Tap the map to read the climate at that spot.'; }
  /** The start screen (build 48): a fresh world from a random star or a custom system, in Normal or Unlimited mode. Sandbox only (owner decision, 26 Nov 2026). */
  window.__newGame = o => busy('Making your star system…', () => { const seed = o.seed || ((Math.random() * 1e5) | 0); system = o.custom ? makeCustom(o.custom, seed) : makeSystem(seed, !!o.plain);
    if (o.mode && (o.mode === 'unlimited') !== creativeMode) $('creative').click(); if (o.name) { try { localStorage.setItem('spore2.player', o.name); } catch (e) {} } switchTo(system.home); setView('surface');
    /* GPT-R64-F1: a New Game from the start screen is a replacement the player committed, so it ends the resume hold */
    if (window.Saves && Saves.commitReplacement) Saves.commitReplacement('a New Game from the start screen'); });
  function setView(v) { if (typeof invalidateTapPair === 'function') invalidateTapPair(); /* F06: a different scale is a different gesture */
    /* GPT-R68: on a phone, choosing Close-up or Cells closes any open sheet, so the sheet cannot sit over the field the player
       is about to tap. A sheet opened later over the close-up stays the player's choice: this runs only on the view change. */
    /* UX01B-F1: the side view is a field the player taps too, so a sheet may not sit over it either */
    if ((v === 'close' || v === 'cells' || v === 'ground') && window.__sheet && $('stage') && $('stage').classList.contains('ls-phone')) window.__sheet(null); if (window.__onView) setTimeout(() => window.__onView(v), 0); if (v !== 'close' && $('askbox')) $('askbox').hidden = true; if (v !== 'battle') fight = null; if (patch && v !== 'close') watchedNote(patch.feedBack(), true); view = v; if (window.__vis3d) window.__vis3d.sync(); $('probe').hidden = v === 'close' || v === 'ground' || v === 'cells' || v === 'system' || v === 'town' || v === 'battle'; if ($('probe').hidden) $('orgcard').hidden = true; if (v === 'close') openPatch(); else patch = null; if (v === 'cells') openCells(); else cellStage = null; touchMode(); for (const b of $('views').querySelectorAll('button[data-v]')) b.setAttribute('aria-pressed', b.dataset.v === v); $('layers').style.visibility = $('layergroups').style.visibility = v === 'system' || v === 'close' || v === 'cells' || v === 'town' || v === 'battle' ? 'hidden' : 'visible'; if (v !== 'town') townT = null; if (v === 'system') sel = cur; legendCard(); draw(); }
  $('views').addEventListener('click', ev => { const b = ev.target.closest('button[data-v]'); if (b) setView(b.dataset.v); });
  $('legend').addEventListener('click', ev => { const b = ev.target.closest('[data-sys]'); if (!b) return; const a = b.dataset.sys, n = system.bodies.length;
    if (a !== 'claim') sysMsg = '';
    if (a === 'prev') sel = (sel + n - 1) % n; else if (a === 'next') sel = (sel + 1) % n;
    else if (a === 'claim') { if (stepOwed()) { sysMsg = owedMsg(); legendCard(); return; } /* SSA-GUARD: before spend() and before any planet is allocated */ if (!spend(CLAIM_COST)) { sysMsg = `<b>Not enough energy.</b> Claiming costs ${CLAIM_COST.toLocaleString()}; you have ${Math.floor(energyBank).toLocaleString()}.`; legendCard(); return; } system.bodies[sel].claimed = true; ensurePlanet(system.bodies[sel]); bankText(); }
    else if (a === 'go') { switchTo(sel); setView('surface'); return; }
    legendCard(); draw(); });
  // an unclaimed planet can be looked at but not changed
  document.addEventListener('click', ev => { if (!owned() && ev.target.closest('#tools, #geoRow, #seedall, #primordial, #wipe, #waterup, #waterdn, #dparts, #dtype, #dking, #dgo, #newp, #earth, #barren')) { ev.stopPropagation(); ev.preventDefault(); say('This planet is not yours yet. Open <b>Solar system</b>, select it and claim it first.'); } }, true);
  const roamers = new WeakMap();
  // ---- taps that cannot be lost ----
  // On iPhone and iPad a tap only becomes a click if the page did not change under the finger, and this page redraws its figures ten times
  // a second once a tile is selected. So (1) nothing is redrawn while a finger is down or just lifted, and (2) a finger lifted on the same
  // button it went down on presses that button directly, without waiting for the browser's own click.
  let fingerUpAt = 0, tapStart = null, selfClicking = false, pendingSkip = false; const tapStat = { direct: 0, dropped: 0, browser: 0, last: '' };
  /* A-2 (LS-F02), DIR-D168: one boolean cannot describe two fingers. The guard counts the pointers that are really down, so a
     finger lifted while another is still held keeps the page quiet for the rest of that gesture, and a pointer that is
     cancelled or lost removes only its own id: it cannot leave a guard that never lifts. */
  const fingers = new Set();
  const fingerBusy = () => fingers.size > 0 || performance.now() - fingerUpAt < 350;
  window.__fingerBusy = fingerBusy; // PHONE-FIT-001 / PF-10: timers outside input.js must not rewrite the page under a finger
  window.__fingerCount = () => fingers.size; /* LS-R4-02: "pointer-counted" is only observable as a count; the boolean alone
     cannot tell one finger held from two, which is the difference the guard is supposed to make. */
  /* LS-R4-04: the activation seam. Read-only: this page writes it and nothing in this page reads it back. A tap is counted
     where the page honours it (view.js), never where it repaints, so the count is what the player did and not what is left on
     screen afterwards. The qualification fixture's `activations` is the same idea, which is what lets one predicate answer both. */
  /* F07 (DIR-D204): the seam is a reading, not a handle. Each value is a frozen snapshot, replaced whole, behind a
     getter — so a test, or a stray script, cannot rewrite the record it is being measured by, and no behaviour here
     can depend on what a reader did to it. */
  let actCount = 0, actLast = '', actAt = [];
  let actSnap = Object.freeze({ count: 0, last: '', at: Object.freeze([]) });
  Object.defineProperty(window, '__activations', { get: () => actSnap, configurable: true });
  function activated(why) { actCount += 1; actLast = why; actAt.push(Math.round(performance.now())); if (actAt.length > 60) actAt.shift();
    actSnap = Object.freeze({ count: actCount, last: actLast, at: Object.freeze(actAt.slice()) }); }
  /* LS-R4-01: the descent record belongs to the CURRENT gesture. A new gesture clears it (pointerdown below), so a descent
     that never happened cannot be answered for by the last one that did; the ordinal `n` makes "exactly one" measurable. */
  /* F02 (DIR-D204): a descent is something that HAPPENED, so the record is written by whoever saw the view really
     change — never before the request is made. F07: the count and the last record are getters over frozen snapshots. */
  let descentN = 0, descentSnap = null;
  Object.defineProperty(window, '__lastDescent', { get: () => descentSnap, configurable: true });
  Object.defineProperty(window, '__descentCount', { get: () => descentN, configurable: true });
  function noteDescent(rec) {
    const r = rec || {};
    descentN += 1;
    descentSnap = Object.freeze({ n: descentN, which: 'first', view: r.view || null,
      cell: r.cell ? Object.freeze({ i: r.cell.i, j: r.cell.j }) : null,
      second: r.second ? Object.freeze({ i: r.second.i, j: r.second.j }) : null,
      at: Math.round(performance.now()), from: Object.freeze({ x: Math.round(r.px || 0), y: Math.round(r.py || 0) }) });
    return descentSnap;
  }
  const clearDescent = () => { descentSnap = null; }; /* a new gesture owes a fresh record */
  document.addEventListener('pointerdown', ev => {
    if (ev.pointerType === 'mouse') return;
    const first = fingers.size === 0;
    if (first) { clearDescent(); /* a new gesture owes a fresh descent record */ pendingSkip = false; /* …and any click still owed for the last one is not coming */ }
    /* F06: a new gesture does NOT end a pair — the second tap of a double tap is a new gesture too. What ends a pair is
       doing something other than tapping in between: a drag, a pinch, a cancel or lost capture (below and in view.js),
       a button press (pointerup below), or a change of scale (setView). */
    fingers.add(ev.pointerId);
    /* F04 (DIR-D204): only the gesture's FIRST pointer can own a tap, and a second pointer takes the tap away with it.
       A second finger never overwrites the first, and a gesture with two fingers never presses a button. */
    if (!first) { tapStart = null; return; }
    const b = ev.target.closest && ev.target.closest('button');
    tapStart = b ? { b, id: ev.pointerId, x: ev.clientX, y: ev.clientY, t: performance.now() } : null;
  }, true);
  document.addEventListener('pointercancel', ev => { fingers.delete(ev.pointerId); if (!fingers.size) fingerUpAt = performance.now(); if (tapStart && tapStart.id === ev.pointerId) tapStart = null; if (typeof invalidateTapPair === 'function') invalidateTapPair(); }, true);
  /* F04: capture can be lost with no up and no cancel — the element unmounts, the gesture is taken over, the page
     reloads part of itself. The finger is gone either way, so it is released exactly as a cancel releases it. */
  document.addEventListener('lostpointercapture', ev => { const had = fingers.delete(ev.pointerId); if (!had) return; if (!fingers.size) fingerUpAt = performance.now(); if (tapStart && tapStart.id === ev.pointerId) tapStart = null; if (typeof invalidateTapPair === 'function') invalidateTapPair(); }, true);
  document.addEventListener('pointerup', ev => { if (ev.pointerType === 'mouse') return; fingers.delete(ev.pointerId); if (!fingers.size) fingerUpAt = performance.now(); const s = tapStart && tapStart.id === ev.pointerId ? tapStart : null; if (s) tapStart = null;
    if (typeof invalidateTapPair === 'function' && ev.target.closest && ev.target.closest('button')) invalidateTapPair(); /* F06: a button press is not part of a map pair */
    if (!s || !s.b.isConnected || s.b.disabled) return; const b = ev.target.closest && ev.target.closest('button');
    if (b === s.b && Math.hypot(ev.clientX - s.x, ev.clientY - s.y) < 14 && performance.now() - s.t < 900) { pendingSkip = true; tapStat.direct++; tapStat.last = (s.b.textContent || '').trim().slice(0, 18); selfClicking = true; try { s.b.click(); } finally { selfClicking = false; } tapDiag(); } }, true);
  // Any other click on a button the page has just pressed for a tap is that same tap arriving a second time, whatever the browser calls it
  // (browsers disagree about what kind of event a tap's click is), so it is dropped. Without this a toggle such as Pause flips twice and looks dead.
  document.addEventListener('click', ev => { if (selfClicking) return;
    if (pendingSkip) { pendingSkip = false; ev.stopPropagation(); ev.preventDefault(); tapStat.dropped++; } else tapStat.browser++; tapDiag(); }, true);
  /* The late click is matched by order, not by the clock (on a busy phone it can arrive seconds late), and dropped wherever it lands:
     if the tapped button has gone, as when a card closes, it would otherwise hit whatever slid under the finger. */
  const tapDiag = () => { const el = $('tapdiag'); if (el) el.textContent = `Tap check: ${tapStat.direct} taps handled, ${tapStat.dropped} repeat clicks ignored, ${tapStat.browser} plain clicks. Last: ${tapStat.last || 'none'}.`; };
