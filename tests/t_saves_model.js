// The save format in Node: the v89 save upgrades, refusals are refused, and a tree round trip keeps shared parts shared.
const T = require('./lib.js'), { check, done, Saves, openFixture, invariants } = T;
{ let o = null, err = ''; try { o = openFixture('v89.s2w.txt'); } catch (e) { err = e.message; }
  check('The v89 save (version 1) opens and upgrades to version 2', o && o.from === 1 && o.g.v === 2, 'from 1 to 2', o ? `from ${o.from} to ${o.g.v}` : err);
  if (o) { const bad = invariants(o.cur); check('The upgraded v89 world is healthy', !bad.length, 'no bad values', bad.slice(0, 2).join('; ') || 'none'); } }
{ const tryOpen = raw => { try { const { g } = Saves.migrate(raw); Saves.checkGame(g); return 'ACCEPTED'; } catch (e) { return e.message; } };
  check('A save from a newer version is refused', /newer version/.test(tryOpen({ v: 99, format: 'spore2-world' })), 'refused: newer version', tryOpen({ v: 99, format: 'spore2-world' }));
  check('A save with no version is refused', /no version/.test(tryOpen({ format: 'spore2-world' })), 'refused: no version', tryOpen({ format: 'spore2-world' }));
  let m = ''; try { Saves.fromTree({ a: { $ref: 9 } }, []); m = 'ACCEPTED'; } catch (e) { m = e.message; } check('A broken reference is refused', m !== 'ACCEPTED', 'refused', m);
  try { Saves.fromTree({ a: { $ta: 'f32', d: 'AAA=' } }, []); m = 'ACCEPTED'; } catch (e) { m = e.message; } check('A cut-short number list is refused', m !== 'ACCEPTED', 'refused', m); }
{ const shared = { n: 1 }, o = { a: shared, b: shared, arr: new Float32Array([1.5, NaN].slice(0, 1)), m: new Map([['k', shared]]), s: new Set([1, 2]), u: undefined, $odd: 3 }; o.self = o;
  const back = Saves.fromTree(JSON.parse(JSON.stringify(Saves.toTree(o))), []);
  check('The tree keeps shared parts shared, cycles, Map, Set, undefined and $ keys', back.a === back.b && back.self === back && back.m.get('k') === back.a && back.s.has(2) && 'u' in back && back.u === undefined && back.$odd === 3 && back.arr[0] === 1.5, 'all kept', 'checked'); }
done();
