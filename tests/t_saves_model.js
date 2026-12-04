// The save format in Node: the v89 save upgrades, refusals are refused, and a tree round trip keeps shared parts shared.
const T = require('./lib.js'), { check, done, Saves, openFixture, invariants } = T;
{
  const source = new Float32Array(5001);
  source[5000] = 0.75;
  const restored = Saves.fromTree(Saves.toTree(source), []);
  check('Large typed arrays survive serialization', restored instanceof Float32Array && restored.length === source.length && restored[5000] === 0.75);
}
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
/* build 108 (independent audit, F-01, F-03): a world is checked for real numbers everywhere, and refuses markup */
{ const o = openFixture('realms.s2w.txt'), g = o.g, cur = g.system.bodies[g.cur].planet;
  const refused = k => { const a = cur[k], was = a[3]; a[3] = NaN; let msg = 'ACCEPTED'; try { Saves.checkGame(g); } catch (e) { msg = e.message; } a[3] = was; return msg !== 'ACCEPTED'; };
  const keys = ['Tmin', 'Tmax', '_accT', '_mn', '_mx', 'artMut'], no = keys.filter(k => !refused(k));
  check('A save with NaN anywhere in its maps is refused, not only in the core ones', no.length === 0, `all ${keys.length} refused`, no.length ? 'accepted: ' + no.join(', ') : `${keys.length} of ${keys.length} refused`); }
{ const o = openFixture('realms.s2w.txt'), g = o.g, cur = g.system.bodies[g.cur].planet, sp = cur.animals[0], was = sp.cover[0];
  sp.cover[0] = NaN; let msg = 'ACCEPTED'; try { Saves.checkGame(g); } catch (e) { msg = e.message; } sp.cover[0] = was;
  check('A save whose lineage cover holds a value that is not a number is refused', msg !== 'ACCEPTED', 'refused', msg); }
{ const o = openFixture('realms.s2w.txt'), g = o.g, cur = g.system.bodies[g.cur].planet, sp = cur.animals[0], was = sp.name;
  sp.name = '<b>audit-marker</b>'; let msg = 'ACCEPTED', n = 0; try { n = Saves.checkGame(g); } catch (e) { msg = e.message; }
  /* build 108: a player who types < in a name or a question must never be locked out of their own world, so the door does not refuse the world:
     it makes every angle bracket inert before the world is used, which is stronger than refusing one string at one place, and it is checked over
     the whole tree, not only the name that was touched. */
  let left = 0; const seen = new Set();
  (function w(v) { if (!v || typeof v !== 'object' || seen.has(v) || ArrayBuffer.isView(v)) return; seen.add(v);
    if (Array.isArray(v)) return v.forEach(w); if (v instanceof Map) { for (const [k, x] of v) { w(k); w(x); } return; } if (v instanceof Set) return [...v].forEach(w);
    for (const k of Object.keys(v)) { const x = v[k]; if (typeof x === 'string') { if (/[<>]/.test(x)) left++; } else w(x); } })(g);
  check('A save whose names carry markup opens, with every < and > made inert', msg === 'ACCEPTED' && n >= 1 && sp.name === '‹b›audit-marker‹/b›' && left === 0, 'opened, brackets left inert', `${msg}, ${n} changed, no string left with < or >: ${left === 0}`);
  sp.name = was;
  const raw = '<b>"x" & \'y\'</b>';
{ /* build 108: the whole door, not only the check — a world written out and read back, with < in a player name and in a lineage name, opens
     (a player is never locked out of a save of their own) and every bracket in it is made inert on the way in */
  const o = openFixture('realms.s2w.txt'), g = o.g, cur = g.system.bodies[g.cur].planet;
  g.settings = Object.assign({}, g.settings || {}, { player: 'Bren<dan' });
  cur.animals[0].name = '<i>marker</i>';
  const back = Saves.fromTree(JSON.parse(JSON.stringify(Saves.toTree(g))), []);
  let msg = 'ACCEPTED', n = 0; try { n = Saves.openObject(back).neutralised; } catch (e) { msg = e.message; }
  check('A world with < in a player name and a lineage name opens from a real save, and both are made inert', msg === 'ACCEPTED' && n >= 2 && back.settings.player === 'Bren‹dan' && back.system.bodies[back.cur].planet.animals[0].name === '‹i›marker‹/i›', 'opened, no lockout', `${msg}, ${n} changed, player "${back.settings && back.settings.player}"`);
}
    check('The panels escape what they draw (the one helper ui.js, places.js and closeview.js use)', Saves.esc(raw) === '&lt;b&gt;&quot;x&quot; &amp; &#39;y&#39;&lt;/b&gt;', 'every & < > " and \' escaped', Saves.esc(raw));
}
{ /* build 108 (audit AUD-003): the door must cover every kind of saved text, not one name: a species, an animal, a town, a realm, a
     lexeme and an event in the ledger, each carrying an element with an event handler. It is the whole string tree that is walked, so
     what is checked here is the door, not one place that happened to be touched. Browser execution (the handler never runs) still needs
     the page tier, which cannot run in this workspace. */
  const o = openFixture('realms.s2w.txt'), g = o.g, cur = g.system.bodies[g.cur].planet;
  const BAD = '<img src=x onerror="window.__audit=1">'; const missing = [];
  const put = (obj, k, where) => { if (obj && typeof obj[k] === 'string') obj[k] = BAD; else missing.push(where); };
  const an = (cur.animals || []).find(a => a && a.lang && a.lang.lex) || (cur.animals || [])[0]; /* the animal that speaks, so the lexeme is a real target on this fixture */
  put((cur.species || [])[0], 'name', 'species name'); put(an, 'name', 'animal name'); put((cur.settlements || [])[0], 'name', 'town name');
  put((cur.realms || [])[0], 'name', 'realm name'); put(cur.ledger && cur.ledger.e && cur.ledger.e[cur.ledger.e.length - 1], 'text', 'ledger event text');
  put(an && an.lang && an.lang.lex, 'fire', 'language lexeme');
  check('The markup case plants its payload in all six kinds of saved text', missing.length === 0, 'all six: species name, animal name, town name, realm name, ledger event text, language lexeme', missing.length ? 'missing: ' + missing.join(', ') : 'all six planted');
  const back = Saves.fromTree(JSON.parse(JSON.stringify(Saves.toTree(g))), []);
  let msg = 'ACCEPTED', n = 0; try { n = Saves.openObject(back).neutralised; } catch (e) { msg = e.message; }
  let left = 0; const seen = new Set();
  (function w(v) { if (!v || typeof v !== 'object' || seen.has(v) || ArrayBuffer.isView(v)) return; seen.add(v);
    if (Array.isArray(v)) return v.forEach(w); if (v instanceof Map) { for (const [k, x] of v) { w(k); w(x); } return; } if (v instanceof Set) return [...v].forEach(w);
    for (const k of Object.keys(v)) { const x = v[k]; if (typeof x === 'string') { if (/[<>]/.test(x)) left++; } else w(x); } })(back);
  check('Markup in a species, animal, town, realm, lexeme and event text opens with every bracket inert', msg === 'ACCEPTED' && missing.length === 0 && n >= 6 && left === 0, 'all six made inert, none left', `${msg}, ${n} changed, ${left} string(s) still holding < or >`);
  check('The escape helper leaves no live bracket in that payload', !/[<>]/.test(Saves.esc(BAD)) && /onerror/.test(Saves.esc(BAD)), 'brackets escaped, text kept', Saves.esc(BAD));
}

done();
