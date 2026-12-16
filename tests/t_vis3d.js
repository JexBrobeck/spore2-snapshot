// VISUAL-001: the pure maths behind the 3D layer, checked without a browser.
//  1. Twenty grid cells survive a round trip through the sphere and back through a picking ray.
//  2. A ray that misses the sphere reports a miss, not a cell.
//  3. Orbit and moon angles equal the formulas the 2D system view already uses.
//  4. Orbit radii are the same log-scaled fractions sysPos uses, and one flat plane has no vertical component.
//  5. The texture's grid mapping round-trips.
//  6. The drawing buffer obeys the same 900,000-pixel and DPR-2 cap as frame.js.
//  7. The fallback decision is 2D whenever WebGL is absent or has already failed.
//  8. None of this consumes the simulation's random numbers, and repeated calls agree.
const T = require('./lib.js'), { check, num, done, GAME } = T;
const M = require(GAME + '/vis3d-core.js');
const W = 144, H = 72;

// T108. Run the tap dispatch from the loader with a stubbed ordinary picker.
{
  const loader = require('fs').readFileSync(GAME + '/vis3d-loader.js', 'utf8');
  const dispatch = loader.slice(loader.indexOf('    const shore = window.__shoreCamera;',loader.indexOf('function lift(')),
    loader.indexOf('    if (!hit)',loader.indexOf('function lift(')));
  for(const [name,bridge,expected] of [['absent',null,1],['no handle',{active:()=>false,pick:()=>false},1],
    ['hit',{active:()=>false,pick:()=>true},0],['following miss',{active:()=>true,pick:()=>false},1]]){
    let calls=0;
    require('vm').runInNewContext('(function(){'+dispatch+'})()',{
      window:{__shoreCamera:bridge},mod:{pick(){calls++;}},e:{clientX:11,clientY:7},endTap3(){},curView:()=>'close'});
    check('T108 ordinary picks on '+name,calls===expected,expected,calls);
  }
}

/* 1 — twenty points, deliberately spread over poles, antimeridian and equator */
{
  let ok = 0; const misses = [];
  for (let n = 0; n < 20; n++) {
    const i = (n * 7 + 3) % W, j = (n * 5 + 1) % H;
    const p = M.spherePointFromCell(i, j, W, H);
    const got = M.pickSphere({ x: p.x * 3, y: p.y * 3, z: p.z * 3 }, { x: -p.x, y: -p.y, z: -p.z }, 1, W, H);
    if (got === j * W + i) ok++; else misses.push(`${i},${j}→${got}`);
  }
  check('Twenty picked cells equal the cells their rays were aimed at', ok === 20, '20/20', ok + '/20' + (misses.length ? ' (' + misses.join(' ') + ')' : ''));
  num('3d_pick_roundtrip', ok);
}

/* 2 — a miss stays a miss */
{
  let ok = 0;
  for (let n = 0; n < 5; n++) {
    const p = M.spherePointFromCell(n * 11 % W, n * 9 % H, W, H);
    const got = M.pickSphere({ x: 3, y: 0, z: 0 }, { x: 0, y: p.y || 0.2, z: 0.0001 }, 1, W, H);
    if (got === -1) ok++;
  }
  check('A ray that points away from the planet reports no cell', ok === 5, '5 misses', ok + '/5');
}

/* 3 — the angles match render.js exactly */
{
  /* The 2D view writes 6.283 where the true turn is TAU = 6.283185307. This layer uses TAU, so the two agree to within
   * (TAU - 6.283) * t / period radians: below 0.006 degrees even on the fastest orbit over a 48-year span. */
  const bodies = [{ dist: 0.4, period: 88, angle: 0.2 }, { dist: 1, period: 365, angle: 2.9 }, { dist: 5.2, period: 4333, angle: 5.1 }];
  const APART = M.TAU - 6.283;
  let ok = 0, n = 0, worst = 0;
  for (const b of bodies) for (const t of [0, 1, 7, 48]) {
    n++;
    const d = Math.abs(M.orbitAngle(b, t) - (b.angle + 6.283 * t / b.period)), bound = APART * t / b.period + 1e-12;
    worst = Math.max(worst, d * 180 / Math.PI);
    if (d <= bound) ok++;
  }
  check('Orbital angles agree with sysPos within 6.283 \u2192 TAU rounding', ok === n, `${n}/${n} within the bound`, ok + '/' + n + ', worst ' + worst.toFixed(4) + '\u00b0');
  let mo = 0, mn = 0;
  for (const m of [{ dist: 1.2 }, { dist: 3.7 }, { dist: 9.1 }]) for (const [t, q] of [[0, 0], [12, 1], [400, 2]]) { mn++; if (Math.abs(M.moonAngle(m, t, q) - (t * 12 / Math.pow(m.dist, 1.5) + q * 2.1)) < 1e-9) mo++; }
  check('Moon angles equal the 2D system view\'s formula', mo === mn, `${mn}/${mn}`, mo + '/' + mn);
}

/* 4 — radii and one flat plane */
{
  const bodies = [{ dist: 0.39 }, { dist: 0.72 }, { dist: 1 }, { dist: 1.52 }, { dist: 5.2 }];
  const lay = M.orbitLayout(bodies), d0 = Math.log(bodies[0].dist), d1 = Math.log(bodies[4].dist);
  let ok = 0;
  lay.forEach((L, n) => { const f = (Math.log(bodies[n].dist) - d0) / (d1 - d0); if (Math.abs(L.rx - (0.11 + 0.36 * f)) < 1e-12) ok++; });
  check('Orbit radii are sysPos\'s log-scaled fractions', ok === bodies.length, `${bodies.length}/${bodies.length}`, ok + '/' + bodies.length);
  check('Orbit radii rise outward', lay.every((L, n) => n === 0 || L.rx > lay[n - 1].rx), 'strictly increasing', lay.map(L => L.rx.toFixed(3)).join(' '));
  const moving = bodies.map((b, n) => ({ dist: b.dist, period: 365 + n * 300, angle: 0.3 * n }));
  let flat = 0, radii = 0;
  lay.forEach((L, n) => {
    const p = M.orbitPoint(moving[n], 400, L);
    if (p.y === undefined || p.y === 0) flat++;
    if (Math.abs(Math.hypot(p.x, p.z) - L.rx) < 1e-12) radii++;
  });
  check('Every orbit point sits on the one flat plane', flat === lay.length, `${lay.length}/${lay.length}`, flat + '/' + lay.length);
  check('Every orbit point keeps its body\'s radius', radii === lay.length, `${lay.length}/${lay.length}`, radii + '/' + lay.length);
}

/* 5 — texture mapping round trip */
{
  let ok = 0;
  for (let n = 0; n < 20; n++) {
    const i = (n * 13 + 1) % W, j = (n * 17 + 2) % H, uv = M.uvFromCell(i, j, W, H);
    if (M.cellFromUV(uv.u, uv.v, W, H) === j * W + i) ok++;
  }
  check('Twenty cells round-trip through their texture coordinates', ok === 20, '20/20', ok + '/20');
}

/* 6 — the same drawing-buffer rule as frame.js */
{
  const big = M.fitCanvas(1400, 850, 2), small = M.fitCanvas(400, 200, 1), phone = M.fitCanvas(400, 850, 3);
  check('A large desktop buffer stays within 900,000 pixels', big.w * big.h <= 900000 * 1.01, '≤ 909,000', (big.w * big.h).toLocaleString());
  check('A small box is left at its own size', small.w === 400 && small.h === 200, '400×200', `${small.w}×${small.h}`);
  check('Device pixel ratio is capped at 2', phone.dpr <= 2, '≤ 2', phone.dpr.toFixed(2));
  num('3d_buffer_px', big.w * big.h);
}

/* 7 — the fallback decision */
{
  const ok = M.decide3D({ webgl2: true }) === 'webgl' && M.decide3D({ webgl: true }) === 'webgl' &&
    M.decide3D({}) === '2d' && M.decide3D(null) === '2d' && M.decide3D({ webgl2: true, failed: true }) === '2d';
  check('WebGL is used only when it exists and has not failed; otherwise 2D', ok, 'webgl/webgl/2d/2d/2d', ok ? 'as expected' : 'mismatch');
}

/* 8 — purity: no random numbers, and the same input gives the same answer */
{
  const real = Math.random; let calls = 0;
  Math.random = () => { calls++; return real(); };
  const a = M.orbitPoint({ dist: 1, period: 365, angle: 0.4 }, 48, M.orbitLayout([{ dist: 1 }, { dist: 5.2 }])[0]);
  const b = M.orbitPoint({ dist: 1, period: 365, angle: 0.4 }, 48, M.orbitLayout([{ dist: 1 }, { dist: 5.2 }])[0]);
  const p1 = M.spherePointFromCell(30, 20, W, H), p2 = M.spherePointFromCell(30, 20, W, H);
  M.pickSphere({ x: p1.x * 3, y: p1.y * 3, z: p1.z * 3 }, { x: -p1.x, y: -p1.y, z: -p1.z }, 1, W, H);
  Math.random = real;
  check('The 3D maths draws no random numbers', calls === 0, '0 calls', calls + ' calls');
  check('The same inputs give bit-identical outputs', a.x === b.x && a.z === b.z && p1.x === p2.x && p1.y === p2.y, 'identical', a.x === b.x ? 'identical' : 'different');
}
/* 9 — the sun is behind the planet, not beyond it: the light comes from the star's side at two orbital positions */
{
  const lay = M.orbitLayout([{ dist: 1 }, { dist: 5.2 }]);
  const at = t => M.orbitPoint({ dist: 1, period: 365, angle: 0.4 }, t, lay[0]);
  const half = 365 / 2;
  let ok = 0, detail = [];
  for (const t of [0, half]) {
    const p = at(t), s = M.sunDirection(p);
    const pl = Math.hypot(p.x, p.z) || 1;
    const dot = (p.x / pl) * s.x + (p.z / pl) * s.z; // < 0 means the light sits between the planet and the star
    const len = Math.hypot(s.x, s.z);
    detail.push(`t${t}: dot ${dot.toFixed(3)}, |xz| ${len.toFixed(3)}`);
    if (dot < -0.999 && Math.abs(len - 1) < 1e-9) ok++;
  }
  check('The globe\'s light comes from the star\'s side at two orbital positions', ok === 2, '2/2 opposite', detail.join('; '));
}

/* 10 — moon orbits come from the recorded distance, not the moon's place in the list */
{
  const R = 0.2, near = M.moonOrbitRadius(0.6, R), far = M.moonOrbitRadius(2.0, R);
  check('A farther moon is drawn farther out', far > near + 0.05, 'at least 0.05 apart', `${near.toFixed(3)} → ${far.toFixed(3)}`);
  check('Moons clear the planet\'s surface', near > R + 0.1, `> ${(R + 0.1).toFixed(2)}`, near.toFixed(3));
  const same = M.moonOrbitRadius(1.2, R) === M.moonOrbitRadius(1.2, R) && M.moonOrbitRadius(0.6, R) < M.moonOrbitRadius(1.2, R) && M.moonOrbitRadius(1.2, R) < M.moonOrbitRadius(2, R);
  check('Recorded distances give a stable, increasing order', same, 'stable and increasing', ['0.6', '1.2', '2.0'].map(d => M.moonOrbitRadius(+d, R).toFixed(3)).join(' '));
}
/* 11 — the structural key: everything buildSystem builds geometry from, and nothing it animates */
{
  const sys = { seed: 42 };
  const body = over => Object.assign({ claimed: true, size: 1, moons: [{ mass: 1, dist: 1 }] }, over || {});
  const k = bs => M.systemStructureKey(sys, bs);
  const base = k([body()]);
  check('The structural key is stable for identical structure', k([body()]) === base, 'same key', base);
  check('A moon\'s mass change rebuilds the scene', k([body({ moons: [{ mass: 2, dist: 1 }] })]) !== base, 'different key', k([body({ moons: [{ mass: 2, dist: 1 }] })]));
  check('A moon count change rebuilds the scene', k([body({ moons: [] })]) !== base, 'different key', k([body({ moons: [] })]));
  check('A second moon with its own mass changes the key', k([body({ moons: [{ mass: 1, dist: 1 }, { mass: 1.5, dist: 1.6 }] })]) !== base, 'different key', 'different');
  check('A claim change rebuilds the scene', k([body({ claimed: false })]) !== base, 'different key', k([body({ claimed: false })]));
  check('A body size change rebuilds the scene', k([body({ size: 1.5 })]) !== base, 'different key', k([body({ size: 1.5 })]));
  check('A moon\'s recorded distance does not rebuild it', k([body({ moons: [{ mass: 1, dist: 2.4 }] })]) === base, 'same key', 'same');
  check('Moon order survives in the key', k([body({ moons: [{ mass: 1, dist: 1 }, { mass: 2, dist: 2 }] })]) !== k([body({ moons: [{ mass: 2, dist: 2 }, { mass: 1, dist: 1 }] })]), 'different keys', 'ordered');
  check('An unrelated property change does not rebuild it', k([body({ flux: 900, name: 'Renamed' })]) === base, 'same key', 'same');
}
/* 12 — the key cannot weld two masses into one number: [1, 1] and [1.1] both used to read "1.1" (audit C3) */
{
  const sys = { seed: 7 };
  const one = m => [{ claimed: true, size: 1, moons: [{ mass: m, dist: 1 }] }];
  const two = m1 => [{ claimed: true, size: 1, moons: [{ mass: m1, dist: 1 }, { mass: 1, dist: 1 }] }];
  const k = bs => M.systemStructureKey(sys, bs);
  check('Two moons of mass 1 and one moon of mass 1.1 get different keys', k(two(1)) !== k(one(1.1)), 'different keys', k(two(1)) + ' vs ' + k(one(1.1)));
  check('The audit\'s example — moons 1 and 2 versus one moon 1.2 — also differs', k(two(2)) !== k(one(1.2)), 'different keys', k(two(2)) + ' vs ' + k(one(1.2)));
  /* every distinct moon-mass list of length 0–2 drawn from the reachable values and both boundaries has its own key */
  const V = [0.1, 0.4, 1, 1.1, 1.2, 1.9, 2];
  const lists = [[]];
  for (const a of V) { lists.push([a]); for (const b of V) lists.push([a, b]); }
  const keys = lists.map(l => k([{ claimed: true, size: 1, moons: l.map(mass => ({ mass, dist: 1 })) }]));
  const dupes = [];
  for (let x = 0; x < keys.length; x++) for (let y = x + 1; y < keys.length; y++) if (keys[x] === keys[y]) dupes.push(lists[x].join(',') + ' = ' + lists[y].join(','));
  check('All 57 distinct moon-mass lists of length 0–2 get distinct keys', dupes.length === 0, '0 collisions', dupes.length ? dupes.join('; ') : lists.length + '/' + lists.length + ' distinct');
}
/* 13 — one mass rule for the key and the geometry: a missing or malformed imported mass is 0 in both (audit C4) */
{
  const cases = [
    [0.4, 0.4], [1, 1], [1.9, 1.9], [2, 2], [2.5, 2], [0, 0], [-3, 0],
    [NaN, 0], [Infinity, 0], [-Infinity, 0], [undefined, 0], [null, 0], ['1.2', 0], [{}, 0]
  ];
  let ok = 0; const bad = [];
  for (const [input, want] of cases) {
    const got = M.moonMass({ mass: input });
    if (Object.is(got, want)) ok++; else bad.push(`${String(input)}\u2192${got} not ${want}`);
  }
  check('Malformed and out-of-range masses normalise to one number in 0\u20132', ok === cases.length, cases.length + '/' + cases.length, ok + '/' + cases.length + (bad.length ? ' (' + bad.join(', ') + ')' : ''));
  check('A missing moon record itself normalises to 0', M.moonMass(null) === 0 && M.moonMass(undefined) === 0, '0', String(M.moonMass(null)));

  const sys = { seed: 9 };
  const k = mass => M.systemStructureKey(sys, [{ claimed: true, size: 1, moons: [{ mass, dist: 1 }] }]);
  const encoded = mass => JSON.parse(k(mass))[1][0][2][0];
  let same = 0; const diff = [];
  for (const [input] of cases) {
    const keyValue = encoded(input), geoValue = M.moonMass({ mass: input });
    if (Object.is(keyValue, geoValue)) same++; else diff.push(`${String(input)}: key ${keyValue}, geometry ${geoValue}`);
  }
  check('The key encodes the same mass the geometry is built from', same === cases.length, cases.length + '/' + cases.length, same + '/' + cases.length + (diff.length ? ' (' + diff.join(', ') + ')' : ''));
  check('Malformed masses do not rebuild a scene whose mass is already 0', k(undefined) === k(0) && k(NaN) === k(0) && k(-4) === k(0), 'same key', 'same');
  check('Masses above the 2 cap still share a key, as their geometry does', k(2) === k(99) && M.moonMass({ mass: 2 }) === M.moonMass({ mass: 99 }), 'same key and radius input', 'same');
}
done();
