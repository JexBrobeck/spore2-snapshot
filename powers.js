/* powers.js — build 60: part of the game page, moved out of index.html.
   Save hooks, energy and the power tree.
   Contract — Owns: snapshotGame and restoreGame (the save picture; saves.js does the rest), energyBank, creativeMode, unlocked and the power tree.
   Reads: all planets. Writes: the bank and powers. Runs: on save and load, on purchases, and on income each step.
   The parts share one scope: they are classic scripts loaded in order by the page (see index.html, BOOT), so a name declared here is visible to the parts after it.
   The order is load-bearing: game, render, closeview, places, ui, input, powers, view, loop. */
'use strict';
  // ---- save and load: the whole solar system, every claimed planet, the energy bank and the power tree, kept in this browser ----
  function idb(mode, fn) { return new Promise((res, rej) => { let rq; try { rq = indexedDB.open('spore2', 1); } catch (e) { rej(e); return; }
    rq.onupgradeneeded = () => rq.result.createObjectStore('saves'); rq.onerror = () => rej(rq.error);
    rq.onsuccess = () => { const db = rq.result; let r; try { const tx = db.transaction('saves', mode); r = fn(tx.objectStore('saves')); tx.oncomplete = () => { db.close(); res(r.result); }; tx.onerror = tx.onabort = () => { db.close(); rej(tx.error); }; } catch (e) { db.close(); rej(e); } }; }); }
  const snapshotGame = () => ({ v: 1, when: Date.now(), cur, bank: energyBank, creative: creativeMode, unlocked: [...unlocked], year: planet.year, geoYears: planet.geoYears || 0,
    system: Object.assign({}, system, { bodies: system.bodies.map(b => Object.assign({}, b, { planet: b.planet ? b.planet.snapshot() : null, roamer: b.planet && roamers.get(b.planet) || null })) }) }); /* each planet's unseen roaming creatures are part of its future (they draw on its random stream and teach its lineages), so they are saved too */
  function restoreGame(g) {
    system = Object.assign({}, g.system, { bodies: g.system.bodies.map(b => Object.assign({}, b, { planet: b.planet ? Planet.restore(b.planet) : null })) });
    system.bodies.forEach((nb, i) => { const R = nb.roamer, snap = g.system.bodies[i].planet; delete nb.roamer; if (!R || !nb.planet) return; for (const o of [R, R.patch]) if (o && o.P === snap) o.P = nb.planet; roamers.set(nb.planet, R); }); /* saved roamers carry on, pointed at the rebuilt planet */
    energyBank = g.bank; creativeMode = g.creative; unlocked = new Set((g.unlocked || []).map(u => u === 'aid' ? 'gift' : u)); /* the old Help a side became Gifts of nature */ $('creative').setAttribute('aria-pressed', creativeMode); $('creative').textContent = 'Creative mode: ' + (creativeMode ? 'on' : 'off');
    patch = null; orgId = 0; if (view !== 'surface' && view !== 'globe') setView('surface'); /* M1L02-RESTORE-F1: a save kept while looking at an unclaimed body has cur on a body that has no world; fall back to the home or first claimed body, because switchTo now refuses the unclaimed one */ const homeOk = system.bodies[system.home] && system.bodies[system.home].claimed, firstOk = system.bodies.findIndex(b => b.claimed), to = system.bodies[g.cur] && system.bodies[g.cur].claimed ? g.cur : homeOk ? system.home : firstOk; switchTo(to >= 0 ? to : g.cur); setTool('inspect'); powersPanel(); bankText();
  }
  const ago = t => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'just now' : m < 60 ? m + ' min ago' : m < 1440 ? Math.round(m / 60) + ' h ago' : new Date(t).toLocaleDateString(); };
  const describeSave = g => `${system && g.system.bodies[g.cur] ? g.system.bodies[g.cur].name : 'world'}, year ${g.year.toLocaleString()}${g.geoYears ? ' (' + (g.geoYears / 1e6).toFixed(2) + ' million years of deep time)' : ''}`;
  /* build 53: the slots, world files, checks and upgrades live in saves.js; the page gives it the picture (snapshotGame), the way back (restoreGame) and the store (idb) */
  setInterval(() => { if (playing && window.Saves) Saves.autosave('', true); }, 120000);
  document.addEventListener('visibilitychange', () => { if (document.hidden && window.Saves) Saves.autosave('', true); if (window.Clock) { const away = Clock.hidden(document.hidden); if (away > 5 && playing && window.__banner) window.__banner('Paused while you were away', ''); } }); /* a hidden tab stops the clock: no flood of catch-up on return */
  window.__save = { snapshotGame, restoreGame, idb, livePlanets: () => system.bodies.map(b => b.planet || null), saveGame: s => window.Saves.saveTo(s === 'manual' ? 'slot1' : s), loadGame: s => window.Saves.loadFrom(s === 'manual' ? 'slot1' : s) }; /* restoreGame lets tests open a prepared world */
  /* GPT-R68: the question says in plain words that autosave will then replace the waiting world, so a confirmed New solar
     system ends the resume hold - and only after the whole system really changed. Cancel keeps the hold. */
  $('newsys').addEventListener('click', () => busy('Making a new solar system…', () => { system = makeSystem((Math.random() * 1e5) | 0); switchTo(system.home); setView('system'); if (window.Saves && Saves.commitReplacement) Saves.commitReplacement('a confirmed New solar system'); }));
  // ----- energy and the power tree -----
  const BRANCHES = [
    { name: 'Land', color: '#b5562f', nodes: [
      ['raise', 'Raise land', 'Tool', 100, 'Push the ground up where you tap or drag.'], ['lower', 'Lower land', 'Tool', 100, 'Press the ground down where you tap or drag.'],
      ['moveland', 'Get and drop land', 'Tool', 250, 'Scoop land out of one place and set it down in another.'], ['quake', 'Earthquake', 'Tool', 300, 'Jolts the land up and down and shakes plants loose. It jumps to nearby ground a few times.']] },
    { name: 'Peoples', color: '#8a6a2a', nodes: [
      ['mood', 'Peace stone and War drum', 'Artifact', 300, 'Lean the peoples around a spot toward peace and trade, or toward raiding. They still decide for themselves.'], ['gift', 'Gifts of nature', 'Power', 300, 'Give a settlement what nature might: a fallen star (iron to beat cold), a landslide that bares a vein of what it lacks, or good years that fill its stores. Nothing acts inside a fight, and you cannot stop a war.']] },
    { name: 'Sky', color: '#7a5a9a', nodes: [
      ['impact', 'Comet and meteor', 'Tool', 200, 'Strike the planet. Comets bring water; craters follow size and speed.'], ['dust', 'Remove dust', 'Tool', 150, 'Sweep impact dust out of the sky so sunlight returns.'],
      ['shield', 'Meteor shield', 'Artifact', 1000, 'Protects the whole planet from the meteors that arrive on their own over deep time.']] },
    { name: 'Water and air', color: '#2f7fb5', nodes: [
      ['water', 'Raise or lower water', 'Tool', 150, 'Change the sea level.'], ['heat', 'Heater and Cooler', 'Artifact', 200, 'Warm or chill the surrounding region by up to 12 °C.'],
      ['gas', 'CO2 and oxygen vents', 'Artifact', 300, 'Add or remove carbon dioxide or oxygen, a little every year.']] },
    { name: 'Life', color: '#3f9a4a', nodes: [
      ['sow', 'Sow seeds', 'Tool', 100, 'Drop seeds of every living lineage on a spot.'], ['moveplants', 'Get and drop plants', 'Tool', 200, 'Take plants from one place and release them elsewhere.'],
      ['design', 'Design a plant', 'Tool', 300, 'Evolve one organism line by line and set it down. Each one set down costs 50 energy.'],
      ['rep', 'Change reproduction rate', 'Artifact', 300, 'Raise or lower how fast life grows and spreads in an area.'], ['mut', 'Change mutation rate', 'Artifact', 300, 'Raise or lower how often life changes in an area.'],
      ['kill', 'Kill species', 'Tool', 1000, 'Wipe out the main lineage at a spot, including every lineage descended from it.']] },
    { name: 'Minds', color: '#7a5aa8', nodes: [
      ['omen', 'Send an omen', 'Tool', 150, 'Show a town\'s people a sign: a blessing, a warning, a solace or a stirring. It is remembered like anything else that happened to them.'], ['dream', 'Send a dream', 'Tool', 250, 'Send a dream to the leader of a town. It may turn what they want: safety, the old ways, wealth, finding out, or no one hungry.']] },
    { name: 'Energy', color: '#a8841a', nodes: [
      ['collect', 'Collect energy', 'Artifact', 200, 'An artifact that collects about 7 extra energy a year.'], ['slots1', 'Extra artifacts', 'Passive', 300, 'Four more artifact slots (8 in all).'], ['slots2', 'More artifacts', 'Passive', 600, 'Four more again (12 in all).']] }
  ];
  const POW = {}; for (const b of BRANCHES) b.nodes.forEach((n, i) => { POW[n[0]] = { id: n[0], name: n[1], type: n[2], cost: n[3], desc: n[4], prev: i ? b.nodes[i - 1][0] : null, branch: b }; });
  const ARTNEED = { heat: 'heat', cool: 'heat', co2up: 'gas', co2dn: 'gas', o2up: 'gas', o2dn: 'gas', mutup: 'mut', mutdn: 'mut', repup: 'rep', repdn: 'rep', shield: 'shield', energy: 'collect', peace: 'mood', war: 'mood' };
  const CLAIM_COST = 1500, DESIGN_COST = 50, OMEN_COST = 40, DREAM_COST = 60;
  let creativeMode = true, energyBank = 300, unlocked = new Set(), psel = null;
  const has = id => creativeMode || unlocked.has(id);
  const canBuy = id => !has(id) && (!POW[id].prev || unlocked.has(POW[id].prev));
  const spend = n => { if (creativeMode) return true; if (energyBank < n) return false; energyBank -= n; return true; };
  const slots = () => creativeMode ? 12 : 4 + (unlocked.has('slots1') ? 4 : 0) + (unlocked.has('slots2') ? 4 : 0);
  const income = () => { let n = 0.1; for (const b of system.bodies) if (b.claimed && b.planet) n += 0.15 * b.planet.artifacts.filter(a => a.type === 'energy').length; return n; }; // per step; 48 steps a year
  function bankText() {
    const inf = '\u221e', amt = creativeMode ? inf : Math.floor(energyBank).toLocaleString(), inc = creativeMode ? 'creative mode' : `+${Math.round(income() * STEPS_PER_YEAR)} a year`;
    $('bank').textContent = creativeMode ? inf : `${amt} (${inc})`; $('bank').title = creativeMode ? 'Creative mode: energy is unlimited' : '';
    const h = $('hudamt'); h.textContent = amt; h.className = creativeMode ? 'amt inf' : 'amt'; $('hudinc').textContent = inc;
    let tl = 'inspect'; try { tl = tool; } catch (e) {} /* (the tool is declared further down the page) */
    const c = tl === 'design' ? `Set an organism down: ${DESIGN_COST}` : tl === 'omen' ? `Send an omen: ${OMEN_COST}` : tl === 'dream' ? `Send a dream: ${DREAM_COST}` : tl === 'artifact' ? 'Artifacts use slots, not energy' : view === 'system' && system.bodies[sel] && !system.bodies[sel].claimed ? `Claim this world: ${CLAIM_COST.toLocaleString()}` : '';
    $('hudcost').textContent = c ? (creativeMode ? c.replace(/: [\d,]+$/, ': free') : c) : ''; $('hud').setAttribute('aria-label', `Energy ${amt}, ${inc}${c ? '. ' + c : ''}`);
  }
  function powersPanel() {
    $('ptree').innerHTML = BRANCHES.map(b => `<div class="prow" style="--bc:${b.color}"><span class="pn">${b.name}</span>` + b.nodes.map(n => `<button data-p="${n[0]}" class="${has(n[0]) ? 'own' : canBuy(n[0]) ? '' : 'lock'}${psel === n[0] ? ' sel' : ''}">${n[1]}</button>`).join('') + '</div>').join('');
    const n = psel && POW[psel];
    $('pinfo').innerHTML = !n ? 'Tap a power to see what it does.' : `<b>${n.name}</b> · ${n.type} · ${n.cost} energy. ${n.desc} ` + (creativeMode ? 'Unlocked (creative mode).' : unlocked.has(n.id) ? 'Unlocked.' : !canBuy(n.id) ? `Unlock ${POW[n.prev].name} first.` : energyBank < n.cost ? `You need ${Math.ceil(n.cost - energyBank)} more energy.` : '');
    $('pbuy').disabled = !n || !canBuy(n.id) || energyBank < n.cost; $('pbuy').textContent = n && !has(n.id) ? `Unlock for ${n.cost} energy` : 'Unlock';
    bankText();
  }
  $('ptree').addEventListener('click', ev => { const b = ev.target.closest('[data-p]'); if (b) { psel = b.dataset.p; powersPanel(); } });
  $('pbuy').addEventListener('click', () => { const n = POW[psel]; if (n && canBuy(n.id) && spend(n.cost)) { unlocked.add(n.id); powersPanel(); } });
  $('creative').addEventListener('click', () => { creativeMode = !creativeMode; $('creative').setAttribute('aria-pressed', creativeMode); $('creative').textContent = 'Creative mode: ' + (creativeMode ? 'on' : 'off'); setTool('inspect'); powersPanel(); if (view === 'system') legendCard(); });
  $('hud').addEventListener('click', () => { openTab('powers'); $('tabs').scrollIntoView({ block: 'start' }); });
  // a locked power cannot be used
  document.addEventListener('click', ev => { const b = ev.target.closest('[data-need]'); if (b && !has(b.dataset.need)) { ev.stopPropagation(); ev.preventDefault(); const n = POW[b.dataset.need]; say(`<b>${n.name}</b> is locked. Unlock it under Powers for ${n.cost} energy.`); } }, true);
  let carry = null; // what a two-step tool is holding
  let tool = 'inspect', lastBrush = 0, dL = { roots: 0, stem: 0, branches: 0, leaves: 0, repro: 0 }, dType = 'broad', dKing = 'plant';
  let held = false; // a tool message stays on screen until the next inspection
  const say = html => { held = true; $('probe').innerHTML = html; };
  window.__syncSlider = k => syncSlider(k);
  function syncSlider(key) { const e = SL.find(x => x[1] === key), sl = $('s-' + key); if (e && sl) { sl.value = e[3].from(planet.p[key]); $('o-' + key).textContent = e[4](planet.p[key]); } }
  function setTool(t) { tool = t; carry = null; if (t === 'inspect') held = false; for (const b of document.querySelectorAll('[data-tool]')) b.setAttribute('aria-pressed', b.dataset.tool === t); touchMode(); bankText(); }
  function act(k) {
    const P = planet;
    if (tool === 'raise' || tool === 'lower') { P.terraform(k, tool === 'raise' ? 0.1 : -0.1); syncSlider('ocean'); P.classify(); say(`<b>${tool === 'raise' ? 'Raised' : 'Lowered'} the land.</b> This spot is now ${P.elev[k] > 0 ? Math.round(P.elev[k]) + ' m up' : Math.round(-P.elev[k]) + ' m under water'}. Ocean covers ${Math.round(P.p.ocean * 100)}%.`); }
    else if (tool === 'comet') { const icy = $('imptype').value === 'icy', r = P.impact(k, { icy, size: +$('impsize').value, speed: +$('impspeed').value }); syncSlider('ocean'); P.classify(); say(`<b>${icy ? 'Comet' : 'Meteor'} strike.</b> It left a crater about ${r.radiusKm * 2} km across` + (icy ? ` and brought water (ocean now ${Math.round(P.p.ocean * 100)}%).` : '.') + ` Dust is dimming the sun by ${Math.round(r.dust * 25)}% and will clear over a year or two.`); }
    else if (tool === 'artifact') { const t = $('arttype').value; P.maxArtifacts = slots();
      if (!has(ARTNEED[t])) say(`<b>${ARTIFACTS[t].name}</b> is locked. Unlock ${POW[ARTNEED[t]].name} under Powers for ${POW[ARTNEED[t]].cost} energy.`);
      else say(P.addArtifact(t, k) ? `<b>${ARTIFACTS[t].name} placed.</b> ${ARTNOTE[t]}` : `This planet holds at most ${slots()} artifacts right now. Remove one first` + (slots() < 12 ? ', or unlock more slots under Powers.' : '.')); }
    else if (tool === 'omen' || tool === 'dream') { const st = townNear(k, 3); if (!window.Omens) say('Omens are not loaded.'); else if (!st) say('Tap a town: an omen or a dream needs a people to receive it.');
      else if (!creativeMode && energyBank < (tool === 'omen' ? OMEN_COST : DREAM_COST)) say(`That costs ${tool === 'omen' ? OMEN_COST : DREAM_COST} energy. You have ${Math.floor(energyBank)}.`);
      else { const r = tool === 'omen' ? Omens.omen(P, st, $('omentype').value) : Omens.dream(P, st, $('dreamtype').value); if (r.ok) spend(tool === 'omen' ? OMEN_COST : DREAM_COST); say(`<b>${tool === 'omen' ? 'Omen' : 'Dream'}.</b> ${r.text}`); peoples(true); } }
    else if (tool === 'quake') { P.quake(k); syncSlider('ocean'); P.classify(); say('<b>Earthquake.</b> The ground heaved here and at a few spots nearby, and plants were shaken loose.'); }
    else if (tool === 'dust') { const was = P.clearDust(); say(was > 0.5 ? `<b>Dust cleared.</b> It was blocking ${was.toFixed(0)}% of the sunlight.` : 'The sky is already clear of dust.'); }
    else if (tool === 'moveland') { if (!carry) { P.terraform(k, -0.15); carry = { land: true }; say('<b>Land picked up.</b> Tap where to set it down.'); } else { P.terraform(k, 0.15); carry = null; say('<b>Land set down.</b>'); } syncSlider('ocean'); P.classify(); }
    else if (tool === 'moveplants') { if (!carry) { const g = P.grabPlants(k); if (!g.length) say('No plants to pick up here.'); else { carry = { plants: g }; say(`<b>Picked up</b> ${g.map(x => Saves.esc(x.name)).join(', ')}. Tap land where to release them.`); } } else { const n = P.dropPlants(k, carry.plants); if (n) { carry = null; say(`<b>Released</b> ${n} lineage${n === 1 ? '' : 's'} here. The place decides whether they take.`); } else say('Plants need land. Tap a spot on land.'); } }
    else if (tool === 'kill') { const g = P.killLineageAt(k); say(g.length ? `<b>Wiped out</b> ${g.join(', ')}.` : 'No plants here to wipe out.'); linYear = -1; lineageList(); }
    else if (tool === 'remove') say(P.removeArtifactNear(k) ? 'Artifact removed.' : 'No artifact near that spot.');
    else if (tool === 'sow') say(P.seedAt(k) ? 'Seeds of every living lineage dropped here.' : P.elev[k] > 0 ? 'There are no living plant lineages to sow. Use Earth-like plants or Design a plant.' : 'Seeds need land.');
    else if (tool === 'design' && !creativeMode && energyBank < DESIGN_COST) say(`Setting an organism down costs ${DESIGN_COST} energy. You have ${Math.floor(energyBank)}.`);
    else if (tool === 'design') { const r = KING[dKing].design(k, +$('dparent').value); if (r.ok) spend(DESIGN_COST); say(!r.ok ? '<b>Not set down.</b> ' + r.why : `<b>${r.name}</b> (${r.kind}) set down, using ${r.cost} of its ${r.cap} energy. ` + (r.suit > 0.02 ? `It earns ${Math.round(r.suit * 100)}% of a perfect living here. Watch whether it spreads.` : `This spot does not pay for it. It will die out here.`)); linYear = -1; lineageList(); }
    readouts(); draw();
  }
  /* T43 step 4 (4d): the 3D view's way in to the tools, the same path as a tap on the map (pick above). The cell is
     checked, Inspect does nothing here, a locked power and an unclaimed planet refuse, then act(k) runs exactly as on the
     map. phase 'paint' is the brush's drag: Raise land and Lower land only, at the map's 90 ms pace. It returns what
     happened, so the view and the page tests can see a refusal. */
  function toolAt(k, phase) {
    if (!planet || !(Number.isInteger(k) && k >= 0 && k < planet.W * planet.H)) return { ok: false, reason: 'cell' };
    if (tool === 'inspect') return { ok: false, reason: 'inspect' };
    const b = document.querySelector('[data-tool="' + tool + '"]'), need = b && b.dataset.need;
    if (need && !has(need)) return { ok: false, reason: 'locked' };
    const brush = tool === 'raise' || tool === 'lower';
    if (phase === 'paint' && !brush) return { ok: false, reason: 'not-brush' };
    if (!owned()) { if (phase !== 'paint') say('This planet is not yours yet. Open <b>Solar system</b>, select it and claim it first.'); return { ok: false, reason: 'unowned' }; }
    const now = performance.now();
    if (phase === 'paint' && now - lastBrush <= 90) return { ok: false, reason: 'pace' };
    lastBrush = now; probeAt = { i: k % planet.W, j: (k / planet.W) | 0 };
    act(k);
    return { ok: true, tool, brush };
  }
  window.__toolAt = toolAt;
  window.__toolName = () => tool;
  const ARTNOTE = { heat: 'Warms the surrounding region by up to 12 °C.', cool: 'Chills the surrounding region by up to 12 °C.', co2up: 'Adds carbon dioxide to the air every year.', co2dn: 'Removes carbon dioxide from the air every year.', o2up: 'Adds oxygen to the air every year.', o2dn: 'Removes oxygen from the air every year.', mutup: 'Life nearby changes up to five times as often.', mutdn: 'Life nearby changes far less often.', repup: 'Life nearby grows and spreads up to 2.5 times as fast.', shield: 'Meteors that arrive on their own over deep time are stopped.', energy: 'Collects about 7 extra energy a year.', peace: 'Peoples nearby lean toward trade and alliance, and raid less. A hungry people may still go to war.', war: 'Peoples nearby grow bolder: they raid more, and war leaders gain power. It cannot make them win.', repdn: 'Life nearby grows and spreads far more slowly.' };
  if (window.Omens) { $('omentype').innerHTML = Omens.OMENS.map(o => `<option value="${o.id}">${o.name}</option>`).join(''); $('dreamtype').innerHTML = Omens.DREAMS.map(d => `<option value="${d.id}">Dream ${d.name}</option>`).join(''); }
  $('arttype').innerHTML = Object.keys(ARTIFACTS).map(t => `<option value="${t}">${ARTIFACTS[t].name}</option>`).join('');
  document.addEventListener('click', ev => { const b = ev.target.closest('[data-tool]'); if (b) { if (b.dataset.tool === tool && tool !== 'inspect') { setTool('inspect'); $('probe').textContent = 'Back to inspecting. Tap the map to look at a tile.'; return; } /* tapping the tool you are holding puts it down */ setTool(b.dataset.tool); if (b.dataset.tool !== 'inspect') say('Tap the map to use <b>' + b.textContent.replace(': then tap land', '') + '</b>.'); } });
  const water = d => { planet.set('ocean', Math.max(0, Math.min(1, planet.p.ocean + d))); syncSlider('ocean'); planet.classify(); readouts(); draw(); };
  $('waterdn').addEventListener('click', () => water(-0.02)); $('waterup').addEventListener('click', () => water(0.02));
  // designer
  const KING = {
    plant: { lines: LINES, types: LEAF_TYPES, energy: plantEnergy, check: plantCheck, list: () => planet.species, blank: () => ({ roots: 0, stem: 0, branches: 0, leaves: 0, repro: 0 }), type0: 'broad', typeOf: x => x.leafType, first: 'Sea algae (first cells)', typeLabel: 'Leaf type', typeOpen: L => L.leaves >= 2, design: (k, id) => planet.designAt(k, id, dL, dType) },
    animal: { lines: ALINES, types: ADIETS, energy: animalEnergy, check: animalCheck, list: () => planet.animals, blank: () => ({ digest: 0, limbs: 0, ends: 0, tail: 0, reach: 0, breath: 0, eyes: 0, skin: 0, size: 0, brain: 0, social: 0 }), type0: 'herb', typeOf: x => x.diet, first: 'Single-celled swimmers', typeLabel: 'Mouth', typeOpen: () => true, design: (k, id) => planet.designAnimalAt(k, id, dL, dType) },
    fungus: { lines: FLINES, types: FMODES, energy: fungusEnergy, check: fungusCheck, list: () => planet.fungi, blank: () => ({ roots: 0, stalk: 0, cap: 0, digest: 0 }), type0: 'rot', typeOf: x => x.mode, first: 'Water moulds (first threads)', typeLabel: 'Feeding', typeOpen: () => true, design: (k, id) => planet.designFungusAt(k, id, dL, dType) }
  };
  function designerParents() { const K = KING[dKing], sel = $('dparent'), cur = sel.value; sel.innerHTML = `<option value="0">${K.first}</option>` + K.list().map(x => `<option value="${x.id}">${Saves.esc(x.name)} (${Saves.esc(x.kind)})</option>`).join(''); if ([...sel.options].some(o => o.value === cur)) sel.value = cur; }
  /** The organism being designed, drawn from the parts chosen so far (art.js). */
  function drawPreview() { const c = $('dprev'); if (!c || !window.Art) return; const g = c.getContext('2d'), w = c.width, h = c.height; g.clearRect(0, 0, w, h);
    const grd = g.createLinearGradient(0, 0, 0, h); grd.addColorStop(0, '#dbe9f6'); grd.addColorStop(0.78, '#e8f0e0'); grd.addColorStop(0.78, '#b9a07e'); grd.addColorStop(1, '#a58b6b'); g.fillStyle = grd; g.fillRect(0, 0, w, h);
    const col = dKing === 'plant' ? [70, 160, 80] : dKing === 'fungus' ? [160, 110, 70] : [150, 120, 90]; g.save();
    if (dKing === 'plant') { g.translate(w / 2, h * 0.78); Art.plant(g, dL, dType, col, h * 0.62, performance.now() / 1000, { seed: 3, wind: 0.4 }); }
    else if (dKing === 'fungus') { g.translate(w / 2, h * 0.78); Art.fungus(g, dL, dType, col, h * 0.62, 0, { seed: 3 }); }
    else { g.translate(w * 0.5, h * 0.52); Art.creature(g, dL, col, h * 0.2 * (1 + 0.12 * (dL.size || 0)), performance.now() / 1000, { carn: dType === 'carn', moving: 0.4 }); }
    g.restore(); }
  setInterval(() => { if (!document.hidden && $('dprev') && $('dprev').offsetParent) drawPreview(); }, 120);
  function designerParts() {
    const K = KING[dKing];
    if ($('dparts').dataset.k !== dKing) { // (re)build the rows for this kingdom
      $('dparts').dataset.k = dKing; $('dtypel').textContent = K.typeLabel;
      $('dparts').innerHTML = K.lines.map(ln => `<div class="dline"><span>${ln.name}</span><button data-dl="${ln.id}" data-d="-1" aria-label="Devolve ${ln.name}" title="Devolve ${ln.name}">−</button><span class="dv" id="dv-${ln.id}"></span><button data-dl="${ln.id}" data-d="1" aria-label="Evolve ${ln.name}" title="Evolve ${ln.name}">+</button></div>`).join('');
      $('dtype').innerHTML = Object.keys(K.types).map(t => `<option value="${t}">${K.types[t].name}</option>`).join('');
    }
    for (const ln of K.lines) $('dv-' + ln.id).textContent = ln.levels[dL[ln.id]].name;
    if (!K.typeOpen(dL)) dType = K.type0; $('dtype').value = dType; $('dtype').disabled = !K.typeOpen(dL);
    const e = K.energy(dL, dType), why = K.check(dL, dType), T = K.types[dType];
    $('dcost').className = 'note' + (why ? ' over' : '');
    let reach = ''; if (dKing === 'animal') { const tr = PlanetSim.animalTraits(dL, dType), o = Culture.outlook(tr), can = o.filter(s => s.ok), blocked = o.find(s => !s.ok);   // what this body could ever learn, shown while you build it
      reach = ` Grip ${Math.round(tr.grasp * 100)}% (${tr.gripBy}), wits ${Math.round(tr.wits * 100)}%. Could learn ${can.length} of ${o.length} skills` + (can.length ? `, as far as ${can[can.length - 1].name}` : '') + (blocked ? `. ${blocked.name} is out of reach: ${blocked.why[0]}.` : '.') + (tr.wits >= 1 && o.find(s => s.id === 'shelter').ok ? ' It could settle.' : ' To settle it needs a large brain and something to hold with.'); }
    drawPreview();
    $('dcost').textContent = `Energy ${e.cost} of ${e.cap}. ` + (why || (K.typeOpen(dL) ? `${T.name}: ${T.gives}. ` : '') + `${K.lines[0].levels[dL[K.lines[0].id]].name}: ${K.lines[0].levels[dL[K.lines[0].id]].gives}.`) + reach;
  }
  /* the three-column editor (editor.js, build 50) drives this same designer: one set of rules, two ways to use them */
  window.__designer = { state: () => ({ king: dKing, L: Object.assign({}, dL), type: dType, parent: $('dparent').value }), set: (L, t) => { dL = Object.assign({}, L); if (t) dType = t; designerParts(); },
    K: () => KING[dKing], kings: k => (Object.prototype.hasOwnProperty.call(KING, k) ? KING[k] : null), energy: () => KING[dKing].energy(dL, dType), why: () => KING[dKing].check(dL, dType), typeOpen: () => KING[dKing].typeOpen(dL), traits: () => (dKing === 'animal' ? PlanetSim.animalTraits(dL, dType) : null), draw: (g, w, h, t) => {
      const col = dKing === 'plant' ? [70, 160, 80] : dKing === 'fungus' ? [160, 110, 70] : [150, 120, 90]; g.save();
      if (dKing === 'plant') { g.translate(w / 2, h * 0.8); Art.plant(g, dL, dType, col, h * 0.66, t, { seed: 3, wind: 0.4 }); } else if (dKing === 'fungus') { g.translate(w / 2, h * 0.8); Art.fungus(g, dL, dType, col, h * 0.6, t, { seed: 3 }); }
      else { g.translate(w * 0.5, h * 0.5); Art.creature(g, dL, col, Math.min(w, h) * 0.17 * (1 + 0.12 * (dL.size || 0)), t, { carn: dType === 'carn', moving: 0.5 }); } g.restore(); } };
  $('dking').addEventListener('change', () => { dKing = $('dking').value; dL = KING[dKing].blank(); dType = KING[dKing].type0; $('dparent').value = '0'; designerParents(); $('dparent').value = '0'; designerParts(); });
  $('dparent').addEventListener('change', () => { const K = KING[dKing], par = K.list().find(x => x.id === +$('dparent').value); dL = par ? Object.assign({}, par.L) : K.blank(); dType = par ? K.typeOf(par) : K.type0; designerParts(); });
  $('dparts').addEventListener('click', ev => { const b = ev.target.closest('button'); if (!b) return; const ln = KING[dKing].lines.find(x => x.id === b.dataset.dl), nv = dL[ln.id] + (+b.dataset.d); if (nv >= 0 && nv < ln.levels.length) { dL[ln.id] = nv; designerParts(); } });
  $('dtype').addEventListener('change', () => { dType = $('dtype').value; designerParts(); });
  /* UX01-F3: the close-up and the cell stage centre their field in the stage (closeview.js), so a pointer maps to canvas
     pixels first, then back through the field's own scale and offset. A 2:1 canvas has no offset, so the sum is the old
     arithmetic exactly: a tap on a known cell still lands on it, on a phone and on a wide screen alike. */
  function viewXY(ev, Wl, Hl) { const r = cv.getBoundingClientRect(), {s,oy} = fieldTransform(Wl,Hl); return { x: (ev.clientX - r.left) / r.width * cv.width / s, y: ((ev.clientY - r.top) / r.height * cv.height - oy) / s }; }
  /* UX01-F3-F12: the bands above and below the centred field are drawn darker and are not the field, so a tap there must say
     so rather than quietly selecting nothing. */
  const inField = (q, Wl, Hl) => q.x >= 0 && q.y >= 0 && q.x <= Wl && q.y <= Hl;
  function outsideField() { say('That is outside the field: tap the picture itself, which sits in the middle of the screen.'); }
  function pick(ev) {
    if (view === 'cells') { if (!cellStage) return; const q = viewXY(ev, cellStage.W, cellStage.H); if (!inField(q, cellStage.W, cellStage.H)) { outsideField(); return; } cellStage.steer(q.x, q.y); cellStage.mark = { x: cellStage.me.tx, y: cellStage.me.ty, t: cellStage.t }; return; }
    if (view === 'system') { if (ev.type !== 'pointerdown') return; const r = cv.getBoundingClientRect(), x = (ev.clientX - r.left) / r.width * cv.width, y = (ev.clientY - r.top) / r.height * cv.height; let best = -1, bd = 70 * 70; system.bodies.forEach((b, i) => { const p = sysPos(b), d = (p.x - x) * (p.x - x) + (p.y - y) * (p.y - y); if (d < bd) { bd = d; best = i; } }); if (best >= 0) { sel = best; sysMsg = ''; legendCard(); draw(); } return; }
    if (view === 'battle') return; /* you can only watch */
    if (view === 'town') { if (ev.type !== 'pointerdown' || !townT) return; const r = cv.getBoundingClientRect(); townSel = Town.hit(townT, (ev.clientX - r.left) / r.width * cv.width, (ev.clientY - r.top) / r.height * cv.height); townCard(); draw(); return; }
    if (view === 'close') { if (ev.type !== 'pointerdown') return; const q = viewXY(ev, patch.W, patch.H), x = q.x, y = q.y; if (!inField(q, patch.W, patch.H)) { outsideField(); patch.selected = null; patchCard(); draw(); return; } let best = bodyAt(patch,x,y), bd = best ? 0 : 34;
      for (const a of patch.agents) { if (!a.alive) continue; const d = Math.hypot(a.x - x, a.y - y); if (d < bd) { bd = d; best = a; } } patch.selected = best; patchCard(); draw(); return; }
    let k = cellAt(ev); if (k < 0) return; if (tool === 'inspect' && (view === 'surface' || view === 'globe')) k = snapTown(ev, k);
    probeAt = { i: k % planet.W, j: (k / planet.W) | 0 }; const now = performance.now();
    if (tool !== 'inspect' && !owned()) { if (ev.type === 'pointerdown') say('This planet is not yours yet. Open <b>Solar system</b>, select it and claim it first.'); return; }
    if (tool !== 'inspect' && (ev.type === 'pointerdown' || ((tool === 'raise' || tool === 'lower') && now - lastBrush > 90))) { lastBrush = now; act(k); return; }
    if (tool === 'inspect') held = false;
    showProbe(); draw();
  }
  let drag = null; // the one finger (or mouse button) that is down on the globe or the map: a drag turns the globe or pans the map, a tap uses the tool
  const touchMode = () => { cv.style.touchAction = view === 'globe' || view === 'cells' || tool === 'raise' || tool === 'lower' || (view === 'surface' && cam.tz > 1.02) ? 'none' : 'pan-y'; };
