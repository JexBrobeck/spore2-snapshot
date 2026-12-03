/* ui.js — build 60: part of the game page, moved out of index.html.
   Cards and readouts: the organism card, lineages, legend, technology and the Peoples tab.
   Contract — Owns: orgId, orgTab, the readouts, lineageList, legendCard, peoples().
   Reads: planet; Insight, Culture. Writes: the DOM only. Runs: every sixth frame, and when the player opens a card.
   The parts share one scope: they are classic scripts loaded in order by the page (see index.html, BOOT), so a name declared here is visible to the parts after it.
   The order is load-bearing: game, render, closeview, places, ui, input, powers, view, loop. */
'use strict';
  /* FRONTDOOR-001 R8: the display formatter, applied to feed text as it is drawn. Recorded text is never rewritten. */
  const tidyText = t => (window.__tidy ? window.__tidy(String(t == null ? '' : t)) : t);
  // ---- readouts -----------------------------------------------------------
  function climateState(s) {
    if (planet.year < 1) return 'Forming';
    if (s.ice > 0.85) return 'Snowball'; if (s.meanT < 5) return 'Ice age';
    if (s.meanT < 22) return 'Temperate'; if (s.meanT < 40) return 'Hothouse'; return 'Scorched';
  }
  /** Where the year is at tile k, 0..1 from early spring there (the south's seasons are the north's turned over); undefined where the planet has none. */
  function seasonPhase(k) { if (!planet || planet.p.tilt < 1) return undefined; const f = (planet.step_ % STEPS_PER_YEAR) / STEPS_PER_YEAR, south = ((k / planet.W) | 0) >= planet.H / 2; return (f + 0.125 + (south ? 0.5 : 0)) % 1; }
  function season() {
    const f = (planet.step_ % STEPS_PER_YEAR) / STEPS_PER_YEAR;
    if (planet.p.tilt < 1) return 'no seasons';
    return ['northern spring', 'northern summer', 'northern autumn', 'northern winter'][Math.floor(((f + 0.125) % 1) * 4)];
  }
  const n1 = v => isFinite(v) ? v.toFixed(1) : 'n/a';
  function readouts() {
    const s = planet.stats || {};
    $('clock').textContent = `Year ${planet.year}, ${season()}` + (planet.geoYears > 0 ? ` · ${planet.geoYears >= 1e9 ? (planet.geoYears / 1e9).toFixed(2) + ' Gyr' : (planet.geoYears / 1e6).toFixed(2) + ' Myr'}` : ''); /* build 80b: shorter, so it fits its card */
    if (s.meanT === undefined) return;
    $('state').textContent = climateState(s);
    const tiles = [
      ['Mean temperature', n1(s.meanT) + ' °C'], ['Land temperature', n1(s.landT) + ' °C'],
      ['Coldest / hottest', Math.round(s.minT) + ' / ' + Math.round(s.maxT) + ' °C'],
      ['Rainfall, global', Math.round(s.rain) + ' mm/yr'], ['Rainfall, land', isFinite(s.landRain) ? Math.round(s.landRain) + ' mm/yr' : 'n/a'],
      ['Ice cover', (s.ice * 100).toFixed(1) + '%'], ['Planetary albedo', s.albedo.toFixed(3)],
      ['Cloud cover', Math.round(s.cloud * 100) + '%'], ['Habitable land', Math.round(s.habitable * 100) + '%'],
      ['Oxygen pressure', s.pO2.toFixed(3) + ' atm'], ['Greenhouse forcing', (s.greenhouse >= 0 ? '+' : '') + s.greenhouse.toFixed(1) + ' W/m²'],
      ['Ocean cover', Math.round(s.ocean * 100) + '%'],
      ['Plant lineages', s.nSpecies + ' living, ' + s.extinct + ' extinct'],
      ['Fungus lineages', s.nFungi + ' living, ' + s.fExtinct + ' extinct'],
      ['Animal lineages', s.nAnimals + ' living, ' + s.aExtinct + ' extinct'], ['Lineages with skills', s.nCultures], ['Languages', s.nLanguages ? s.nLanguages + ' in ' + s.nFamilies + (s.nFamilies > 1 ? ' families' : ' family') : 0], ['Settlements', s.nSettlements ? s.nSettlements + ', largest a ' + SETTLE[s.topSettlement].toLowerCase() : 0], ['Ideas unwatched', s.unseen.visits ? `${s.unseen.ideas.toLocaleString()} (${s.unseen.took} took hold)` : 'none yet'], ['Trade routes', s.nRoutes], ['Fossil carbon', (s.emitRate > 0 ? s.emitRate.toFixed(1) + ' Gt a year burned; ' : 'none burned; ') + Math.round(s.fossil).toLocaleString() + ' Gt left'], ['Arms', armsTally()],
      ['Realms', s.society && s.society.realms ? [s.society.leagues && s.society.leagues + ' league' + (s.society.leagues > 1 ? 's' : ''), s.society.chiefdoms && s.society.chiefdoms + ' chiefdom' + (s.society.chiefdoms > 1 ? 's' : ''), s.society.kingdoms && s.society.kingdoms + ' kingdom' + (s.society.kingdoms > 1 ? 's' : '')].filter(Boolean).join(', ') : 'none'],
      ['Money', s.society && s.society.moneys.length ? s.society.moneys.join(', ') : 'none yet'], ['Walls and towers', s.society ? `${s.society.walled} walled, ${s.society.towers} towers` : '0 walled'],
      ['Famines, raids, conquests, sacked', s.society ? `${s.society.famines.toLocaleString()}, ${s.society.raids.toLocaleString()}, ${s.society.conquests}, ${s.sacked || 0}` : `0, 0, 0, ${s.sacked || 0}`],
      ['Wars', s.society ? `${s.society.wars} going on, ${s.society.warsPast} past` : 'none'],
      ['Skills forgotten', s.forgotten ? `${s.forgotten} time${s.forgotten === 1 ? '' : 's'}, by peoples too few to keep them` : 'none'],
      ['Rules and law codes', s.society ? `${s.society.rules} rules, ${s.society.codes} written code${s.society.codes === 1 ? '' : 's'}` : 'none'],
      ['Animal population', s.animalPop.toLocaleString()],
      ['Plant cover', Math.round(s.plantCover * 100) + '% of land'],
      ['Plant growth, land', s.nppLand.toFixed(0) + ' Gt carbon/yr'],
      ['Plankton growth, sea', s.nppSea.toFixed(0) + ' Gt carbon/yr'],
      ['Living plant mass', Math.round(s.bioTotal) + ' Gt carbon'],
      ['Oxygen', planet.p.o2.toFixed(1) + '%'],
      ['Tide, typical / highest', s.tide.toFixed(1) + ' / ' + s.tideMax.toFixed(1) + ' m'],
      ['Month length', planet.p.moonMass > 0 ? s.month.toFixed(1) + ' days' : 'no moon'],
      ['Axial tilt over ages', s.tiltStable ? 'steady' : 'wanders'],
      ['Largest river', Math.round(s.bigRiver).toLocaleString() + ' m³/s'],
      ['Carbon dioxide', Math.round(planet.p.co2).toLocaleString() + ' ppm'],
      ...(window.Mark && Mark.card(planet) ? [(c => ['Peoples\' mark', `${c.strong ? 'strong: ' : ''}${c.cleared < 0.01 ? (c.cleared * 1000).toFixed(1) + ' million' : c.cleared.toFixed(2) + ' billion'} t carbon from cleared forest${c.ppm ? ` (+${c.ppm} ppm)` : ''}${c.smoke ? `; smoke shading −${c.smoke} W/m²` : ''}${c.dikes ? `; ${c.dikes} town${c.dikes > 1 ? 's' : ''} behind dikes` : ''}`])(Mark.card(planet))] : []), /* build 85 */
      ['Volcanic CO2 output', planet.p.volcanism.toFixed(2) + '× Earth'],
      ['Rock weathering', s.weathering.toFixed(2) + '× Earth'],
      ['Tectonic plates', planet.plates.length + ', ' + planet.plates.filter(p => p.cont).length + ' with land'],
      ['Deep time elapsed', (s.geoYears / 1e6).toFixed(2) + ' million yr'],
      ['Core heat', s.core.toFixed(2) + '× Earth'],
      ['Magnetic field', s.magnetic ? 'strong' : 'weak']
    ];
    if (planet.p.geo > 0) for (const [, key, , map, fmt] of SL) { if (key !== 'co2' && key !== 'tilt' && key !== 'day' && key !== 'o2' && key !== 'core') continue; const sl = $('s-' + key); if (sl && document.activeElement !== sl) { sl.value = map.from(planet.p[key]); $('o-' + key).textContent = fmt(planet.p[key]); } }
    const byName = Object.fromEntries(tiles), used = new Set();
    const GROUPS = [['Climate', ['Mean temperature', 'Land temperature', 'Coldest / hottest', 'Rainfall, global', 'Rainfall, land', 'Ice cover', 'Cloud cover', 'Planetary albedo', 'Greenhouse forcing', 'Habitable land']],
      ['Air and water', ['Oxygen', 'Oxygen pressure', 'Carbon dioxide', 'Ocean cover', 'Tide, typical / highest', 'Largest river']],
      ['Life', ['Plant lineages', 'Fungus lineages', 'Animal lineages', 'Animal population', 'Plant cover', 'Plant growth, land', 'Plankton growth, sea', 'Living plant mass']],
      ['Peoples', ['Lineages with skills', 'Languages', 'Settlements', 'Realms', 'Money', 'Walls and towers', 'Famines, raids, conquests, sacked', 'Wars', 'Rules and law codes', 'Skills forgotten', 'Ideas unwatched', 'Trade routes', 'Arms', 'Fossil carbon', 'Peoples\' mark']],
      ['The planet itself', ['Tectonic plates', 'Volcanic CO2 output', 'Rock weathering', 'Core heat', 'Magnetic field', 'Month length', 'Axial tilt over ages', 'Deep time elapsed']]];
    const cell = n => { used.add(n); return `<div class="stat"><small>${n}</small><strong>${byName[n]}</strong></div>`; };
    let html = GROUPS.map(([g, names]) => `<h3>${g}</h3>` + names.filter(n => n in byName).map(cell).join('') + (names.filter(n => n in byName).length % 2 ? '<div class="stat-pad"></div>' : '')).join('');
    const rest = tiles.filter(t => !used.has(t[0])); if (rest.length) html += '<h3>Other</h3>' + rest.map(t => cell(t[0])).join('');
    $('stats').innerHTML = html;
  }
  let linYear = -1, linSig = '';
  /** Each animal lineage's portrait, drawn from its body plan (art.js), wherever a card has a canvas for one. */
  function drawPortraits(root) { if (!window.Art || !root) return; for (const c of root.querySelectorAll('canvas[data-por]')) { const id = +c.dataset.por, a = planet.animals.find(x => x.id === id) || planet.species.find(x => x.id === id) || planet.fungi.find(x => x.id === id); if (a) Art.portraitOf(c, a); } }
  function lineageList(force) {
    /* the panel follows the archive too: a death record leaving the chain for the tombstone ring within one year still
     * changes what the marked line's fate says, so the year alone is not enough to decide a refresh */
    const A = planet.deadLines, sig = (planet.markLine ? planet.markLine.id : '') + '|' + planet.year + '|' +
      (A ? [A.chain.length, A.tomb.len, A.dropped, A.tombDropped].join(',') : 'none');
    if (!force && sig === linSig) return; linYear = planet.year; linSig = sig; designerParents();
    const sp = planet.species.slice().sort((a, b) => b.share - a.share);
    const partsRow = '<div class="lin-parts">' + LINES.map(ln => { const top = Math.max(0, ...sp.map(x => x.L[ln.id])); return `<span class="${top > 0 ? 'on' : ''}">${ln.name}: ${ln.levels[top].name.toLowerCase()}</span>`; }).join('') +
      [...new Set(sp.filter(x => x.leafType !== 'broad').map(x => x.leafType))].map(t => `<span class="on">${LEAF_TYPES[t].name}</span>`).join('') + '</div>';
    const head = !planet.life ? 'No life. Use Earth-like plants or First cells only.' : !sp.length ? 'Only single cells in the sea so far. Given time (deep time helps), some will come ashore where tides and rain keep the shore wet.' : 'The furthest each line has evolved is highlighted, along with the leaf types alive today.';
    const rows = sp.map(x => `<div class="lin-row"><canvas class="por" width="72" height="72" data-por="${x.id}" aria-hidden="true"></canvas><span><b>${Saves.esc(x.name)}</b> <em>${Saves.esc(x.kind)}</em></span><span class="sh">${(x.share * 100).toFixed(1)}%</span><span class="dt">likes ${Math.round(x.g.tOpt)} °C (±${Math.round(x.g.tW)}), needs ${Math.round(x.rNeed)} mm rain, ${LINES[0].levels[x.L.roots].name.toLowerCase()}, energy ${x.cost} of ${x.cap}${x.parentName ? ', from ' + Saves.esc(x.parentName) : ''}</span></div>`).join('');
    const ev = (planet.events || []).slice(0, 5).map(e => e.text).join(' · ');
    const fg = planet.fungi.slice().sort((a, b) => b.share - a.share);
    const fung = '<h2 style="margin:16px 0 8px">Fungus lineages</h2>' + (fg.length ? fg.map(x => `<div class="lin-row"><canvas class="por" width="72" height="72" data-por="${x.id}" aria-hidden="true"></canvas><span><b>${Saves.esc(x.name)}</b> <em>${Saves.esc(x.kind)}</em></span><span class="sh">${(x.share * 100).toFixed(1)}%</span><span class="dt">likes ${Math.round(x.g.tOpt)} °C (±${Math.round(x.g.tW)}), needs ${Math.round(x.rNeed)} mm rain, ${FLINES[3].levels[x.L.digest].name.toLowerCase()}, energy ${x.cost} of ${x.cap}${x.parentName ? ', from ' + Saves.esc(x.parentName) : ''}</span></div>`).join('') : '<p class="note">No fungi yet. They appear once there are plants on land to rot.</p>');
    const an = planet.animals.slice().sort((a, b) => b.pop - a.pop);
    const anim = '<h2 style="margin:16px 0 8px">Animal lineages</h2>' + (an.length ? an.map(x => `<div class="lin-row"><canvas class="por" width="72" height="72" data-por="${x.id}" aria-hidden="true"></canvas><span><b>${Saves.esc(x.name)}</b> <em>${Saves.esc(x.kind)}</em></span><span class="sh">${x.pop.toLocaleString()}</span><span class="dt">likes ${Math.round(x.g.tOpt)} °C (±${Math.round(x.g.tW)}), ${(x.L.ends ? ALINES[2].levels[x.L.ends] : ALINES[1].levels[x.L.limbs]).name.toLowerCase()}, ${ALINES.find(l => l.id === 'size').levels[x.L.size].name.toLowerCase()}, in ${(x.share * 100).toFixed(1)}% of the ${x.land ? 'land' : 'sea'}, energy ${x.cost} of ${x.cap}${x.parentName ? ', from ' + Saves.esc(x.parentName) : ''}</span></div>`).join('') : '<p class="note">No animals yet. The first appears in the sea once there is plankton to eat and a little oxygen.</p>');
    /* build 108: the line the player marked, followed as it is now (insight.js reads the lists; nothing is simulated) */
    const ml = planet.markLine && window.Insight ? Insight.lineage(planet, planet.markLine.id) : null;
    const many = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
    const markRow = ml ? `<p class="note" style="margin-bottom:10px"><b>Marked line:</b> ${Saves.esc(ml.name)}${ml.alive ? '' : ' (as marked, no longer living)'} — ${many(ml.n, 'living line')}: ${many(ml.animals, 'animal')}, ${many(ml.plants, 'plant')}, ${many(ml.fungi, 'fungus')}; ${Math.round(ml.pop).toLocaleString()} animals, ${(ml.cover * 100).toFixed(1)}% of the plant cover${ml.fungi ? `, ${(ml.fungusCover * 100).toFixed(1)}% of the fungus cover` : ''}${ml.top.length ? '; largest ' + Saves.esc(ml.top[0].name) : ''}. <button data-unmark>Stop following</button></p>` : '';
    /* UI-002: what became of the marked line, read from the death archive. Display only; no record is treated as proof
     * that a line never existed. */
    const ft = planet.markLine && window.Insight && Insight.fate ? Insight.fate(planet, planet.markLine.id) : null;
    const fateRow = ft ? `<p class="note" id="linfate" style="margin-bottom:10px"><b>What became of it:</b> ${Saves.esc(ft.sentence)}</p>`
      : '<p class="note" id="linfate" style="margin-bottom:10px"><b>What became of a line:</b> mark one to follow it here. A line can be living, have its death record held, have that record discarded, be unknown because tombstone evidence was lost, or have no record kept at all — and no record is not proof that it never existed.</p>';
    /* UI-003: the world's losses, from the death archive. Retained records only — a discarded record keeps no name, so it
     * can be counted but never listed — and the count explains no individual line. */
    const LOST_N = 8;
    const ll = window.Insight && Insight.lostLines ? Insight.lostLines(planet, LOST_N) : null;
    const lostRow = r => `<div class="lin-row"><span></span><span><b>${Saves.esc(r.name)}</b> <em>${Saves.esc(r.kind)}</em></span><span class="sh"></span><span class="dt">died in year ${r.died}${r.parentName ? ' — child of ' + Saves.esc(r.parentName) : ''}${r.years !== null ? ' — lived ' + r.years + ' years' : ''}</span></div>`;
    /* FRONTDOOR-001 R7: a lifetime is recorded in calendar years. Its geological span is only known when the record
       kept both endpoints, which these do not, so the panel says so once instead of inventing one from the pace. */
    const deepNote = planet.p && planet.p.geo > 1 ? '<p class="note">Lifetimes above are calendar years. (deep-time span not recorded)</p>' : '';
    const lostBlock = !ll ? '' : '<h2 style="margin:16px 0 8px">Recently lost lines</h2>' + (ll.rows.length
      ? ll.rows.map(lostRow).join('') + deepNote + (ll.held > ll.rows.length ? `<p class="note">Showing the ${ll.rows.length} most recent of ${ll.held} death records the archive still holds.</p>` : '')
        + (ll.lost ? `<p class="note">${ll.lost.toLocaleString()} earlier death record${ll.lost === 1 ? ' is' : 's are'} no longer held: ${ll.lost === 1 ? 'its name was' : 'their names were'} discarded when the archive filled. The count does not say which lines they were.</p>` : '')
      : `<p class="note">${planet.deadLines ? 'No line has died yet. When one does, its record is kept here.' : 'No death has been recorded in this world.'}</p>`);
    $('lin').innerHTML = fateRow + markRow + lostBlock + `<p class="note" style="margin-bottom:10px">${head}</p>` + partsRow + rows + fung + anim + (ev ? `<div class="lin-ev">Recent: ${Saves.esc(ev)}</div>` : '');
    drawPortraits($('lin'));
  }
  $('lin').addEventListener('click', ev => { if (!ev.target.closest('[data-unmark]')) return; delete planet.markLine; lineageList(true); });
  let orgId = 0, orgTab = 'stats', orgYear = -1;
  function orgCard(force) {
    const el = $('orgcard'), hideProbe = view === 'close' || view === 'cells' || view === 'system' || view === 'town' || view === 'battle'; if (!orgId) { el.hidden = true; $('probe').hidden = hideProbe; return; } $('probe').hidden = true; // the card stands where the tile panel was
    if (!force && orgYear === planet.year) return; orgYear = planet.year;
    const x = planet.species.find(q => q.id === orgId) || planet.fungi.find(q => q.id === orgId) || planet.animals.find(q => q.id === orgId);
    if (!el.firstChild) el.innerHTML = '<div id="ochead"></div><div class="row" style="margin-top:8px"><button data-oc="stats">Stats</button><button data-oc="logs">Logs</button><button data-oc="skills">Skills</button><button data-oc="homes">Homes</button><button data-oc="kin">Kin</button></div><div id="ocbody"></div><div class="row" style="margin-top:8px"><button data-oc="mark">Mark line</button><button data-oc="evolve">Evolve</button><button data-oc="close">Close</button></div>'; // buttons are built once and never replaced, so a tap on them cannot be lost
    for (const b of el.querySelectorAll('[data-oc="stats"], [data-oc="logs"], [data-oc="skills"], [data-oc="homes"], [data-oc="kin"]')) b.setAttribute('aria-pressed', b.dataset.oc === orgTab); el.querySelector('[data-oc="homes"]').hidden = !(x && x.arch);
    el.querySelector('[data-oc="evolve"]').disabled = !x; el.querySelector('[data-oc="mark"]').disabled = !x;
    if (!x) { $('ochead').innerHTML = '<h3>Extinct</h3>'; $('ocbody').innerHTML = '<div style="margin:8px 0">This lineage has died out.</div>'; el.hidden = false; return; }
    const pc = v => Math.round(v * 100);
    const stats = x && x.animal ? [['Life', x.life], ['Complexity', x.nParts], ['Diet', x.diet === 'herb' ? 'Plants' : x.diet === 'carn' ? 'Meat' : 'Plants and meat'], ['Mind', x.mind ? `${x.mind.toFixed(2)}× instinct` + (x.mind0 !== undefined && Math.abs(x.mind - x.mind0) >= 0.05 ? ` (was ${x.mind0.toFixed(2)})` : '') + (planet.mindMean ? `, ${x.mind >= planet.mindMean * 1.1 ? 'sharper than' : x.mind <= planet.mindMean * 0.9 ? 'duller than' : 'about equal to'} its rivals` : '') : 'not yet tested'], ['Temperature range', `${Math.round(x.g.tOpt - x.tC)} to ${Math.round(x.g.tOpt + x.tH)} °C`], ['Attack', pc(x.attack)], ['Defence', pc(x.defence)], ['Speed on ground', pc(x.speed.land)], ['Speed in water', pc(x.speed.water)], ['Speed in air', pc(x.speed.air)], ['Sight', pc(x.sight)], ['Grip', pc(x.grasp) + (x.grasp > 0 ? ' (' + x.gripBy + ')' : '')], ['Wits', pc(x.wits)], ['Senses', (() => { const m = PlanetSim.senseMask(x.nh, x.social), o = ['things nearby']; if (m[10]) o.push('kin calls'); if (m[8]) o.push('short memory'); if (m[12]) o.push('map of good ground'); return o.join(', '); })()], ['Skills learned', Object.keys(x.skills).length], ['Energy used', `${x.cost} of ${x.cap}`], ['Population', x.pop.toLocaleString()]]
      : x && x.fungus ? [['Complexity', x.nParts], ['Feeding', FMODES[x.mode].name], ['Temperature range', `${Math.round(x.g.tOpt - x.g.tW)} to ${Math.round(x.g.tOpt + x.g.tW)} °C`], ['Rain needed', Math.round(x.rNeed) + ' mm a year'], ['Energy used', `${x.cost} of ${x.cap}`], ['Reproduction rate', (x.rep * planet.p.repRate).toFixed(2) + '×'], ['Spore reach', x.spread.toFixed(2) + '×'], ['Share of land', (x.share * 100).toFixed(1) + '%']]
      : [['Complexity', x.nParts], ['Temperature range', `${Math.round(x.g.tOpt - x.tC)} to ${Math.round(x.g.tOpt + x.tH)} °C`], ['Rain needed', Math.round(x.rNeed) + ' mm a year'], ['Height', Math.round(x.g.h * 100) + '%'],
      ['Energy used', `${x.cost} of ${x.cap}`], ['Growth at its best', x.prod.toFixed(2) + ' kg carbon/m²'], ['Reproduction rate', (x.spread * planet.p.repRate).toFixed(2) + '×'], ['Nutritional value', Math.round(x.prod * 60 * (x.parts.fruit ? 1.5 : 1))], ['Share of land', (x.share * 100).toFixed(1) + '%']];
    const when = o => { const ago = (planet.geoYears || 0) - (o.geo || 0); return ago >= 1000 ? `${ago >= 1e6 ? (ago / 1e6).toFixed(2) + ' million' : Math.round(ago / 1000).toLocaleString() + ',000'} years ago` : `in year ${o.year !== undefined ? o.year : o.born}`; };
  /* FRONTDOOR-001 CL-012: "within reach" is only for a skill whose forerunners are known. A body that allows a
     skill whose forerunners are missing says "needs X" instead of claiming it is reachable. */
  const techWhy = s => {
    const need = s.why.filter(w => w.startsWith('out of reach without ')), body = s.why.filter(w => !w.startsWith('out of reach without '));
    if (!need.length) return body.length ? 'Blocked: ' + body.join('; ') : '';
    const pre = need.map(w => w.replace('out of reach without ', '')).join(' and ');
    return 'Needs ' + pre + (body.length ? ' · Blocked: ' + body.join('; ') : '');
  };
  const skills = () => { if (!x.animal) return '<div style="margin:8px 0">Only animals learn skills.</div>'; const known = new Set(Object.keys(x.skills || {})), SN = {};
      if (window.Culture) for (const k of Culture.SKILLS) SN[k.id] = k.name;
      /* R5: "within reach" needs its prerequisites actually known, not merely possible in this body. */
      const prereq = s => { const K = window.Culture && Culture.SKILLS.find(c => c.id === s.id); if (!K) return [];
        return K.after.filter(a => !(Array.isArray(a) ? a.some(z => known.has(z)) : known.has(a)))
          .map(a => Array.isArray(a) ? a.map(z => SN[z] || z).join(' or ') : (SN[a] || a)); };
      const reach = s => { try { return Culture.check(x, s.id, known).ok; } catch (e) { return false; } };
      const chk = sk => { try { const r = Culture.check(x, sk.id, known); return { ok: !!r.ok, quality: r.quality || 0, why: (r.why || []).filter(w => !w.startsWith('learn ')), how: r.how || [] }; } catch (e) { return { ok: false, quality: 0, why: [], how: [] }; } }; /* 1a-1: one rule for both panels, never the hypothetical outlook */ const o = Culture.SKILLS.map(sk => { const r = chk(sk); return { id: sk.id, name: sk.name, tier: sk.tier, gives: sk.gives, ok: r.ok, quality: r.quality, how: r.how, why: r.why }; }); const can = o.filter(s => reach(s)).length;
      const got = Object.keys(x.skills).length, L = x.learning, lg = x.skills.language && x.lang, kin = lg ? planet.animals.filter(o => o !== x && o.lang && o.skills.language).map(o => ({ o, s: Language.similarity(x.lang, o.lang), u: (x.under && x.under[o.id]) || 0 })).sort((a, b) => b.s - a.s) : [];
      const langHtml = lg ? `<div style="margin:8px 0"><b>Language: ${Saves.esc(x.lang.name)}</b>${x.lang.family !== x.lang.name ? ' (of the ' + Saves.esc(x.lang.family) + ' family)' : ''}. Fire is “${Saves.esc(x.lang.lex.fire)}”, water “${Saves.esc(x.lang.lex.water)}”, stone “${Saves.esc(x.lang.lex.stone)}”, people “${Saves.esc(x.lang.lex.people)}”. “${Saves.esc(Language.say(x.lang, ['what', 'you', 'see'], '?'))}” means “What did you see?”` + (kin.length ? '<br>' + kin.slice(0, 3).map(k => `${Saves.esc(k.o.name)} speak ${Saves.esc(k.o.lang.name)}: ${Math.round(k.s * 100)}% of words alike${k.o.lang.family === x.lang.family ? ' (related)' : ''}${k.u ? ', understood ' + Math.round(Math.max(k.s, k.u) * 100) + '% from living alongside' : ''}`).join('<br>') : '') + '</div>' : '';
      return `<div style="margin:8px 0">Skills are learned over the years, not grown. Body, brain and company decide which are within reach and how well they work. <b>${got} learned</b>, ${can} of ${o.length} within reach.</div><ol>` +
        o.map(s => { const k = x.skills[s.id], how = s.how.length ? ' (' + [...new Set(s.how)].join(', ') + ')' : '';
          return `<li><b style="color:${reach(s) ? 'inherit' : 'var(--muted)'}">${k ? '✓ ' : ''}${s.name}</b> <em>${s.tier}</em> · ${k ? `Known · works at ${Math.round(k.q * 100)}% · learned ${when(k)}${how}` : L && L.id === s.id ? `learning now, ${Math.round(L.prog * 100)}% of the way${how}` : reach(s) ? `Within reach${how}` + (s.id === 'metal' && !planet.hasOre(x) ? ' · needs metal ore in its lands, or a speaking neighbour to trade for it' : '') : (prereq(s).length ? 'Needs ' + prereq(s).join(' and ') : techWhy(s))}</li>`; }).join('') + '</ol>' + langHtml + (x.customs && x.customs.length ? '<div style="margin:8px 0"><b>Customs of their own</b> (not on any list; they made these up):</div><ol>' + x.customs.map(c => `<li><b>${c.name[0].toUpperCase() + c.name.slice(1)}</b> · ${c.what}</li>`).join('') + '</ol>' : x.skills.language ? '<div style="margin:8px 0">No customs of their own yet. A speaking people invents them as its ideas take hold.</div>' : ''); };
    if (x && x.animal && x.grasp !== undefined) stats.push(['Body and tools', `${pc(x.grasp)}% grip, by ${x.gripBy || 'nothing'}` + (window.Tools && Tools.card(x).length ? '; holds ' + Tools.card(x).map(t => t.name).join(', ') : x.grasp < 0.3 ? ': too poor a grip to hold a tool' : '')]);
    if (x && (x.fungus || !x.animal)) { const LL = x.fungus ? FLINES : LINES; stats.push(['Parts', LL.map(ln => { const lv = ln.levels[x.L[ln.id] || 0]; return `${ln.name}: ${lv.name.toLowerCase()}${lv.gives ? ' (' + lv.gives + ')' : ''}`; }).join('; ')]); }
    if (x && x.animal && planet.settlements.some(s => s.sp === x.id)) { const M = Memory.strongest(planet, x, 3), md = Memory.mood(planet, x), tt = Memory.turnText(planet, x);
      if (M.length) stats.push(['Remembers', M.map(m => `${m.text} <small>(${m.strength})</small>`).join('; ')]);
      if (md.fear > 0.3 || md.grief > 0.3 || md.pride > 0.3) stats.push(['Mood', [md.fear > 0.3 ? 'wary from what it has suffered' : '', x.grievance > 1 ? 'aggrieved: it wants back what it lost' : md.grief > 0.3 ? 'grieving its losses' : '', md.pride > 0.3 ? 'proud of its victories' : '', md.lesson > 0.3 ? 'warned by its own past' : ''].filter(Boolean).join('; ')]);
      if (tt) stats.push(['Turning', tt]);
      if (window.Tellings && !Tellings.OFF.all) { const TT = Tellings.told(planet, x).slice(0, 3); /* build 70: what they say happened, and how the telling has changed */
        if (window.Thought && x.thought) stats.push(['Their thinkers teach', `that ${Thought.name(x)}${x.thought.from ? ` (from the ${x.thought.from})` : ''}, since year ${x.thought.year}`]); /* build 94 */
        if (TT.length) stats.push(['They tell', TT.map(t => `“${t.now}”${t.myth ? ' <small>(a myth now)</small>' : ''}${t.changes.length ? ` <small>(${t.changes.join('; ')})</small>` : ''}`).join('<br>')]);
        if ((x.beliefs || []).length) stats.push(['They believe', x.beliefs.map(b => `${Saves.esc(b.name)}${b.convert ? ` <small>(taken from the ${Saves.esc(b.convert)})</small>` : ''}${b.fading ? ' <small>(fading)</small>' : ''}`).join('; ')]); }
      if (x.learning && !(x.skills || {})[x.learning.id] && window.Culture && planet._problems) { /* build 77: what they are working toward, and the need that drove it */
        const sk = Culture.SKILLS.find(k => k.id === x.learning.id), pr = planet._problems(x), sol = (Culture.solves ? Culture.solves(x.learning.id) : []).filter(k => pr[k] !== undefined).sort((a, b) => pr[b] - pr[a]);
        const NEEDW = { hunger: 'hunger', cold: 'the cold', raids: 'raiders', sickness: 'sickness', distance: 'distance between their towns', quarrels: 'quarrels among themselves' };
        if (sk) stats.push(['Working toward', `${sk.name} (${Math.round(100 * Math.min(1, x.learning.prog))}%)${sol.length && pr[sol[0]] > 0.05 ? ` — to answer ${NEEDW[sol[0]] || sol[0]} (pressing at ${pr[sol[0]].toFixed(2)})` : ''}`]); }
      if (x.voice && x.voice.n) stats.push(['The voice', `You have answered them ${x.voice.n} time${x.voice.n > 1 ? 's' : ''}; ${x.voice.helped || 0} of your answers came true${(x.beliefs || []).some(b => b.id === 'voice') ? ((x.beliefs.find(b => b.id === 'voice').doubted) ? '. They have begun to doubt you.' : '. They believe a voice from the sky watches over them.') : ''}${x.prayer && planet.year - x.prayer.year < 15 ? `<br><b>They pray to you:</b> ${x.prayer.what} (year ${x.prayer.year}). Answer them in the close-up.` : ''}`]); /* build 83 */
      if (x.lang && window.Language) { const L = x.lang, top = ['hundred', 'ten', 'five', 'four', 'three', 'two'].find(c => L.lex[c]), dirs = ['sunrise', 'sunset', 'north', 'south'].filter(c => L.lex[c]); /* build 71 */
        if (top) stats.push(['Counts to', `${top} (“${L.lex[top]}”${L.loans && L.loans[top] ? ', from ' + L.loans[top] : ''})${dirs.length ? '; directions: ' + dirs.map(c => `${c} “${L.lex[c]}”`).join(', ') : ''}`]);
        if (x.script) { const t = Language.say(L, ['we', 'people', 'home']); stats.push(['Writes', `${x.script.kind === 'pictures' ? 'in pictures, a sign for each word' : x.script.kind === 'syllables' ? 'in signs for syllables' : 'in letters, a sign for each sound'}${x.script.from ? ', taken from the ' + x.script.from : ''}: <span style="letter-spacing:2px">${Language.write(x.script, t)}</span> <small>(“${t}”, we, the people, home)</small>`]); } } }
    const body = orgTab === 'kin' ? kinTab(x) : orgTab === 'homes' ? homesTab(x) : orgTab === 'skills' ? skills() : orgTab === 'stats' ? '<table>' + stats.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`).join('') + '</table>' + (x.animal ? `<div>${ALINES.map(ln => ln.levels[x.L[ln.id] || 0].name).join(' · ')} · ${ADIETS[x.diet].name}</div>` : x.fungus ? `<div>${FLINES.map(ln => ln.levels[x.L[ln.id]].name).join(' · ')}. ${FMODES[x.mode].name}: ${FMODES[x.mode].gives}.</div>` : `<div>${LINES.map(ln => ln.levels[x.L[ln.id]].name).join(' · ')}${x.leafType !== 'broad' ? ' · ' + LEAF_TYPES[x.leafType].name : ''}</div>`)
      : '<ol>' + (x.log.length ? x.log.map(l => `<li><em>Year ${l.year}${l.geo > 0 ? ', ' + (l.geo / 1e6).toFixed(1) + ' Myr' : ''}</em> · ${l.text}</li>`).join('') : '<li>Nothing recorded yet.</li>') + '</ol>';
    $('ochead').innerHTML = (true ? `<canvas class="por big" width="128" height="128" data-por="${x.id}" aria-hidden="true"></canvas>` : '') + `<h3><i style="background:rgb(${x.color})"></i>${Saves.esc(x.name)}</h3>${(() => { const lt = x.latin || (window.Names && !x.latin && (x.animal || x.fungus || x.g) ? Names.name(x.animal ? 'animal' : x.fungus ? 'fungus' : 'plant', planet.p.seed | 0, x, null).latin : ''); return lt ? `<div><em>${Saves.esc(lt)}</em></div>` : ''; })()}<div>${Saves.esc(x.kind)}${x.parentName ? ', from ' + Saves.esc(x.parentName) : ''}</div>`; $('ocbody').innerHTML = body; drawPortraits($('ochead'));
    el.hidden = false;
  }
  // chips: pointerdown, because the tile bar refreshes while the planet runs and a refresh between press and release would swallow a click
  let orgOpened = 0;
  $('probe').addEventListener('pointerdown', ev => { const pb = ev.target.closest('[data-person]'); if (pb) { const id = +pb.dataset.person; talk = talk && talk.id === id ? null : { id, log: [] }; held = false; showProbe(); return; }
    const qa = ev.target.closest('[data-pask]'); if (qa && talk) { const [p] = personById(talk.id); if (p) { const q = Persons.ASK.find(x => x.id === qa.dataset.pask); talk.log.push({ q: q.q, a: Persons.answer(planet, p, q.id) }); } held = false; showProbe(); return; }
    const an = ev.target.closest('[data-panswer]'); if (an && talk) { const [p] = personById(talk.id); if (p) { Persons.heard(planet, p); talk.log.push({ q: 'You answered them.', a: `<i>${p.nm} listens. Their fear eases a little, and others see they were heard.</i>` }); } held = false; showProbe(); return; }
    const fl = ev.target.closest('[data-findlife]'); if (fl && window.Lives) { const L = Lives.byId(planet, +fl.dataset.findlife), st = L && planet.settlements.find(s => s.id === L.home); if (st) { probeAt = { i: st.k % planet.W, j: (st.k / planet.W) | 0 }; held = false; setView('close'); if (patch) { const a = patch.agents.find(x => x.life === L.id); if (a) patch.selected = a; } } return; } /* build 84 */
    const lc = ev.target.closest('[data-lifechild]'); if (lc && window.Lives) { Lives.followChild(planet, Lives.byId(planet, +lc.dataset.lifechild)); held = false; showProbe(); return; }
    const tb = ev.target.closest('[data-town]'); if (tb) { townId = +tb.dataset.town; townSel = null; setView('town'); return; } const rb = ev.target.closest('[data-realm]'); if (rb) { openChronicle(+rb.dataset.realm); return; } const gb = ev.target.closest('[data-gift]'); if (gb) { giftTo(+gb.dataset.st, gb.dataset.gift); return; } const wb = ev.target.closest('[data-watch]'); if (wb) { held = false; watchFight(+wb.dataset.watch); return; } const b = ev.target.closest('[data-org]'); if (b) { orgId = +b.dataset.org; orgTab = 'stats'; orgOpened = performance.now(); orgCard(true); } });
  $('orgcard').addEventListener('click', ev => { const b = ev.target.closest('[data-oc]'); if (!b) return; if (performance.now() - orgOpened < 450) return; /* the release of the tap that opened the card lands on it: ignore that one */ const a = b.dataset.oc; // click, not pointerdown: closing the card moves the page, and acting on press would send the release to whatever slid under the finger
    if (a === 'close') orgId = 0; else if (a === 'stats' || a === 'logs' || a === 'skills' || a === 'homes' || a === 'kin') orgTab = a; else if (a.startsWith('inspire:')) { const [, l, id] = a.split(':'); inspireHomes(l, id); }
    else if (a === 'evolve') { const fx = planet.fungi.some(q => q.id === orgId), ax = planet.animals.some(q => q.id === orgId); $('dking').value = ax ? 'animal' : fx ? 'fungus' : 'plant'; $('dking').dispatchEvent(new Event('change')); $('dparent').value = String(orgId); $('dparent').dispatchEvent(new Event('change')); openTab('life'); $('designer').scrollIntoView({ block: 'start' }); }
    else if (a === 'mark') { const q = planet.animals.find(v => v.id === orgId) || planet.species.find(v => v.id === orgId) || planet.fungi.find(v => v.id === orgId); planet.markLine = { id: orgId, name: q ? q.name : '', year: planet.year, geo: planet.geoYears || 0 }; lineageList(true); }
    orgCard(true); });
  /* ---- Technology, the why feed and the history scrubber (insight.js) ---- */
  var techSkill = null, techPeople = 0;
  function techPanel() { if (!window.Insight || $('techbox').open === false) return; const ps = planet.animals.filter(isPeople).sort((a, b) => Object.keys(b.skills || {}).length - Object.keys(a.skills || {}).length), sel = $('techsel');
    const sig = ps.map(a => a.id).join(','); if (sel.dataset.sig !== sig) { sel.dataset.sig = sig; sel.innerHTML = ps.map(a => `<option value="${a.id}">${Saves.esc(a.name)}</option>`).join(''); if (!ps.some(a => a.id === techPeople)) techPeople = ps[0] ? ps[0].id : 0; }
    sel.value = String(techPeople); const sp = ps.find(a => a.id === techPeople); if (!sp) { $('techtree').innerHTML = '<p class="note">No people has tools or speech yet.</p>'; return; }
    const T = Insight.tech(planet, sp), lab = { known: 'known', learning: 'learning', reach: 'within reach', blocked: 'blocked' };
    /* 1a-10: name the prerequisites that are actually missing, from the same known set. */
    const knownSet = new Set(Object.keys(sp.skills || {})), SN = {};
    if (window.Culture) for (const c of Culture.SKILLS) SN[c.id] = c.name;
    const missOf = id => { const K = window.Culture && Culture.SKILLS.find(c => c.id === id); if (!K) return [];
      return K.after.filter(a => !(Array.isArray(a) ? a.some(z => knownSet.has(z)) : knownSet.has(a)))
        .map(a => Array.isArray(a) ? a.map(z => SN[z] || z).join(' or ') : (SN[a] || a)); };
    $('techtree').innerHTML = `<p class="note"><b>${T.known} of ${T.total}</b> skills known by the ${Saves.esc(sp.name)}.</p>` + T.tiers.map(t => `<div class="techtier">${t.tier}</div>` + t.rows.map(r => { const miss = r.state === 'blocked' ? missOf(r.id) : []; return `<div class="techrow ${r.state}${techSkill === r.id ? ' sel' : ''}" data-skill="${r.id}" role="button" tabindex="0"><b>${r.state === 'known' ? '✓ ' : ''}${r.name}</b> · ${lab[r.state]}${r.state === 'known' ? `, works at ${Math.round(r.quality * 100)}%${r.geo > 0 ? ', learned ' + (r.geo / 1e6).toFixed(1) + ' Myr ago' : r.year !== undefined ? ', learned in year ' + r.year : ''}` : r.state === 'learning' ? `, ${Math.round(r.progress * 100)}% of the way` : ''}<small>${r.gives}${r.after.length && r.state !== 'known' && !miss.length ? ' · rests on ' + r.after.join(', ') : ''}</small>${r.state === 'blocked' ? (() => { const rest = r.why.filter(w => !w.startsWith('learn ')); return (miss.length ? `<small>Needs ${miss.join(' and ')} first</small>` : '') + (rest.length ? `<small>Blocked: ${rest.join('; ')}</small>` : ''); })() : ''}${techSkill === r.id ? (() => { const sp2 = Insight.spread(planet, r.id), n = sp2.filter(q => q.knows).length; return `<small>${n} of ${sp2.length} towns' peoples know this${r.others.length ? '; also known by ' + r.others.join(', ') : ''}. They are ringed on the map.</small>`; })() : ''}</div>`; }).join('')).join('');
  }
  $('techsel').addEventListener('change', () => { techPeople = +$('techsel').value; techPanel(); });
  $('techtree').addEventListener('click', ev => { const r = ev.target.closest('[data-skill]'); if (!r) return; techSkill = techSkill === r.dataset.skill ? null : r.dataset.skill; techPanel(); draw(); });
  $('techbox').addEventListener('toggle', () => techPanel());
  const WHYCOL = { town: '#8a7a5a', realm: '#6b4fa0', wonder: '#c58b2a', war: '#c0392b', life: '#2a7f3a' };
  function whyPanel() { if (!window.Insight) return; const W = Insight.why(planet, 40);
    $('whyfeed').innerHTML = W.length ? W.map(i => `<div class="whyrow"${i.k !== undefined ? ` data-fly="${i.k}"` : ''}><i style="background:${WHYCOL[i.kind] || '#999'}"></i><em>${i.geo > 0 ? (i.geo / 1e6).toFixed(1) + ' Myr' : 'year ' + i.year}</em> · ${i.town && i.kind !== 'life' ? '<b>' + Saves.esc(i.town) + '</b>: ' : ''}${Saves.esc(tidyText(i.text))}</div>`).join('') : '<p class="note">Nothing yet.</p>'; }
  $('whyfeed').addEventListener('click', ev => { const r = ev.target.closest('[data-fly]'); if (!r) return; setView('surface'); flyToTile(+r.dataset.fly, 8); });
  function histPanel() { if (!window.Insight || $('histbox').open === false) return; const S = Insight.series(planet), sl = $('histsl'); sl.max = String(Math.max(0, S.length - 1)); const atEnd = +sl.value >= +sl.dataset.n - 1 || sl.dataset.n === undefined; sl.dataset.n = String(S.length); if (atEnd) sl.value = String(Math.max(0, S.length - 1));
    const c = $('histcv'), g = c.getContext('2d'), w = c.width, h = c.height; g.clearRect(0, 0, w, h);
    if (S.length < 2) { g.fillStyle = '#888'; g.font = '13px sans-serif'; g.fillText('The record fills in as the years pass.', 12, h / 2); $('histcap').textContent = ''; return; }
    const lines = [['pop', '#2b6cb0', 'People'], ['towns', '#2a7f3a', 'Towns'], ['skills', '#d9822b', 'Skills known (average)'], ['wonders', '#c0392b', 'Wonders']];
    lines.forEach(([k, col]) => { const mx = Math.max(1, ...S.map(s => s[k])); g.strokeStyle = col; g.lineWidth = 2; g.beginPath(); S.forEach((s, i) => { const x = 8 + i / (S.length - 1) * (w - 16), y = h - 14 - (s[k] / mx) * (h - 30); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke(); });
    const i = Math.min(S.length - 1, Math.max(0, +sl.value)), cx = 8 + i / (S.length - 1) * (w - 16); g.strokeStyle = 'rgba(0,0,0,.55)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(cx, 6); g.lineTo(cx, h - 8); g.stroke();
    const s = S[i], ar = Insight.around(planet, s.y, s.geo, 20);
    $('histcap').innerHTML = `<b>${s.geo > 0 ? (s.geo / 1e6).toFixed(1) + ' Myr' : 'Year ' + s.y}</b>: ${s.pop.toLocaleString()} people in ${s.towns} town${s.towns === 1 ? '' : 's'}, ${s.realms} realm${s.realms === 1 ? '' : 's'}, ${s.peoples} people${s.peoples === 1 ? '' : 's'} with tools or speech, ${s.skills} skills known on average, ${s.wonders} wonder${s.wonders === 1 ? '' : 's'} standing, ${s.wars} war${s.wars === 1 ? '' : 's'}.` + (ar.length ? '<br><small>Around then: ' + ar.slice(0, 4).map(a => Saves.esc(a.text)).join('; ') + '</small>' : '') + `<br><small><span style="color:#2b6cb0">━</span> people <span style="color:#2a7f3a">━</span> towns <span style="color:#d9822b">━</span> skills <span style="color:#c0392b">━</span> wonders (each line scaled to its own peak)</small>`; }
  $('histsl').addEventListener('input', () => histPanel()); $('histbox').addEventListener('toggle', () => histPanel());
  // ---- the Peoples tab: every sentient people at a glance, and what they have found lately ----
  let plYear = -1, plSort = 0;
  const isPeople = a => a.animal !== false && ((a.skills && (a.skills.language || a.skills.tools)) || planet.settlements.some(s => s.sp === a.id));
  function peoples(force) {
    const box = $('peoplelist'); if (!box || $('tab-peoples').hidden) return; if (!force && plYear === planet.year) return; plYear = planet.year;
    const S = planet.settlements, rows = planet.animals.filter(isPeople).map(a => { const t = S.filter(s => s.sp === a.id), pop = t.reduce((n, s) => n + (s.size || 0), 0), rl = [...new Set(t.map(s => s.realm).filter(Boolean))].map(id => (planet.realms || []).find(r => r.id === id)).filter(Boolean);
      const sk = a.skills ? Object.entries(a.skills).sort((x, y) => ((y[1].geo || 0) - (x[1].geo || 0)) || ((y[1].year || 0) - (x[1].year || 0))) : [], nm = sk[0] && Culture.SKILLS.find(q => q.id === sk[0][0]);
      return { a, t, pop: pop || a.pop || 0, rl, newest: nm ? nm.name : '', n: sk.length }; }).sort((x, y) => y.pop - x.pop);
    box.innerHTML = rows.length ? rows.map(r => `<div class="plrow" data-pl="${r.a.id}" role="button" tabindex="0"><canvas width="96" height="96" data-por="${r.a.id}" aria-hidden="true"></canvas><span><b>${Saves.esc(r.a.name)}</b><small>${r.t.length ? r.t.length + (r.t.length === 1 ? ' town' : ' towns') : 'no towns yet'}${r.rl.length ? ' · ' + r.rl.map(q => Saves.esc(q.name)).join(', ') : ''}</small><small>${r.n} skills known${r.newest ? ', newest: ' + Saves.esc(r.newest.toLowerCase()) : ''}</small></span><span class="pop">${Math.round(r.pop).toLocaleString()}<small>people</small></span></div>`).join('') : '<p class="note">No people yet. Animals with a large brain and hands, a trunk or a grasping tail may learn to use tools; deep time helps.</p>';
    drawPortraits(box); techPanel(); whyPanel(); histPanel();
    const items = []; for (const a of planet.animals) if (isPeople(a)) for (const l of a.log || []) items.push({ a, l });
    items.sort((x, y) => ((y.l.geo || 0) - (x.l.geo || 0)) || ((y.l.year || y.l.born || 0) - (x.l.year || x.l.born || 0)));
    $('feed').innerHTML = items.length ? items.slice(0, 40).map(i => { const tx = tidyText(i.l.text), low = tx ? tx[0].toUpperCase() + tx.slice(1) : tx; /* the clock name reads as the subject: capitalise the town or the sentence */ return `<div class="feeditem"><em>${i.l.geo > 0 ? (i.l.geo / 1e6).toFixed(1) + ' Myr' : 'year ' + (i.l.year !== undefined ? i.l.year : '?')}</em> · ${/^[A-Z][\w'’-]+ grew into a\b/.test(low) ? '' : '<b>' + Saves.esc(i.a.name) + '</b> '}${Saves.esc(low)}</div>`; }).join('') : '<p class="note">Nothing yet.</p>';
  }
  $('peoplelist').addEventListener('click', ev => { const r = ev.target.closest('[data-pl]'); if (!r) return; orgId = +r.dataset.pl; orgOpened = performance.now(); orgTab = 'stats'; orgCard(true); $('orgcard').scrollIntoView({ block: 'start' }); });
  window.__peoples = peoples;
  /* build 87: the Chronicle, written when opened; downloaded or copied as Markdown (to keep, or to put in a doc) */
  const chronNow = () => (window.Chronicle ? Chronicle.build(planet) : null);
  $('chronbox').addEventListener('toggle', () => { if ($('chronbox').open && window.Chronicle) $('chronbody').innerHTML = Chronicle.toHtml(chronNow()); });
  $('chrondl').addEventListener('click', () => { const C = chronNow(); if (!C) return; const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([Chronicle.toMarkdown(C)], { type: 'text/markdown' })); a.download = `chronicle-year-${planet.year}.md`; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); });
  $('chroncopy').addEventListener('click', () => { const C = chronNow(); if (!C) return; const t = Chronicle.toMarkdown(C); window.__chronText = t; try { navigator.clipboard.writeText(t).then(() => { $('chroncopy').textContent = 'Copied'; setTimeout(() => ($('chroncopy').textContent = 'Copy'), 1500); }, () => {}); } catch (e) {} });
  const REALM_COLS = [[230, 85, 58], [58, 134, 230], [47, 179, 107], [217, 162, 27], [142, 90, 214], [224, 86, 155], [31, 181, 181], [127, 140, 42], [194, 107, 46], [92, 107, 192], [200, 60, 90], [70, 160, 70]];
  function realmColor(id) { return REALM_COLS[(id * 7) % REALM_COLS.length].slice(); } /* a fixed set of colours that stay apart from each other */
  /** A settlement's society in a few lines: its realm and form of rule, food in store, money, what it has built and the latest event. */
  /** Crafts this people once held and lost for want of hands; those found again say so. */
  /** What its fighters carry and what its lands give from the rock. */
  function armsLine(d) { const k = d.kit; let t = '';
    if (k) t += `Arms: ${k.kind === 'wood' || k.kind === 'stone' ? k.name : `${k.name} for ${k.share >= 0.95 ? 'all' : 'about ' + Math.max(1, Math.round(k.share * 100)) + '%'} of its fighters`}<br>`;
    if (d.mines && d.mines.length) t += `In its lands: ${d.mines.map(m => `${m.kind}${m.left < 0.15 ? ' (worked out)' : m.left < 0.6 ? ' (much worked)' : ''}`).join(', ')}${d.cut > 0.25 ? '. Its woods are thinned by charcoal-burning' : ''}<br>`;
    return t; }
  function armsTally() { const c = {}; for (const st of planet.settlements) if (st.kit) c[st.kit.kind] = (c[st.kit.kind] || 0) + 1; const order = ['steel', 'iron', 'bronze', 'copper', 'tooth', 'stone', 'wood']; const t = order.filter(k => c[k]).map(k => `${k} ${c[k]}`).join(', '); return t || 'none yet'; }
  /** Its houses: how many, lived in or not, and what they are built of. */
  function homesLine(st) { const sp = planet.animals.find(a => a.id === st.sp), H = st.homeSum; if (!sp || !sp.arch || !H) return ''; const s = Buildings.styleOf(sp, sp.arch.v), o = (l, id) => Buildings.optOf(l, id).name;
    const hhN = window.Wealth && st.hh ? Wealth.householdsOf(st) : 0, sh = hhN ? Wealth.sharesOf(st) : { poor: 0, rich: 0 }, per = hhN && H.lived ? Math.max(1, Math.round(hhN / H.lived)) : 0, nPoor = Math.round(sh.poor * hhN), nRich = Math.round(sh.rich * hhN);
    return `Homes: ${H.all.toLocaleString()} house${H.all === 1 ? '' : 's'}${per > 1 ? ` (each drawn house stands for about ${per} households)` : ''}${H.empty ? `, ${H.empty} standing empty` : ''}${H.ruin ? `, ${H.ruin} in ruins` : ''}; new ones of ${o('wall', s.wall)} roofed with ${o('roof', s.roof)}${nPoor && sp.arch.poor && Object.keys(sp.arch.poor).length ? `; about ${nPoor.toLocaleString()} poor households make do with ${Object.entries(sp.arch.poor).slice(0, 2).map(([l, id]) => o(l, id)).join(' and ')}` : ''}${nRich && sp.arch.rich && Object.keys(sp.arch.rich).length ? `; ${nRich.toLocaleString()} rich ones already have ${Object.entries(sp.arch.rich).slice(0, 2).map(([l, id]) => o(l, id)).join(' and ')}` : ''}${st.onRuins ? `. Built on the ruins of ${st.onRuins}` : ''}<br>`; }
  function mindLine(d) { const f = d.fear || 0, W = d.wants, last = (d.marks || []).slice(-1)[0];
    return `<b>Inside:</b> ${f > 0.6 ? 'deeply frightened: what happened to it has left a mark' : f > 0.3 ? 'wary' : f > 0.08 ? 'a little jumpy' : 'calm'}${W ? `; wants to ${Memory.GOAL[W.goal]}` : ''}${last ? `; remembers: ${last.text.toLowerCase()}` : ''}<br>`; }
  function lostLine(st) { const sp = planet.animals.find(a => a.id === st.sp); if (!sp || !sp.lost) return ''; const C = window.Culture, nm = id => ((C && C.SKILLS.find(s => s.id === id)) || { name: id }).name;
    const ids = Object.keys(sp.lost); if (!ids.length) return ''; return `Forgotten once, when too few were left to keep it: ${ids.map(id => nm(id) + (sp.skills[id] ? ' (found again)' : '')).join(', ')}${sp.codeLost && !sp.code ? '. Its ' + sp.codeLost + ' lives on only in memory' : ''}<br>`; }
  /** A town's public works, line by line, with what comes next and what it needs (works.js), and the realm's treasury. */
  function worksHtml(st) { if (!window.Works) return ''; return worksHtml0(st) + dipHtml(st); }
  function worksHtml0(st) { const sp = planet.animals.find(a => a.id === st.sp), R = st.realm && (planet.realms || []).find(r => r.id === st.realm); if (!sp) return '';
    const E = { state: !!(R && R.state), stone: (st.stock && st.stock.stone || 0) > 1 || planet.hasStone(sp) }, rows = Works.card(planet, st, sp, R, E);
    const fmt = n => n >= 1000 ? Math.round(n).toLocaleString() : n.toFixed(n < 10 ? 1 : 0);
    return rows.map(r => `<b>${r.name}:</b> ${r.cur}${r.next ? ` <small>(next: ${r.next}${r.needs ? ', needs ' + r.needs : `, about ${fmt(r.cost)} household-years of work`})</small>` : ''}`).join('<br>') +
      (R ? `<br><small>The ${Saves.esc(R.name)}'s treasury holds about ${fmt(R.purse || 0)} household-years of tribute${R.spent ? `; it has paid for ${Object.entries(R.spent).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k]) => ({ walls: 'walls', stores: 'stores', worship: 'temples', roads: 'roads', court: 'the court', army: 'soldiers', relief: 'famine relief', health: 'houses for the sick' })[k] || k).join(', ')}` : ''}${(R.army || 0) > 0.2 ? '; its soldiers are under arms' : ''}. Work is paid as wages to the town's households.</small>` : '<br><small>No realm: the town builds for itself.</small>') + '<br>'; }
  /** Build 69: the realm's dealings with its neighbours (diplomacy.js): allies, truces, tribute, and the grievances it holds. */
  function dipHtml(st) { const R = st.realm && (planet.realms || []).find(r => r.id === st.realm); if (!R || !window.Diplomacy || Diplomacy.OFF.all) return '';
    const c = Diplomacy.card(planet, R), out = [];
    if (c.allies.length) out.push(`<b>Allies:</b> ${c.allies.join(', ')}`);
    for (const L of c.leagues || []) out.push(`<b>League</b> with ${L.with.join(', ')} against the ${L.against}`);
    if ((c.married || []).length) out.push(`<b>Kin by marriage:</b> ${c.married.join(', ')}`);
    for (const t of c.truces) out.push(`<b>Truce</b> with the ${t.with} until year ${t.until}`);
    for (const t of c.pays) out.push(`<b>Pays tribute</b> to the ${t.to} until year ${t.until}`);
    for (const t of c.gets) out.push(`<b>Takes tribute</b> from the ${t.from} until year ${t.until}`);
    for (const g of c.grievances.slice(0, 3)) out.push(`<b>Grievance</b> against the ${g.against}: ${g.top} <small>(weight ${g.w})</small>`);
    return out.length ? `<br><small>${out.join('<br>')}</small>` : '';
  }
  /** People of note (persons.js): who leads and who matters here, each with a line read from their brain, memories and goal, and a talk panel. */
  let talk = null; /* { id, log: [] } */
  function personById(id) { for (const sp of planet.animals) for (const p of sp.persons || []) if (p.id === id) return [p, sp]; return [null, null]; }
  const ROLE_ORDER = ['ruler', 'elder', 'heir', 'war', 'rival', 'voice', 'healer', 'maker', 'keeper'];
  /** A town's boats (boats.js): the design its people build now, what it can do, how it came to be, and the crossings made. */
  /** Build 78: the town's market: what goods cost here, what is plentiful, what came in along the roads this year, and how many roads. */
  const lastPrice = new Map(); window.__marketHtml = st => marketHtml(st); /* this session's earlier look at each town's prices, for the arrows (never saved) */
  function marketHtml(st) { const G = window.Society && Society.GOODS; if (!G || !st.price) return '';
    const before = lastPrice.get(st.id) || {}, rows = Object.entries(st.price).filter(([g]) => G[g]).sort((a, b) => b[1] - a[1]);
    const arrow = (g, v) => (before[g] === undefined ? '' : v > before[g] * 1.05 ? ' ↑' : v < before[g] * 0.95 ? ' ↓' : '');
    const line = rows.map(([g, v]) => `${G[g].name} ${v >= 10 ? Math.round(v) : v.toFixed(v < 1 ? 2 : 1)}${arrow(g, v)}`).join(', ');
    const plenty = Object.entries(st.stock || {}).filter(([g, v]) => G[g] && v > 0.5).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([g]) => G[g].name);
    const came = Object.entries(st.inflow || {}).filter(([g, v]) => G[g] && v > 0.02).map(([g, v]) => `${G[g].name} (${v.toFixed(2)})`);
    lastPrice.set(st.id, Object.assign({}, st.price));
    const FL = Society.flows ? Society.flows(planet).list.filter(f => f.a === st.k || f.b === st.k) : [], gn = g => (g === 'food' ? 'food' : G[g] ? G[g].name : g); /* build 88: who it traded with by road this year, and what went each way */
    const roads = FL.sort((x, y) => y.vol - x.vol).slice(0, 4).map(f => { const fwd = f.a === st.k, other = fwd ? f.bn : f.an, out = [], inn = [];
      for (const [k, v] of Object.entries(f.goods)) if (v > 0.02) ((k[0] === '>') === fwd ? out : inn).push(gn(k.slice(1)));
      return `with ${other}: ${out.length ? 'sent ' + out.join(', ') : ''}${out.length && inn.length ? '; ' : ''}${inn.length ? 'got ' + inn.join(', ') : ''}`; });
    return `Prices here (against a usual 1): ${line || 'none yet'}<br>${plenty.length ? 'Plentiful: ' + plenty.join(', ') + '<br>' : ''}${came.length ? 'Came in by road this year: ' + came.join(', ') + '<br>' : ''}${roads.length ? 'By road this year ' + roads.join('<br>') + '<br>' : ''}Roads: ${st.routeN || 0}${(st.tradedNow || 0) > 0 ? `, ${st.tradedNow} loads traded this year` : ''}`; }
  function wonderHtml(st) { if (!window.Wonders) return ''; const c = Wonders.card(planet, st); if (!c.length) return 'No great work here' + (st.wb ? '' : '. A ruler with a standing, a state and a full treasury may one day begin one.');
    return c.map(w => `<b>${w.title[0].toUpperCase() + w.title.slice(1)}</b>: ${w.state === 'standing' ? `finished in year ${w.end} (${Math.round(w.cond * 100)}% sound)` + (w.gives ? `, it gives ${w.gives}` : '') : w.state === 'building' ? `being raised: ${Math.round(w.progress * 100)}% done, begun in year ${w.start}, judged ${w.planned} years of work` : 'in ruins'}<br><small>${w.history.map(h => `year ${h.year}: ${h.text}`).join('; ')}</small>`).join('<br>'); }
  function toolsHtml(st) { if (!window.Tools) return ''; const sp = planet.animals.find(a => a.id === st.sp), c = sp && Tools.card(sp); if (!c || !c.length) return 'No tools yet' + (sp && sp.grasp < 0.3 ? ': nothing to hold one with' : '');
    return c.map(t => `<b>For ${t.use}:</b> ${Saves.esc(t.name)}, ${t.len} m (worth ${t.worth})<br><small>${t.gen} changes kept. ${t.history.slice(0, 3).map(h => `year ${h.year}: ${Saves.esc(h.why)}`).join('; ')}</small>`).join('<br>') + (Tools.workPower(sp) > 1.05 ? `<br><small>Their tools make a season's work about ${Tools.workPower(sp).toFixed(1)} times what bare hands do</small>` : ''); }
  function boatsHtml(st) { if (!window.Boats) return ''; const sp = planet.animals.find(a => a.id === st.sp), c = Boats.card(sp); if (!c) return sp && sp.land === false ? 'A sea people: the water is their road' : 'No boats yet';
    const V = (planet.voyages || []).filter(v => v.sp === sp.name).slice(0, 3), here = Boats.coast(planet, st.k);
    return `<b>${Boats.many(c.name)}</b>, ${c.len} m${c.sail > 0.2 ? ', under sail' : ''}${c.oars > 0.5 ? ', rowed' : ''}${c.outrig ? ', with an outrigger' : ''}${c.twin ? ', twin-hulled' : ''}${c.power ? ', driven by engines' : ''}; ${c.motif} on the prow<br>` +
      `Crosses up to ${c.range.toFixed(1)} tiles (about ${Math.round(c.range * 278).toLocaleString()} km) of open water; ${Math.round(c.sea * 100)}% seaworthy; carries ${c.carry}; their seafarers know ${Math.round(c.nav * 100)}% of what can be known of the sea${here ? '' : '<br><small>This town is inland: its people\'s boats sail from their coasts</small>'}<br>` +
      (c.won + c.lostFights > 0 || c.want > 0.05 ? `Sea battles: won ${c.won}, lost ${c.lostFights}; their ships fight at strength ${c.edge.toFixed(2)} (a first dugout is about 0.3, a galley about 1.2)${c.want > 0.05 ? '; they want better fighting ships' : ''}<br>` : '') +
      `<small>${c.gen} changes tried and kept${c.colonies ? '; ' + c.colonies + (c.colonies === 1 ? ' colony' : ' colonies') + ' founded over water' : ''}${c.lost ? '; ' + c.lost + (c.lost === 1 ? ' crew' : ' crews') + ' of settlers lost at sea' : ''}. How their boats changed: ${c.history.slice(0, 4).map(h => `year ${h.year}: ${Saves.esc(h.why)}`).join('; ')}</small>` +
      (st.colonyOfName ? `<br>Founded by settlers from ${st.colonyOfName}, across the water` : '') + (V.length ? `<br><small>Voyages: ${V.map(v => `${v.year}, ${v.from} to ${v.to} (${v.gap} ${v.gap === 1 ? 'tile' : 'tiles'} of water)`).join('; ')}</small>` : ''); }
  /** The hosts that concern a town: its realm's in the field, and any marching on it or besieging it (campaign.js). */
  function hostsAbout(st) { if (!window.Campaign) return []; return Campaign.view(planet).filter(h => (st.realm && h.realm === st.realm) || planet.settlements.find(s => s.id === (planet.hosts.find(x => x.id === h.id) || {}).target) === st); }
  function hostsHtml(st) { const H = hostsAbout(st), C = (planet.campaigns || []).filter(c => st.realm && c.realm === st.realm).slice(0, 4), tw = Society.wallLevel(st);
    if (!H.length && !C.length && !st.lastSiege) return '';
    const rows = H.map(h => `<b>${h.text}</b>${h.log.length ? '<br><small>' + h.log.slice(0, 3).map(l => `year ${l.year}: ${l.text}`).join('; ') + '</small>' : ''}`);
    return (rows.length ? rows.join('<br>') + '<br>' : '') + (st.lastSiege ? `Last besieged in year ${st.lastSiege}${tw ? '; its walls stand at level ' + tw : '; it has no walls'}<br>` : '') +
      (C.length ? `<small>Past campaigns of the ${C[0].rname}: ${C.map(c => `${c.year}–${c.end}, against ${c.target}: ${c.took.length ? 'took ' + c.took.join(' and ') : c.why}; ${c.back.toLocaleString()} of ${c.start.toLocaleString()} came home${c.fell ? '; ' + c.fell + ' fell' : ''}`).join('; ')}</small>` : ''); }
  /** A town's sicknesses (disease.js): each one now or remembered, how it travels and where it came from, what the people do about it, and the world's great sicknesses. */
  function sickHtml(st) { if (!window.Disease) return ''; const sp = planet.animals.find(a => a.id === st.sp), c = Disease.card(planet, st, sp), L = (planet.plagues || []).slice(0, 4);
    if (!c.list.length && !c.answers.length && !L.length) return '';
    const rows = c.list.map(x => `<b>The ${Saves.esc(x.name)}</b> <small>(${Saves.esc(x.gloss)})</small>: ${x.state}${x.sick ? `, about ${x.sick.toLocaleString()} sick now` : ''}; spreads ${x.route}${x.from ? ', ' + x.from : ''}; kills about ${x.deadly}% of those who fall sick${x.dead ? `; has killed about ${x.dead.toLocaleString()} here` : ''}${x.immune ? `; ${x.immune}% are immune` : ''}`);
    const when = o => { const ago = (planet.geoYears || 0) - (o.geo || 0); return ago >= 1000 ? `${Math.round(ago / 1000).toLocaleString()},000 years ago` : `year ${o.year}${o.end > o.year ? '–' + o.end : ''}`; };
    return (rows.length ? rows.join('<br>') + '<br>' : 'No sickness here now, and none remembered in the bodies of the living<br>') +
      (c.answers.length ? `What they do about it: ${c.answers.join(', ')}${c.shut ? '. The gates were closed this year' : ''}<br>` : sp && sp.dzSeen ? 'They have no answer to it yet<br>' : '') +
      (L.length ? `<small>Great sicknesses of this world: ${L.map(x => `the ${Saves.esc(x.name)} (${Saves.esc(x.gloss)}), ${when(x)}, began at ${Saves.esc(x.at)}${x.from ? ', caught from the ' + Saves.esc(x.from) : ''}: about ${Math.round(x.dead).toLocaleString()} dead among the ${x.peoples.join(', ')}`).join('; ')}</small><br>` : ''); }
  function personsHtml(st) { if (!window.Persons) return ''; const sp = planet.animals.find(a => a.id === st.sp); if (!sp) return '';
    const L = Persons.of(planet, st).sort((a, b) => ROLE_ORDER.indexOf(a.role) - ROLE_ORDER.indexOf(b.role)).slice(0, 6);
    const rem = (sp.remembered || []).slice(0, 3);
    if (!L.length && !rem.length) return '';
    const pct = v => Math.round(Math.max(0, Math.min(1, v)) * 100), bar = (lbl, v) => `<span style="white-space:nowrap">${lbl} <i style="display:inline-block;width:${Math.max(2, pct(v) * 0.6)}px;height:7px;background:var(--accent,#b8651b);border-radius:2px"></i> ${pct(v)}%</span>`;
    let h = L.map(p => `${Persons.line(planet, p)} <button class="org" data-person="${p.id}">${talk && talk.id === p.id ? 'Close' : 'Talk'}</button>`).join('<br>');
    const T = talk && L.find(p => p.id === talk.id);
    if (T) { const d = Persons.dossier(planet, T, sp);
      h += `<div class="talk" data-talkp="${T.id}" style="margin:6px 0;padding:6px 8px;border-left:3px solid var(--accent,#b8651b)"><b>${Saves.esc(d.name)}</b>, ${Saves.esc(d.title)}${d.realm ? ' of the ' + Saves.esc(d.realm) : ''}, at ${Saves.esc(d.home)}. ${bar('Bold', d.bold)} · ${bar('Afraid', d.fear)} · ${bar('Followed', d.standing)}<br>` +
        `<small>Read from their brain: ${d.temperament ? d.temperament.phrase : ''}. ${d.memories.length ? 'Remembers ' + d.memories.slice(0, 3).map(m => m.text + (m.told ? ' (from the stories)' : '')).join('; ') + '. ' : ''}${d.deeds.length ? 'Has ' + d.deeds.slice(0, 3).join('; ') + '. ' : ''}${d.bonds.length ? 'Trusts the ' + d.bonds.join(', ') + '. ' : ''}${d.grudge ? 'Holds a grudge against the ' + d.grudge.name + '.' : ''}</small><br>` +
        (d.network ? `<small><b>Their network now:</b> ${d.network.text.replace(/^Its network/, 'It').replace(/\bit\b/g, 'them').replace(/\bIt\b/g, 'Their brain')}</small><br>` : '') +
        `<i>They ask you: ${Persons.asks(planet, T)}</i> <button class="org" data-panswer="${T.id}">Answer them</button><br>` +
        '<div class="btns">' + Persons.ASK.map(q => `<button class="org" data-pask="${q.id}">${q.q}</button>`).join('') + '</div>' +
        (talk.log.length ? talk.log.slice(-4).map(l => `<b>${l.q}</b> ${l.a}`).join('<br>') : '<small>Their answers come from their brain, their memories and their goal. Talking changes nothing; answering them eases a fear or steadies them a little.</small>') + '</div>'; }
    if (rem.length) h += `<br><small>Remembered: ${rem.map(r => `${r.nm} of the house of ${r.house || 'the people'}, the ${(Persons.ROLES[r.role] || {}).title || r.role} who ${r.deed}`).join('; ')}</small>`;
    return h + '<br>'; }
  /** Build 84: the lives you follow that live (or last lived) here: each one's story so far. */
  function livesHtml(st) { if (!window.Lives) return ''; const Ls = Lives.of(planet, st.id); if (!Ls.length) return '';
    return Ls.map(L => { const ev = L.ev.slice(-6).reverse().map(v => `<small style="color:var(--muted)">${v.a}</small> ${v.t}`).join('<br>'), kid = !L.alive && L.kids.some(c => c.alive && !c.followed && planet.year - c.born <= 70);
      const fam = Lives.familyLine(planet, L); /* build 98 */
      return `<b>${Lives.line(planet, L)}</b><br>${fam ? `<small>Family: ${fam}</small><br>` : ''}${ev}<br>${L.alive ? `<button class="org" data-findlife="${L.id}">Find them</button>` : kid ? `<button class="org" data-lifechild="${L.id}">Follow their child</button>` : ''}`; }).join('<br>') + '<br>'; }
  /** A folding section of a card; which sections are open is remembered while the card redraws. */
  const openSecs = new Set(); document.addEventListener('toggle', e => { const el = e.target; if (el && el.dataset && el.dataset.sec) { if (el.open) openSecs.add(el.dataset.sec); else openSecs.delete(el.dataset.sec); } }, true);
  function sec(id, title, body) { return body ? `<details class="sec" data-sec="${id}"${openSecs.has(id) || window.__openAll ? ' open' : ''}><summary>${title}</summary>${body}</details>` : ''; }
  function socText(st) { const d = window.Society && Society.describe(planet, st); if (!d) return '';
    const mo = v => Math.round(v * 12), when = o => { const ago = (planet.geoYears || 0) - (o.geo || 0); return ago >= 1000 ? `${ago >= 1e6 ? (ago / 1e6).toFixed(2) + ' million' : Math.round(ago / 1000).toLocaleString() + ',000'} years ago` : `year ${o.year}`; };
    return (d.realm ? `${d.realm.seat ? 'Seat of the' : 'Part of the'} <b>${Saves.esc(d.realm.name)}</b>: ${Saves.esc(d.realm.form)}<br>` : 'No ruler: its people decide together<br>') +
      `Food stored: ${mo(d.food)} of ${mo(d.cap)} months. ${d.money ? 'Trade is paid in ' + (st.coin ? `${d.money} coins struck by the ${Saves.esc(st.coin.realm)}${st.coin.purity < 0.95 ? ` (debased: prices about ${(1 / st.coin.purity).toFixed(1)}× what they were)` : ''}` : d.money) + (d.reckon ? '; its scribes reckon in ' + Saves.esc(d.reckon) : '') : 'No money yet: goods are given between kin and bartered with strangers'}${d.goods.length ? '. Has ' + d.goods.slice(0, 4).map(Saves.esc).join(', ') : ''}<br>` +
      (d.parts.length ? `Built: ${d.parts.map(p => Saves.esc(p.name)).join(', ')}<br>` : '') +
      sec('persons', `People of note${window.Persons ? ': ' + Persons.of(planet, st).length : ''}`, personsHtml(st)) +
      sec('lives', window.Lives && Lives.of(planet, st.id).length ? `Lives you follow: ${Lives.of(planet, st.id).length}` : '', livesHtml(st)) + /* build 84 */
      sec('people', `People and wealth${st.gini !== undefined ? ': ' + (st.gini < 0.22 ? 'much alike' : st.gini < 0.42 ? 'rich and poor' : 'deeply divided') : ''}`, window.Wealth && st.gini !== undefined ? Wealth.text(st) + '<br>' : '') +
      sec('homes', `Homes${st.homeSum ? ': ' + st.homeSum.all + ' houses' : ''}`, homesLine(st)) +
      sec('works', 'Public works' + (st.works ? ': ' + Works.ORDER.filter(l => st.works[l] > 0).length + ' of ' + Works.ORDER.length : ''), worksHtml(st)) +
      sec('market', 'Market' + (st.price ? ': ' + ((st.tradedNow || 0) > 0 ? 'busy' : st.routeN ? 'quiet' : 'no roads') : ''), marketHtml(st)) + /* build 78 */
      sec('wonder', 'Great work' + (window.Wonders && !Wonders.OFF.all ? (() => { const c = Wonders.card(planet, st); return c.length ? ': ' + c.length : ''; })() : ''), wonderHtml(st)) +
      sec('tools', 'Tools' + (window.Tools && !Tools.OFF.all ? (() => { const c = Tools.card(planet.animals.find(a => a.id === st.sp)); return c && c.length ? ': ' + c.length : ''; })() : ''), toolsHtml(st)) +
      sec('boats', 'Boats' + (window.Boats && !Boats.OFF.all ? (Boats.card(planet.animals.find(a => a.id === st.sp)) ? ': ' + Boats.many(Boats.card(planet.animals.find(a => a.id === st.sp)).name) : '') : ''), boatsHtml(st)) +
      sec('hosts', 'War hosts' + (st.besieged ? ': besieged now' : hostsAbout(st).length ? ': ' + hostsAbout(st).length + ' in the field' : ''), hostsHtml(st)) +
      sec('sick', 'Sickness' + (window.Disease ? (Disease.load(st) > 0.02 ? ': raging now' : Disease.endemic(st) ? ': one lives on here' : st.dzLast && planet.year - st.dzLast.year < 60 ? ': remembered' : '') : ''), sickHtml(st)) +
      sec('laws', d.laws.length ? `${d.code ? 'Laws, written as the ' + Saves.esc(d.code.name) : 'Rules'}: ${d.laws.length}` : 'Rules: none yet', (d.laws.length ? `${d.laws.map(Saves.esc).join('; ')}<br>` : '') + lostLine(st)) +
      sec('ways', 'Ways and arms', (d.ways.length ? `Their ways: ${d.ways.map(Saves.esc).join(', ')}<br>` : '') + armsLine(d)) + fightLine(st) + (d.events[0] ? `<i>${Saves.esc(d.events[0].text)} (${when(d.events[0])})</i><br>` : '') + `<button class="org" data-town="${st.id}">Town</button>` + (d.realm ? ` <button class="org" data-realm="${d.realm.id}">Chronicle</button>` : '') + (has('gift') ? '<br>' + Object.entries(GIFTS).map(([g, G]) => `<button class="org" data-gift="${g}" data-st="${st.id}">${G.name} (${G.cost})</button>`).join(' ') : '') + '<br>'; }
  function showProbe() {
    if (!probeAt || held) return;
    const k = probeAt.j * planet.W + probeAt.i, e = planet.elev[k];
    const lat = planet.lat[probeAt.j], lon = (probeAt.i + 0.5) / planet.W * 360 - 180;
    const ll = `${Math.abs(lat).toFixed(0)}°${lat >= 0 ? 'N' : 'S'}, ${Math.abs(lon).toFixed(0)}°${lon >= 0 ? 'E' : 'W'}`;
    const rsk = e > 0 ? planet.resourceAt(k) : null;
    const stl = planet.settlements.find(st => st.k === k), whenS = o => { const ago = (planet.geoYears || 0) - (o.geo || 0); return ago >= 1000 ? `${ago >= 1e6 ? (ago / 1e6).toFixed(2) + ' million' : Math.round(ago / 1000).toLocaleString() + ',000'} years ago` : `in year ${o.born}`; };
    $('probe').innerHTML = `<b>${BIOMES[planet.biome[k]].name}</b> at ${ll}, ${e > 0 ? Math.round(e) + ' m up' : Math.round(-e) + ' m deep'}<br>` +
      (!stl && planet.owner[k] && planet.settlements[planet.owner[k] - 1] ? `Land of ${Saves.esc(planet.settlements[planet.owner[k] - 1].name)} (${Saves.esc(planet.settlements[planet.owner[k] - 1].lineage)})<br>` : '') +
      ((planet.ruins || []).filter(r => r.k === k).map(r => `<i>Ruins of ${Saves.esc(r.name)}, a town of the ${Saves.esc(r.people)}, ${Saves.esc(r.why)} ${Math.max(0, (planet.geoYears || 0) - (r.geo || 0)) >= 1000 ? Math.round(((planet.geoYears || 0) - r.geo) / 1000).toLocaleString() + ',000' : Math.max(0, planet.year - r.year)} years ago: about ${r.n} houses of ${Buildings.optOf('wall', r.wall).name}, ${r.d < 0.3 ? 'walls still standing' : r.d < 0.7 ? 'walls crumbling' : 'little more than mounds'}</i><br>`).join('')) + (e > 0 ? (() => { const d = planet.depositsAt(k), kinds = Object.keys(d).filter(x => d[x]); const dg = planet.dug ? planet.dug[k] : 0; return kinds.length ? `In the rock: ${kinds.map(x => x + (d[x] > 0.75 ? ' (rich)' : '')).join(', ')}${dg > 0.85 ? ', worked out' : dg > 0.4 ? ', much worked' : ''}<br>` : ''; })() : '') + (rsk === 'stone' ? 'Good building stone here<br>' : rsk === 'soil' ? 'Good river soil here<br>' : '') +
      ((planet.wonders || []).filter(w => w.k === k && (!stl || w.seat !== stl.id)).map(w => `<i>${w.state === 'ruin' ? 'Ruins of ' : ''}${Saves.esc(Wonders.title(w))}${w.state === 'building' ? ', being raised' : ''}</i><br>`).join('')) +
      (stl ? `<b>${SETTLE[stl.tier]} of ${Saves.esc(stl.name)}</b>, settled by ${Saves.esc(stl.lineage)} ${whenS(stl)}. About ${stl.size.toLocaleString()} live here, holding ${stl.land || 0} tiles${stl.tier >= 1 && e > 0 ? '. Tall growth around it is cut back for fields and timber' : ''}<br>` + socText(stl) : '') +
      `Now ${n1(planet.Ts[k])} °C. Yearly mean ${n1(planet.Tmean[k])} °C, range ${Math.round(planet.Tmin[k])} to ${Math.round(planet.Tmax[k])} °C<br>` +
      `Rain ${Math.round(planet.rain[k])} mm/yr. Cloud ${Math.round(planet.cloud[k] * 100)}%. Albedo ${planet.albedo[k].toFixed(2)}` +
      `<br>${planet.plates[planet.plate[k]].cont ? 'Continental' : 'Oceanic'} plate ${planet.plate[k] + 1}${['', ', colliding edge', ', spreading edge', ', sliding edge'][planet.bound[k]]}` +
      (e > 0 ? `<br>Growth ${planet.npp[k].toFixed(2)} kg carbon/m² a year. Living here:<br><small class="kl">Plants</small> ` + (planet.species.map(sp => [sp.cover[k], sp]).filter(x => x[0] >= 0.03).sort((a, b) => b[0] - a[0]).slice(0, 4).map(x => `<button class="org" data-org="${x[1].id}"><i style="background:rgb(${x[1].color})"></i>${Saves.esc(x[1].name)} ${Math.round(x[0] * 100)}%</button>`).join('') || 'none') + (fungiHere => fungiHere ? '<br><small class="kl">Fungi</small> ' + fungiHere : '')(planet.fungi.map(sp => [sp.cover[k], sp]).filter(x => x[0] >= 0.03).sort((a, b) => b[0] - a[0]).slice(0, 3).map(x => `<button class="org" data-org="${x[1].id}"><i style="background:rgb(${x[1].color})"></i>${Saves.esc(x[1].name)} ${Math.round(x[0] * 100)}%</button>`).join('')) : `<br>Plankton ${Math.round(planet.plank[k] * 100)}% of the richest seas`) +
      planet.animals.map(sp => [sp.cover[k], sp]).filter(x => x[0] >= 0.02).sort((a, b) => b[0] - a[0]).slice(0, 3).map((x, n) => (n ? '' : '<br><small class="kl">Animals</small> ') + `<button class="org" data-org="${x[1].id}"><i style="background:rgb(${x[1].color})"></i>${Saves.esc(x[1].name)} ${Math.round(x[0] * 100)}%</button>`).join('') +
      (planet.tide[k] > 0 ? `<br>Tidal range ${planet.tide[k].toFixed(1)} m` : '') + (planet.upwell[k] > 0 ? '. Cold upwelling, rich waters' : '') +
      (e > 0 && planet.flow[k] > 1000 ? `<br>River carrying ${Math.round(planet.flow[k]).toLocaleString()} m³/s` : '');
  }

