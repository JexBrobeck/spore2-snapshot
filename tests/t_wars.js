// Build 69: wars from recorded reasons, peace terms, alliances (diplomacy.js).
//  1. A raid (told by society.js as it happens, with its ledger entry) becomes a grievance of the raided realm against the raider's, linked to the entry; grievances fade by half in 80 years.
//  2. A war is declared from grievances: the war entry carries them as causes (links to the events), with the strength ratio and boldness, and an aim.
//  3. Allies are drawn in; allies are left out of each other's raids.
//  4. A war ends with terms: a clear loser pays tribute and keeps a truce; an even war ends in a longer truce; a truce blocks a new war.
//  5. Tribute is paid each year and resented (a grievance of the payer).
//  6. Two realms with a grievance against the same third ally; an alliance breaks when the allies fall out.
//  7. Over 300 years on the settled world, wars are declared with recorded reasons and towns change hands.
const T = require('./lib.js'), { check, num, done, openFixture, S, GAME } = T;
const D = require(GAME + '/diplomacy.js'), Lg = require(GAME + '/ledger.js');
/* a small stub world: three realms in a row, each with one town; might is the town's size */
const mk = () => {
  const P = { year: 1000, W: 100, H: 50, ledger: { n: 0, e: [] }, wars: [], seq: 0.5, rand() { return this.seq; } };
  P.realms = [{ id: 1, name: 'Ash', sp: 11, seat: 101, purse: 50, tribute: 10, conc: 0.5 }, { id: 2, name: 'Birch', sp: 11, seat: 102, purse: 50, tribute: 10, conc: 0.5 }, { id: 3, name: 'Cedar', sp: 11, seat: 103, purse: 50, tribute: 10, conc: 0.5 }];
  P.settlements = [{ id: 101, name: 'Ashford', sp: 11, realm: 1, k: 10 * 100 + 10, size: 900 }, { id: 102, name: 'Birchholm', sp: 11, realm: 2, k: 10 * 100 + 18, size: 300 }, { id: 103, name: 'Cedarmar', sp: 11, realm: 3, k: 10 * 100 + 26, size: 400 }];
  return P;
};
const sp = { id: 11, name: 'Folk', skills: { language: 1 }, under: {} };
const H = P => ({ byId: new Map([[11, sp]]), might: st => st.size, wallLevel: () => 0, boldOf: () => 0.5, rev: () => {},
  warNote: (X, Y) => { const a = 'r' + X.realm, b = 'r' + Y.realm; if (P.wars.find(w => !w.ended && [w.a, w.b].sort().join() === [a, b].sort().join())) return;
    const w = { id: P.wars.length + 1, a, b, an: X.name, bn: Y.name, ar: X.realm, br: Y.realm, name: `War of ${X.name} and ${Y.name}`, year: P.year, raids: 0, wonA: 0, wonB: 0, takenA: 0, takenB: 0, last: P.year };
    P.wars.push(w); Lg.add(P, 'war', { text: `The ${w.name} began`, p: 11, t: Y.id, x: X.id, c: [Lg.W('stub')], d: { war: w.id } }); } });

{ // 1
  const P = mk(), e = Lg.add(P, 'raid', { text: 'The Folk of Birchholm raided Ashford; 1 got through', p: 11, t: 101, x: 102, q: 11, c: [Lg.W('test')], d: { times: 1, won: 1 } });
  D.onRaid(P, P.settlements[1], P.settlements[0], 1, e); /* society.js tells diplomacy as the raid happens */
  const g = (D.book(P).g['r1>r2'] || [])[0];
  check('A recorded raid becomes a grievance of the raided realm, linked to the entry', g && g.e === e && g.why === 'raids', 'Ash against Birch, linked', g ? `${g.why} ${g.w.toFixed(2)} → entry ${g.e}` : 'none');
  const w0 = D.total(P, 'r1', 'r2'); P.year += 80; D.year(P, P.settlements, 80, true, H(P));
  check('Grievances fade by half in 80 years', Math.abs(D.total(P, 'r1', 'r2') - w0 / 2) < 0.01 + 0.0001, `${(w0 / 2).toFixed(3)}`, D.total(P, 'r1', 'r2').toFixed(3));
}
let P2;
{ // 2 + 3
  const P = (P2 = mk());
  const e = Lg.add(P, 'conquest', { text: 'Oldtown was taken by the Folk of Birchholm', p: 11, t: 999, x: 102, c: [Lg.W('test')], d: { realm: 1 } });
  D.onTaken(P, 1, 2, 'conquest', e, 'Oldtown was taken by them');
  D.book(P).allies.push({ a: 'r2', b: 'r3', since: 900 });
  P.seq = 0; /* every draw says yes */
  D.year(P, P.settlements, 1, false, H(P));
  const w = P.wars.find(x => x.declared === 'r1'), we = w && Lg.last(P, x => x.k === 'war' && x.d && x.d.war === w.id);
  check('A war is declared from grievances, with an aim', !!w && /take back|avenge/.test(w.aim || ''), 'Ash makes war on Birch to take back what it lost', w ? `${we.text}` : 'no war');
  check('The war entry carries its reasons as links to the events, with strength and boldness', !!we && we.c.some(c => c.e === e) && we.c.some(c => c.f === 'ratio') && we.c.some(c => c.f === 'bold'), 'link + ratio + bold', we ? we.c.map(c => c.e ? 'entry ' + c.e : c.f || c.w).join(', ') : 'none');
  const ally = P.wars.find(x => x.declared === 'r3');
  check('An ally is drawn in', !!ally && /stand by/.test(ally.aim), 'Cedar joins Birch', ally ? ally.aim : 'no');
  check('Allies are left out of each other\'s raids', D.friends(P, P.settlements[1], P.settlements[2]) && !D.friends(P, P.settlements[0], P.settlements[1]), 'Birch–Cedar friends, Ash–Birch not', 'checked');
}
{ // 4 + 5
  const P = P2, w = P.wars.find(x => x.declared === 'r1');
  const t = D.peace(P, w, 6, 0); w.ended = P.year;
  check('A clear loser pays tribute and keeps a truce', /tenth of their income/.test(t) && D.book(P).tribute.length === 1 && D.book(P).truces.some(x => x.until === P.year + 30), 'tribute 50 years, truce 30', t);
  const purse0 = P.realms[1].purse, g0 = D.total(P, 'r2', 'r1');
  P.year += 1; D.year(P, P.settlements, 1, true, H(P));
  check('Tribute is paid each year', P.realms[1].purse < purse0 && P.realms[0].purse > 50, 'Birch pays Ash', `Birch ${purse0.toFixed(1)} → ${P.realms[1].purse.toFixed(1)}, Ash ${P.realms[0].purse.toFixed(1)}`);
  check('…and resented', D.total(P, 'r2', 'r1') > g0, 'a tribute grievance grows', `${g0.toFixed(2)} → ${D.total(P, 'r2', 'r1').toFixed(2)}`);
  const Q = mk(); const w2 = { a: 'r1', b: 'r3', an: 'Ash', bn: 'Cedar' }; const t2 = D.peace(Q, w2, 1, 1);
  check('An even war ends in a truce of 40 years', /truce of 40/.test(t2), 'truce 40', t2);
  D.grieve(Q, 'r1', 'r3', 'lost', 20, 0, 'test'); Q.seq = 0; Q.year += 1; D.year(Q, Q.settlements, 1, false, H(Q));
  check('A truce holds back a new war', !Q.wars.some(x => [x.a, x.b].sort().join() === 'r1,r3'), 'no war while the truce holds', Q.wars.map(x => x.a + '-' + x.b).join(' ') || 'none');
}
{ // 6
  const P = mk(); P.settlements[0].size = 300; /* Ash and Cedar both weak beside Birch */ P.settlements[1].size = 900;
  D.grieve(P, 'r1', 'r2', 'raids', 3, 0, 'raids'); D.grieve(P, 'r3', 'r2', 'raids', 3, 0, 'raids');
  D.book(P).truces.push({ a: 'r1', b: 'r2', until: 5000 }, { a: 'r3', b: 'r2', until: 5000 }); /* no war, only the alliance */
  P.seq = 0; D.year(P, P.settlements, 1, false, H(P));
  const al = D.book(P).allies.find(x => !x.end), e = Lg.last(P, x => x.k === 'alliance');
  check('Two realms with a grievance against the same third ally', !!al && al.against === 'r2', 'Ash and Cedar against Birch', e ? e.text : 'none');
  D.grieve(P, 'r1', 'r3', 'raids', 5, 0, 'raids'); P.year += 1; D.year(P, P.settlements, 1, false, H(P));
  check('An alliance breaks when the allies fall out', al.end === P.year && al.how === 'broken', 'broken', al.how || 'holds');
}
{ // 7
  const p = openFixture('settled.s2w.txt').cur; p.sliced = false; { const q = new S.Planet(Object.assign({}, S.DEFAULTS, { seed: 4 })); p.rs = q.rs.slice(); }
  const n0 = p.ledger ? p.ledger.n : 0; p.runYears(300);
  const L = Lg.all(p, x => x.id > n0), dec = L.filter(x => x.k === 'war' && x.d && x.d.aim), conq = L.filter(x => x.k === 'conquest' || x.k === 'sack');
  const linked = dec.filter(x => x.c.some(c => c.e || c.f === 'grievance'));
  num('wars.declared', dec.length); num('wars.conquests', conq.length); num('wars.alliances', L.filter(x => x.k === 'alliance' && !(x.d && x.d.end)).length);
  check('Over 300 years, wars are declared with recorded reasons', dec.length > 0 && linked.length === dec.length, '≥ 1, every one with its grievances', `${dec.length} declared${dec[0] ? ': ' + dec[0].text : ''}`);
  check('Towns change hands', conq.length > 0, '≥ 1 conquest or sack', conq.length);
}
done();
