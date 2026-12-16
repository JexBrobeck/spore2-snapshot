/* loop.js — build 60: part of the game page, moved out of index.html.
   The main loop and the handles used by the frame, panels and tests.
   Contract — Owns: tick(), stepAll() and the window.__ handles (window.__test gathers the ones only tests need).
   Reads: everything above; Clock. Runs: every animation frame; the clock decides how many fixed steps happen.
   The parts share one scope: they are classic scripts loaded in order by the page (see index.html, BOOT), so a name declared here is visible to the parts after it.
   The order is load-bearing: game, render, closeview, places, ui, input, powers, view, loop. */
'use strict';
  // Adapt the first advice to the controls in the current shell.
  function firstHint(text) {
    const phone = $('stage')?.classList.contains('ls-phone');
    const time = phone ? 'Open Time. ' : '';
    if (text.startsWith('Life is still in the sea.'))
      return 'Tap a coast to see what lives there. ' + time + (playing ? '' : 'Press Play. ') + 'Watch the year change. For life to come ashore, set Deep time to 1 million.';
    if (text.startsWith('Plants are established'))
      return 'Plants are here. Animals need plankton and oxygen. ' + time + 'For a longer wait, cycle Deep time to 1 million.';
    if (text.startsWith('Animals live only in the sea.'))
      return 'Animals live in the sea. Open ' + (phone ? 'Atlas' : 'Game') + ' and choose Close-up to watch one.';
    if (text.startsWith('There is no life here.') && phone)
      return 'No life yet. Open Experiment to explore ways to seed the sea.';
    return text;
  }
  // ---- main loop ----------------------------------------------------------
  /* BOOT-001: `frame` and `aTick` are declared before anything can read them. __sys() below closes over `frame`,
     and the initial UI calls on the next line ran ahead of the old declaration site, so a caller in that window
     got "Cannot access 'frame' before initialization". Worse, if one of those calls threw, the declaration was
     never reached at all and __sys() threw for the life of the page. Declaring first removes both failures. */
  let frame = 0, aTick = 0;
  window.__legend = () => legendCard(); window.__realmColor = id => realmColor(id); window.__watchFight = id => watchFight(id); window.__draw = () => draw(); window.__cam = cam; window.__camGo = camGo; window.__ground = k => { groundK = k; setView('ground'); draw(); }; window.__camFly = (k, z, i) => camFly(k, z, i); window.__zoomStep = (f, px, py) => zoomStep(f, px, py); window.__planet = planet; window.__sys = () => ({ system, cur, sel, view, bank: energyBank, creative: creativeMode, owned: [...unlocked], glon, glat, orgId, patch, frame, probe: probeAt, layer, tool, townId }); window.__grant = n => { if (creativeMode || !(n > 0)) return false; energyBank += n; bankText(); return true; }; /* build 59: goal rewards, Normal mode only */ window.__openOrg = id => { orgId = id; orgOpened = performance.now(); orgTab = 'stats'; orgYear = -1; orgCard(true); }; /* build 58: open any lineage's card (ground taps, Why? links) */ // handles for automated tests
  buildSliders(); legendCard(); readouts(); lineageList(); designerParts(); powersPanel(); draw();
  /* frame and aTick are declared above, before __sys() or the initial UI calls can read them (BOOT-001). */
  /** One step of every running planet (and each one's unwatched roamer). The clock (clock.js, build 52) decides how many a frame, by real time. */
  /** A world's unwatched roamer, made on its first visit. Both step paths use this, so a step finished in halves visits it exactly as a whole step does. */
  function roamerOf(q) { let R = roamers.get(q); if (!R) roamers.set(q, R = new CloseUp.Roamer(q)); return R; }
  window.__habitats?.start(system);
  function stepAll() {
    window.__habitats?.start(system);
    /* build 81: the watched planet's steps may come in halves (its year's work, then its climate), so a frame need not carry both. The first
       call steps every other claimed world (and its roamer) in full and leaves the watched world half done; it returns false and the clock
       does not count it. The completing call finishes that world's climate and its roamer visit; only then do the calendar and the energy
       advance, once (SSA-A04 corrected this description: the other worlds do not wait for the whole step, the calendar and energy do). */
    /* SYSTEM-STEP-ATOMICITY-001 (EP-B-F01, EP-B-F02): the unfinished half belongs to the world that started it, not to whichever world
       the player is looking at now. The owner is read from the worlds themselves (each keeps its own _half, saved with it), so a selection
       change, a save or a reload cannot hand the rest of the transaction to the wrong world: before this, switching worlds between the two
       calls sent the owner through the all-worlds loop and stepped the newly selected world a second time in the same transaction. Every
       claimed world gets one whole step and one roamer visit per transaction, on either path (the split path used to skip a missing roamer). */
    const owed = system.bodies.filter(b => b.claimed && b.planet && b.planet._half);
    if (owed.length) { for (const b of owed) { b.planet.step(); roamerOf(b.planet).step(6); window.__habitats?.advance(b); } endStep(); return true; }
    let half = false;
    for (const b of system.bodies) if (b.claimed && b.planet) { b.planet.sliced = true; b.planet.splitSteps = b.planet === planet; if (b.planet.step() === false) { half = true; continue; } roamerOf(b.planet).step(6); window.__habitats?.advance(b); } /* and somewhere unwatched on each world, animals go on living, thinking and talking */
    if (!half) endStep();
    return half ? false : true;
  }
  /** build 108 (independent audit, F-02): the calendar and the energy bank advance once, when a step is complete — a half step
     owes nothing, and the step that finishes it pays exactly once. Before this the payment came on the first half (the total was
     right, the timing half a step early) and the completing call paid nothing at all. */
  function endStep() { system.t += 1 / STEPS_PER_YEAR; if (!creativeMode) energyBank += income(); }
  window.__roamers = roamers; window.__runSteps = n => { for (let i = 0; i < n; ) if (stepAll() !== false) i++; }; /* whole steps (build 81: a half step is not one) */ window.__restart = o => restart(o);
  /* build 60: the handles only tests and the Lab need, gathered in one place (the old names stay as aliases so saved test scripts keep working);
     build 108 (audit AUD-004): step() drives one step and returns false for its first half, so a test can look at the state either side of
     a half step instead of only at the totals after a run of steps. */
  window.__test = { runSteps: n => window.__runSteps(n), step: () => stepAll(), restart: o => restart(o), roamers, planet: () => planet, sys: () => window.__sys(), ground: k => window.__ground(k), camFly: (k, z, i) => camFly(k, z, i), zoomStep: (f, px, py) => zoomStep(f, px, py), openOrg: id => window.__openOrg(id), openTown: id => window.__openTown(id) };
  function tick() {
    window.__habitats?.start(system);
    window.__shoreCamera?.controls(planet, view);
    if (window.Clock && (!playing || view === 'battle' || view === 'cells' || view === 'close' || window.__saveHold)) Clock.idle(); /* (build 57) the planet also waits while a save is being written */ /* the planet waits: nothing is owed for this time */
    /* (build 53) pausing no longer finishes the year's waiting work early: that changed the future. Saves keep where the work stands (_jd). */
    if (++aTick % 60 === 1 && !playing) { let a = ''; try { a = firstHint(planet.advice()); } catch (e) {} if (a && $('advicetext').textContent !== a) $('advicetext').textContent = a; } /* the advice stays true while paused too (after a load, say) */
    if (view === 'battle' && fight) { const now = performance.now(), dt = Math.min(0.1, (now - (fight.last || now)) / 1000) * (fastOn ? 6 : 2.5); fight.last = now; if (!fight.B.over) { for (let i = 0; i < 4; i++) Battle.step(fight.B, dt / 4); if (fight.B.over) battleDone(); } draw(); if (frame++ % 6 === 0) battleCard();
    } else if (playing && view === 'cells' && cellStage) { // the cell stage runs at the pace of a drop of water; the planet waits
      const now = performance.now(), dt = Math.min(0.1, (now - (cellStage.last || now)) / 1000) * (fastOn ? 4 : 1.5); cellStage.last = now; for (let i = 0; i < 4; i++) cellStage.step(dt / 4); draw(); if (frame++ % 6 === 0) cellsCard();
    } else if (playing && view === 'close') { // close up, time runs at the pace of single lives: the planet's years wait
      const now = performance.now(), dt = Math.min(0.1, (now - (patch.last || now)) / 1000) * (fastOn ? 4 : 1.5); patch.last = now; for (let i = 0; i < 4; i++) patch.step(dt / 4); if (!patch.fbC0) patch.feedBack(); else if (patch.t - patch.fbT0 >= 60) watchedNote(patch.feedBack(), false); draw(); if (frame++ % 6 === 0) patchCard();
    } else if (playing) {
      if (window.__saveHold) { if (window.Clock) Clock.idle(); } else if (window.Clock) Clock.frame(stepAll); else stepAll(); /* a save being written holds the planet still (build 57) */
      draw();
      if (frame % 12 === 0) for (const b of system.bodies) { const q = b.planet; if (!b.claimed || !q || !(q.p.geo > 0)) continue; // history moves faster than evolution: ease the clock down so it is not skipped in a single step
        if (q.p.geo > 100 && !q.easedFarm && q.animals.some(a => a.skills.farming)) { q.easedFarm = true; q.p.geo = 100; if (q === planet) { geoBtn(); $('clockmsg').textContent = `A people on ${b.name} has begun farming. The clock is now 100 years a step so their history is not skipped. Change it back any time.`; } }
        else if (!q.easedInd && q.animals.some(a => a.skills.industry)) { q.easedInd = true; q.p.geo = 0; if (q === planet) { geoBtn(); $('clockmsg').textContent = `A people on ${b.name} has industry and is burning fossil carbon. The clock is now one year a step so you can watch the air change.`; } } }
      if (frame % 30 === 0 && !fingerBusy()) noticeFight();
      if (frame % 45 === 0 && !fingerBusy()) { let a = ''; try { a = firstHint(planet.advice()); } catch (e) {} if (a && $('advicetext').textContent !== a) $('advicetext').textContent = a; }
      if (frame++ % 6 === 0 && !fingerBusy()) { readouts(); showProbe(); lineageList(); orgCard(); bankText(); peoples(); if (view === 'system' && frame % 30 === 1 && $('sysinfo')) $('sysinfo').innerHTML = sysCard(true); if (view === 'town' && frame % 60 === 1) townCard(); } // refresh the figures only: replacing buttons mid-tap would lose the tap
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
