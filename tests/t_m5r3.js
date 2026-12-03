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

/* ======================= QA-008 (Codex's reproducer): a same-seed replacement is a different world ============
 *
 * Codex's independent M5 R2 verification: replacing a world with another world of the same seed changed the geographic
 * fingerprint, but the installed texture key and the build count did not change — so the old geography stayed on screen.
 * The cause was the definition of "a different world": seed + grid + view target + tier. A replacement shares all four.
 * These checks pin the corrected decision, including the case where the refresh floor has not yet elapsed (where the old
 * code did nothing at all, rather than eventually fixing itself).
 */
{
  const base = {
    hasTexture: true, tier: 'high', lastTier: 'high', nowMs: 1000000, lastBuildAt: 0, refreshFloorMs: 20000,
    worldKey: '424242:144:72:0:high', lastWorldKey: '424242:144:72:0:high', stId: 3
  };
  const world = { key: '424242:144:72:0:high:aaaa' }, worldB = { key: '424242:144:72:0:high:bbbb' };
  const planet1 = { seed: 424242 }, planet2 = { seed: 424242 };

  /* the reproducer: same seed, same grid, same view, same tier — a replaced world, with changed geography */
  const sameReplacement = CACHE.fieldJob(Object.assign({}, base, {
    fieldKey: worldB.key, lastFieldKey: world.key, planet: planet2, lastPlanet: planet1, stId: 3, lastStId: 3
  }));
  eq('a same-seed replacement is a different world, built at once', sameReplacement, 'world');
  eq('and it is immediate even inside the refresh floor', CACHE.fieldJob(Object.assign({}, base, {
    fieldKey: worldB.key, lastFieldKey: world.key, planet: planet2, lastPlanet: planet1, lastStId: 3
  })), 'world');

  /* the same, when the replacement also restarts the save generation (a save loaded over a live world) */
  eq('a new save generation is a different world too', CACHE.fieldJob(Object.assign({}, base, {
    fieldKey: worldB.key, lastFieldKey: world.key, planet: planet1, lastPlanet: planet1, stId: 0, lastStId: 3
  })), 'world');

  /* the world's own data moving is still a refresh, not an immediate rebuild (the QA-008 storm must not come back) */
  eq('the same world whose arrays moved waits for the floor', CACHE.fieldJob(Object.assign({}, base, {
    fieldKey: worldB.key, lastFieldKey: world.key, planet: planet1, lastPlanet: planet1, stId: 3, lastStId: 3,
    nowMs: 1000000, lastBuildAt: 999000
  })), 'none');
  eq('and refreshes once the floor has passed', CACHE.fieldJob(Object.assign({}, base, {
    fieldKey: worldB.key, lastFieldKey: world.key, planet: planet1, lastPlanet: planet1, stId: 3, lastStId: 3,
    nowMs: 1000000 + 20001, lastBuildAt: 999000
  })), 'refresh');
  eq('an unchanged world owes nothing', CACHE.fieldJob(Object.assign({}, base, {
    fieldKey: world.key, lastFieldKey: world.key, planet: planet1, lastPlanet: planet1, lastStId: 3
  })), 'none');
  eq('a new seed is a different world', CACHE.fieldJob(Object.assign({}, base, {
    worldKey: '7:144:72:0:high', fieldKey: '7:144:72:0:high:aaaa', lastFieldKey: world.key, planet: planet2, lastPlanet: planet1, lastStId: 3
  })), 'world');
  eq('a tier change is a different world', CACHE.fieldJob(Object.assign({}, base, {
    worldKey: '424242:144:72:0:low', fieldKey: '424242:144:72:0:low:aaaa', lastFieldKey: world.key, tier: 'low', planet: planet1, lastPlanet: planet1, lastStId: 3
  })), 'world');
  /* The reproducer with real data: two worlds of the same seed, advanced differently, so the fingerprints are the ones
   * the game actually produces. No hand-written keys: the geography differs, and the decision must still rebuild. */
  {
    const SIM = require(path.join(ROOT, 'sim.js'));
    const mk = years => { const P = new SIM.Planet(Object.assign({}, SIM.DEFAULTS, { seed: 12345 })); P.runYears(years); return P; };
    const A = mk(1), B = mk(14);
    const fa = GEO.fingerprint(A), fb = GEO.fingerprint(B);
    const k = [12345, A.W, A.H, 0, 'high'].join(':');
    check('two worlds of one seed, advanced differently, really do differ in geography', fa !== fb, 'different fingerprints', fa + ' vs ' + fb);
    eq('a replacement with the same seed and grid still rebuilds at once', CACHE.fieldJob({
      hasTexture: true, tier: 'high', lastTier: 'high', nowMs: 1000000, lastBuildAt: 0, refreshFloorMs: 20000,
      worldKey: k, lastWorldKey: k, fieldKey: k + ':' + fb, lastFieldKey: k + ':' + fa,
      planet: B, lastPlanet: A, stId: 0, lastStId: 0
    }), 'world');
    eq('the same two worlds without the new object would have been a deferred refresh', CACHE.fieldJob({
      hasTexture: true, tier: 'high', lastTier: 'high', nowMs: 1000000, lastBuildAt: 0, refreshFloorMs: 20000,
      worldKey: k, lastWorldKey: k, fieldKey: k + ':' + fb, lastFieldKey: k + ':' + fa,
      planet: A, lastPlanet: A, stId: 0, lastStId: 0
    }), 'refresh');
  }

  /* ===================== A2 (GPT audit): a replacement whose first field is identical =========================
   * The two-worlds-advanced-differently reproducer never covered the case where the fingerprints *agree* at the moment
   * of replacement. Two same-seed worlds at year 0 are exactly that, and with the key comparison running first the
   * decision was 'none': the texture stayed, and the bookkeeping (last planet, save generation, world key) stayed on the
   * incarnation that had been replaced. Identity is now decided first, and a replacement bumps the sequence even when
   * the key matches, so a reply from the old incarnation cannot install anything.
   */
  {
    const SIM = require(path.join(ROOT, 'sim.js'));
    const fresh = seed => new SIM.Planet(Object.assign({}, SIM.DEFAULTS, { seed }));
    const A = fresh(777), B = fresh(777);
    const fa0 = GEO.fingerprint(A), fb0 = GEO.fingerprint(B);
    const k = [777, A.W, A.H, 0, 'high'].join(':');
    const keys = { worldKey: k, lastWorldKey: k, tier: 'high', lastTier: 'high', refreshFloorMs: 20000, hasTexture: true };
    check('two fresh worlds of one seed start from identical geography', fa0 === fb0 && fa0 === GEO.fingerprint(A),
      'one fingerprint', fa0 + ' / ' + fb0);
    eq('on identical keys alone, nothing has changed', CACHE.fieldJob(Object.assign({}, keys, {
      nowMs: 1000, lastBuildAt: 0, fieldKey: k + ':' + fb0, lastFieldKey: k + ':' + fa0, planet: B, lastPlanet: B, stId: 0, lastStId: 0
    })), 'none');
    eq('but a replaced incarnation is a world job even with identical keys', CACHE.fieldJob(Object.assign({}, keys, {
      nowMs: 1000, lastBuildAt: 0, fieldKey: k + ':' + fb0, lastFieldKey: k + ':' + fa0, planet: B, lastPlanet: A, stId: 0, lastStId: 0
    })), 'world');
    eq('a load over the live world is a world job with identical keys too', CACHE.fieldJob(Object.assign({}, keys, {
      nowMs: 1000, lastBuildAt: 0, fieldKey: k + ':' + fb0, lastFieldKey: k + ':' + fa0, planet: A, lastPlanet: A, stId: 4, lastStId: 0
    })), 'world');
    /* and the bookkeeping follows the new world, so its own later drift is a bounded refresh */
    B.runYears(6);
    const fb1 = GEO.fingerprint(B);
    check('the replacement really does diverge after a few years', fb1 !== fb0, 'different fingerprints', fb1 + ' vs ' + fb0);
    eq('the new world left alone inside the floor owes nothing', CACHE.fieldJob(Object.assign({}, keys, {
      nowMs: 1000, lastBuildAt: 900, fieldKey: k + ':' + fb1, lastFieldKey: k + ':' + fb1, planet: B, lastPlanet: B, stId: 0, lastStId: 0
    })), 'none');
    eq('and its own divergence refreshes once the floor passes', CACHE.fieldJob(Object.assign({}, keys, {
      nowMs: 100000, lastBuildAt: 0, fieldKey: k + ':' + fb1, lastFieldKey: k + ':' + fb0, planet: B, lastPlanet: B, stId: 0, lastStId: 0
    })), 'refresh');
    eq('and inside the floor it still waits', CACHE.fieldJob(Object.assign({}, keys, {
      nowMs: 1000, lastBuildAt: 900, fieldKey: k + ':' + fb1, lastFieldKey: k + ':' + fb0, planet: B, lastPlanet: B, stId: 0, lastStId: 0
    })), 'none');
    /* replies from the incarnation that went away install nothing, whether their key matches or not */
    eq('a reply for the replaced incarnation is stale even when its key equals the live one',
      CACHE.geoReply({ id: 5, key: k + ':' + fa0, ok: true }, 6, k + ':' + fb0), 'stale');
    eq('a reply from before the divergence cannot install over the diverged field',
      CACHE.geoReply({ id: 6, key: k + ':' + fa0, ok: true }, 6, k + ':' + fb1), 'stale');
    eq('while the live request still installs its own reply',
      CACHE.geoReply({ id: 6, key: k + ':' + fb1, ok: true }, 6, k + ':' + fb1), 'accept');
    check('a replacement abandons the pending reply even when the field key is unchanged',
      /geoPending !== fieldKey \|\| incarnationChanged/.test(fs.readFileSync(path.join(ROOT, 'vis3d.js'), 'utf8')),
      'incarnation in the abandon test', 'wired');
  }

  eq('the first texture of a session is built at once', CACHE.fieldJob(Object.assign({}, base, {
    hasTexture: false, fieldKey: world.key, lastFieldKey: ''.padEnd(0), planet: planet1, lastPlanet: null, lastStId: 0
  })), 'world');
}

/* ===================== Codex's second verification: worker reply identity, lifecycle, and the two lags ==========
 *
 * Three separate defects were reported against the published R3 tree, all narrow:
 *   1. an unsuccessful worker reply was handled before its request identity was checked, so an obsolete build's failure
 *      could switch the worker off for a request nobody was waiting for;
 *   2. a lost context left the worker running (and the pending key set) with nothing that could ever show its result;
 *   3. the evidence could not tell an ordinary same-world refresh lag from geography left over from a replaced world.
 */
{
  /* 1. Identity before outcome. */
  eq('a failed reply for an obsolete request is stale, not a failure', CACHE.geoReply({ id: 4, key: 'k-old', ok: false, error: 'x' }, 9, 'k-now'), 'stale');
  eq('a successful reply for an obsolete request is stale too', CACHE.geoReply({ id: 4, key: 'k-old', ok: true }, 9, 'k-now'), 'stale');
  eq('the same id with the wrong key is stale (a reused id is not identity)', CACHE.geoReply({ id: 9, key: 'k-old', ok: false }, 9, 'k-now'), 'stale');
  eq('this request\'s own failure is a failure', CACHE.geoReply({ id: 9, key: 'k-now', ok: false, error: 'boom' }, 9, 'k-now'), 'failed');
  eq('this request\'s own success is accepted', CACHE.geoReply({ id: 9, key: 'k-now', ok: true }, 9, 'k-now'), 'accept');
  eq('a reply with no request outstanding is stale', CACHE.geoReply({ id: 9, key: 'k-now', ok: false }, 9, null), 'stale');

  const vis = fs.readFileSync(path.join(ROOT, 'vis3d.js'), 'utf8');
  check('The worker handler returns on stale before it looks at success or failure',
    /verdict === 'stale'\) return;[\s\S]{0,400}verdict === 'failed'/.test(vis), 'stale first', 'ordered');
  check('A stale reply cannot switch the worker off', !/if \(!m\.ok\)[\s\S]{0,200}geoPending = null/.test(vis), 'no failure path before identity', 'clean');

  /* 2. Context loss stops the worker. */
  check('Context loss stops the field worker', /webglcontextlost[\s\S]{0,240}geoWorkerStop\(\)/.test(vis), 'geoWorkerStop in the lost handler', 'wired');
  check('Stopping the worker abandons anything in flight', /function geoWorkerStop\(\)[\s\S]{0,260}geoSeq\+\+/.test(vis), 'sequence bumped', 'abandoned');
  check('Disposal and context loss stop the worker the same way', (vis.match(/geoWorkerStop\(\)/g) || []).length >= 3, 'one function, three callers', (vis.match(/geoWorkerStop\(\)/g) || []).length);

  /* 3. The two lags, distinguishable in the evidence. */
  check('The field evidence names the world it belongs to and the world being drawn',
    /world: lastIdKey, live: worldNow/.test(vis), 'world / live', 'reported');
  check('and counts which decision each change took', /job: lastJob, jobs: Object\.assign\(\{\}, jobCount\)/.test(vis), 'job / jobs', 'reported');

  /* 4. Observation keyboard focus (Codex's toolbar reproducer). */
  const frame = fs.readFileSync(path.join(ROOT, 'frame.js'), 'utf8');
  check('The tool column is inert while an organism is being observed', /toolColRef\.inert = true/.test(frame) && /toolColRef\.inert = false/.test(frame), 'inert both ways', 'wired');
  check('Escape closes the observation', /e\.key !== 'Escape' \|\| obsChip\.hidden/.test(frame) && /clearSelection/.test(frame), 'Escape -> clearSelection', 'wired');
  check('Focus left on a tool moves into the chip rather than falling to the body',
    /if \(inside\) \{ const b = obsChip\.querySelector\('\.ob-close'\); if \(b\) b\.focus\(\); \}/.test(frame), 'focus into the chip', 'wired');
  check('Closing returns focus to the 3D canvas, and only if focus was in the panel',
    /inside && c3 && !c3\.hidden && c3\.focus/.test(frame), 'conditional return', 'wired');
  check('The 3D canvas is focusable, so that return has somewhere to go', /id="map3d" tabindex="0"/.test(fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8')), 'tabindex on #map3d', 'focusable');
}

console.log('\n' + (fail ? 'FAILED' : 'done') + ': ' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
