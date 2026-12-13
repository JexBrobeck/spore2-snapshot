/* story.js — build 58: a game that explains itself.
   Story strip: one line under the time row saying what is happening now, from the biggest current change, in a fixed order of importance
   (extinction, collapse, climate crisis, war, evolutionary leap, new settlement, discovery, ordinary change), one subject at most every 30 s, no repeats.
   Why?: every explanation is a chain (observation → immediate cause → underlying cause → evidence with numbers) built only from values the game recorded
   (the planet's yearly record, P.hist, written by the simulation, and its live lineages and towns). When nothing recorded explains it, it says so.
   Build 61: Why? reads the cause ledger first (ledger.js: causes written down at the moment things happened). Only when the ledger holds nothing for
   the subject does it work a chain out from the yearly record, and then it says so ("inferred from the yearly record"). */
(function () {
  'use strict';
  const $ = id => document.getElementById(id), esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fmt = v => (typeof v !== 'number' || !isFinite(v) ? String(v) : Math.abs(v) >= 1000 ? Math.round(v).toLocaleString() : Math.abs(v) >= 10 ? (Math.round(v * 10) / 10).toString() : (Math.round(v * 1000) / 1000).toString());
  const pct = (a, b) => (a ? Math.round((100 * (b - a)) / Math.abs(a)) : b ? Infinity : 0);
  const H = P => (P && P.hist) || [];
  const nameOf = (P, key) => { const n = P.histNames && P.histNames[key]; if (n) return n; const id = +key.slice(1), L = key[0] === 'a' ? P.animals : key[0] === 'p' ? P.species : key[0] === 'f' ? P.fungi : P.settlements; const x = (L || []).find(q => q.id === id); return x ? x.name : '?'; };
  /* what is known of an animal lineage's diet and home, alive or (from its last record) gone */
  const animalInfo = (P, id) => { const a = (P.animals || []).find(q => q.id === id); if (a) return { diet: a.diet, land: !!a.land, tOpt: a.g && a.g.tOpt, alive: true, name: a.name };
    const k = P.histDiet && P.histDiet[id]; return k ? { diet: k.diet, land: k.land, alive: false, name: nameOf(P, 'a' + id) } : null; };

  // ---------- evidence: each names exactly which recorded values it shows ----------
  /* kinds: hist (a path into two yearly records), sumA (a sum of animal numbers over listed lineages in two yearly records), now (a live value) */
  function get(o, path) { let v = o; for (const k of path) { if (v == null) return undefined; v = v[k]; } return v; }
  function span(P, n) { const h = H(P); if (h.length < 2) return null; const i1 = h.length - 1, i0 = Math.max(0, i1 - n); return { e0: h[i0], e1: h[i1] }; }
  function evHist(P, label, path, n, unit) { const s = span(P, n); if (!s) return null; const v0 = get(s.e0, path), v1 = get(s.e1, path); if (typeof v0 !== 'number' || typeof v1 !== 'number') return null;
    return { kind: 'hist', label, path, y0: s.e0.y, y1: s.e1.y, v0, v1, unit: unit || '' }; }
  function evSum(P, label, ids, n) { const s = span(P, n); if (!s || !ids.length) return null; const sum = e => ids.reduce((t, id) => t + ((e.a && e.a[id] && e.a[id][0]) || 0), 0);
    return { kind: 'sumA', label, ids, y0: s.e0.y, y1: s.e1.y, v0: sum(s.e0), v1: sum(s.e1), unit: '' }; }
  const evNow = (label, path, v, unit) => ({ kind: 'now', label, path, v, unit: unit || '' });
  const change = e => (e ? e.v1 - e.v0 : 0), rel = e => (e && e.v0 ? (e.v1 - e.v0) / Math.abs(e.v0) : e && e.v1 ? 1 : 0);
  const show1 = (e, v) => (e.unit === '%' ? Math.round(v * 1000) / 10 : fmt(v)) + e.unit; /* shares are kept as fractions, shown as percents */
  const evText = e => e.kind === 'led' ? `${e.label}${e.v === undefined ? '' : ': ' + (typeof e.v === 'number' ? fmt(e.v) : e.v) + (e.u || '')} (recorded in year ${e.y})` : e.kind === 'now' ? `${e.label}: ${show1(e, e.v)}` : `${e.label}: ${show1(e, e.v0)} in year ${e.y0} → ${show1(e, e.v1)} in year ${e.y1}${e.v0 > 0 && e.v1 >= 0 && !/°C| m$|%/.test(e.unit) ? ` (${pct(e.v0, e.v1) >= 0 ? '+' : ''}${pct(e.v0, e.v1)}%)` : ''}`;

  // ---------- explanations ----------
  const NONE = 'No clear cause recorded: the numbers the game keeps do not show what drove this.';
  /* DIR-D269 R05 wording: an unattributed notice says no cause is recorded FOR THIS NOTICE. It never claims that none
     exists — only that nothing was written down for this one when it happened. */
  const UNRECORDED = 'cause not recorded for this notice: nothing in the cause ledger was written for it when it happened.';
  /* the habitat-mates of an animal lineage in the last record: [ids of the same diet, of predators, of prey] */
  function mates(P, id, info) {
    const last = H(P)[H(P).length - 1] || {}, ids = Object.keys(last.a || {}).map(Number).filter(x => x !== id), same = [], pred = [], prey = [];
    for (const x of ids) { const o = animalInfo(P, x); if (!o || o.land !== info.land) continue; if (o.diet === 'carn') pred.push(x); else prey.push(x); if (o.diet === info.diet) same.push(x); }
    return { same, pred, prey };
  }
  function explainAnimal(P, id, n) {
    const info = animalInfo(P, id); if (!info) return { title: 'This lineage', none: NONE, steps: [] };
    const obs = evHist(P, `${info.name} numbers`, ['a', id, 0], n); if (!obs) return { title: info.name, observation: `${info.name}: not enough years recorded yet to say.`, none: NONE, steps: [] };
    const d = Math.sign(obs.v1 - obs.v0), steady = Math.abs(rel(obs)) < 0.05, m = mates(P, id, info), cs = [];
    const add = (e, explains, weight, why, under) => { if (e && explains) cs.push({ e, w: weight, why, under }); };
    if (info.diet !== 'carn' && info.land) { const f = evHist(P, 'Plant cover on land', ['plants'], n, '%'); add(f, Math.sign(change(f)) === d && Math.abs(rel(f)) > 0.01, Math.abs(rel(f)), d < 0 ? 'less to eat: plant cover fell' : 'more to eat: plant cover grew', 'plants'); }
    if (info.diet !== 'herb') { const f = evSum(P, 'Prey animals (same habitat)', m.prey, n); add(f, Math.sign(change(f)) === d && Math.abs(rel(f)) > 0.03, Math.abs(rel(f)), d < 0 ? 'less to hunt: its prey grew fewer' : 'more to hunt: its prey grew more numerous', 'prey'); }
    if (info.diet !== 'carn') { const f = evSum(P, 'Predators (same habitat)', m.pred, n); add(f, Math.sign(change(f)) === -d && Math.abs(rel(f)) > 0.03, Math.abs(rel(f)), d < 0 ? 'more hunters: predators grew more numerous' : 'fewer hunters: predators grew fewer', null); }
    { const f = evSum(P, `Others eating the same (${info.diet === 'carn' ? 'meat' : info.diet === 'herb' ? 'plants' : 'plants and meat'})`, m.same, n); add(f, Math.sign(change(f)) === -d && Math.abs(rel(f)) > 0.05, 0.7 * Math.abs(rel(f)), d < 0 ? 'more competition for the same food' : 'less competition for the same food', null); }
    if (info.alive && typeof info.tOpt === 'number') { const t = evHist(P, 'Global mean temperature', ['T'], n, ' °C'); if (t) { const away = Math.abs(t.v1 - info.tOpt) - Math.abs(t.v0 - info.tOpt);
      add(t, Math.abs(change(t)) >= 0.3 && Math.sign(-away) === d, Math.abs(change(t)) / 5, d < 0 ? `the climate moved away from what suits it (it does best near ${info.tOpt} °C)` : `the climate moved toward what suits it (it does best near ${info.tOpt} °C)`, 'climate'); } }
    cs.sort((a, b) => b.w - a.w);
    const title = steady ? `${info.name} is holding steady` : d < 0 ? `${info.name} is declining` : `${info.name} is spreading`;
    const res = { title, observation: evText(obs), obs, steps: [] };
    if (steady) { res.none = 'Its numbers have barely changed, so there is nothing to explain.'; return res; }
    if (!cs.length) { res.none = NONE; return res; }
    res.steps.push({ role: 'Immediate cause', text: cs[0].why, ev: [cs[0].e] });
    const u = underlying(P, cs[0].under, n, d); if (u) res.steps.push(u);
    for (const c of cs.slice(1, 3)) res.steps.push({ role: 'Also', text: c.why, ev: [c.e] });
    return res;
  }
  /* why the immediate cause itself moved (one step further back) */
  function underlying(P, what, n, d) {
    if (what === 'plants') { const r = evHist(P, 'Rain on land', ['landRain'], n, ' mm'), t = evHist(P, 'Global mean temperature', ['T'], n, ' °C'), c = evHist(P, 'CO2', ['co2'], n, ' ppm');
      const ok = []; if (r && Math.abs(rel(r)) > 0.02 && Math.sign(change(r)) === d) ok.push([r, d < 0 ? 'drier land' : 'wetter land']); if (c && Math.abs(rel(c)) > 0.05 && Math.sign(change(c)) === d) ok.push([c, d < 0 ? 'less CO2 for leaves' : 'more CO2 for leaves']);
      if (t && Math.abs(change(t)) >= 0.5) ok.push([t, change(t) < 0 ? 'a colder world' : 'a warmer world']);
      return ok.length ? { role: 'Underlying cause', text: ok.map(x => x[1]).join(', '), ev: ok.map(x => x[0]) } : { role: 'Underlying cause', text: 'not recorded (rain, warmth and CO2 did not change enough to explain it)', ev: [] }; }
    if (what === 'prey') { const f = evHist(P, 'Plant cover on land', ['plants'], n, '%'); return f && Math.sign(change(f)) === d && Math.abs(rel(f)) > 0.01 ? { role: 'Underlying cause', text: d < 0 ? 'the prey had less to eat: plant cover fell' : 'the prey had more to eat: plant cover grew', ev: [f] } : null; }
    if (what === 'climate') return explainClimateStep(P, n);
    return null;
  }
  function explainClimateStep(P, n) {
    const c = evHist(P, 'CO2', ['co2'], n, ' ppm'), b = evHist(P, 'Carbon burned (all time)', ['burned'], n, ' Gt'), du = evHist(P, 'Dust in the air', ['dust'], n), ice = evHist(P, 'Ice cover', ['ice'], n, '%');
    const out = [];
    if (b && change(b) > 0 && c && change(c) > 0) out.push([b, 'carbon burned by industry']); else if (c && Math.abs(rel(c)) > 0.03) out.push([c, change(c) > 0 ? 'more CO2 in the air' : 'less CO2 in the air']);
    if (du && Math.abs(change(du)) > 0.02) out.push([du, change(du) > 0 ? 'dust dimming the sun' : 'dust clearing']);
    if (ice && Math.abs(change(ice)) > 0.01) out.push([ice, change(ice) > 0 ? 'more ice reflecting sunlight' : 'less ice reflecting sunlight']);
    return out.length ? { role: 'Underlying cause', text: out.map(x => x[1]).join(', '), ev: out.map(x => x[0]) } : null;
  }
  function explainClimate(P, n, what) {
    const key = what === 'rain' ? ['landRain', 'Rain on land', ' mm'] : what === 'plants' ? ['plants', 'Plant cover on land', '%'] : what === 'sea' ? ['sea', 'Sea level', ' m'] : what === 'ice' ? ['ice', 'Ice cover', '%'] : ['T', 'Global mean temperature', ' °C'];
    const obs = evHist(P, key[1], [key[0]], n, key[2]); if (!obs) return { title: key[1], observation: 'Not enough years recorded yet to say.', none: NONE, steps: [] };
    const d = Math.sign(change(obs)), res = { title: `${key[1]}: ${d > 0 ? 'rising' : d < 0 ? 'falling' : 'steady'}`, observation: evText(obs), obs, steps: [] };
    if (!d || Math.abs(change(obs)) < (key[0] === 'T' ? 0.2 : key[0] === 'sea' ? 4 : key[0] === 'landRain' ? 0.5 : 0.005)) { res.none = 'It has barely changed, so there is nothing to explain.'; return res; }
    /* WS-F01: each level keeps its own evidence. The measure itself, and every measure a closer cause already cited, cannot be
       cited again one level back; a step left with nothing of its own is not a cause. And the general climate chain is never
       promoted into an immediate cause for a measure that has its own answer, which is how a rainfall sheet came to claim
       "more CO2 in the air" and "no clear cause recorded" at the same time. */
    const cited = [key[0]], push = (role, st) => {
      if (!st) return; st.role = role;
      if (st.ev) st.ev = st.ev.filter(e => e && e.path && !cited.includes(e.path[0]));
      if (!st.ev || !st.ev.length) return;
      for (const e of st.ev) cited.push(e.path[0]);
      res.steps.push(st);
    };
    if (key[0] === 'landRain') {
      const t = evHist(P, 'Global mean temperature', ['T'], n, ' °C'), sea = evHist(P, 'Sea level', ['sea'], n, ' m'), ice = evHist(P, 'Ice cover', ['ice'], n, '%'), cs = [];
      if (t && Math.abs(change(t)) >= 0.2) cs.push([t, change(t) > 0 ? 'a warmer world holds more water in the air' : 'a cooler world holds less water in the air']);
      if (sea && Math.abs(change(sea)) >= 4) cs.push([sea, change(sea) > 0 ? 'a higher sea' : 'a lower sea']);
      if (ice && Math.abs(change(ice)) >= 0.01) cs.push([ice, change(ice) > 0 ? 'more ice reflecting sunlight' : 'less ice reflecting sunlight']);
      if (cs.length) push('Immediate cause', { text: cs.map(x => x[1]).join(', '), ev: cs.map(x => x[0]) });
    } else if (key[0] === 'plants') {
      const u = underlying(P, 'plants', n, d);
      /* its own "not recorded" answer is a step with no evidence to duplicate, and it stands alone */
      if (u && u.ev && u.ev.length) push('Immediate cause', u); else if (u) { u.role = 'Immediate cause'; res.steps.push(u); }
    }
    else if (key[0] !== 'T') { const t = evHist(P, 'Global mean temperature', ['T'], n, ' °C'); if (t && Math.abs(change(t)) >= 0.2) push('Immediate cause', { text: key[0] === 'sea' ? (change(t) > 0 ? 'a warmer world: ice sheets on land melt into the sea' : 'a colder world: ice sheets on land take water from the sea') : (change(t) > 0 ? 'a warmer world melts ice' : 'a colder world freezes more'), ev: [t] }); }
    const generic = explainClimateStep(P, n);
    if (generic) { if (res.steps.some(st => (st.ev || []).length)) push('Underlying cause', generic); else if (key[0] !== 'landRain' && key[0] !== 'plants') push('Immediate cause', generic); }
    if (!res.steps.length) res.none = NONE; else delete res.none;
    return res;
  }
  function explainTown(P, id, n) {
    const nm = nameOf(P, 't' + id), obs = evHist(P, `People in ${nm}`, ['t', id, 0], n); if (!obs) return { title: nm, observation: `${nm}: not enough years recorded yet to say.`, none: NONE, steps: [] };
    const d = Math.sign(change(obs)), res = { title: `${nm} is ${Math.abs(rel(obs)) < 0.03 ? 'holding steady' : d < 0 ? 'shrinking' : 'growing'}`, observation: evText(obs), obs, steps: [] };
    if (Math.abs(rel(obs)) < 0.03) { res.none = 'Its numbers have barely changed, so there is nothing to explain.'; return res; }
    const fam = evHist(P, 'Famines in its history', ['t', id, 2], n), hung = evHist(P, 'Deaths from hunger (running count)', ['t', id, 5], n), sick = evHist(P, 'Deaths from sickness last year', ['t', id, 6], n);
    const harv = evHist(P, 'Harvest (plant growth on its land, kg C/m²)', ['t', id, 1], n), rain = evHist(P, 'Rain on its land', ['t', id, 3], n, ' mm'), temp = evHist(P, 'Temperature on its land', ['t', id, 4], n, ' °C');
    const imm = [];
    if (d < 0) { if (fam && change(fam) > 0) imm.push([fam, `famine struck ${change(fam)} time${change(fam) > 1 ? 's' : ''}`]); if (hung && change(hung) > 0) imm.push([hung, 'people died of hunger']); if (sick && sick.v1 > 0) imm.push([sick, 'sickness killed people']); }
    if (harv && Math.abs(rel(harv)) > 0.03 && Math.sign(change(harv)) === d) imm.push([harv, d < 0 ? 'smaller harvests' : 'bigger harvests']);
    if (d > 0 && fam && change(fam) === 0 && !imm.length) imm.push([fam, 'no famine in these years']);
    if (!imm.length) { res.none = NONE; return res; }
    res.steps.push({ role: 'Immediate cause', text: imm.map(x => x[1]).join('; '), ev: imm.map(x => x[0]) });
    const und = [];
    if (rain && Math.abs(rel(rain)) > 0.03) und.push([rain, change(rain) < 0 ? 'less rain on its fields' : 'more rain on its fields']);
    if (temp && Math.abs(change(temp)) >= 0.4) und.push([temp, change(temp) < 0 ? 'a colder climate there' : 'a warmer climate there']);
    res.steps.push(und.length ? { role: 'Underlying cause', text: und.map(x => x[1]).join(', '), ev: und.map(x => x[0]) } : { role: 'Underlying cause', text: 'not recorded (rain and warmth on its land did not change enough to explain it)', ev: [] });
    return res;
  }
  function explainPlant(P, id, n, fungus) {
    const key = fungus ? 'f' : 'pl', nm = nameOf(P, (fungus ? 'f' : 'p') + id), obs = evHist(P, `${nm}: share of the land`, [key, id], n, '%');
    if (!obs) return { title: nm, observation: `${nm}: not enough years recorded yet to say.`, none: NONE, steps: [] };
    const d = Math.sign(change(obs)), res = { title: `${nm} is ${Math.abs(rel(obs)) < 0.05 ? 'holding steady' : d < 0 ? 'retreating' : 'spreading'}`, observation: evText(obs), obs, steps: [] };
    if (Math.abs(rel(obs)) < 0.05) { res.none = 'Its share has barely changed, so there is nothing to explain.'; return res; }
    const u = underlying(P, 'plants', n, d); if (u && u.ev.length) { u.role = 'Immediate cause'; res.steps.push(u); }
    if (!fungus) { const herb = (H(P)[H(P).length - 1] || {}).a ? Object.keys(H(P)[H(P).length - 1].a).map(Number).filter(x => { const o = animalInfo(P, x); return o && o.land && o.diet !== 'carn'; }) : [];
      const g = evSum(P, 'Plant-eating animals on land', herb, n); if (g && Math.abs(rel(g)) > 0.03 && Math.sign(change(g)) === -d) res.steps.push({ role: res.steps.length ? 'Also' : 'Immediate cause', text: d < 0 ? 'more grazing' : 'less grazing', ev: [g] }); }
    if (!res.steps.length) res.none = NONE;
    return res;
  }

  // ---------- the cause ledger (build 61) ----------
  const LG = () => window.Ledger || null;
  /* DIR-D266 D: a world's own token. A ledger id is stable inside the world that wrote it and means nothing in another,
     where the same number may name a different event, so every subject records which world produced it and nothing is
     resolved across a replacement. The token is non-enumerable, so it never reaches a save. */
  let worldSeq = 0;
  function worldOf(P) {
    if (!P || typeof P !== 'object') return null;
    if (P.__w === undefined) { try { Object.defineProperty(P, '__w', { value: 'w' + (++worldSeq), enumerable: false, configurable: true }); } catch (e) { return null; } }
    return P.__w;
  }
  const elsewhere = (P, sub) => !!(sub && sub.w !== undefined && sub.w !== null && sub.w !== worldOf(P));
  /* one entry's recorded causes as a step: the words of each cause, and the measured ones as evidence */
  function ledgerStep(role, e) {
    const ev = [], words = [];
    for (const c of e.c || []) {
      if (c.e) continue;
      if (c.v === undefined) words.push(c.w);
      else ev.push({ kind: 'led', label: c.w, v: c.v, u: c.u || '', y: e.y, entry: e.id, f: c.f });
    }
    const text = e.text + (words.length ? ': ' + words.join('; ') : '');
    return { role, text, ev, entry: e.id };
  }
  /* the entry and, up to `depth` links back, the earlier entries it names as causes */
  function ledgerSteps(P, e, depth) {
    const L = LG(), steps = [ledgerStep('Recorded cause', e)], seen = new Set([e.id]);
    let front = [e];
    for (let d = 0; d < (depth || 2) && front.length; d++) {
      const next = [];
      for (const x of front) for (const c of x.c || []) if (c.e && !seen.has(c.e)) { seen.add(c.e); const y = L.get(P, c.e); if (y) { steps.push(ledgerStep(d === 0 ? 'Before that' : 'Earlier still', y)); next.push(y); } else steps.push({ role: 'Before that', text: (c.w || 'an earlier event') + ' (no longer in the record)', ev: [] }); }
      front = next;
    }
    return steps;
  }
  /* EXTINCT-001: the entry for a lineage's death — its own, or the group wipe that took it. The death archive records
   * the group on every record, so a descendant finds the one entry its group wrote. Past the archive's 256-record window
   * that link is gone and this returns null, and Why? falls back to what the yearly record shows. */
  function extinctionEntry(P, id) {
    const L = LG(); if (!L || !P) return null;
    const own = L.last(P, x => x.k === 'extinct' && x.p === id);
    if (own) return own;
    const ch = P.deadLines && P.deadLines.chain;
    const rec = ch && ch.find(e => e.id === id);
    const grp = rec && rec.group;
    if (!grp || grp === id) return null;
    return L.last(P, x => x.k === 'extinct' && (x.p === grp || (x.d && x.d.group === grp))) || null;
  }
  function fromLedger(P, sub, n) {
    const L = LG(); if (!L || !P || !P.ledger) return null;
    if (elsewhere(P, sub)) return null; /* an id from another world is not this world's event */
    const yr = P.year;
    if (sub.type === 'event') { const e = L.get(P, sub.id); if (!e) return null; return { title: e.text, observation: `In year ${e.y}`, steps: ledgerSteps(P, e, 3), recorded: true, told: toldOf(P, e.id) }; }
    if (sub.type === 'war') { const e = L.last(P, x => x.k === 'war' && x.d && x.d.war === sub.id); if (!e) return null; const w = (P.wars || []).find(x => x.id === sub.id);
      const end = L.last(P, x => x.k === 'peace' && x.d && x.d.war === sub.id);
      return { title: w ? w.name : e.text, observation: w ? `Since year ${w.year}: ${w.raids || 0} raid${w.raids === 1 ? '' : 's'}, ${(w.takenA || 0) + (w.takenB || 0)} town${(w.takenA || 0) + (w.takenB || 0) === 1 ? '' : 's'} taken` + (end ? `. ${end.text}.` : '') : e.text, steps: ledgerSteps(P, e, 3), recorded: true }; }
    if (sub.type === 'skill') { const e = L.last(P, x => x.k === 'learned' && x.p === sub.id && x.d && x.d.skill === sub.skill); if (!e) return null; return { title: e.text, observation: `In year ${e.y}`, steps: ledgerSteps(P, e, 2), recorded: true }; }
    if (sub.type === 'animal' || sub.type === 'plant' || sub.type === 'fungus') { const e = extinctionEntry(P, sub.id); if (!e) return null; return { title: e.text, observation: `In year ${e.y}`, steps: ledgerSteps(P, e, 1), recorded: true }; }
    if (sub.type === 'town') {
      const ev = L.all(P, x => x.t === sub.id && ['famine', 'raid', 'sack', 'conquest', 'plague', 'abandoned', 'founded', 'wonder'].includes(x.k), n || 10);
      if (!ev.length) return null;
      const base = explainTown(P, sub.id, n), steps = [];
      for (const e of ev.slice(0, 4)) steps.push(...ledgerSteps(P, e, 1));
      for (const s of base.steps || []) steps.push(Object.assign({}, s, { role: s.role === 'Immediate cause' ? 'In the yearly record' : 'Also in the yearly record' }));
      return { title: base.title || nameOf(P, 't' + sub.id), observation: base.observation || ev[0].text, steps, recorded: true };
    }
    return null;
  }
  /** Build 70: what the peoples now say of a recorded event (tellings.js), to set beside what happened. */
  function toldOf(P, id) { const Te = typeof globalThis.Tellings !== 'undefined' ? globalThis.Tellings : null; return Te && !Te.OFF.all ? Te.about(P, id) : []; }
  function explainSubject(P, sub, n) {
    n = n || 10;
    if (!P || !sub) return { title: '', none: NONE, steps: [] };
    { const r = fromLedger(P, sub, n); if (r) return r; } /* build 61: what was recorded when it happened comes first */
    /* DIR-D266 D: an id from another world, or an event with nothing left in the ledger, is not explained by whatever
       now carries that number: it is reported as not recorded, which is what is true. */
    if (sub.type === 'event' || elsewhere(P, sub)) return { title: '', observation: '', steps: [], none: UNRECORDED };
    const ex = explainInferred(P, sub, n);
    if (ex && !ex.recorded) ex.inferred = true;
    return ex;
  }
  function explainInferred(P, sub, n) {
    if (sub.type === 'animal') return explainAnimal(P, sub.id, n);
    if (sub.type === 'plant') return explainPlant(P, sub.id, n, false);
    if (sub.type === 'fungus') return explainPlant(P, sub.id, n, true);
    if (sub.type === 'town') return explainTown(P, sub.id, n);
    if (sub.type === 'climate') return explainClimate(P, n, sub.what);
    if (sub.type === 'war') { const w = (P.wars || []).find(x => x.id === sub.id) || (P.wars || []).filter(x => !x.ended).slice(-1)[0];
      if (!w) return { title: 'War', none: NONE, steps: [] };
      return { title: w.name, observation: `Since year ${w.year}: ${w.raids || 0} raid${w.raids === 1 ? '' : 's'}, ${(w.takenA || 0) + (w.takenB || 0)} town${(w.takenA || 0) + (w.takenB || 0) === 1 ? '' : 's'} taken`, steps: [{ role: 'Evidence', text: 'from the record of this war', ev: [evNow('Raids', ['wars', w.id, 'raids'], w.raids || 0), evNow('Towns taken', ['wars', w.id, 'taken'], (w.takenA || 0) + (w.takenB || 0))] }], none: 'Why it began is not recorded: the game keeps who fought and what they took, not the quarrel.' }; }
    if (sub.type === 'skill') { const a = (P.animals || []).find(x => x.id === sub.id), sk = a && a.skills[sub.skill], C = window.Culture || (typeof Culture !== 'undefined' ? Culture : null);
      const def = C && (Array.isArray(C.SKILLS) ? C.SKILLS : Object.values(C.SKILLS || {})).find(x => x.id === sub.skill);
      if (!a || !sk) return { title: 'A discovery', none: NONE, steps: [] };
      const after = def && def.after ? def.after.filter(x => a.skills[x]) : [];
      return { title: `${a.name} learned ${def ? def.name : sub.skill}`, observation: `Learned in year ${sk.year}`, steps: after.length ? [{ role: 'Immediate cause', text: `it already knew what this grows out of: ${after.map(x => { const d2 = (Array.isArray(C.SKILLS) ? C.SKILLS : Object.values(C.SKILLS)).find(y => y.id === x); return d2 ? d2.name : x; }).join(', ')}`, ev: after.map(x => evNow(`Knew ${x} since year`, ['animals', a.id, 'skills', x, 'year'], a.skills[x].year)) }] : [], none: after.length ? null : NONE }; }
    return { title: '', none: NONE, steps: [] };
  }

  // ---------- the story: what is happening now ----------
  const ORDER = ['extinction', 'collapse', 'climate', 'war', 'leap', 'settlement', 'discovery', 'ordinary'];
  const years = n => n === 1 ? '1 year' : n + ' years';
  function candidates(P) {
    const h = H(P), out = []; if (h.length < 2) return out;
    const last = h[h.length - 1], prev = h[h.length - 2], back = n => h[Math.max(0, h.length - 1 - n)];
    const yr = last.y;
    // extinction: a lineage in the record two years ago that is gone now
    const b2 = back(2);
    for (const [k, nm] of [['a', 'animal'], ['pl', 'plant'], ['f', 'fungus']]) for (const id of Object.keys(b2[k] || {})) if (!(id in (last[k] || {}))) {
      const name = nameOf(P, (k === 'pl' ? 'p' : k) + id);
      out.push({ kind: 'extinction', key: 'ext:' + k + id, text: `${name} has died out.`, sub: { type: nm, id: +id } }); }
    // collapse: an animal lineage or a town down by 40% / 25% in five years; or all animals down a quarter
    const b5 = back(5);
    for (const id of Object.keys(last.a || {})) { const p0 = b5.a && b5.a[id] && b5.a[id][0], p1 = last.a[id][0]; if (p0 > 500 && p1 < 0.6 * p0) out.push({ kind: 'collapse', key: 'col:a' + id, text: `${nameOf(P, 'a' + id)} numbers are crashing: ${fmt(p0)} → ${fmt(p1)} in ${years(yr - b5.y)}.`, sub: { type: 'animal', id: +id } }); }
    for (const id of Object.keys(last.t || {})) { const s0 = b5.t && b5.t[id] && b5.t[id][0], s1 = last.t[id][0]; if (s0 > 50 && s1 < 0.75 * s0) out.push({ kind: 'collapse', key: 'col:t' + id, text: `${nameOf(P, 't' + id)} is emptying: ${fmt(s0)} → ${fmt(s1)} people in ${years(yr - b5.y)}.`, sub: { type: 'town', id: +id } }); }
    // climate crisis
    const b10 = back(10);
    if (Math.abs(last.T - b10.T) >= 1.5) out.push({ kind: 'climate', key: 'cli:T' + Math.round(last.T), text: `The world is ${last.T > b10.T ? 'warming' : 'cooling'} fast: ${fmt(b10.T)} → ${fmt(last.T)} °C in ${years(yr - b10.y)}.`, sub: { type: 'climate', what: 'T' } });
    if (Math.abs(last.ice - b10.ice) >= 0.05) out.push({ kind: 'climate', key: 'cli:ice' + Math.round(last.ice * 20), text: `Ice is ${last.ice > b10.ice ? 'spreading' : 'retreating'}: ${Math.round(b10.ice * 100)}% → ${Math.round(last.ice * 100)}% of the surface.`, sub: { type: 'climate', what: 'ice' } });
    if (Math.abs(last.sea - b10.sea) >= 30) out.push({ kind: 'climate', key: 'cli:sea' + Math.round(last.sea / 10), text: `The sea is ${last.sea > b10.sea ? 'rising' : 'falling'}: ${fmt(b10.sea)} → ${fmt(last.sea)} m.`, sub: { type: 'climate', what: 'sea' } });
    // war
    for (const w of (P.wars || []).filter(w => !w.ended && w.year >= yr - 5)) out.push({ kind: 'war', key: 'war:' + w.id, text: `${w.name} goes on: ${w.raids || 0} raid${w.raids === 1 ? '' : 's'} so far.`, sub: { type: 'war', id: w.id } });
    // evolutionary leap: a new animal lineage
    const b3 = back(3);
    for (const id of Object.keys(last.a || {})) if (!(id in (b3.a || {}))) { const pa = (P.animals || []).find(x => x.id === +id); out.push({ kind: 'leap', key: 'leap:' + id, text: pa && pa.peopleOf ? `A new people has formed: the ${pa.name}, apart from the ${pa.peopleOf.name}.` : `A new animal has appeared: ${nameOf(P, 'a' + id)}.`, sub: pa && pa.peopleOf && window.Ledger ? (o => (o ? { type: 'event', id: o.id } : { type: 'animal', id: +id }))(window.Ledger.last(P, e => e.k === 'split' && e.p === +id)) : { type: 'animal', id: +id } }); }
    // new settlement
    for (const id of Object.keys(last.t || {})) if (!(id in (b3.t || {}))) out.push({ kind: 'settlement', key: 'set:' + id, text: `${nameOf(P, 't' + id)} was founded.`, sub: { type: 'town', id: +id } });
    // discovery: a skill learned in the last three years
    for (const a of P.animals || []) for (const [sid, sk] of Object.entries(a.skills || {})) if (sk && sk.year >= yr - 3 && sk.year <= yr && !sk.taught) out.push({ kind: 'discovery', key: 'dis:' + a.id + sid, text: `${a.name} discovered ${skillName(sid)}.`, sub: { type: 'skill', id: a.id, skill: sid } });
    // build 61: what the cause ledger recorded in the last three years (famines, towns taken or sacked, a strongman, a new sickness, great works)
    if (window.Ledger && P.ledger) for (const e of window.Ledger.all(P, x => x.k === 'prayer' || (x.k === 'belief' && x.d && x.d.belief === 'voice'), 5).slice(0, 2))
      out.push({ kind: 'collapse', key: 'voice:' + e.id, text: e.text, sub: { type: 'event', id: e.id } }); /* build 83: a people praying to you, or coming to believe in you, comes first */
    if (window.Ledger && P.ledger) for (const e of window.Ledger.all(P, x => ['famine', 'sack', 'conquest', 'turning', 'plague', 'wonder'].includes(x.k), 3).slice(0, 6))
      out.push({ kind: e.k === 'wonder' ? 'ordinary' : 'collapse', key: 'led:' + e.id, text: e.text + '.', sub: { type: 'event', id: e.id } });
    // ordinary change: the biggest relative move among the world's measures and the largest lineages
    const ord = [];
    const mv = (label, v0, v1, sub, unit) => { if (v0 && Math.abs((v1 - v0) / v0) > 0.03) ord.push({ r: Math.abs((v1 - v0) / v0), text: `${label} ${v1 > v0 ? 'rising' : 'falling'}: ${fmt(v0)}${unit || ''} → ${fmt(v1)}${unit || ''} in ${years(yr - b10.y)}.`, sub, key: 'ord:' + label }); };
    mv('Plant cover', b10.plants, last.plants, { type: 'climate', what: 'plants' });
    mv('Rain on land', b10.landRain, last.landRain, { type: 'climate', what: 'rain' }, ' mm');
    for (const id of Object.keys(last.a || {})) if (b10.a && b10.a[id]) mv(nameOf(P, 'a' + id) + ' numbers', b10.a[id][0], last.a[id][0], { type: 'animal', id: +id });
    for (const id of Object.keys(last.t || {})) if (b10.t && b10.t[id]) mv('People in ' + nameOf(P, 't' + id), b10.t[id][0], last.t[id][0], { type: 'town', id: +id });
    ord.sort((a, b) => b.r - a.r); for (const o of ord.slice(0, 3)) out.push({ kind: 'ordinary', key: o.key, text: o.text, sub: o.sub });
    out.forEach(c => (c.rank = ORDER.indexOf(c.kind)));
    return out.sort((a, b) => a.rank - b.rank);
  }
  function skillName(id) { const C = window.Culture || null, L = C ? (Array.isArray(C.SKILLS) ? C.SKILLS : Object.values(C.SKILLS || {})) : []; const d = L.find(x => x.id === id); return d ? d.name.toLowerCase() : id; }

  // ---------- the strip ----------
  const COOL = 30000; let cur = null, curAt = 0; const shown = new Map();
  function pick(P, force) {
    const now = performance.now(), cs = candidates(P);
    if (cur && !force && now - curAt < COOL) { const still = cs.find(c => c.key === cur.key); if (still) cur = still; return cur; } /* one subject at most every 30 s */
    for (const [k, t] of shown) if (now - t > 600000) shown.delete(k); /* a subject may come back after ten minutes */
    const next = cs.find(c => !shown.has(c.key) && (!cur || c.key !== cur.key));
    if (next) { cur = next; curAt = now; shown.set(next.key, now); }
    else if (cur && !cs.find(c => c.key === cur.key)) cur = null;
    return cur;
  }
  let strip = null, ov = null;
  function build() {
    const time = document.querySelector('.fr-time'); if (!time) return false;
    strip = document.createElement('button'); strip.type = 'button'; strip.className = 'fr-story'; strip.setAttribute('aria-live', 'polite'); strip.hidden = true;
    strip.addEventListener('click', () => { if (cur) show(cur.sub, cur.text); });
    time.appendChild(strip); return true;
  }
  function tick() {
    const P = window.__planet; if (!P || document.hidden) return;
    if (!strip && !build()) return;
    const c = pick(P); strip.hidden = !c; if (c) { strip.textContent = c.text; strip.dataset.kind = c.kind; }
    const st = document.getElementById('stage'), h = c ? strip.offsetHeight + 4 : 0; if (st && st.dataset.st !== String(h)) { st.dataset.st = h; st.style.setProperty('--st', h + 'px'); } /* the cards under the time row move down to make room */
    window.__story = c;
  }
  // ---------- the Why? sheet ----------
  function render(ex, lead) {
    let h = `<div class="st-head"><h3>${esc(ex.title || 'Why?')}</h3><button type="button" class="st-close" aria-label="Close">Close</button></div>`;
    const showLead = lead && lead !== ex.title;
    if (showLead && !ex.observation) h += '<b>What happened</b>';
    if (showLead) h += `<p class="st-lead">${esc(lead)}</p>`;
    if (ex.observation) h += `<div class="st-step"><b>What happened</b><span>${esc(ex.observation)}</span></div>`;
    h += '<h4>What we know</h4>';
    for (const s of ex.steps || []) h += `<div class="st-step"><b>${esc(s.role)}</b><span>${esc(s.text)}</span>${(s.ev || []).length ? '<ul>' + s.ev.map(e => `<li>${esc(evText(e))}</li>`).join('') + '</ul>' : ''}</div>`;
    for (const t of ex.told || []) h += `<div class="st-step st-told"><b>What the ${esc(t.people)} say</b><span>“${esc(t.now)}”</span>${t.changes.length ? '<ul>' + t.changes.map(c => `<li>${esc('in the retelling, ' + c)}</li>`).join('') + '</ul>' : ''}</div>`; /* build 70 */
    if (ex.none) h += `<p class="st-none">${esc(ex.none)}</p>`;
    if (ex.recorded) h += '<p class="st-foot">Recorded when it happened. The yearly record adds context.</p>';
    else if (ex.inferred && !ex.none && ex.steps?.length && H(window.__planet).length)
      h += '<p class="st-foot">Inferred from the yearly record. No cause was written down at the time.</p>';
    if (window.__journalFromWhy && document.querySelector('#stage.ls-phone'))
      h += '<h4>What to check next</h4><button type="button" class="st-journal">Open Journal</button>';
    return h;
  }
  function show(sub, lead) {
    const P = window.__planet, ex = explainSubject(P, sub);
    if (!ov) { ov = document.createElement('div'); ov.className = 'st-why'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', 'Why?'); (document.getElementById('stage') || document.body).appendChild(ov);
      ov.addEventListener('click', e => {
        if (e.target.closest('.st-journal')) {
          const last = window.__lastWhy;
          ov.hidden = true;
          window.__journalFromWhy(last?.ex.recorded ? last.sub : null);
          return;
        }
        if (e.target === ov || e.target.closest('.st-close')) ov.hidden = true; }); }
    const display = elsewhere(P, sub) ? { ...ex, none: 'This subject belongs to another world. Its record is unavailable here.' }
      : sub?.type === 'event' && !ex.recorded ? { ...ex, none: 'This event is no longer available in the cause ledger.' } : ex;
    ov.innerHTML = `<div class="st-card">${render(display, lead)}</div>`; if (window.__restInspect) window.__restInspect(); ov.hidden = false;
    window.__lastWhy = { sub, ex };
    return ex;
  }
  /* a banner's text → what it is about */
  function subjectForText(P, text) {
    const t = String(text || ''), find = (k, L) => { for (const x of L || []) if (x.name && t.includes(x.name)) return x; return null; };
    if (window.Ledger && P && P.ledger) { /* build 61: a banner about something the ledger recorded opens that entry */
      const KW = { famine: /famine|hunger|starv/i, raid: /raid/i, sack: /sack/i, conquest: /conquer|taken|took/i, war: /\bwar\b/i, peace: /\bwar\b.*ended|ended/i, turning: /strongman|seized power|turned back/i, plague: /sickness|plague|fever/i, abandoned: /abandon/i, founded: /founded|settled/i, wonder: /resolved to raise|finished|ruin/i, learned: /learn|discover/i, extinct: /died out/i };
      const e = window.Ledger.last(P, x => KW[x.k] && KW[x.k].test(t) && ((x.tn && t.includes(x.tn)) || (x.pn && t.includes(x.pn))), 3);
      if (e && e.k !== 'war' && e.k !== 'peace') return { type: 'event', id: e.id };
    }
    if (/global temperature|warming|cooling/i.test(t)) return { type: 'climate', what: 'T' };
    if (/\bsea (fell|rose)|ice sheets/i.test(t)) return { type: 'climate', what: 'sea' };
    if (/\bwar\b|raid|sacked|besieged/i.test(t)) { const w = (P.wars || []).filter(x => t.includes(x.an) || t.includes(x.bn)).slice(-1)[0] || (P.wars || []).filter(x => !x.ended).slice(-1)[0]; return w ? { type: 'war', id: w.id } : null; }
    const town = find('t', P.settlements); if (town && /famine|hunger|starv|short of food|emptied|abandoned|founded|settled|city|grew/i.test(t)) return { type: 'town', id: town.id };
    if (/died out|extinct|wiped out/i.test(t)) { let best = null; for (const k of Object.keys(P.histNames || {})) { const nm = P.histNames[k]; if ('apf'.includes(k[0]) && nm && t.includes(nm) && (!best || nm.length > best[1].length)) best = [k, nm]; } if (best) return { type: best[0][0] === 'a' ? 'animal' : best[0][0] === 'p' ? 'plant' : 'fungus', id: +best[0].slice(1) }; }
    const a = find('a', P.animals); if (a) { const sk = Object.keys(a.skills || {}).find(s => t.toLowerCase().includes(skillName(s))); if (sk && /learn|discover|took up|found out/i.test(t)) return { type: 'skill', id: a.id, skill: sk }; return { type: 'animal', id: a.id }; }
    const pl = find('p', P.species); if (pl) return { type: 'plant', id: pl.id };
    const fu = find('f', P.fungi); if (fu) return { type: 'fungus', id: fu.id };
    if (town) return { type: 'town', id: town.id };
    return null;
  }
  function whyForText(text) { const P = window.__planet, sub = subjectForText(P, text); if (!sub) { return showNone(text); } return show(sub, text); }
  /* DIR-D262 D: a recorded event is opened by its own stable ledger id. Two events whose words are identical are still two
     events, so nothing here ever maps words back to a subject — the id decides, and only the id. */
  function whyById(id, lead, w) {
    const P = window.__planet, e = (window.Ledger && window.Ledger.get) ? window.Ledger.get(P, +id) : null;
    if (!e || (w !== undefined && w !== null && w !== worldOf(P))) return showUnrecorded(lead);
    return show({ type: 'event', id: e.id, w: worldOf(P) }, lead || e.text);
  }
  /* nothing was recorded for this when it happened: say so with those words rather than inventing a cause */
  function showUnrecorded(text) {
    const ex = { title: 'Why?', observation: text, steps: [], none: UNRECORDED };
    if (!ov) show(null);
    ov.innerHTML = `<div class="st-card">${render(ex)}</div>`; if (window.__restInspect) window.__restInspect(); ov.hidden = false;
    window.__lastWhy = { sub: null, ex };
    return ex;
  }
  function showNone(text) { const ex = { title: 'Why?', observation: text, steps: [], none: NONE }; if (!ov) show(null); ov.innerHTML = `<div class="st-card">${render(ex)}</div>`; if (window.__restInspect) window.__restInspect(); ov.hidden = false; window.__lastWhy = { sub: null, ex }; return ex; }

  // ---------- Why? buttons on cards and readouts; ground taps ----------
  function decorate() {
    const head = $('ochead'), s = window.__sys && __sys();
    if (head && s && s.orgId && !head.querySelector('.st-wb')) { const b = document.createElement('button'); b.type = 'button'; b.className = 'st-wb'; b.textContent = 'Why?'; b.setAttribute('aria-label', 'Why is this lineage rising or falling?');
      b.addEventListener('click', ev => { ev.stopPropagation(); const P = window.__planet, id = __sys().orgId, type = (P.animals || []).some(a => a.id === id) ? 'animal' : (P.fungi || []).some(f => f.id === id) ? 'fungus' : (P.species || []).some(p => p.id === id) ? 'plant' : (P.histNames && P.histNames['a' + id] ? 'animal' : 'plant'); show({ type, id }); });
      head.appendChild(b); }
    const leg = $('legend');
    if (leg && s && s.view === 'town' && s.townId && !leg.querySelector('.st-wb')) { const b = document.createElement('button'); b.type = 'button'; b.className = 'st-wb'; b.textContent = 'Why?'; b.setAttribute('aria-label', 'Why is this town growing or shrinking?');
      b.addEventListener('click', ev => { ev.stopPropagation(); show({ type: 'town', id: __sys().townId }); }); const back = leg.querySelector('[data-townback]'); (back ? back.parentNode : leg).insertBefore(b, back ? back.nextSibling : null); }
  }
  new MutationObserver(decorate).observe(document.body, { subtree: true, childList: true });
  document.addEventListener('click', ev => { const r = ev.target.closest && ev.target.closest('[data-why]'); if (!r) return; const w = r.dataset.why; show({ type: 'climate', what: w === 'temp' ? 'T' : w }); });
  /* ground taps: what was drawn under the finger opens its own card */
  function groundTap(ev) {
    const s = window.__sys && __sys(); if (!s || s.view !== 'ground' || !window.Ground || !Ground.hit) return;
    const cv = $('map'), r = cv.getBoundingClientRect(), x = (ev.clientX - r.left) * (cv.width / r.width), y = (ev.clientY - r.top) * (cv.height / r.height), h = Ground.hit(x, y);
    window.__lastGroundTap = h;
    if (!h) return;
    if (h.kind === 'town' && window.__openTown) window.__openTown(h.id); else if (window.__openOrg) window.__openOrg(h.id);
  }
  function hookMap() { const cv = $('map'); if (!cv) { setTimeout(hookMap, 300); return; } let down = null;
    cv.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; });
    cv.addEventListener('pointerup', e => { if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 8 && performance.now() - down.t < 500) groundTap(e); down = null; }); }
  hookMap();
  /* a one-time note on how star systems are simplified */
  let noted = false; try { noted = localStorage.getItem('spore2.noteSystem') === '1'; } catch (e) {}
  window.__onViewStory = v => { if (v === 'system' && !noted && window.__banner) { noted = true; try { localStorage.setItem('spore2.noteSystem', '1'); } catch (e) {} window.__banner('Star systems here are simplified: orbits are spaced for play (distances about ×1.45) and planets do not pull on each other.', 'info'); } };
  setInterval(() => { if (window.__fingerBusy && window.__fingerBusy()) return; const s = window.__sys && __sys(); if (s && window.__onViewStory) { if (s.view !== tick.v) { tick.v = s.view; window.__onViewStory(s.view); } } }, 700);

  setInterval(() => { if (window.__fingerBusy && window.__fingerBusy()) return; tick(); }, 1500);
  window.Story = { candidates, explain: explainSubject, fromLedger, show, whyForText, whyById, worldOf, showNone, showUnrecorded, subjectForText, pick, evText, get, H, tick, reset: () => { cur = null; curAt = 0; shown.clear(); } };
})();
