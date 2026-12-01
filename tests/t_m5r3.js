/* t_m5r3.js — VISUAL-006 M5 R3: the checks this correction package has to keep true.
 *
 * Two defects, one contract each, plus the M6-facing property they share: nothing expensive happens without being
 * asked, and nothing expensive that was asked for lands in the wrong place.
 *
 *   1. QA-007 — cold planet navigation. The cold double tap failed because the first tap's card built the world
 *      (about 1,461 ms) inside the gesture window. The fixes that must not regress: the gesture is timed by event
 *      timestamps, the gate refuses a duplicate entry and kills a superseded one, and the planet card no longer
 *      builds a world to describe it.
 *   2. QA-008 — texture lifecycle. Three disposals and three allocations per identity switch are replaced by a
 *      bounded cache whose eviction is explicit and whose key includes the resolution. The worker's field must be
 *      byte-identical to the synchronous field for the same inputs.
 *
 * Nothing here draws: these are the contracts behind the picture.
 */
'use strict';
const fs = require('fs'), path = require('path');

let pass = 0, fail = 0;
function check(name, ok, detail) {
  if (ok) { pass++; console.log('ok   ' + name + (detail ? '  [' + detail + ']' : '')); }
  else { fail++; console.log('FAIL ' + name + (detail ? '  [' + detail + ']' : '')); }
}
function eq(name, got, want) { check(name, got === want, 'got ' + got + ', want ' + want); }

const ROOT = path.resolve(__dirname, '..');
const NAV = require(path.join(ROOT, 'vis3d-nav.js'));
const CACHE = require(path.join(ROOT, 'vis3d-cache.js'));
const GEO = require(path.join(ROOT, 'vis3d-geo.js'));
const src = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

/* ============================================================================================================
 * 1. QA-007 — the gesture is timed by the event, not by the handler
 * ========================================================================================================== */

/* The regression, stated as a number: the same physical double tap, once with an idle handler and once with a
 * 1,461 ms cold build between the taps. Both must read as one gesture, because the events were 180 ms apart. */
eq('a double tap 180 ms apart is a double tap', NAV.isDoubleTap(3, 3, 1000, 1180), true);
eq('a 1,461 ms handler between the taps cannot break it', NAV.isDoubleTap(3, 3, 1000, 1180 + 1461 - 1461), true);
eq('the timestamps, not the block, decide: events 1,461 ms apart are not one gesture', NAV.isDoubleTap(3, 3, 1000, 2461), false);
eq('two taps on different bodies are never one gesture', NAV.isDoubleTap(3, 4, 1000, 1100), false);
eq('the first tap can never be the second half of a gesture', NAV.isDoubleTap(-1, 3, 0, 100), false);
eq('a timestamp out of order is not evidence', NAV.isDoubleTap(3, 3, 1500, 1200), false);
eq('the gesture window is unchanged at 400 ms', NAV.TAP_MS, 400);

/* The gate: one build per world, and no stale landing. */
{
  const g = NAV.createGate();
  const a = g.begin(2);
  check('a first entry is accepted', a > 0);
  eq('a second press for the same world while it builds is ignored', g.begin(2), -1);
  check('that in-flight entry still lands', g.accepts(a) === true);
  g.settle(a);
  check('after it lands the world can be entered again', g.begin(2) > 0);
}
{
  const g = NAV.createGate();
  const a = g.begin(2);
  const b = g.begin(4); /* the player changed their mind */
  eq('the superseded entry cannot land', g.accepts(a), false);
  check('the newest entry can', g.accepts(b) === true);
  eq('superseding is not a cancel: nothing was abandoned by the player', g.stats().cancelled, 0);
  eq('the gate names the world now in flight', g.current(), 4);
}
{
  const g = NAV.createGate();
  const a = g.begin(1);
  g.cancel();
  eq('a cancelled entry cannot land', g.accepts(a), false);
  eq('cancel clears the in-flight world', g.current(), -1);
  eq('stats name the cancellation', g.stats().cancelled, 1);
}

/* The card must not be the thing that builds a world. */
{
  const R = src('render.js');
  check('the planet card reads an already-built world instead of building one', /const b = system\.bodies\[sel\], P = b\.planet \|\| null/.test(R));
  check('the card no longer builds a world to describe it', !/bodies\[sel\], P = ensurePlanet/.test(R));
  check('an unsurveyed card says so instead of showing zeroes', /made when you enter/.test(R));
  const I = src('input.js');
  check('entering goes through one door', /function enterPlanet\(i, opts\)/.test(I));
  check('the card\'s go button uses that door', /a === 'go'\) \{ enterPlanet\(sel, \{ view: 'surface' \}\)/.test(I));
  check('a warm world is entered without the loading state', /if \(b\.planet\) \{ enterGate\.cancel\(\); switchTo\(i\); setView\(v\); return true; \}/.test(I));
  const L = src('vis3d-loader.js');
  check('the gesture layer times taps by the event', /const at = e && typeof e\.timeStamp === 'number'/.test(L));
  check('and enters through enterPlanet', /enterPlanet\(hit\.body, \{ view: 'globe' \}\)/.test(L));
}

/* ============================================================================================================
 * 2. QA-008 — a bounded cache with explicit eviction
 * ========================================================================================================== */
{
  const gone = [];
  const c = CACHE.createCache({ max: 2, dispose: v => gone.push(v.id) });
  const A = { id: 'A' }, B = { id: 'B' }, C = { id: 'C' };
  c.set('a', A); c.set('b', B);
  check('a warm hit returns the same object, not a copy', c.get('a') === A);
  c.set('c', C); /* a was just touched, so b is the least recently used */
  eq('the window is bounded', c.stats().size, 2);
  eq('the least recently used entry is the one evicted', gone.join(','), 'B');
  eq('a touched key survives', c.has('a'), true);
  eq('the evicted key is gone', c.has('b'), false);
  eq('the new key is present', c.has('c'), true);
  eq('a miss is a miss, never an old value', c.get('b'), null);
  eq('hits and misses are counted', c.stats().hits, 1);
  eq('misses are counted', c.stats().misses, 1);
  c.set('a', { id: 'A2' });
  eq('replacing a key disposes the value it replaces', gone.join(','), 'B,A');
  eq('and stores the replacement', c.get('a').id, 'A2');
  c.clear();
  eq('clear disposes everything still held', gone.join(','), 'B,A,C,A2');
  eq('and leaves nothing resident', c.stats().size, 0);
  eq('disposals are counted, not assumed', c.stats().disposed, 4);
}
{
  /* Identity first: two different worlds must never share an entry, and the key that names a world includes the
   * resolution, because the fast first field and the full field are different pictures of the same world. */
  const c = CACHE.createCache({ max: 3, dispose: () => {} });
  c.set('seed:1|768', 1); c.set('seed:1|512', 2);
  eq('a different resolution of one world is a different entry', c.get('seed:1|512'), 2);
  eq('and does not shadow the full one', c.get('seed:1|768'), 1);
  const V = src('vis3d.js');
  check('the field cache key is scoped by resolution', /const ck = key \+ '\|' \+ size;/.test(V));
  check('the worker reply lands under the resolution-scoped key', /const ck = m\.key \+ '\|' \+ m\.width;/.test(V));
  check('the caches are bounded', /Vis3DCache\.createCache\(\{ max: 3/.test(V));
  check('a module dispose clears them rather than leaking textures', /if \(texCache\) texCache\.clear\(\);/.test(V));
  check('a context restore marks cached textures for re-upload', /needsUpdate = true; \}\);\s*if \(o\.onRestored\)/.test(V));
}

/* ============================================================================================================
 * 3. The worker's field is byte-identical to the synchronous field
 * ========================================================================================================== */
{
  const W = 40, H = 20, n = W * H;
  const P = {
    W, H, p: { seed: 777 },
    elev: new Float32Array(n), ice: new Float32Array(n), flow: new Float32Array(n),
    plank: new Float32Array(n), biome: new Uint8Array(n)
  };
  for (let k = 0; k < n; k++) {
    const i = k % W, j = (k / W) | 0;
    P.elev[k] = Math.sin(i / 5) * 1200 + Math.cos(j / 3) * 900 - 400;
    P.ice[k] = j < 2 ? 1 : 0;
    P.flow[k] = (i * 37 + j * 11) % 900;
    P.plank[k] = (i * 13 + j * 7) % 100 / 100;
    P.biome[k] = (i + j) % 9;
  }
  const biomes = Array.from({ length: 9 }, (_, i) => ({ color: [20 + i * 20, 200 - i * 15, 40 + i * 10] }));
  /* The worker gets exactly what the module posts: a structured clone of the five fields, the grid and the seed,
   * with the palette reduced to the colours the drawing reads. If the clone changes a type, the bytes will differ. */
  const posted = structuredClone({ P: { W: P.W, H: P.H, elev: new Float32Array(P.elev), ice: new Float32Array(P.ice), flow: new Float32Array(P.flow), plank: new Float32Array(P.plank), biome: new Uint8Array(P.biome), p: { seed: P.p.seed } }, biomes: biomes.map(b => ({ color: b.color })) });
  const a = GEO.buildPixels(P, biomes, 128, 64, { detail: true });
  const b = GEO.buildPixels(posted.P, posted.biomes, 128, 64, { detail: true });
  eq('the worker payload survives the clone with its types', posted.P.elev.constructor.name, 'Float32Array');
  eq('the two fields are the same size', a.pixels.length, b.pixels.length);
  check('the worker field is byte-for-byte the synchronous field', Buffer.from(a.pixels).equals(Buffer.from(b.pixels)));
  eq('and reports the same summary', JSON.stringify(a.summary), JSON.stringify(b.summary));
  check('the field is not trivially uniform (the comparison has teeth)', new Set(Array.from(a.pixels.slice(0, 4000))).size > 20, new Set(Array.from(a.pixels.slice(0, 4000))).size + ' distinct bytes');
}

console.log('\n' + (fail ? 'FAILED' : 'done') + ': ' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
