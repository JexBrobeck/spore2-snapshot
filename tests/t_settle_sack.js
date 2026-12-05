const path = require('node:path');
const { check, num, done, GAME, openFixture } = require('./lib.js');
const { Planet } = globalThis.PlanetSim;
const D = require(path.join(GAME, 'demog.js'));

function sackFixture(mutant) {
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
      const other = towns.find(t => t.sp !== victim.sp);
      for (const town of towns) {
        town.short = 0;
        town.besieged = false;
      }
      victim.dem.guest[other.sp] = 10;
      victim.dem.res -= 10;
      const before = total(), beforeSize = victim.size, start = world.ledger?.n || 0;
      let moved = 0;
      D.move = (source, to, n) => {
        moved += n;
        return mutant ? D.remove(source, n) : old[1](source, to, n);
      };
      ctx.conquer(other, victim, ctx.byId.get(other.sp), ctx.byId.get(victim.sp), false, 'sack', 'forced campaign outcome');
      const entries = world.ledger.e.filter(e => e.id > start);
      const dead = entries.filter(e => e.k === 'sack-deaths').reduce((sum, e) => sum + e.d.n, 0);
      result = { before, after: total(), beforeSize, dead, moved, removed: !towns.includes(victim),
        marched: entries.some(e => e.k === 'migrated' && e.t === victim.id),
        sack: entries.some(e => e.k === 'sack' && e.t === victim.id) };
    },
  };
  try { p.growCivil(); } finally {
    [globalThis.Campaign, D.move] = old;
    Planet.DEMOG = false;
  }
  if (!result) throw new Error('Campaign callback was not reached');
  return result;
}

const good = sackFixture(false);
const defect = sackFixture(true);
const exposed = row => row.sack && row.removed && row.marched && row.moved > 0 &&
  row.dead === Math.round(row.beforeSize * D.DEFAULTS.sackLoss);
const conserved = row => row.after === row.before - row.dead;
check('Wartorn campaign sack removes the town and transfers real mixed-ancestry refugees', exposed(good));
check('Wartorn campaign sack loses exactly the ledgered deaths', exposed(good) && conserved(good));
check('Same campaign path rejects migration-as-death defect', exposed(defect) && !conserved(defect));
num('sack', { good, defect });
done();
