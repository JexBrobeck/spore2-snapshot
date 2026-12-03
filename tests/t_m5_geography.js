// VISUAL-006 M5.1 (living planet): the surface field the presentation layer draws.
//
// What this test is for:
//   · the recorded geography is not changed by being drawn better: at every cell's own centre the interpolated field
//     returns that cell's value, so every recorded land cell is still land and every recorded water cell still water;
//   · the drawing is deterministic — the same world and the same seed give the same bytes on every load, with no clock
//     and no random draw;
//   · the shading is derived from the record: the sea deepens with its recorded depth, ice lightens, a recorded river is
//     drawn, high ground and low shore read differently;
//   · the seam at longitude 0 is not visible, because the sampling wraps;
//   · material detail adds no geography: with it on and off, the same pixels are land and the same pixels are water;
//   · the drawn texture is finer than the grid it came from, and that is reported as a ratio, never as new data.
const path = require('path');
const T = require('./lib.js'), { check, num, done } = T;
const G = require(path.join(T.GAME, 'vis3d-geo.js'));

const W = 36, H = 18, TAU = Math.PI * 2;
const PALETTE = { 0: { color: [80, 140, 70] }, 1: { color: [170, 150, 104] } };

/** A synthetic world: one continent across longitude 0, ocean elsewhere. Only the record's arrays, no presentation. */
function world(opts) {
  const o = opts || {};
  const elev = new Float32Array(W * H), ice = new Float32Array(W * H), flow = new Float32Array(W * H), plank = new Float32Array(W * H), biome = new Uint8Array(W * H);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const lon = (i + 0.5) / W * TAU, lat = (0.5 - (j + 0.5) / H) * Math.PI, k = j * W + i;
    elev[k] = Math.cos(lon) * Math.cos(lat) * 4200 - 600;
    ice[k] = Math.abs(lat) > 1.22 ? 1 : 0;
    plank[k] = elev[k] < 0 ? 0.35 : 0;
    biome[k] = elev[k] > 0 ? 0 : 0;
  }
  if (o.flat) for (let k = 0; k < W * H; k++) elev[k] = o.flat;
  if (o.ice !== undefined) for (let k = 0; k < W * H; k++) ice[k] = o.ice;
  if (o.flow !== undefined) for (let k = 0; k < W * H; k++) flow[k] = o.flow;
  if (o.p === false) return { W, H, elev, ice, flow, plank, biome };
  return { W, H, elev, ice, flow, plank, biome, p: { seed: 4242, pressure: 1, day: 24, tilt: 12 }, stats: { meanT: 12, ocean: 0.7, ice: 0.1, cloud: 0.4 } };
}
const hashBytes = px => { let h = 2166136261; for (let i = 0; i < px.length; i++) { h ^= px[i]; h = Math.imul(h, 16777619); } return (h >>> 0).toString(16); };
const lum = c => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];

(async () => {
  try {
    const P = world();
    /* ---------------- M5.1.1: drawing does not redraw the map ---------------- */
    let worst = 0, landMismatch = 0;
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const u = (i + 0.5) / W, v = (j + 0.5) / H, k = j * W + i;
      worst = Math.max(worst, Math.abs(G.sampleGrid(P, u, v, 'elev') - P.elev[k]));
      if (G.landAt(P, u, v) !== (P.elev[k] > 0)) landMismatch++;
    }
    check('At a cell\'s own centre the field returns that cell\'s value',
      worst < 1e-4, 'every cell exactly', 'worst error ' + worst.toExponential(2) + ' m over ' + (W * H) + ' cells');
    check('Every recorded land cell is drawn as land, every water cell as water',
      landMismatch === 0, '0 cells reclassified', landMismatch + ' reclassified');

    /* ---------------- M5.1.2: deterministic ---------------- */
    const a1 = G.buildPixels(P, PALETTE, 180, 90), a2 = G.buildPixels(P, PALETTE, 180, 90);
    check('The same world builds the same texture, byte for byte',
      hashBytes(a1.pixels) === hashBytes(a2.pixels), 'identical bytes', 'hash ' + hashBytes(a1.pixels));
    check('The build reports the grid it came from and the resolution it was drawn at',
      a1.summary.sourceGrid === W + 'x' + H && a1.summary.width === 180 && a1.summary.height === 90,
      W + 'x' + H + ' source, 180x90 drawn', a1.summary.sourceGrid + ' source, ' + a1.summary.width + 'x' + a1.summary.height + ' drawn');
    check('The apparent gain is a ratio of drawn pixels to recorded cells, not new data',
      Math.abs(a1.summary.apparentGain - 5) < 1e-6, '5 drawn pixels per cell along a row', a1.summary.apparentGain.toFixed(2));

    /* ---------------- M5.1.3: material detail adds no geography ---------------- */
    const plain = G.buildPixels(P, PALETTE, 180, 90, { detail: false });
    check('Detail changes the picture but not one pixel\'s land-or-water',
      plain.summary.landPixels === a1.summary.landPixels && plain.summary.coastPixels === a1.summary.coastPixels,
      'identical land and coast pixel counts', plain.summary.landPixels + ' / ' + a1.summary.landPixels + ' land pixels');
    let different = 0, biggest = 0;
    for (let i = 0; i < a1.pixels.length; i += 4) {
      const d = Math.abs(a1.pixels[i] - plain.pixels[i]) + Math.abs(a1.pixels[i + 1] - plain.pixels[i + 1]) + Math.abs(a1.pixels[i + 2] - plain.pixels[i + 2]);
      if (d > 2) different++;
      biggest = Math.max(biggest, d);
    }
    check('Detail is a modulation, not a repaint',
      different > a1.summary.width * a1.summary.height * 0.2 && biggest <= 90,
      'most pixels move a little, none more than 90/765', different + ' pixels moved, largest ' + biggest + '/765');

    /* ---------------- M5.1.4: the shading follows the record ---------------- */
    const shade = (P2, u, v) => G.colourAt(P2, PALETTE, u, v, { detail: false });
    const shelf = shade(world({ flat: -100 }), 0.5, 0.5), deepSea = shade(world({ flat: -4200 }), 0.5, 0.5);
    check('The sea deepens with the recorded depth',
      lum(deepSea) < lum(shelf) * 0.7 && deepSea[2] > deepSea[0],
      'deep water is darker and bluer than the shelf', 'shelf ' + lum(shelf).toFixed(1) + ' -> deep ' + lum(deepSea).toFixed(1));

    const open = shade(world({ flat: -400, ice: 0 }), 0.5, 0.5), frozen = shade(world({ flat: -400, ice: 1 }), 0.5, 0.5);
    check('Recorded ice lightens the water it covers',
      lum(frozen) > lum(open) + 40 && frozen[0] > open[0],
      'frozen water is much brighter', 'open ' + lum(open).toFixed(1) + ' -> ice ' + lum(frozen).toFixed(1));

    const shore = shade(world({ flat: 60 }), 0.5, 0.5), upland = shade(world({ flat: 900 }), 0.5, 0.5);
    check('A low shore reads sandier than the same biome inland',
      shore[0] > upland[0] && shore[2] < shore[0],
      'the shore is warmer (more red) than the inland ground', 'shore ' + shore.map(v => v | 0).join(',') + ' vs upland ' + upland.map(v => v | 0).join(','));

    const highland = shade(world({ flat: 3600 }), 0.5, 0.5), midland = shade(world({ flat: 600 }), 0.5, 0.5);
    check('High ground reads as rock and snow, not as the biome colour at sea level',
      lum(highland) > lum(midland) * 1.3,
      'high ground is much lighter', '600 m ' + lum(midland).toFixed(1) + ' -> 3600 m ' + lum(highland).toFixed(1));

    const dry = shade(world({ flat: 400, flow: 0 }), 0.5, 0.5), river = shade(world({ flat: 400, flow: 30000 }), 0.5, 0.5);
    check('A recorded river is drawn where the flow field says water moves',
      river[2] > dry[2] + 20 && Math.abs(river[0] - dry[0]) > 2,
      'the river pixel is much bluer than the same ground without it', 'dry ' + dry.map(v => v | 0).join(',') + ' vs river ' + river.map(v => v | 0).join(','));

    /* ---------------- M5.1.5: the seam ---------------- */
    const west = G.colourAt(P, PALETTE, 0.0008, 0.4), east = G.colourAt(P, PALETTE, 0.9992, 0.4);
    const seam = Math.max(Math.abs(west[0] - east[0]), Math.abs(west[1] - east[1]), Math.abs(west[2] - east[2]));
    check('Longitude 0 has no seam: both sides of it are drawn the same',
      seam <= 14, 'at most 14 units on any channel', seam + ' units');
    const wrapA = G.sampleGrid(P, 0, 0.4, 'elev'), wrapB = G.sampleGrid(P, 1, 0.4, 'elev');
    check('The field wraps: longitude 0 and longitude 1 are the same place',
      Math.abs(wrapA - wrapB) < 1e-9, 'identical samples', wrapA.toFixed(3) + ' / ' + wrapB.toFixed(3));

    /* ---------------- M5.1.6: the slope is the record's ---------------- */
    const ramp = { W: 20, H: 10, elev: new Float32Array(200), p: { seed: 7 } };
    for (let j = 0; j < 10; j++) for (let i = 0; i < 20; i++) ramp.elev[j * 20 + i] = i < 10 ? i * 100 : (19 - i) * 100;
    const g = G.gradient(ramp, 5.5 / 20, 0.5);
    check('The gradient points uphill, eastward, on ground that rises eastward',
      g[0] > 50 && Math.abs(g[1]) < 1, 'a positive east-west slope', 'dx ' + g[0].toFixed(1) + ', dy ' + g[1].toFixed(1));

    /* ---------------- M5.1.7: no colour can leave the texture ---------------- */
    let bad = 0;
    for (let i = 0; i < a1.pixels.length; i += 4) {
      const alpha = a1.pixels[i + 3];
      if (alpha !== 255) bad++;
      for (let c = 0; c < 3; c++) if (!(a1.pixels[i + c] >= 0 && a1.pixels[i + c] <= 255)) bad++;
    }
    check('Every pixel is an opaque, in-range colour', bad === 0, '0 bad channels', bad + ' bad');

    const landCount = (() => { let n = 0; for (let y = 0; y < 90; y++) for (let x = 0; x < 180; x++) if (G.landAt(P, (x + 0.5) / 180, (y + 0.5) / 90)) n++; return n; })();
    check('The summary\'s land count is the picture\'s own land count',
      landCount === a1.summary.landPixels, 'the same count', landCount + ' / ' + a1.summary.landPixels);

    /* ---------------- M5.1.8: a real recorded world, not only the synthetic one ---------------- */
    const files = T.fixtures();
    if (files.length) {
      const { planets } = T.openFixture(files[0]);
      const real = planets.find(q => q && q.W && q.elev);
      if (real) {
        const built = G.buildPixels(real, PALETTE, 120, 60);
        let realBad = 0;
        for (let j = 0; j < real.H; j++) for (let i = 0; i < real.W; i++)
          if (G.landAt(real, (i + 0.5) / real.W, (j + 0.5) / real.H) !== (real.elev[j * real.W + i] > 0)) realBad++;
        check('A recorded fixture world builds a texture with its own geography intact',
          built.summary.landPixels > 0 && realBad === 0 && built.summary.width === 120,
          'a drawn texture and 0 reclassified cells', built.summary.landShare + ' land, ' + realBad + ' reclassified, ' + built.summary.sourceGrid + ' source');
        num('fixture_land_share', built.summary.landShare);
        num('fixture_source', built.summary.sourceGrid);
      }
    }

    num('apparent_gain', a1.summary.apparentGain);
    num('land_share', a1.summary.landShare);
    num('seam_units', seam);
    num('detail_max_sum', biggest);
    num('M5.1 checks', 15);
  } catch (e) { console.error(e && e.stack || e); process.exitCode = 1; }
  done();
})();
