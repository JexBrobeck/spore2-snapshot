// Plain climate sense, checked against numbers worked out here (area-weighted means) and fixed ranges, not against the model's own stats.
const T = require('./lib.js'), { check, num, done, planet, steps, globalMean, openFixture, fixtures, tier } = T;
const yrs = tier === 'quick' ? 10 : 30;
const earth = steps(planet(7), yrs * 48), Te = globalMean(earth, earth.Tmean);
num('earth.T', +Te.toFixed(2));
check(`Earth-like world (seed 7, year ${yrs}): global mean temperature`, Te > 9 && Te < 18, '9 to 18 °C (Earth today about 14 °C)', Te.toFixed(1) + ' °C');
let ice = 0, w = 0; for (let j = 0; j < earth.H; j++) { const c = Math.cos(((j + 0.5) / earth.H - 0.5) * Math.PI); for (let i = 0; i < earth.W; i++) { ice += (earth.ice[j * earth.W + i] > 0.5 ? 1 : 0) * c; w += c; } }
num('earth.ice', +(ice / w).toFixed(3));
check('Earth-like world: share of the surface under ice', ice / w > 0.02 && ice / w < 0.25, '2% to 25% (Earth about 10%)', (100 * ice / w).toFixed(1) + '%');
const poles = (() => { let a = 0, b = 0, na = 0, nb = 0; for (let j = 0; j < earth.H; j++) for (let i = 0; i < earth.W; i++) { const lat = Math.abs((j + 0.5) / earth.H - 0.5); const v = earth.Tmean[j * earth.W + i]; if (lat < 0.08) { a += v; na++; } else if (lat > 0.42) { b += v; nb++; } } return a / na - b / nb; })();
num('earth.gradient', +poles.toFixed(1));
check('Earth-like world: equator warmer than the poles', poles > 20 && poles < 70, '20 to 70 °C warmer', poles.toFixed(1) + ' °C');
for (const [f, sign] of [['frozen.s2w.txt', -1], ['hothouse.s2w.txt', 1]]) { if (!fixtures().includes(f)) { check(f + ' present', false, 'file', 'missing'); continue; }
  const p = openFixture(f).cur, Tm = globalMean(p, p.Tmean); num(f.replace('.s2w.txt', '') + '.T', +Tm.toFixed(1));
  check(`${f.replace('.s2w.txt', '')}: ${sign < 0 ? 'colder' : 'warmer'} than the Earth-like world by more than 5 °C`, sign * (Tm - Te) > 5, (sign < 0 ? 'below ' : 'above ') + (Te + sign * 5).toFixed(1) + ' °C', Tm.toFixed(1) + ' °C'); }
done();
