/* Integer population operations for the opt-in settlement experiment. */
(function (root) {
  'use strict';

  const DEFAULTS = Object.freeze({
    cohort: 3160, mortality: 0.03, zeroCapacityLoss: 0.25, sackLoss: 0.10,
    foragerNet: 0.00275, farmerNet: 0.01,
    foragerDensity: 0.0316, farmerDensity: 1.414, party: 35,
  });

  function apportion(total, weights) {
    const sum = weights.reduce((a, b) => a + b, 0);
    if (!sum) return weights.map(() => 0);
    const quota = weights.map(weight => total * weight / sum);
    const counts = quota.map(Math.floor);
    const remainder = total - counts.reduce((a, b) => a + b, 0);
    const order = quota.map((_, index) => index)
      .sort((a, b) => (quota[b] - counts[b]) - (quota[a] - counts[a]) || a - b);
    for (const index of order.slice(0, remainder)) counts[index]++;
    return counts;
  }

  function activate(way, year, residents = 0, cohort = DEFAULTS.cohort) {
    return { U: Math.max(0, cohort - residents), fB: 0, fD: 0, way, on: year };
  }

  function flow(dem, stocks, capacity, rates = DEFAULTS) {
    const people = stocks.reduce((a, b) => a + b, 0);
    const net = dem.way === 'farmer' ? rates.farmerNet : rates.foragerNet;
    const available = Number.isFinite(capacity) && capacity > 0;
    const rawBirths = people ? (capacity === 0 ? 0 : (rates.mortality + net) * people) + dem.fB : 0;
    let rawDeaths = 0;
    if (people) {
      rawDeaths = (capacity === 0 ? rates.zeroCapacityLoss * people
        : rates.mortality * people + (available ? net * people * people / capacity : 0)) + dem.fD;
    }
    const births = Math.floor(rawBirths);
    const deaths = Math.min(people, Math.floor(rawDeaths));
    const add = apportion(births, stocks);
    const remove = apportion(deaths, stocks);
    return {
      stocks: stocks.map((stock, i) => stock - remove[i] + add[i]),
      births, deaths, fB: rawBirths - births, fD: deaths === people ? 0 : rawDeaths - deaths,
    };
  }

  function size(town) {
    return town.dem.res + Object.values(town.dem.guest || {}).reduce((a, b) => a + b, 0);
  }

  function counts(town) {
    return [[String(town.sp), town.dem.res], ...Object.entries(town.dem.guest || {})];
  }

  function resize(town, id, delta) {
    if (String(town.sp) === id) town.dem.res += delta;
    else {
      town.dem.guest ||= {};
      const count = (Object.hasOwn(town.dem.guest, id) ? town.dem.guest[id] : 0) + delta;
      if (count) town.dem.guest[id] = count;
      else delete town.dem.guest[id];
    }
    town.size = size(town);
  }

  function distribute(town, amount) {
    const residents = counts(town);
    const shares = apportion(Math.min(size(town), amount), residents.map(([, n]) => n));
    return residents.map(([id], index) => [id, shares[index]]).filter(([, n]) => n);
  }

  function remove(town, amount) {
    const removed = distribute(town, amount);
    for (const [id, n] of removed) resize(town, id, -n);
    return removed;
  }

  function move(source, destination, amount) {
    const moved = remove(source, amount);
    for (const [id, n] of moved) resize(destination, id, n);
    return moved;
  }

  function abandon(town, lineages) {
    for (const [id, n] of remove(town, size(town))) lineages.get(id).dem.U += n;
  }

  function sack(town, lineages, migrate) {
    const losses = remove(town, Math.round(size(town) * DEFAULTS.sackLoss));
    migrate();
    abandon(town, lineages);
    return losses;
  }

  function absorb(town, owner) {
    if (String(town.sp) === String(owner)) return;
    const previous = counts(town);
    town.sp = owner;
    town.dem.res = 0;
    town.dem.guest = {};
    for (const [id, n] of previous) if (n) resize(town, id, n);
    town.size = size(town);
  }

  function fund(dem, source, destination, allowUnsettled, party = DEFAULTS.party) {
    if (source?.dem?.res >= 2 * party) resize(source, String(source.sp), -party);
    else if (allowUnsettled && dem.U >= party) dem.U -= party;
    else return false;
    destination.dem = { res: party, guest: {} };
    destination.size = party;
    return true;
  }

  function capacity(world, lineage, rates = DEFAULTS) {
    if (!lineage.cover || !world.npp || !world.elev) return null;
    const density = lineage.dem.way === 'farmer' ? rates.farmerDensity : rates.foragerDensity;
    let total = 0, count = 0;
    for (let row = 0; row < world.H; row++) {
      const area = 2 * Math.PI * 6371 ** 2 / world.W *
        (Math.cos(Math.PI * row / world.H) - Math.cos(Math.PI * (row + 1) / world.H));
      for (let col = 0; col < world.W; col++) {
        const k = row * world.W + col;
        if (!(world.elev[k] > 0 && world.npp[k] > 0)) continue;
        const cover = lineage.cover[k];
        if (!Number.isFinite(cover)) return null;
        count++;
        total += area * (rates.squareCover ? cover * cover : cover) * density;
      }
    }
    return count ? total : null;
  }

  function initialize(world, lineage, way, rates = DEFAULTS) {
    lineage.dem = activate(way, world.year, 0, rates.cohort);
    if (rates.initialAtCapacity) {
      const K = capacity(world, lineage, rates);
      if (!Number.isFinite(K) || K < 0) throw new Error('U = K requires verified finite capacity');
      lineage.dem.U = Math.round(K);
    }
  }

  function flight(source, destination, amount, lineage, cause, report) {
    if (!!source.dem !== !!destination.dem) {
      if (active(lineage)) {
        lineage.dem.blocked ||= {};
        lineage.dem.blocked[cause] = (lineage.dem.blocked[cause] || 0) + 1;
      }
      report();
      return false;
    }
    if (source.dem) move(source, destination, amount);
    else {
      source.size -= amount;
      destination.size = (destination.size || 0) + amount;
    }
    return true;
  }

  function active(lineage) {
    return lineage?.dem?.U != null;
  }

  function subyear(world, lineages, rates = DEFAULTS) {
    const towns = [...world.settlements].sort((a, b) => a.id - b.id);
    for (const lineage of lineages.values()) {
      const skills = lineage.skills || {};
      const way = lineage.land && !skills.seafarm && (skills.farming || !skills.herding)
        ? (skills.farming ? 'farmer' : 'forager') : null;
      const eligible = way && skills.shelter && skills.language && lineage.wits >= 1;
      const id = String(lineage.id);
      const owned = towns.filter(town => String(town.sp) === id);
      if (!lineage.dem && eligible) {
        if (owned.length) {
          lineage.dem = { U: null, legacy: true };
          continue;
        }
        initialize(world, lineage, way, rates);
      }
      if (!active(lineage)) continue;
      const dem = lineage.dem;
      if (way) dem.way = way;
      dem.stale = !way;
      const occupied = towns.filter(town => town.dem !== undefined &&
        (String(town.sp) === id || town.dem.guest?.[id]));
      const before = [dem.U, ...occupied.map(town => String(town.sp) === id ? town.dem.res : town.dem.guest[id])];
      if (before.some(n => !Number.isSafeInteger(n) || n < 0)) throw new Error('Invalid input stocks for ' + id + ': ' + before.join(','));
      const result = flow(dem, before, capacity(world, lineage, rates), rates);
      dem.U = result.stocks[0];
      dem.fB = result.fB;
      dem.fD = result.fD;
      for (const [index, town] of occupied.entries()) {
        resize(town, id, result.stocks[index + 1] - before[index + 1]);
      }
    }

    for (const town of towns) {
      if (town.dem === undefined) continue;
      const leaving = Math.floor(Math.max(0, town.size - (Number.isFinite(town.target) ? town.target : town.size)) / 4);
      for (const [id, count] of remove(town, leaving)) lineages.get(id).dem.U += count;
    }
    for (const [id, lineage] of lineages) {
      if (!active(lineage)) continue;
      const owned = towns.filter(town => String(town.sp) === id && town.dem !== undefined);
      const requests = owned.map(town => Math.floor(Math.max(0, (Number.isFinite(town.target) ? town.target : town.size) - town.size) / 4));
      const incoming = Math.min(lineage.dem.U, requests.reduce((a, b) => a + b, 0));
      const shares = apportion(incoming, requests);
      lineage.dem.U -= incoming;
      for (const [index, town] of owned.entries()) resize(town, id, shares[index]);
    }
  }

  function split(parent, child, towns, fraction) {
    const shares = n => apportion(n, [1 - fraction, fraction])[1];
    const U = shares(parent.dem.U);
    parent.dem.U -= U;
    child.dem = { U, fB: 0, fD: 0, way: parent.dem.way, on: parent.dem.on };
    if (parent.dem.stale) child.dem.stale = true;
    const oldId = String(parent.id), newId = String(child.id);
    for (const town of towns) {
      const n = shares(town.dem?.guest?.[oldId] || 0);
      if (!n) continue;
      resize(town, oldId, -n);
      resize(town, newId, n);
    }
  }

  function canRetire(lineage, towns, cause) {
    const id = String(lineage.id);
    return cause === 'extinct' || !towns.some(town => String(town.sp) !== id && town.dem?.guest?.[id]);
  }

  function retire(lineage, towns, lineages, cause) {
    if (!canRetire(lineage, towns, cause)) return { retired: false };
    const id = String(lineage.id);
    const own = towns.filter(town => String(town.sp) === id && town.dem);
    const abroad = towns.filter(town => String(town.sp) !== id && town.dem?.guest?.[id]);

    let deaths = lineage.dem.U;
    for (const town of own) {
      deaths += town.dem.res;
      for (const [guest, count] of Object.entries(town.dem.guest || {})) {
        lineages.get(guest).dem.U += count;
      }
      town.dem.res = town.size = 0;
      town.dem.guest = {};
    }
    for (const town of abroad) {
      deaths += town.dem.guest[id];
      resize(town, id, -town.dem.guest[id]);
    }
    delete lineage.dem;
    return { retired: true, deaths };
  }

  function assertStocks(lineages, towns) {
    const integer = count => Number.isSafeInteger(count) && count >= 0;
    for (const lineage of lineages.values()) {
      if (!lineage.dem || lineage.dem.U === null) continue;
      const { U, fB, fD } = lineage.dem;
      if (!integer(U) || !(fB >= 0 && fB < 1 && fD >= 0 && fD < 1)) {
        throw new Error('Invalid demographic stock for lineage ' + lineage.id + ': ' + JSON.stringify({ U, fB, fD }));
      }
    }
    for (const town of towns) {
      if (!town.dem) continue;
      if (!integer(town.dem.res) || town.size !== size(town)) {
        throw new Error('Invalid demographic size for town ' + town.id);
      }
      for (const [id, count] of Object.entries(town.dem.guest || {})) {
        if (id === String(town.sp) || !integer(count) || lineages.get(id)?.dem?.U == null) {
          throw new Error('Invalid guest stock for town ' + town.id + ', lineage ' + id);
        }
      }
    }
  }

  const api = { DEFAULTS, apportion, activate, flow, initialize, flight, active, capacity, subyear, size, remove, move, abandon, sack, absorb, fund, split, canRetire, retire, assertStocks };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Demog = api;
})(typeof window !== 'undefined' ? window : globalThis);
