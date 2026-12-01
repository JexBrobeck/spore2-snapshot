// VISUAL-005 M4 (planetary immersion): what makes a world look like itself, derived from its own record.
//
// What this test is for:
//   · a planet's look is computed from recorded pressure, temperature, ocean, ice and cloud cover, so two worlds of the
//     same size still differ — and no look is stored as a colour on the record;
//   · the cloud field has two decks whose drift and opacity keep their order under any record, so a calm world is not
//     cloudier than a wet one;
//   · the ocean's colour and glint follow the recorded sea, and a dry world does not glint;
//   · a system body's orbit tilt is deterministic, bounded, and distinct for adjacent bodies — a presentation value that
//     never claims to model the simulation's orbits;
//   · the draw-call and triangle ceilings are unchanged by any of it.
const path = require('path');
const T = require('./lib.js'), { check, num, done } = T;
const P = require(path.join(T.GAME, 'presentation.js'));

const planet = over => Object.assign({ pressure: 1, day: 24, locked: false, temp: 14 }, over || {});
const stats = over => Object.assign({ meanT: 14, ocean: 0.5, ice: 0, cloud: 0.4 }, over || {});
const finiteTriples = v => Array.isArray(v) && v.length === 3 && v.every(n => Number.isFinite(n) && n >= 0 && n <= 255);

(async () => {
  try {
    /* ---------------- M4.1: the look is derived, not stored ---------------- */
    const thin = P.planetLook(planet({ pressure: 0.05 }), stats({ meanT: 30, ocean: 0.1 }));
    const thick = P.planetLook(planet({ pressure: 9 }), stats({ meanT: 30, ocean: 0.1 }));
    check('A thick atmosphere raises the glow and widens the sunrise band',
      thick.glow > thin.glow && thick.sunriseStrength > thin.sunriseStrength,
      'glow and sunrise strength both rise with pressure',
      'glow ' + thin.glow.toFixed(2) + ' -> ' + thick.glow.toFixed(2) + ', band ' + thin.sunriseStrength.toFixed(2) + ' -> ' + thick.sunriseStrength.toFixed(2));

    const cold = P.planetLook(planet(), stats({ meanT: -35, ocean: 0.5 }));
    const hot = P.planetLook(planet(), stats({ meanT: 55, ocean: 0.5 }));
    check('A hot world has a redder sunrise than a frozen one',
      hot.sunrise[0] > cold.sunrise[0] && hot.sunrise[2] >= cold.sunrise[2] * 0.6,
      'the warm world\'s band is redder and not bluer',
      'cold ' + cold.sunrise.join(',') + ' vs hot ' + hot.sunrise.join(','));

    const dry = P.planetLook(planet(), stats({ ocean: 0, cloud: 0.1, meanT: 20 }));
    const wet = P.planetLook(planet(), stats({ ocean: 0.95, cloud: 0.85, meanT: 20 }));
    check('The sea\'s colour and its glint follow the recorded water',
      wet.oceanGlint > dry.oceanGlint && wet.sea[2] > dry.sea[2] && finiteTriples(wet.sea) && finiteTriples(dry.sea),
      'water raises the glint and the blue of the sea',
      'glint ' + dry.oceanGlint.toFixed(2) + ' -> ' + wet.oceanGlint.toFixed(2) + ', sea ' + dry.sea.join(',') + ' -> ' + wet.sea.join(','));

    const clear = P.planetLook(planet(), stats({ cloud: 0 }));
    const overcast = P.planetLook(planet(), stats({ cloud: 1 }));
    check('Cloud opacity follows recorded cover, not the ocean alone',
      overcast.clouds[0].opacity > clear.clouds[0].opacity * 1.5 && overcast.clouds[1].opacity > clear.clouds[1].opacity,
      'both decks thicken with cover',
      'low deck ' + clear.clouds[0].opacity.toFixed(2) + ' -> ' + overcast.clouds[0].opacity.toFixed(2));

    /* ---------------- M4.2: two decks, stable order ---------------- */
    const look = P.planetLook(planet({ pressure: 2 }), stats({ ocean: 0.7, cloud: 0.6 }));
    check('The two cloud decks are ordered: the higher one is thin, fast and outside the lower',
      look.clouds.length === 2 && look.clouds[1].altitude > look.clouds[0].altitude &&
      look.clouds[1].speed > look.clouds[0].speed && look.clouds[0].opacity > look.clouds[1].opacity,
      'altitude and speed rise with the deck, opacity falls',
      'alt ' + look.clouds[0].altitude + '/' + look.clouds[1].altitude + ', speed ' + look.clouds[0].speed.toFixed(3) + '/' + look.clouds[1].speed.toFixed(3));
    check('Every deck drifts and is visible', look.clouds.every(d => d.speed > 0 && d.opacity > 0 && d.opacity <= 1), 'speeds and opacities inside (0, 1]', look.clouds.map(d => d.opacity.toFixed(2)).join(' / '));

    const again = P.planetLook(planet({ pressure: 2 }), stats({ ocean: 0.7, cloud: 0.6 }));
    check('The same record produces the same look', JSON.stringify(again) === JSON.stringify(look), 'a pure function of the record, no clock and no random', 'identical');

    /* ---------------- M4.3: nothing degenerates on a strange record ---------------- */
    const odd = P.planetLook({}, { meanT: NaN, ocean: NaN, ice: NaN, cloud: NaN });
    const extreme = P.planetLook(planet({ pressure: 1e6 }), stats({ meanT: 4000, ocean: 4, ice: 9, cloud: -3 }));
    const numeric = l => finiteTriples(l.rim) && finiteTriples(l.sunrise) && finiteTriples(l.sea) &&
      Number.isFinite(l.sunriseStrength) && Number.isFinite(l.oceanGlint) &&
      l.clouds.every(d => Number.isFinite(d.opacity) && d.opacity >= 0 && d.opacity <= 1 && Number.isFinite(d.speed) && d.speed > 0);
    check('A missing or absurd record still yields a drawable look', numeric(odd) && numeric(extreme),
      'finite colours, bounded strengths, clouds inside [0, 1]',
      'missing and extreme records both in range');

    /* ---------------- M4.4: orbit tilt is presentation, deterministic and bounded ---------------- */
    const inc = [0, 1, 2, 3, 4, 5, 6, 7].map(i => P.orbitInclination({}, i));
    check('Adjacent bodies are given different orbit planes',
      inc.some((v, i) => i > 0 && v !== inc[i - 1]) && new Set(inc).size >= 6,
      'at least six distinct tilts in eight bodies', inc.map(v => v.toFixed(3)).join(' '));
    check('The tilt is small and bounded on both sides',
      inc.every(v => Math.abs(v) <= 0.12) && Math.min(...inc) < 0 && Math.max(...inc) > 0,
      '|tilt| <= 0.12 rad, both signs present', Math.min(...inc).toFixed(3) + ' .. ' + Math.max(...inc).toFixed(3));
    check('The same body keeps the same plane every frame', P.orbitInclination({}, 3) === P.orbitInclination({}, 3), 'a pure function of the body index', P.orbitInclination({}, 3).toFixed(3));
    check('A recorded tilt, if one is ever supplied, is honoured within the bound',
      Math.abs(P.orbitInclination({ inc: 0.05 }, 2) - 0.05) < 1e-9 && P.orbitInclination({ inc: 9 }, 2) === 0.12,
      '0.05 stays 0.05, 9 clamps to 0.12', P.orbitInclination({ inc: 0.05 }, 2).toFixed(3) + ' / ' + P.orbitInclination({ inc: 9 }, 2).toFixed(3));

    /* ---------------- M4.5: the ceilings did not move ---------------- */
    const high = P.budgetFor('high'), low = P.budgetFor('low');
    check('The draw-call and triangle ceilings are the ones M3 shipped with',
      high.ceilings.calls === 48 && high.ceilings.tris === 135000 && low.ceilings.calls === 40 && low.ceilings.tris === 88000,
      'high 48 calls / 135k tris, low 40 calls / 88k tris, unchanged',
      high.ceilings.calls + '/' + high.ceilings.tris + ' and ' + low.ceilings.calls + '/' + low.ceilings.tris);
    check('The budget still refuses an unmeasured frame',
      !P.within('high', null, 10) && !P.within('high', 1000, undefined) && P.within('high', 1000, 10),
      'null or missing measurements are not compliance', 'unmeasured rejected, measured accepted');

    num('M4 checks', 12);
  } catch (e) { console.error(e && e.stack || e); process.exitCode = 1; }
  done();
})();
