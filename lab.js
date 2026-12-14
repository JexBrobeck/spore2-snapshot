/* lab.js — build 54: the Lab. Quick checks that run on this device, in under a minute, without touching the world being played:
   every check works on scratch copies made through the save format (a deep copy), never on the live planet.
   Opened from Game › Developer › Open the Lab, or with ?lab in the address. */
(function () {
  'use strict';
  const $ = id => document.getElementById(id), esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const wait = () => new Promise(r => setTimeout(r, 0));
  let ov = null, running = false;
  /** A deep copy of a planet through the save tree: new arrays, nothing shared with the original. */
  const copy = p => { const q = PlanetSim.Planet.restore(Saves.fromTree(Saves.toTree(p.snapshot()), [])); q.sliced = true; return q; };
  const hashP = p => Saves.hash({ x: p.snapshot() });
  const steps = (p, n) => { for (let i = 0; i < n; ) if (p.step() !== false) i++; return p; }; /* whole steps (build 81) */
  function invariants(p) {
    const bad = [];
    for (const k of Object.keys(p)) { const a = p[k]; if (a instanceof Float32Array || a instanceof Float64Array) for (let i = 0; i < a.length; i++) if (!Number.isFinite(a[i])) { bad.push(`${k}[${i}]`); break; } }
    for (const key of ['species', 'fungi', 'animals']) for (const sp of p[key] || []) { const c = sp.cover; if (c) for (let i = 0; i < c.length; i++) if (!(c[i] >= 0 && c[i] <= 1.0001)) { bad.push(sp.name + ' cover'); break; } }
    return bad;
  }
  function globalMean(p, a) { let s = 0, w = 0; for (let j = 0; j < p.H; j++) { const c = Math.cos(((j + 0.5) / p.H - 0.5) * Math.PI); for (let i = 0; i < p.W; i++) { s += a[j * p.W + i] * c; w += c; } } return s / w; }
  /* each check: name, expected (words), and a function that returns { ok, measured } */
  const CHECKS = [
    ['The game is loaded', 'a planet and its maps', async () => { const P = window.__planet; return { ok: !!(P && P.N && P.elev && P.elev.length === P.N && window.Saves), measured: P ? `${P.W}×${P.H} map, year ${P.year}` : 'no planet' }; }],
    ['No broken numbers in the world you are playing', 'no NaN or Infinity, covers 0..1', async () => { const b = invariants(window.__planet); return { ok: !b.length, measured: b.slice(0, 3).join(', ') || 'none' }; }],
    ['A copy runs a year and stays healthy', 'no broken numbers after a year', async () => { const q = copy(window.__planet); steps(q, 48); const b = invariants(q); return { ok: !b.length, measured: b.slice(0, 3).join(', ') || `healthy at year ${q.year}` }; }],
    ['Saving reads back exactly', 'the same fingerprint after save and load', async () => {
      const g = Saves.snapshot(), h = Saves.hash(g), bytes = await Saves.encode(g), o = await Saves.open(bytes), h2 = Saves.hash(Saves.reSnapshot(o.g, Saves.scratch(o.g)));
      return { ok: h === h2, measured: `${h === h2 ? 'same' : 'different'} (${Saves.fmtBytes(bytes.length)})` }; }],
    ['The same world runs the same twice', 'equal fingerprints after a year', async () => { const a = steps(copy(window.__planet), 48), b = steps(copy(window.__planet), 48); return { ok: hashP(a) === hashP(b), measured: hashP(a) === hashP(b) ? 'equal' : 'different' }; }],
    ['Half a year, save, load, half a year = one year', 'equal fingerprints', async () => {
      const a = steps(copy(window.__planet), 48); let b = steps(copy(window.__planet), 27); b = copy(b); steps(b, 21);
      return { ok: hashP(a) === hashP(b), measured: hashP(a) === hashP(b) ? 'equal' : 'different' }; }],
    ['A new world is generated', 'Earth-like seed 7: 5 to 25 °C after a year, no broken numbers', async () => {
      const p = new PlanetSim.Planet(Object.assign({}, PlanetSim.DEFAULTS, { seed: 7 })); p.runYears(1); const T = globalMean(p, p.Tmean), b = invariants(p);
      return { ok: !b.length && T > 5 && T < 25, measured: `${T.toFixed(1)} °C${b.length ? ', ' + b[0] : ''}` }; }],
    ['A damaged save is refused', 'refused with a reason, world untouched', async () => {
      const h = Saves.hash(Saves.snapshot()); let why = ''; try { await Saves.open('S2W:H4sIAAAAAAAA'); why = 'ACCEPTED'; } catch (e) { why = e.message; }
      return { ok: why !== 'ACCEPTED' && Saves.hash(Saves.snapshot()) === h, measured: why }; }]
  ];
  // ---------- climate report (build 55): this planet against Earth, by latitude ----------
  /* Approximate Earth annual means, both hemispheres averaged, by 10° band (0–10° … 80–90°): surface temperature (°C) and precipitation (mm a year).
     Rounded from standard climatologies; meant as a guide line, not a target the model is tuned to. */
  const EARTH_T = [26.5, 25.5, 22.5, 17, 10.5, 3.5, -4, -14, -26], EARTH_RAIN = [1900, 1300, 750, 850, 950, 1000, 600, 300, 150];
  function bands(p, a, mask) { const out = []; for (let b = 0; b < 9; b++) { let s = 0, w = 0; for (let j = 0; j < p.H; j++) { const L = Math.abs(((j + 0.5) / p.H - 0.5) * 180); if (L < b * 10 || L >= b * 10 + 10) continue; const c = Math.cos(((j + 0.5) / p.H - 0.5) * Math.PI); for (let i = 0; i < p.W; i++) { const k = j * p.W + i; if (mask && !mask(k)) continue; s += a[k] * c; w += c; } } out.push(w ? s / w : NaN); } return out; }
  function iceLine(p, north) { /* the latitude nearest the equator where at least half of a row is ice */
    const rows = []; for (let j = 0; j < p.H; j++) if ((p.lat[j] > 0) === north) rows.push(j);
    rows.sort((x, y) => Math.abs(p.lat[x]) - Math.abs(p.lat[y]));
    for (const j of rows) { let c = 0; for (let i = 0; i < p.W; i++) if (p.ice[j * p.W + i] > 0.5) c++; if (c >= p.W / 2) return Math.abs(p.lat[j]); }
    return null; }
  function chart(cv, series, opt) {
    const g = cv.getContext('2d'), dpr = window.devicePixelRatio || 1, Wc = cv.clientWidth || 320, Hc = 170; cv.width = Wc * dpr; cv.height = Hc * dpr; g.scale(dpr, dpr);
    const css = getComputedStyle(document.body), ink = css.getPropertyValue('--ink') || '#222', mut = '#8a8088';
    const all = series.flatMap(s => s.v).filter(Number.isFinite), lo = Math.min(opt.min !== undefined ? opt.min : Infinity, ...all), hi = Math.max(...all), L = 38, R = 8, Tp = 10, B = 24;
    const X = b => L + (b + 0.5) * (Wc - L - R) / 9, Y = v => Tp + (1 - (v - lo) / (hi - lo || 1)) * (Hc - Tp - B);
    g.font = '11px sans-serif'; g.fillStyle = mut; g.strokeStyle = 'rgba(127,127,127,.25)'; g.lineWidth = 1;
    for (let t = 0; t <= 4; t++) { const v = lo + (hi - lo) * t / 4, y = Y(v); g.beginPath(); g.moveTo(L, y); g.lineTo(Wc - R, y); g.stroke(); g.fillText((typeof Units !== 'undefined' ? Units.text : x => x)(Math.round(v) + (opt.unit || '')), 2, y + 4); /* build 80c: chart labels follow the temperature unit */ }
    for (let b = 0; b < 9; b += 2) g.fillText(b * 10 + '°', X(b) - 8, Hc - 6);
    for (const s of series) { g.strokeStyle = s.c; g.fillStyle = s.c; g.lineWidth = 2.2; g.setLineDash(s.dash ? [5, 4] : []);
      if (opt.bars && !s.dash) { const bw = (Wc - L - R) / 9 * 0.55; s.v.forEach((v, b) => { if (Number.isFinite(v)) g.fillRect(X(b) - bw / 2, Y(v), bw, Y(lo) - Y(v)); }); }
      else { g.beginPath(); s.v.forEach((v, b) => { if (!Number.isFinite(v)) return; b ? g.lineTo(X(b), Y(v)) : g.moveTo(X(b), Y(v)); }); g.stroke(); s.v.forEach((v, b) => { if (Number.isFinite(v)) { g.beginPath(); g.arc(X(b), Y(v), 2.5, 0, 7); g.fill(); } }); } }
    g.setLineDash([]);
  }
  function report() {
    const p = window.__planet, box = $('labclimate'); if (!p) return;
    const T = bands(p, p.Tmean), Rn = bands(p, p.rain), iN = iceLine(p, true), iS = iceLine(p, false);
    let s = 0, w = 0, oc = 0; for (let j = 0; j < p.H; j++) { const c = Math.cos(((j + 0.5) / p.H - 0.5) * Math.PI); for (let i = 0; i < p.W; i++) { const k = j * p.W + i; s += p.Tmean[k] * c; w += c; if (p.elev[k] <= 0) oc += c; } }
    box.hidden = false;
    box.innerHTML = `<h3>Climate report: ${esc((window.__sys && ((__sys().system.bodies.find(b => b.planet === p) || {}).name)) || 'this planet')}, year ${Math.round(p.year)}</h3>
      <p class="note">This planet's yearly averages by latitude (both hemispheres together), with approximate Earth values as a dashed guide line.</p>
      <div class="lab-legend"><span style="--c:#c06a1b">This planet</span><span class="dash" style="--c:#7d8fa0">Earth (approximate)</span></div>
      <p class="lab-ch">Temperature by latitude</p><canvas id="labchT" class="lab-cv" role="img" aria-label="Temperature by latitude: ${T.map((v, b) => b * 10 + '°: ' + Math.round(v) + ' °C').join(', ')}"></canvas>
      <p class="lab-ch">Rain by latitude</p><canvas id="labchR" class="lab-cv" role="img" aria-label="Rain by latitude: ${Rn.map((v, b) => b * 10 + '°: ' + Math.round(v) + ' mm').join(', ')}"></canvas>
      <dl class="lab-facts"><dt>Mean temperature</dt><dd>${(s / w).toFixed(1)} °C <small>(Earth about 14–15)</small></dd>
        <dt>Ice line</dt><dd>${iN === null ? 'no ice cap' : Math.round(iN) + '° N'} · ${iS === null ? 'no ice cap' : Math.round(iS) + '° S'} <small>(Earth's sea ice edge about 70–75°)</small></dd>
        <dt>Sea level</dt><dd>${(p.seaReadM === undefined ? (p.seaLevelM || 0) : p.seaReadM) >= 0 ? '+' : ''}${Math.round(p.seaReadM === undefined ? (p.seaLevelM || 0) : p.seaReadM)} m from the start · ocean ${(100 * oc / w).toFixed(0)}% of the surface <small>(Earth 71%)</small></dd>
        <dt>Pole to equator</dt><dd>${(T[0] - T[8]).toFixed(0)} °C warmer at the equator <small>(Earth about 50)</small></dd></dl>`;
    chart($('labchT'), [{ v: EARTH_T, c: '#7d8fa0', dash: true }, { v: T, c: '#c06a1b' }], { unit: '°' });
    chart($('labchR'), [{ v: EARTH_RAIN, c: '#7d8fa0', dash: true }, { v: Rn, c: '#c06a1b' }], { bars: true, min: 0 });
    window.__labReport = { T, rain: Rn, iceN: iN, iceS: iS, mean: s / w };
  }
  // ---------- experiments (build 59): switch-offs and seed comparisons, on copies ----------
  const SWITCH = {
    predators: ['Predators', on => { PlanetSim.OFF.predators = on; }], fungi: ['Fungi', on => { PlanetSim.OFF.fungi = on; }], disease: ['Disease', on => { window.Disease.OFF.all = on; }],
    trade: ['Trade', on => { PlanetSim.OFF.trade = on; }], war: ['War', on => { window.Campaign.OFF.all = on; window.Boats.OFF.war = on; }], persons: ['Remarkable persons', on => { window.Persons.OFF.all = on; }]
  };
  function measure(p) { const s = p.stats || {}; return [['Mean temperature', (s.meanT || 0).toFixed(1) + ' °C', s.meanT || 0], ['Plant cover on land', Math.round(100 * (p.plantCover || 0)) + '%', p.plantCover || 0],
    ['Animal lineages', (p.animals || []).length, (p.animals || []).length], ['Animals', Math.round(s.animalPop || 0).toLocaleString(), s.animalPop || 0],
    ['Towns', (p.settlements || []).length, (p.settlements || []).length], ['People', Math.round((p.settlements || []).reduce((t, x) => t + (x.size || 0), 0)).toLocaleString(), (p.settlements || []).reduce((t, x) => t + (x.size || 0), 0)]]; }
  function table(hA, hB, a, b) { return `<table class="lab-t"><thead><tr><th></th><th>${esc(hA)}</th><th>${esc(hB)}</th><th>Change</th></tr></thead><tbody>${a.map((r, i) => { const d = b[i][2] - r[2], pc = r[2] ? Math.round(100 * d / Math.abs(r[2])) : null;
    return `<tr><td>${r[0]}</td><td>${r[1]}</td><td>${b[i][1]}</td><td>${d === 0 ? 'same' : (pc === null ? (d > 0 ? 'up' : 'down') : (pc > 0 ? '+' : '') + pc + '%')}</td></tr>`; }).join('')}</tbody></table>`; }
  async function withPause(fn) { if (running) return; running = true; const playBtn = $('play'), was = playBtn && playBtn.getAttribute('aria-pressed') === 'true'; if (was) playBtn.click();
    for (const b of ['labko', 'labseeds', 'labrun']) if ($(b)) $(b).disabled = true;
    try { return await fn(); } finally { if (was && playBtn.getAttribute('aria-pressed') !== 'true') playBtn.click(); running = false; for (const b of ['labko', 'labseeds', 'labrun']) if ($(b)) $(b).disabled = false; } }
  function switchOff(key, yrs) { return withPause(async () => {
    const msg = $('labexpmsg'), out = $('labexp'), sw = SWITCH[key]; if (!sw || !window.__planet) return; out.innerHTML = '';
    const a = copy(window.__planet), b = copy(window.__planet);
    try { for (let y = 0; y < yrs; y++) { msg.textContent = `Running both copies: year ${y + 1} of ${yrs}…`; steps(a, 48); await wait(); sw[1](true); try { steps(b, 48); } finally { sw[1](false); } await wait(); } }
    finally { sw[1](false); }
    const r = { key, yrs, on: measure(a), off: measure(b) };
    msg.textContent = `${sw[0]} switched off for ${yrs} years, against the same world with everything on.`;
    out.innerHTML = table('Everything on', sw[0] + ' off', r.on, r.off) + '<p class="note">Both copies start from the same moment and the same random numbers, so every difference comes from the switch.</p>';
    window.__labExp = r; window.dispatchEvent(new CustomEvent('spore2:lab', { detail: { kind: 'switchoff', key } })); return r; }); }
  function seeds(sa, sb) { return withPause(async () => {
    const msg = $('labexpmsg'), out = $('labexp'), P = window.__planet; if (!P) return; out.innerHTML = '';
    const make = async s => { msg.textContent = `Growing a world from seed ${s}…`; await wait(); const p = new PlanetSim.Planet(Object.assign({}, P.p, { seed: s })); p.sliced = false; p.runYears(2); await wait(); return p; };
    const A = await make(sa), B = await make(sb), ex = p => { let oc = 0, w = 0; for (let j = 0; j < p.H; j++) { const c = Math.cos(((j + 0.5) / p.H - 0.5) * Math.PI); for (let i = 0; i < p.W; i++) { w += c; if (p.elev[j * p.W + i] <= 0) oc += c; } }
      return [['Mean temperature', globalMean(p, p.Tmean).toFixed(1) + ' °C', globalMean(p, p.Tmean)], ['Ocean', Math.round(100 * oc / w) + '%', oc / w], ['Ice cover', Math.round(100 * ((p.stats && p.stats.ice) || 0)) + '%', (p.stats && p.stats.ice) || 0],
        ['Rain on land', Math.round((p.stats && p.stats.landRain) || 0) + ' mm', (p.stats && p.stats.landRain) || 0], ['Living lineages', (p.species || []).length + (p.fungi || []).length + (p.animals || []).length, (p.species || []).length + (p.fungi || []).length + (p.animals || []).length]]; };
    const r = { sa, sb, a: ex(A), b: ex(B) };
    msg.textContent = `Two new worlds with this planet's settings, seeds ${sa} and ${sb}, after two years.`;
    out.innerHTML = table('Seed ' + sa, 'Seed ' + sb, r.a, r.b) + '<p class="note">Same settings, different seeds: the differences come from where land, mountains and the first life happened to fall.</p>';
    window.__labExp = r; window.dispatchEvent(new CustomEvent('spore2:lab', { detail: { kind: 'seeds' } })); return r; }); }
  async function run() {
    if (running) return; running = true;
    const body = $('labrows'), sum = $('labsum'), btn = $('labrun'); btn.disabled = true; body.innerHTML = ''; sum.textContent = 'Running…';
    const playBtn = $('play'), wasPlaying = playBtn && playBtn.getAttribute('aria-pressed') === 'true'; if (wasPlaying) playBtn.click(); /* the planet waits while the checks run */
    const results = [], t00 = performance.now();
    try {
      for (const [name, expected, fn] of CHECKS) {
        const tr = document.createElement('tr'); tr.innerHTML = `<td>${esc(name)}</td><td>${esc(expected)}</td><td>…</td><td></td>`; body.appendChild(tr); await wait();
        const t0 = performance.now(); let r; try { r = await fn(); } catch (e) { r = { ok: false, measured: 'error: ' + e.message }; }
        const ms = performance.now() - t0; results.push({ name, ok: r.ok, measured: r.measured, ms: Math.round(ms) });
        tr.className = r.ok ? 'ok' : 'bad'; tr.children[2].textContent = r.measured; tr.children[3].textContent = (r.ok ? 'PASS' : 'FAIL') + ' · ' + (ms / 1000).toFixed(1) + ' s';
        await wait();
      }
    } finally { if (wasPlaying && playBtn.getAttribute('aria-pressed') !== 'true') playBtn.click(); running = false; btn.disabled = false; }
    const bad = results.filter(r => !r.ok).length;
    sum.textContent = `${bad ? bad + ' of ' + results.length + ' checks failed' : 'All ' + results.length + ' checks passed'} in ${((performance.now() - t00) / 1000).toFixed(1)} s on this device.`;
    sum.className = bad ? 'lab-sum bad' : 'lab-sum ok';
    window.__labResults = { results, passed: results.length - bad, failed: bad };
    return window.__labResults;
  }
  function open() {
    if (!ov) {
      ov = document.createElement('div'); ov.className = 'lab'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', 'The Lab');
      ov.innerHTML = `<div class="lab-card"><div class="lab-head"><h2>The Lab</h2><button id="labclose" aria-label="Close the Lab">Close</button></div>
        <p class="note">Quick checks of this game on this device. They use copies, so the world you are playing is not changed (it pauses while they run).</p>
        <div class="row"><button id="labrun" class="primary">Run the checks</button><button id="labrep">Climate report</button></div><p id="labsum" class="lab-sum" role="status"></p>
        <div class="lab-tw"><table class="lab-t"><thead><tr><th>Check</th><th>Expected</th><th>Measured</th><th>Verdict</th></tr></thead><tbody id="labrows"></tbody></table></div>
        <div id="labclimate" class="lab-climate" hidden></div>
        <h3>Experiments</h3>
        <p class="note">Switch one system off in a copy of your world and run both copies side by side; or grow two new worlds from different seeds. Your world is not changed.</p>
        <div class="row"><label>System <select id="labsys">${Object.keys(SWITCH).map(k => `<option value="${k}">${SWITCH[k][0]}</option>`).join('')}</select></label>
          <label>Years <select id="labyrs"><option>5</option><option selected>10</option><option>20</option></select></label><button id="labko">Run the switch-off</button></div>
        <div class="row"><label>Seed A <input id="labsa" type="number" value="7" style="width:6em"></label><label>Seed B <input id="labsb" type="number" value="12" style="width:6em"></label><button id="labseeds">Compare two seeds</button></div>
        <p id="labexpmsg" class="lab-sum" role="status"></p><div id="labexp"></div>
        <h3>Emergence</h3>
        <p class="note">How this world's history is being recorded and how it is unfolding. Build 61 measures the cause ledger; each build of the Civilization leap adds a measure here.</p>
        <div class="row"><button id="labemerge">Measure this world</button></div><div id="labemergeout"></div>
        <p class="note">The full suite runs on a computer: <code>node tests/run.js --full --pages</code>.</p></div>`;
      (document.getElementById('stage') || document.body).appendChild(ov);
      $('labclose').addEventListener('click', () => { ov.hidden = true; });
      $('labrun').addEventListener('click', run); $('labko').addEventListener('click', () => switchOff($('labsys').value, +$('labyrs').value)); $('labseeds').addEventListener('click', () => seeds(+$('labsa').value, +$('labsb').value));
      $('labrep').addEventListener('click', report);
      $('labemerge').addEventListener('click', () => { $('labemergeout').innerHTML = emergence(window.__planet); });
    }
    ov.hidden = false; if (window.__sheet) __sheet(null);
  }
  /** Build 61: the Emergence page. Cause coverage: of the major events the ledger holds, how many have a recorded cause, by kind. */
  function emergence(P) {
    /* T28-JOURNAL-F1: the yearly census rows are routine and carry no cause, so counting them would report a
       coverage figure about the census. This page measures the story the world records. */
    const L = window.Ledger, E = (L && P ? L.entries(P) : []).filter(e => e && e.k !== 'population');
    if (!E.length) return '<p class="note">Nothing recorded yet. The ledger fills as famines, raids, wars, towns, discoveries and great works happen.</p>';
    const by = {};
    for (const e of E) { const b = by[e.k] || (by[e.k] = { n: 0, c: 0, last: 0 }); b.n++; if ((e.c || []).length) b.c++; b.last = Math.max(b.last, e.y); }
    const tot = E.length, withC = E.filter(e => (e.c || []).length).length, links = E.reduce((t, e) => t + (e.c || []).filter(c => c.e).length, 0);
    const rows = Object.keys(by).sort((a, b) => by[b].n - by[a].n).map(k => `<tr><td>${esc((L.KINDS && L.KINDS[k]) || k)}</td><td>${by[k].n}</td><td>${Math.round((100 * by[k].c) / by[k].n)}%</td><td>${by[k].last}</td></tr>`).join('');
    return `<p class="lab-sum">${tot.toLocaleString()} entries since year ${E[0].y}; ${Math.round((100 * withC) / tot)}% have a recorded cause; ${links} links between events. Target: 95% of major events with causes.</p>
      <div class="lab-tw"><table class="lab-t"><thead><tr><th>Kind</th><th>Entries</th><th>With a cause</th><th>Latest year</th></tr></thead><tbody>${rows}</tbody></table></div>`;
  }
  window.Lab = { open, run, report, CHECKS, switchOff, seeds, SWITCH, emergence };
})();
