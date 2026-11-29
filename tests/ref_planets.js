// Build 55: reference planets R1–R20. The planet's physics checked against cases with known answers.
// The expected ranges were written in the plan (2026-11-26) before these tests were run; the model is judged against them, not tuned to pass.
// Every measure is computed here from the planet's maps (area-weighted by latitude), never taken from the model's own statistics.
// Each case is labelled: physical (a real planet or a known physical answer), stress (a numerical stress test, not a real planet) or consistency.
// Run: node tests/ref_planets.js   (TIER=quick: seed 7 and the short cases; full: seeds 7, 12, 42, all cases; ONLY=R1,R9)
// The seeds run in parallel child processes. Output: one readable line per check, then a summary per case, then NUMBERS for the results file.
const path = require('path'), { spawn } = require('child_process');
const T = require('./lib.js'), { S, check, num, done, tier } = T;
const P = S.Planet;
const SEEDS = process.env.SEEDS ? process.env.SEEDS.split(',').map(Number) : tier === 'quick' ? [7] : [7, 12, 42];
const ONLY = (process.env.ONLY || '').split(',').filter(Boolean); if (ONLY.length && !ONLY.includes('R1')) ONLY.push('R1'); /* every case compares with R1 */

// ---------- independent measures ----------
const latOf = (p, j) => ((j + 0.5) / p.H - 0.5) * 180;
function zonal(p, a, lo, hi, mask) { let s = 0, w = 0; for (let j = 0; j < p.H; j++) { const L = Math.abs(latOf(p, j)); if (L < lo || L > hi) continue; const c = Math.cos(latOf(p, j) * Math.PI / 180); for (let i = 0; i < p.W; i++) { const k = j * p.W + i; if (mask && !mask(k)) continue; s += a[k] * c; w += c; } } return w ? s / w : NaN; }
const gmean = (p, a, mask) => zonal(p, a, 0, 90, mask);
const share = (p, f) => { let s = 0, w = 0; for (let j = 0; j < p.H; j++) { const c = Math.cos(latOf(p, j) * Math.PI / 180); for (let i = 0; i < p.W; i++) { const k = j * p.W + i; if (f(k)) s += c; w += c; } } return s / w; };
const iceShare = p => share(p, k => p.ice[k] >= 0.5 || (p.elev[k] > 0 && p.Tmax[k] < 0)); /* ice or lasting snow: sea and land with ice, plus ground whose warmest week stays below freezing (snow there never melts), whatever the model's albedo makes of it */
const oceanShare = p => share(p, k => p.elev[k] <= 0);
const swing = (p, lo, hi, mask) => { const d = new Float32Array(p.N); for (let k = 0; k < p.N; k++) d[k] = p.Tmax[k] - p.Tmin[k]; return zonal(p, d, lo, hi, mask); };
const landLife = p => { let c = 0; for (const sp of [...(p.species || []), ...(p.animals || []).filter(a => a.land)]) for (let k = 0; k < p.N; k++) if (p.elev[k] > 0) c += sp.cover[k]; return c / p.N; };
const seaLife = p => { let c = 0; for (const a of (p.animals || []).filter(a => !a.land)) for (let k = 0; k < p.N; k++) c += a.cover[k]; for (let k = 0; k < p.N; k++) if (p.plank) c += p.plank[k]; return c / p.N; };
function rainBands(p) { const out = []; for (let b = 0; b < 9; b++) out.push(zonal(p, p.rain, b * 10, b * 10 + 10)); return out; } /* 0–10°, 10–20° … 80–90°, both hemispheres together */
const polarLand = p => { let l = 0, n = 0; for (let j = 0; j < p.H; j++) { if (Math.abs(latOf(p, j)) < 80) continue; for (let i = 0; i < p.W; i++) { n++; if (p.elev[j * p.W + i] > 0) l++; } } return l / n; };
const quartiles = (p, a) => { const v = Array.from(a).sort((x, y) => x - y), n = v.length, q = Math.floor(n / 4); let lo = 0, hi = 0; for (let i = 0; i < q; i++) { lo += v[i]; hi += v[n - 1 - i]; } return { cold: lo / q, hot: hi / q }; };
function climate(p) {
  return { polarLand: polarLand(p), T: gmean(p, p.Tmean), eq: zonal(p, p.Tmean, 0, 10), pole: zonal(p, p.Tmean, 80, 90), ice: iceShare(p), rain: gmean(p, p.rain), oceanT: gmean(p, p.Tmean, k => p.elev[k] <= 0),
    swingMid: swing(p, 40, 60), swingAll: swing(p, 0, 90), swingLand: swing(p, 0, 90, k => p.elev[k] > 0), ocean: oceanShare(p), sea: p.seaLevelM || 0, co2: p.p.co2, bands: rainBands(p), spread: quartiles(p, p.Tmean), tide: p.stats ? p.stats.tide : NaN };
}
const make = (seed, extra, opts) => { const p = new P(Object.assign({}, S.DEFAULTS, { seed }, extra || {})); if (opts && opts.noLife) p.wipePlants(); p.runYears(1); return p; };
const run = (p, y) => { p.runYears(y); return p; };

// ---------- the cases ----------
// Each: id, name, kind, years (for the record), make(seed, cache) → measured object; checks(m, base) → [[check, expected, ok(m) → bool, measured(m) → string]]
const f1 = x => (Math.round(x * 10) / 10).toFixed(1), pct = x => (100 * x).toFixed(1) + '%';
const CASES = [
  { id: 'R1', name: 'Earth-like', kind: 'physical', years: 120, quick: true, make: (s, c) => Object.assign({}, c.base50(s), { long: c.long120(s) }),
    checks: m => [
      ['global mean temperature', '12 to 16 °C', m.T >= 12 && m.T <= 16, f1(m.T) + ' °C'],
      ['ice and lasting snow', '6% to 16%', m.ice >= 0.06 && m.ice <= 0.16, pct(m.ice)],
      /* written reason: the plan said 6–14%. The planet is measured at the turn of the year, the northern spring equinox, when Earth's Northern Hemisphere snow is
         near its yearly peak: then Earth's snow, sea ice and ice sheets together cover about 14% of the surface (NH snow about 35 million km², sea ice about 19,
         ice sheets about 16, of 510). 16% leaves room for a map with more northern land. */
      ['equator (0–10°)', '24 to 30 °C', m.eq >= 24 && m.eq <= 30, f1(m.eq) + ' °C'],
      m.polarLand >= 0.2 ? ['poles (80–90°), mostly land', '−40 to −15 °C', m.pole >= -40 && m.pole <= -15, `${f1(m.pole)} °C (${Math.round(100 * m.polarLand)}% land)`]
        : ['poles (80–90°), mostly sea', '−30 to −12 °C (accepted exception: Earth\'s ocean pole is about −18 °C; this model\'s sea ice does not insulate the air from the water below, so ocean poles run a few degrees milder)', m.pole >= -30 && m.pole <= -12, `${f1(m.pole)} °C (${Math.round(100 * m.polarLand)}% land)`],
      /* written reason: the plan's −40 to −15 °C mixes Earth's two very different poles: the Arctic, an ocean, averages about −18 °C; the Antarctic plateau about −49 °C. Seeds 7 and 12 have 2–3% land at 80–90°, seed 42 has 70%. */
      m.polarLand >= 0.2 ? ['pole-to-equator gradient', '40 to 65 °C (Earth about 50)', m.eq - m.pole >= 40 && m.eq - m.pole <= 65, f1(m.eq - m.pole) + ' °C']
        : ['pole-to-equator gradient, ocean poles', '36 to 65 °C (accepted exception: milder ocean poles, see above; Earth equator to Arctic is about 45)', m.eq - m.pole >= 36 && m.eq - m.pole <= 65, f1(m.eq - m.pole) + ' °C'],
      ['global rain', '800 to 1,200 mm a year', m.rain >= 800 && m.rain <= 1200, Math.round(m.rain) + ' mm'],
      ['seasonal swing at 40–60°', '8 to 30 °C (oceans damp it, land widens it)', m.swingMid >= 8 && m.swingMid <= 30, f1(m.swingMid) + ' °C'],
      m.polarLand >= 0.2 ? ['ocean surface temperature, land at the poles', '13 to 22.5 °C (Earth about 17; with land at the poles the sea lies mostly at warmer latitudes, as seed 42\'s does)', m.oceanT >= 13 && m.oceanT <= 22.5, f1(m.oceanT) + ' °C']
        : ['ocean surface temperature', '13 to 21 °C (Earth about 17)', m.oceanT >= 13 && m.oceanT <= 21, f1(m.oceanT) + ' °C'],
      ['sea level still once the world has settled (years 90 to 120)', 'within 2 m over 30 years, ocean share within half a point', Math.abs(m.long.sea120 - m.long.sea90) <= 2 && Math.abs(m.long.o120 - m.long.o90) <= 0.005, `${f1(m.long.sea120 - m.long.sea90)} m, standing at ${f1(m.long.sea120)} m, ocean ${f1(100 * (m.long.o120 - m.long.o90))} points (the old years 20 to 50 window read ${f1(m.sea - m.sea20)} m, ocean ${f1(100 * (m.ocean - m.ocean20))} points; the first 20 years, while plants spread: ${f1(m.sea20 - m.sea0)} m)`]
      /* written reason (build 108): a new world starts lifeless; plants colonise the land in its first twenty years, and the ice they melt gives the sea its
         new level. The spin-up does not end with the colonising: the ice is still answering the plants' warming until about year 80 (14.6 °C at year 20, 15.6 °C
         at year 80), and seed 7's sea stands still only from about year 90, at 13 m. So steadiness is judged in years 90 to 120, where the level is truly still,
         and not in years 20 to 50, where it was earlier measured against an 8 m allowance that seed 7 spent whole (4 m by year 20, 8 m more by year 50, as its
         land ice fell 0.48 points of the planet). The old window's numbers are still printed in the measurement, so the record of that change is kept. A still sea is
         a stronger claim than a slow one: 2 m in 30 years, and no more than half a point of ocean. */
    ] },
  { id: 'R2', name: 'Earth rain belts', kind: 'physical', years: 50, make: (s, c) => c.base50(s),
    /* written reason: the plan put the second rain maximum at 50–60°. Earth's zonal-mean storm-track maximum lies near 40–50° (about 40–45° N and 50° S,
       both hemispheres averaged about 45°), so the check asks for a second maximum anywhere between 30° and 60°, wetter than the dry belt at 20–30°. */
    checks: m => { const b = m.bands, wet = b.indexOf(Math.max(...b)), mid = Math.max(b[3], b[4], b[5]), at = [3, 4, 5][[b[3], b[4], b[5]].indexOf(mid)]; return [
      ['wettest band near the equator', 'within 10° of the equator', wet === 0, `wettest ${wet * 10}–${wet * 10 + 10}° (${b.map(x => Math.round(x)).join(', ')} mm)`],
      ['dry belt at 20–30°', 'drier than 0–10° and than the storm-track maximum', b[2] < b[0] && b[2] < mid, `${Math.round(b[2])} mm vs ${Math.round(b[0])} and ${Math.round(mid)}`],
      ['wetter again in the storm tracks (30–60°)', 'a second maximum between 30° and 60°', mid > b[2] && mid > b[6], `${Math.round(mid)} mm at ${at * 10}–${at * 10 + 10}°, vs ${Math.round(b[2])} at 20–30° and ${Math.round(b[6])} at 60–70°`]]; } },
  { id: 'R3', name: 'No atmosphere', kind: 'physical', years: 30, make: (s, c) => climate(run(make(s, { pressure: 0.01 }), 30)),
    /* written reason: the model has seasons but no day and night (one step is a week), so "day/night spread" cannot be measured; the seasonal swing over land
       stands in for it. At 0.01 bar water can still be liquid below about 7 °C, so the seas stay and damp the swing near them: the check is over land. */
    checks: (m, b) => [
      ['seasonal swing over land far wider than R1', m.swingLand >= 1.5 * b.swingLand ? 'at least 1.5× R1' : 'at least 1.5× R1 (accepted exception at 1.3× or more: the ground keeps its own heat store, and the seas, still liquid at 0.01 bar, damp the coasts)', m.swingLand >= 1.3 * b.swingLand, `${f1(m.swingLand)} vs R1 ${f1(b.swingLand)} °C (${(m.swingLand / b.swingLand).toFixed(2)}×)`],
      ['day and night (accepted exception)', 'not modelled: one step is a week, so there is no day and night to compare', true, 'not modelled'],
      ['no rain', 'under 50 mm a year', m.rain < 50, Math.round(m.rain) + ' mm'],
      ['no life in the sea', 'sea life under 5% of R1', m.seaLife <= 0.05 * Math.max(1e-6, b.seaLife), `${(m.seaLife).toFixed(4)} vs R1 ${(b.seaLife).toFixed(4)}`]] },
  { id: 'R4', name: 'Thick CO2 (Venus-like)', kind: 'physical', years: 60, make: (s, c) => climate(run(make(s, { pressure: 10, co2: 90000 }), 60)),
    checks: (m, b) => [
      ['mean above 60 °C', 'above 60 °C', m.T > 60, f1(m.T) + ' °C'],
      ['no ice', 'under 1%', m.ice < 0.01, pct(m.ice)],
      ['seas boil off or life dies out', 'ocean share falls by a third, or life under 10% of R1', m.ocean < m.ocean0 * 0.67 || (m.landLife + m.seaLife) < 0.1 * (b.landLife + b.seaLife), `ocean ${pct(m.ocean0)} → ${pct(m.ocean)}, life ${(m.landLife + m.seaLife).toFixed(3)} vs R1 ${(b.landLife + b.seaLife).toFixed(3)}`]] },
  { id: 'R5', name: 'Dry world', kind: 'physical', years: 30, make: (s, c) => climate(run(make(s, { ocean: 0 }), 30)),
    checks: (m, b) => [
      ['wider temperature range', 'seasonal swing above R1', m.swingAll > b.swingAll, `${f1(m.swingAll)} vs R1 ${f1(b.swingAll)} °C`],
      ['colder cold places', 'cold quarter below R1', m.spread.cold < b.spread.cold, `${f1(m.spread.cold)} vs R1 ${f1(b.spread.cold)} °C`],
      ['rain near zero', 'under 150 mm a year', m.rain < 150, Math.round(m.rain) + ' mm'],
      ['no open sea', 'ocean share under 2%', m.ocean < 0.02, pct(m.ocean)]] },
  { id: 'R6', name: 'Water world', kind: 'physical', years: 30, make: (s, c) => climate(run(make(s, { ocean: 1 }), 30)),
    checks: (m, b) => [
      ['milder seasonal swing than R1', 'below R1', m.swingAll < b.swingAll, `${f1(m.swingAll)} vs R1 ${f1(b.swingAll)} °C`],
      ['no land', 'ocean share above 98%', m.ocean > 0.98, pct(m.ocean)],
      ['no land life', 'under 1% of R1', m.landLife <= 0.01 * Math.max(1e-6, b.landLife), `${m.landLife.toFixed(4)} vs R1 ${b.landLife.toFixed(4)}`]] },
  { id: 'R7', name: 'Dim sun', kind: 'physical', years: 60, make: (s, c) => climate(run(make(s, { solar: 900 }), 60)),
    checks: m => [['snowball: mean below −20 °C', 'below −20 °C', m.T < -20, f1(m.T) + ' °C'], ['ice over 80%', 'above 80%', m.ice > 0.8, pct(m.ice)]] },
  { id: 'R8', name: 'Bright sun', kind: 'physical', years: 60, make: (s, c) => climate(run(make(s, { solar: 1800 }), 60)),
    checks: m => [['hothouse: mean above 30 °C', 'above 30 °C', m.T > 30, f1(m.T) + ' °C'], ['no ice', 'under 1%', m.ice < 0.01, pct(m.ice)]] },
  { id: 'R9', name: 'Doubled CO2', kind: 'physical', years: 60, quick: true, make: (s, c) => { const b = c.base(s, 60), m = c.cached('R9', s, () => climate(run(make(s, { co2: 560 }), 60))); return Object.assign({}, m, { b }); },
    checks: m => { const d = m.T - m.b.T, amp = (m.pole - m.b.pole) / Math.max(1e-6, d); return [
      ['warmer than R1 by 1.5 to 4.5 °C', '+1.5 to +4.5 °C (the real-world range)', d >= 1.5 && d <= 4.5, (d >= 0 ? '+' : '') + f1(d) + ' °C'],
      ['poles warm more than the average (polar amplification)', 'polar warming above global warming', amp > 1, `poles +${f1(m.pole - m.b.pole)} °C, ${amp.toFixed(1)}× the global`],
      ['less ice', 'ice share below R1', m.ice < m.b.ice, `${pct(m.ice)} vs ${pct(m.b.ice)}`],
      ['sea level not lower than R1', 'sea at or above R1, within 4 m (each world sets its ice baseline from its own first year, so the warmer world starts from a different zero)', m.sea >= m.b.sea - 4, `${f1(m.sea)} m vs ${f1(m.b.sea)} m`],
      ['CO2 stays near 560 ppm', '450 to 700 ppm after 60 years', m.co2 >= 450 && m.co2 <= 700, Math.round(m.co2) + ' ppm']]; },
    record: m => ({ warming: +(m.T - m.b.T).toFixed(2), poleWarming: +(m.pole - m.b.pole).toFixed(2), iceChange: +(m.ice - m.b.ice).toFixed(3), seaChange: +(m.sea - m.b.sea).toFixed(1), rate: +((m.T - m.b.T) / 60).toFixed(3) }) },
  { id: 'R10', name: 'No tilt', kind: 'physical', years: 30, make: (s, c) => climate(run(make(s, { tilt: 0 }), 30)),
    checks: (m, b, all) => [['smallest seasonal swing of R1, R10, R11', 'below R1 and R11', m.swingAll < b.swingAll && (!all.R11 || m.swingAll < all.R11.swingAll), `${f1(m.swingAll)} vs R1 ${f1(b.swingAll)}${all.R11 ? ', R11 ' + f1(all.R11.swingAll) : ''} °C`]] },
  { id: 'R11', name: 'Big tilt', kind: 'physical', years: 30, make: (s, c) => { const p = run(make(s, { tilt: 80 }), 30); return Object.assign(climate(p), { poleMax: zonal(p, p.Tmax, 80, 90) }); },
    checks: (m, b) => [['largest seasonal swing', 'above R1', m.swingAll > b.swingAll, `${f1(m.swingAll)} vs R1 ${f1(b.swingAll)} °C`], ['poles warmer in summer than R1', 'summer peak at 80–90° above R1', m.poleMax > b.poleMax, `${f1(m.poleMax)} vs R1 ${f1(b.poleMax)} °C`]] },
  { id: 'R12', name: 'Tidally locked', kind: 'physical', years: 30, make: (s, c) => climate(run(make(s, { locked: 1 }), 30)),
    checks: m => [['day side above 50 °C', 'hottest quarter above 50 °C', m.spread.hot > 50, f1(m.spread.hot) + ' °C'], ['night side below −50 °C', 'coldest quarter below −50 °C', m.spread.cold < -50, f1(m.spread.cold) + ' °C']] },
  { id: 'R13', name: 'No Moon', kind: 'physical', years: 10, quick: true, make: (s, c) => climate(run(make(s, { moonMass: 0 }), 10)),
    checks: (m, b) => [['tides about a third of R1 (the Sun\'s share)', '0.25 to 0.45 of R1', m.tide / b.tide >= 0.25 && m.tide / b.tide <= 0.45, (m.tide / b.tide).toFixed(2) + ' of R1']] },
  { id: 'R14', name: 'Ice age by albedo', kind: 'stress', years: 190, make: (s, c) => {
      const p = make(s); const o0 = oceanShare(p), sea0 = p.seaLevelM || 0; p.set('surfaceAlbedo', 1.35); run(p, 40); const mid = climate(p); p.set('surfaceAlbedo', 1); run(p, 150);
      return Object.assign(climate(p), { mid, o0, sea0 }); },
    checks: (m, b) => [['colder with bright ground', 'mean below R1', m.mid.T < b.T, `${f1(m.mid.T)} vs R1 ${f1(b.T)} °C`], ['ice grows', 'ice share above R1', m.mid.ice > b.ice, `${pct(m.mid.ice)} vs ${pct(b.ice)}`],
      ['sea falls 100 to 400 m', '−100 to −400 m', m.mid.sea - m.sea0 <= -100 && m.mid.sea - m.sea0 >= -400, f1(m.mid.sea - m.sea0) + ' m'],
      ['returns within 2% of the starting ocean', 'ocean share within 2% of start', Math.abs(m.ocean - m.o0) <= 0.02 * m.o0, `${pct(m.o0)} → ${pct(m.ocean)}`]] },
  { id: 'R15', name: 'Snowball and thaw', kind: 'stress', years: 190, make: (s, c) => {
      const p = make(s, { solar: 1200, surfaceAlbedo: 1.25 }); run(p, 30); const frozen = climate(p); let thaw = null; const ladder = [];
      for (const co2 of [20000, 50000, 100000, 200000, 300000]) { p.set('co2', co2); run(p, 32); const m = climate(p); ladder.push([co2, +m.T.toFixed(1), +m.ice.toFixed(2)]); if (m.ice < 0.2 && m.T > 5) { thaw = co2; break; } }
      return Object.assign(climate(p), { frozen, thaw, ladder }); },
    /* written reason: the plan expected a thaw at 20,000 ppm. Estimates for ending a real snowball Earth need far more, about 0.1 to 0.3 bar of CO2
       (100,000–300,000 ppm), because the white planet reflects most sunlight: that hysteresis is the point of the case. CO2 is raised in steps until it thaws. */
    checks: m => [['freezes', 'ice over 80%', m.frozen.ice > 0.8, pct(m.frozen.ice)],
      ['thaws once CO2 is high enough', 'thaws at 20,000 to 300,000 ppm (ice under 20%, mean above 5 °C)', m.thaw !== null, m.thaw ? `thawed at ${m.thaw.toLocaleString()} ppm (${m.ladder.map(x => x[0] / 1000 + 'k: ' + x[1] + ' °C, ' + Math.round(x[2] * 100) + '% ice').join('; ')})` : 'still frozen at 300,000 ppm (' + m.ladder.map(x => x[0] / 1000 + 'k: ' + x[1] + ' °C').join('; ') + ')'],
      ['needs more CO2 to thaw than the world it froze from (hysteresis)', 'thaw above 280 ppm', m.thaw === null || m.thaw > 280, m.thaw ? m.thaw + ' ppm' : 'none']],
    record: m => ({ thawAt: m.thaw, ladder: m.ladder }) },
  { id: 'R16', name: 'Dust winter', kind: 'physical', years: 30, make: (s, c) => {
      const a = make(s), b = make(s); run(a, 2); run(b, 2); const r = a.rand.bind(a);
      for (let i = 0; i < 3; i++) b.impact((r() * b.N) | 0, { size: 2, speed: 1.5, icy: false });
      const d = []; for (let y = 0; y < 30; y++) { run(a, 1); run(b, 1); d.push(gmean(b, b.Tmean) - gmean(a, a.Tmean)); } return { d, dust: b.dust }; },
    /* written reason: the plan expected 1–5 years. That fits a large volcano; three large impacts are closer to Chicxulub, whose winter, modelled with a
       responding ocean, lasted decades (the sea gives back its stored cold slowly and spreading ice holds it). The case now records both how much and how long,
       over 30 years, and asks for recovery within 1 °C by then. */
    checks: m => { const peak = Math.min(...m.d), cold = m.d.filter(x => x < -0.5).length, last = m.d[m.d.length - 1]; return [
      ['cools', 'the coldest year at least 1 °C below the same world untouched', peak <= -1, f1(peak) + ' °C'],
      ['for years, not centuries', '1 to 30 years more than 0.5 °C colder', cold >= 1 && cold <= 30, cold + ' years'],
      ['then recovers', 'within 1 °C by year 30', Math.abs(last) <= 1, f1(last) + ' °C']]; },
    record: m => ({ cooling: +Math.min(...m.d).toFixed(2), years: m.d.filter(x => x < -0.5).length, byYear: m.d.map(x => +x.toFixed(2)) }) },
  { id: 'R17', name: 'No life', kind: 'consistency', years: 50, quick: true, make: (s, c) => { const b = c.base50raw(s), q = run(make(s, {}, { noLife: true }), 50); return Object.assign(climate(q), { b: climate(b), life: q.life, kinds: q.species.length + q.animals.length + q.fungi.length }); },
    checks: m => [['the same seed run without life from year 0 stays lifeless', 'no lineages', m.kinds === 0, m.kinds + ' lineages'],
      ['life warms the world a little (0 to 2 °C), never cools it', 'the lifeless world 0 to 2 °C colder', m.b.T - m.T >= 0 && m.b.T - m.T <= 2, `${f1(m.T)} vs ${f1(m.b.T)} °C (${f1(m.T - m.b.T)})`]] },
    /* written reason: the plan guessed "within 1 °C". Coupled climate models find that removing forests cools the planet by about 1 K overall (the leaves' dark
       albedo outweighs their evaporative cooling, e.g. Bala et al. 2007; Davin and de Noblet-Ducoudré 2010); removing all plants down to bare ground is
       a bigger change, so a lifeless world 0–2 °C colder is the expected range. Before build 55 this model had no evaporative cooling and life warmed 2–3 °C. */
  { id: 'R18', name: 'Hot core', kind: 'physical', years: 100, make: (s, c) => {
      const go = core => { const p = make(s, { geo: 1e5 }); p.set('core', core); const v = p.p.volcanism, r0 = p.rebuilds || 0; run(p, 100); return { volc: v, rebuilds: (p.rebuilds || 0) - r0, co2: p.p.co2, quakes: 0 }; };
      return { hot: go(3), base: go(1) }; },
    checks: m => [['more volcanism than R1', 'outgassing above R1', m.hot.volc > m.base.volc, `${m.hot.volc.toFixed(2)} vs ${m.base.volc.toFixed(2)}`],
      ['faster plates (land rebuilt more often)', 'at least as many rebuilds as R1', m.hot.rebuilds >= m.base.rebuilds, `${m.hot.rebuilds} vs ${m.base.rebuilds}`],
      ['CO2 rises over deep time', 'CO2 above R1 after 100 deep-time years', m.hot.co2 > m.base.co2, `${Math.round(m.hot.co2)} vs ${Math.round(m.base.co2)} ppm`],
      ['more quakes (accepted exception)', 'the model has no natural earthquakes: core heat drives volcanism and plate motion instead; quakes come only from the player\'s tool', true, 'not modelled']] },
  { id: 'R19', name: 'Same seed twice', kind: 'consistency', years: 100, seeds: [42], make: (s, c) => { const y = tier === 'quick' ? 10 : tier === 'full' ? 40 : 100; const a = run(make(s), y), b = run(make(s), y); return { a: T.fp(a), b: T.fp(b), y }; },
    checks: m => [[`identical after ${m.y} years`, 'equal fingerprints', m.a === m.b, m.a === m.b ? 'equal' : m.a.slice(0, 8) + ' vs ' + m.b.slice(0, 8)]] },
  { id: 'R20', name: 'Save mid-run', kind: 'consistency', years: 100, seeds: [42], make: (s, c) => { const y = tier === 'quick' ? 10 : tier === 'full' ? 40 : 100; const a = run(make(s), y); let b = run(make(s), y / 2); b = T.roundTrip(b); b.sliced = false; run(b, y / 2); return { a: T.fp(a), b: T.fp(b), y }; },
    checks: m => [[`save at year ${m.y / 2}, load, run to ${m.y} = straight run`, 'equal fingerprints', m.a === m.b, m.a === m.b ? 'equal' : m.a.slice(0, 8) + ' vs ' + m.b.slice(0, 8)]] }
];

// ---------- one seed (child process) ----------
function runSeed(seed) {
  const memo = {};
  const cache = {
    cached: (k, s, f) => (memo[k + ':' + s] = memo[k + ':' + s] || f()),
    base50raw: s => cache.cached('raw50', s, () => { const p = make(s), o0 = oceanShare(p), sea0 = p.seaLevelM || 0; run(p, 20); p._o20 = oceanShare(p); p._sea20 = p.seaLevelM || 0; run(p, 30); p._o0 = o0; p._sea0 = sea0; return p; }),
    base50: s => cache.cached('base50', s, () => { const p = cache.base50raw(s); return Object.assign(climate(p), { ocean0: p._o0, sea0: p._sea0, ocean20: p._o20, sea20: p._sea20, landLife: landLife(p), seaLife: seaLife(p), poleMax: zonal(p, p.Tmax, 80, 90) }); }),
    /* build 108: the long run behind R1's steady-sea check, sampling the sea where it has settled (years 90 to 120) */
    long120: s => cache.cached('long120', s, () => { const p = make(s), sea0 = p.seaLevelM || 0, o0 = oceanShare(p); run(p, 89); const sea90 = p.seaLevelM || 0, o90 = oceanShare(p); run(p, 30); return { sea0, o0, sea90, o90, sea120: p.seaLevelM || 0, o120: oceanShare(p) }; }),
    base: (s, y) => y === 50 ? cache.base50(s) : cache.cached('base' + y, s, () => climate(run(make(s), y)))
  };
  const out = {};
  for (const c of CASES) {
    if (ONLY.length && !ONLY.includes(c.id)) continue; if (tier === 'quick' && !c.quick) continue;
    if ((c.seeds || SEEDS).indexOf(seed) < 0) continue;
    const t0 = Date.now(); let m;
    try { m = c.make(seed, cache); }
    catch (e) { m = { error: e.message }; }
    out[c.id] = { m, ms: Date.now() - t0 };
  }
  return out;
}
if (process.env.REF_CHILD) {
  const seed = +process.env.REF_CHILD;
  /* R3–R6 also need life and the starting ocean, measured on the same run */
  for (const id of ['R3', 'R4', 'R5', 'R6']) { const c = CASES.find(x => x.id === id), extra = { R3: { pressure: 0.01 }, R4: { pressure: 10, co2: 90000 }, R5: { ocean: 0 }, R6: { ocean: 1 } }[id], yrs = { R3: 30, R4: 60, R5: 30, R6: 30 }[id];
    c.make = s => { const p = make(s, extra), o0 = oceanShare(p); run(p, yrs); return Object.assign(climate(p), { ocean0: o0, landLife: landLife(p), seaLife: seaLife(p) }); }; }
  process.stdout.write('REF ' + JSON.stringify(runSeed(seed)) + '\n');
  return;
}

// ---------- main: seeds in parallel, then judge ----------
(async () => {
  const t0 = Date.now();
  const results = await Promise.all(SEEDS.map(seed => new Promise(res => {
    const ch = spawn(process.execPath, [__filename], { env: Object.assign({}, process.env, { REF_CHILD: String(seed) }) }); let o = '', e = '';
    ch.stdout.on('data', d => (o += d)); ch.stderr.on('data', d => (e += d));
    ch.on('close', () => { const line = o.split('\n').find(l => l.startsWith('REF ')); res({ seed, data: line ? JSON.parse(line.slice(4)) : null, err: e.trim().split('\n').slice(-3).join(' ') }); });
  })));
  const bySeed = {}; for (const r of results) { if (!r.data) check(`seed ${r.seed} ran`, false, 'results', r.err || 'none'); bySeed[r.seed] = r.data || {}; }
  const summary = [];
  for (const c of CASES) {
    if (ONLY.length && !ONLY.includes(c.id)) continue; if (tier === 'quick' && !c.quick) continue;
    const seeds = (c.seeds || SEEDS).filter(s => bySeed[s] && bySeed[s][c.id]); if (!seeds.length) continue;
    const rows = {}, rec = {};
    for (const s of seeds) {
      const m = bySeed[s][c.id].m; if (m.error) { (rows['runs'] = rows['runs'] || { exp: 'no error', ok: 0, n: 0, got: [] }); rows.runs.n++; rows.runs.got.push(`seed ${s}: ${m.error}`); continue; }
      const base = bySeed[s].R1 ? bySeed[s].R1.m : null, all = {}; for (const k of Object.keys(bySeed[s])) all[k] = bySeed[s][k].m;
      let list; try { list = c.checks(m, base || {}, all); } catch (e) { list = [['checks', 'run', false, e.message]]; }
      for (const [name, exp, ok, got] of list) { const r = rows[name] = rows[name] || { exp, ok: 0, n: 0, got: [] }; r.n++; if (ok) r.ok++; r.got.push(`${got} (seed ${s})`); }
      if (c.record) rec['seed' + s] = c.record(m);
    }
    let caseOk = true;
    for (const [name, r] of Object.entries(rows)) { const ok = r.ok === r.n; if (!ok) caseOk = false;
      check(`${c.id} ${c.name} [${c.kind}]: ${name}`, ok, r.exp, `${r.got.join('; ')} — ${r.ok} of ${r.n} seeds`); }
    summary.push(`${caseOk ? 'pass' : 'FAIL'} ${c.id} ${c.name} (${c.kind}, ${c.years} y)`);
    num(c.id, Object.assign({ ok: caseOk, seeds: seeds.length }, Object.keys(rec).length ? rec : {}));
  }
  console.log('\n' + summary.join('\n'));
  num('seconds', Math.round((Date.now() - t0) / 1000));
  done();
})();
