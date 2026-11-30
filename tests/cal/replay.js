// Build 108, spec 6.5: the decade replay. Find the decade in which a war is declared, then from one saved
// moment advance the same 10 years two ways — ten 1-year steps, or one 10-year step — and compare what the
// ledger recorded. The first event present in one and not the other is the stage where a long step stops
// behaving like the years it stands for.
const path = require('path');
const T = require(path.join(__dirname, '..', 'lib.js'));
const { roundTrip, openFixture, fp, S } = T;
const Lg = require(path.join(T.GAME, 'ledger.js'));

const FIX = process.argv[2] || 'realms', SEED = +process.argv[3] || 4, MAX = 140;
const fresh = () => {
  const f = openFixture(FIX + '.s2w.txt'), q = f.cur;
  q.sliced = false; q.p.geo = 1;
  const r = new S.Planet(Object.assign({}, S.DEFAULTS, { seed: SEED })); q.rs = r.rs.slice();
  return q;
};

/* 1. find the year a war begins */
const probe = fresh();
let warYear = null;
for (let y = 1; y <= MAX && !warYear; y++) {
  const n0 = probe.ledger ? probe.ledger.n : 0;
  probe.runYears(1);
  if (Lg.entries(probe).some(e => e.id > n0 && e.k === 'war' && e.d && e.d.aim)) warYear = probe.year;
}
const start = (warYear || MAX) - 1;

/* 2. two copies of the same moment */
const base = fresh();
while (base.year < start) base.runYears(1);
const y0 = base.year;
const A = roundTrip(base), B = roundTrip(base);
const na = A.ledger ? A.ledger.n : 0, nb = B.ledger ? B.ledger.n : 0;
for (let i = 0; i < 10; i++) A.runYears(1);
B.p.geo = 10;
while (B.year < y0 + 10) B.step();
B.flushYear();

const events = (q, from) => Lg.entries(q).filter(e => e.id > from).map(e => `${e.y} ${e.k}: ${e.text}`).slice(0, 12);
const count = (q, from) => {
  const L = Lg.entries(q).filter(e => e.id > from), c = k => L.filter(e => e.k === k).length;
  return {
    war: L.filter(e => e.k === 'war' && e.d && e.d.aim).length, peace: c('peace'), raid: c('raid'),
    conquest: c('conquest'), sack: c('sack'), famine: c('famine'),
    hosts: (q.hosts || []).length, warsOpen: (q.wars || []).filter(w => !w.ended).length, towns: (q.settlements || []).length
  };
};
console.log(JSON.stringify({
  fixture: FIX, seed: SEED, warYear, replayFrom: y0, to: [A.year, B.year],
  tenSingleYears: count(A, na), oneTenYearStep: count(B, nb),
  sameWorld: fp(A) === fp(B),
  eventsA: events(A, na), eventsB: events(B, nb)
}, null, 1));
