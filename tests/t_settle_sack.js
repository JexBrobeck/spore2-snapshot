const path = require('node:path');
const { check, num, done, GAME, openFixture } = require('./lib.js');
const { Planet } = globalThis.PlanetSim;
const D = require(path.join(GAME, 'demog.js'));

function sackFixture(mutant, refuge = false) {
  Planet.DEMOG = false;
  const p = openFixture('wartorn.s2w.txt').cur;
  p.flushYear();
  p.p.geo = 1;
  Planet.DEMOG = true;
  for (const sp of p.animals) sp.dem = D.activate('farmer', p.year);
  for (const st of p.settlements) {
    st.size = Math.round(st.size);
    st.dem = { res: st.size, guest: {} };
  }
  const total = () => p.animals.reduce((sum, sp) => sum + sp.dem.U, 0) +
    p.settlements.reduce((sum, t) => sum + D.size(t), 0);
  const { W } = p;
  const distance = (a, b) => {
    const dx = Math.abs(a.k % W - b.k % W);
    return Math.hypot(Math.min(dx, W - dx), Math.floor(a.k / W) - Math.floor(b.k / W));
  };
  const old = [globalThis.Campaign, D.move];
  let result;
  globalThis.Campaign = {
    year(world, towns, years, long, ctx) {
      const victim = towns.find(t => t.size >= 100 &&
        towns.some(o => o !== t && distance(t, o) < 10 && o.land === t.land) && towns.some(o => o.sp !== t.sp));
      if (!victim) throw new Error('No qualifying sack target in wartorn fixture');
      const other = towns.find(t => t.sp !== victim.sp && (!refuge || (t.land === false) === (victim.land === false)));
      if (!other) throw new Error('No foreign haven of the same terrain type');
      if (refuge) {
        // The stock fixture has no nearby foreign haven. Place one within the real flight radius.
        const haven = Array.from({ length: W }, (_, x) => victim.k - victim.k % W + x)
          .find(k => distance(victim, { k }) <= 10 && !towns.some(t => t.k === k) &&
            (p.elev[k] > 0) === (other.land !== false));
        if (haven === undefined) throw new Error('No free haven tile in flight range');
        other.k = haven;
      }
      for (const town of towns) {
        town.short = 0;
        town.besieged = refuge && town !== other;
      }
      if (!refuge) {
        victim.dem.guest[other.sp] = 10;
        victim.dem.res -= 10;
      }
      const before = total(), beforeSize = victim.size, start = world.ledger?.n || 0;
      const hostBefore = other.dem.res;
      let sourceDebit;
      let moved = 0;
      D.move = (source, to, n) => {
        moved += n;
        const sourceBefore = source.dem.res;
        const transfer = mutant === 'mortality' ? D.remove(source, n) : old[1](source, to, n);
        sourceDebit = sourceBefore - source.dem.res;
        if (mutant === 'assimilation') {
          delete to.dem.guest[source.sp];
          to.dem.res += n;
        }
        return transfer;
      };
      ctx.conquer(other, victim, ctx.byId.get(other.sp), ctx.byId.get(victim.sp), false, 'sack', 'forced campaign outcome');
      const entries = world.ledger.e.filter(e => e.id > start);
      const dead = entries.filter(e => e.k === 'sack-deaths').reduce((sum, e) => sum + e.d.n, 0);
      result = { before, after: total(), beforeSize, dead, moved, removed: !towns.includes(victim),
        marched: entries.some(e => e.k === 'migrated' && e.t === victim.id),
        sack: entries.some(e => e.k === 'sack' && e.t === victim.id) };
      if (refuge) {
        const migration = entries.find(e => e.k === 'migrated' && e.t === victim.id);
        const guest = other.dem.guest[victim.sp] || 0;
        const host = other.dem.res;
        Object.assign(result, { guest, host, hostBefore, sourceDebit,
          foreignRoute: victim.sp !== other.sp && migration?.p === victim.sp &&
            migration.q === other.sp && migration.x === other.id && migration.d.n === moved,
          refugeSize: other.size });
        // Continue with the actual receiving town, isolating vital events from capacity-driven resettling.
        const refugee = { ...ctx.byId.get(victim.sp), cover: [0] };
        const resident = { ...ctx.byId.get(other.sp), cover: undefined };
        const lineages = new Map([[String(refugee.id), refugee], [String(resident.id), resident]]);
        if (mutant === 'omit-guest-vitals') lineages.delete(String(refugee.id));
        const demWorld = { W: 1, H: 1, elev: [1], npp: [0], settlements: [other] };
        delete other.target;
        const rates = { ...D.DEFAULTS, mortality: 0, farmerNet: 1, foragerNet: 1 };
        D.subyear(demWorld, lineages, rates);
        result.afterBirths = { guest: other.dem.guest[victim.sp] || 0, host: other.dem.res, size: other.size };
        demWorld.npp[0] = 1;
        D.subyear(demWorld, lineages, { ...rates, farmerNet: 0, foragerNet: 0, zeroCapacityLoss: 1 });
        result.afterDeaths = { guest: other.dem.guest[victim.sp] || 0, host: other.dem.res, size: other.size };
      }
    },
  };
  try { p.growCivil(); } finally {
    [globalThis.Campaign, D.move] = old;
    Planet.DEMOG = false;
  }
  if (!result) throw new Error('Campaign callback was not reached');
  return result;
}

const good = sackFixture();
const defect = sackFixture('mortality');
const exposed = row => row.sack && row.removed && row.marched && row.moved > 0 &&
  row.dead === Math.round(row.beforeSize * D.DEFAULTS.sackLoss);
const conserved = row => row.after === row.before - row.dead;
check('Wartorn campaign sack removes the town and transfers real mixed-ancestry refugees', exposed(good));
check('Wartorn campaign sack loses exactly the ledgered deaths', exposed(good) && conserved(good));
check('Same campaign path rejects migration-as-death defect', exposed(defect) && !conserved(defect));
num('sack', { good, defect });
const refuge = sackFixture(null, true);
const assimilated = sackFixture('assimilation', true);
const omittedVitals = sackFixture('omit-guest-vitals', true);
const foreignFlight = row => exposed(row) && conserved(row) && row.foreignRoute && row.sourceDebit === row.moved;
const guestArrival = row => row.guest === row.moved && row.host === row.hostBefore &&
  row.refugeSize === row.host + row.guest;
const guestBirths = row => row.afterBirths.guest === 2 * row.moved && row.afterBirths.host === 2 * row.hostBefore &&
  row.afterBirths.size === row.afterBirths.guest + row.afterBirths.host;
const guestDeaths = row => row.afterBirths.guest > 0 && row.afterDeaths.guest === 0 &&
  row.afterDeaths.host === row.afterBirths.host && row.afterDeaths.size === row.afterBirths.size - row.afterBirths.guest;
check('Sack flight credits a foreign guest pool and records both lineages', foreignFlight(refuge) && guestArrival(refuge));
check('Later subyears credit refugee births and debit refugee deaths in the guest pool',
  guestArrival(refuge) && guestBirths(refuge) && guestDeaths(refuge));
check('Conserved and ledgered flight with planted assimilation fails the guest oracles',
  foreignFlight(assimilated) && !guestArrival(assimilated) && !guestBirths(assimilated) && !guestDeaths(assimilated));
check('Correct guest arrival with planted omission from vital events fails both subyear oracles',
  foreignFlight(omittedVitals) && guestArrival(omittedVitals) && !guestBirths(omittedVitals) && !guestDeaths(omittedVitals));
num('foreign refuge', { refuge, assimilated, omittedVitals });
done();
