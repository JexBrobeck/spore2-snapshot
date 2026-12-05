/* Spore 2 — society: food stores, goods and trade, money, raids and conquest, buildings, and realms with their own forms of rule.
 * Engine-agnostic, no DOM. Called once a model year from Planet.growCivil, after territory and routes are known.
 *
 * The rule throughout: nothing appears because a skill was learned. Each institution is an answer to a problem the planet measured.
 *  - Food: harvests vary with the weather on the settlement's own tile. Stores carry a settlement through bad years; without them, famine.
 *    (Farmers have more food on average but more variable harvests than foragers, which is why storage mattered so much to them.)
 *  - Goods come from the ground a settlement holds (salt pans, warm shallows with shells, flint and ore in the hills, timber, stone).
 *    Trade moves them along routes. Whatever a trading partner most readily accepts in payment is accepted more next time; over time one
 *    good wins out in a region and becomes its money (the Kiyotaki and Wright result: a medium of exchange emerges with no planner).
 *  - Raids come from hunger, crowding and boldness (read from the lineage's brain), and are fought with strength and walls. Where the
 *    losers have nowhere to go, they are absorbed rather than scattered (Carneiro's circumscription), and realms grow.
 *  - Buildings answer events: storage after famine, a palisade after a raid, stone walls after repeated raids, a second ring when the town
 *    has outgrown the first, a market where money and routes meet, a hall or palace at a realm's seat, a temple where stories are kept.
 *  - Realms: a leader arises where food is stored or war threatens; small groups that can simply move away resist bosses (Boehm). A
 *    realm's form is three things that drift with its pressures: how concentrated power is, how it passes on, and what makes it accepted.
 * Long clock steps (100 or more years) are handled by working out the state over the whole span, not by compounding one year many times.
 */
(function (root) {
  'use strict';
  /* build 101: a window of time. Deep time counts it in steps (as before); the normal and history paces count years: at least `years`, or `steps` steps of the pace */
  const win = (P, long, steps, years) => (long && !(P.yearStep && P.yearStep() > 1) ? steps : Math.max(years, long ? steps * P.yearStep() : 0));

  const OFF = {}; /* switches for tests that compare a world with and without one institution */
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  // food goods are counted in years of a settlement's own need; the rest in loads. decay is the share lost a year; money is how well
  // a good serves as money in itself: durable, easy to carry and to divide, worth a lot for its weight
  const FLOWS = new WeakMap(); /* build 88: this year's flows along the roads, per planet: drawn on the map and told in the market (not saved) */
  const GOODS = {
    grain: { name: 'grain', food: true, decay: 0.3, money: 0.45 },
    fish: { name: 'dried fish', food: true, decay: 0.6, money: 0.12 },
    meat: { name: 'meat', food: true, decay: 0.6, money: 0.1 },
    salt: { name: 'salt', decay: 0.03, money: 0.7 },
    shells: { name: 'shells', decay: 0.01, money: 0.85 },
    flint: { name: 'flint', decay: 0.01, money: 0.35 },
    ore: { name: 'copper', decay: 0.01, money: 0.6 },
    tin: { name: 'tin', decay: 0.01, money: 0.5 },
    iron: { name: 'iron', decay: 0.02, money: 0.3 } /* bars rust slowly */,
    gold: { name: 'gold', decay: 0, money: 0.95 } /* keeps forever, small and precious: the best money */,
    coal: { name: 'coal', decay: 0.01, money: 0.02 },
    obsidian: { name: 'obsidian', decay: 0.01, money: 0.4 },
    stone: { name: 'stone', decay: 0.02, money: 0.02 },
    timber: { name: 'timber', decay: 0.08, money: 0.05 },
    hides: { name: 'hides', decay: 0.12, money: 0.3 }
  };
  const TRADE = ['salt', 'shells', 'flint', 'ore', 'tin', 'iron', 'gold', 'coal', 'obsidian', 'stone', 'timber', 'hides'];
  // ---- the ground and the forge ----
  // What a deposit gives a year when fully worked (in stock units), and which good it becomes. A worked deposit runs down: each tile has about
  // MINE_LIFE years of full working per unit of richness in it (Laurion's silver, Cornwall's tin streams and Rio Tinto's copper all ran out in time).
  const ORE = {
    copper: { good: 'ore', rate: 0.15 },
    tin: { good: 'tin', rate: 0.08 },
    iron: { good: 'iron', rate: 0.2 },
    gold: { good: 'gold', rate: 0.02 },
    coal: { good: 'coal', rate: 0.25 },
    obsidian: { good: 'obsidian', rate: 0.1 }
  };
  // Fitted from thousands of headless battles in battle.js (numbers, arms and walls alike): P(win) = 1 / (1 + (their strength / ours)^3.8). See /tmp/fit.js in the tests bundle.
  const RAID_EXP = 3.8;
  const RAID_CHUNK = 3; /* build 61: on the page, a pause after every three pairs of neighbours weighed for raiding */
  const MINE_LIFE = 4000; // a tile is a wide stretch of country: once its easy ore is gone, deeper workings still give about 15% (DEEP)
  const DEEP = 0.15;
  const MINE_WANT = { ore: 1, tin: 0.3, iron: 1, gold: 0.3, coal: 1, obsidian: 0.4 }; // stores a settlement aims to keep: it digs hard when short, little when full
  /** How hard a people works each kind of deposit: what it can use, or knows others want. Native copper and gold are picked up long before smelting. */
  function mineOf(sp) {
    const k = sp.skills,
      t = k.tools ? 1 : 0;
    return {
      copper: k.metal ? 1 : 0.25 * t,
      tin: k.bronze ? 1 : k.metal ? 0.4 : 0.1 * t,
      iron: k.iron ? 1 : 0,
      gold: 0.5 * t,
      coal: k.industry ? 1 : k.iron ? 0.3 : 0,
      obsidian: k.metal ? 0.3 : t
    };
  }
  // Arms. q = striking power against wooden spears and clubs (1); a = how much armour turns aside. Early iron was no better than good bronze: its gift
  // was plenty, since iron ore is everywhere and tin is rare, so many more could be armed. Steel came much later.
  const KIT = {
    wood: { q: 1, a: 0, name: 'wooden spears and clubs' },
    stone: { q: 1.15, a: 0, name: 'stone-tipped spears and axes' },
    tooth: { q: 1.25, a: 0.1, name: 'tooth-edged blades and woven armour' } /* Kiribati warriors fought with shark-tooth swords in armour of coconut fibre */,
    copper: { q: 1.25, a: 0.05, name: 'copper axes and spears' },
    bronze: { q: 1.45, a: 0.25, name: 'bronze swords, spears and helmets' },
    iron: { q: 1.5, a: 0.3, name: 'iron swords, spears and mail' },
    steel: { q: 1.8, a: 0.45, name: 'steel blades and plate' }
  };
  const KIT_ORDER = ['wood', 'stone', 'tooth', 'copper', 'bronze', 'iron', 'steel'];
  // what one unit of arms takes: metal, plus the timber burned as charcoal to smelt and forge it (iron takes far more fire than copper)
  const RECIPE = {
    copper: { ore: 1, timber: 0.7 },
    bronze: { ore: 0.9, tin: 0.1, timber: 0.7 },
    iron: { iron: 1, timber: 1.5 },
    steel: { iron: 1.2, timber: 2 }
  };
  /** The best arms a settlement could make now from its skills and what is in its stores. Iron from a fallen star needs no smelting: it is beaten cold. */
  function canKit(st, sp, kind) {
    const k = sp.skills,
      g = st.stock;
    return kind === 'steel'
      ? k.iron && k.science && (g.iron || 0) > 0.1
      : kind === 'iron'
        ? (st.starIron || 0) > 0.05 || (k.iron && (g.iron || 0) > 0.05) /* star iron is nickel-rich and barely rusts; it needs no smelting */
        : kind === 'bronze'
          ? k.bronze && (g.ore || 0) > 0.05 && (g.tin || 0) > 0.006
          : kind === 'copper'
            ? k.metal && (g.ore || 0) > 0.05
            : kind === 'stone'
              ? !!k.tools
              : kind === 'tooth'
                ? !!k.teeth
                : true;
  }
  /** The yearly supply of a kind's scarcest material, in units of arms. */
  function supplyOf(st, pr, kind, yrs) {
    const R = RECIPE[kind];
    if (!R) return Infinity;
    let s = Infinity;
    for (const m in R) {
      if (m === 'timber') continue;
      s = Math.min(
        s,
        Math.max(
          (pr[m] || 0) + ((st.inflow && st.inflow[m]) || 0),
          0.05 * (st.stock[m] || 0),
          m === 'iron' ? (st.starIron || 0) / Math.min(Math.max(yrs, 1), 100) : 0
        ) / R[m]
      );
    }
    return s;
  }
  /** The arms that make a settlement strongest from what it can get: a city short of iron arms most of its fighters in bronze rather than a few in steel. */
  function bestKit(st, sp, pr, yrs) {
    const U = (((st.size || 0) + 10) * 0.25) / 400;
    let best = 'wood',
      bv = 0;
    for (const kd of KIT_ORDER) {
      if (!canKit(st, sp, kd)) continue;
      const pot = RECIPE[kd] ? clamp((0.6 * supplyOf(st, pr || {}, kd, yrs || 1)) / Math.max(1e-6, 0.03 * U), 0, 1) : 1,
        v = 1 + pot * (KIT[kd].q - 1) * (1 + 0.6 * KIT[kd].a);
      if (v > bv + 1e-9) {
        bv = v;
        best = kd;
      }
    }
    return best;
  }
  /** Fighters' arms: what kind, and what share of fighters carry it. Arms wear out and are lost (about 3% a year); smiths replace them from the stores,
   *  arming at most a fifth of the fighters a year. A settlement short of metal arms fewer; one cut off from tin falls back to copper as its bronze wears out. */
  function forge(P, st, sp, pr, yrs, long) {
    const K = st.kit || (st.kit = { kind: 'wood', share: 1 }),
      best = bestKit(st, sp, pr, yrs),
      F = ((st.size || 0) + 10) * 0.25,
      U = F / 400; // U: units of metal to arm every fighter
    const eff = kd => 1 + kd.share * (KIT[kd.kind].q - 1);
    if (KIT_ORDER.indexOf(best) > KIT_ORDER.indexOf(K.kind)) {
      const q0 = eff(K);
      K.kind = best;
      K.share = clamp((q0 - 1) / (KIT[best].q - 1), 0, 1);
    } // better arms replace worse ones as they are made
    const R = RECIPE[K.kind];
    let used = 0;
    if (!R)
      K.share = 1; // wood and stone are to hand for everyone
    else if (!long) {
      K.share *= Math.pow(0.97, yrs);
      const canMake = R && KIT_ORDER.indexOf(best) >= KIT_ORDER.indexOf(K.kind); // no making without the stuff for it
      if (canMake) {
        const have = m => (st.stock[m] || 0) + (m === 'iron' ? st.starIron || 0 : 0);
        let avail = Infinity;
        for (const m in R) avail = Math.min(avail, (0.6 * have(m)) / R[m]);
        const made = Math.max(0, Math.min((1 - K.share) * U, 0.2 * U * yrs, avail));
        if (made > 0) {
          for (const m in R) {
            let need = made * R[m];
            if (m === 'iron' && st.starIron) {
              const t = Math.min(st.starIron, need);
              st.starIron -= t;
              need -= t;
            }
            st.stock[m] = Math.max(0, (st.stock[m] || 0) - need);
          }
          K.share = Math.min(1, K.share + made / U);
          used = made * (R.timber || 0);
        }
      }
      if (!canMake && KIT_ORDER.indexOf(best) < KIT_ORDER.indexOf(K.kind)) {
        const q0 = eff(K); // cannot make these any more: smiths turn to the best they can make, the old arms counted at what they are worth
        if (RECIPE[best]) {
          K.kind = best;
          K.share = clamp((q0 - 1) / (KIT[best].q - 1), 0, 1);
        } else if (q0 <= KIT[best].q || K.share < 0.05) {
          K.kind = best;
          K.share = 1;
        }
      }
    } else {
      // over a long span arms settle where making matches wear: the share the steady supply of the scarcest material can keep up
      K.kind = best;
      const R2 = RECIPE[K.kind],
        supply = supplyOf(
          st,
          pr,
          K.kind,
          yrs
        ); /* over a long span the smiths settle on the best arms their supply allows; a gift of star iron is worn away over a few generations */
      K.share = R2 ? clamp((0.6 * supply) / Math.max(1e-6, 0.03 * U), 0, 1) : 1;
      used = R2 ? 0.03 * U * K.share * (R2.timber || 0) : 0;
      if (st.starIron) st.starIron = Math.max(0, st.starIron - 0.03 * U * K.share * Math.min(yrs, 100));
    }
    // smelting burns the woods: a settlement that smelts a lot thins its forest, and its timber falls until the trees grow back (a few percent a year)
    st.cut = clamp((st.cut || 0) * Math.pow(0.98, yrs) + used * 1.5 * Math.min(yrs, 60), 0, 0.7); /* build 103: wood cut for charcoal grows with the years of smelting (to about 60, the time woods take to grow back), not by a fixed ×50 in any long step */
    K.armour = K.share * KIT[K.kind].a + (sp.skills.clothing ? 0.06 : 0);
  }
  /** How much a settlement's arms multiply its fighters' strength. */
  function gear(st) {
    const K = st.kit;
    if (!K || !KIT[K.kind]) return 1;
    return (1 + K.share * (KIT[K.kind].q - 1)) * (1 + 0.6 * (K.armour || 0));
  }
  /** Metal tools: a little more from the fields, and iron axes and ploughs most of all (they opened heavy soils and cleared forests). */
  const TOOLS = { wood: 0, stone: 0, tooth: 0.005, copper: 0.01, bronze: 0.02, iron: 0.04, steel: 0.05 };
  const PART = {
    pits: { name: 'storage pits', cap: 0.4 },
    granary: { name: 'granary', cap: 1.5 },
    temple: { name: 'temple store', cap: 2 },
    palisade: { name: 'palisade', wall: 1 },
    bank: { name: 'earth bank and ditch', wall: 1 },
    wall: { name: 'stone wall', wall: 2 },
    ring: { name: 'outer wall', wall: 1 },
    market: { name: 'market' },
    hall: { name: 'hall' },
    palace: { name: 'palace' },
    harbour: { name: 'harbour' }
  };
  // Norms: answers a people finds to trouble that keeps coming. Each topic has several possible rules; which one a people settles on depends
  // on how it lives (its rulers, its money, its temperament), and each rule changes something on the map (rule of the build: no flavour text).
  const NORMS = {
    sharing: {
      why: 'hunger',
      rules: [
        { id: 'share', text: 'food is shared with every hungry household', famine: 0.7 },
        { id: 'store', text: 'the stores belong to the chief, who feeds all in bad years', famine: 0.8, conc: 0.08, needs: 'ruler' },
        { id: 'own', text: 'each household keeps its own harvest', famine: 1, growth: 0.04 }
      ]
    },
    feud: {
      why: 'quarrels between its own places',
      rules: [
        { id: 'blood', text: "a killing is paid for in goods to the dead one's kin", kin: -0.25, needs: 'money' },
        { id: 'elders', text: 'the elders judge every quarrel', kin: -0.2 },
        { id: 'venge', text: "a killing is answered by the victim's kin", kin: 0.1, fear: 0.1 }
      ]
    },
    land: {
      why: 'crowding',
      rules: [
        { id: 'clear', text: 'land belongs to the family that clears it', growth: 0.03, conc: -0.05 },
        { id: 'common', text: 'the fields are shared out again each spring', famine: 0.9, conc: -0.08 },
        { id: 'lord', text: 'all land belongs to the ruler', conc: 0.12, needs: 'ruler' }
      ]
    },
    strangers: {
      why: 'raids by strangers',
      rules: [
        { id: 'guest', text: 'a stranger who comes in peace is a guest', raid: -0.2 },
        { id: 'drive', text: 'strangers are driven off', raid: 0.1, fear: 0.15 }
      ]
    },
    // the poor dying in bad years: debt release is among the oldest written laws (Babylonian misharum edicts, Solon's seisachtheia, the jubilee of Leviticus)
    poverty: {
      why: 'the poor dying in bad years',
      rules: [
        { id: 'dole', text: 'in bad years the stores feed the poorest first', needs: 'ruler' },
        { id: 'jubilee', text: 'debts are forgiven and land returned to its families every fiftieth year', needs: 'money' },
        { id: 'alms', text: 'giving to the poor is holy, and the temples feed them', needs: 'temple' },
        { id: 'tax', text: 'the rich pay more into the common store than the poor', needs: 'writing' }
      ]
    } /* each works through the households (wealth.js), not on a number */,
    // grain prices that soar in bad years (Eshnunna's fixed prices, Diocletian's edict; China's ever-normal granaries)
    prices: {
      why: 'grain prices soaring in bad years',
      rules: [
        { id: 'pricecap', text: 'the ruler fixes the price of grain', needs: 'ruler' },
        { id: 'evernormal', text: 'the granaries buy grain when it is cheap and sell it when it is dear', needs: 'granary' },
        { id: 'market', text: 'grain fetches whatever buyers will pay', mkt: 1, needs: 'money' }
      ]
    },
    // land split smaller with every generation: primogeniture kept estates whole (and the cadets poor); partible inheritance kept families closer to equal
    inheritance: {
      why: 'land split smaller with every generation',
      rules: [
        { id: 'partible', text: 'land is divided among all the children' },
        { id: 'eldest', text: 'the eldest child inherits the land' }
      ]
    },
    // debts that enslave (Hammurabi: debt slaves freed in the fourth year; interest capped; lending at interest forbidden by many faiths)
    debt: {
      why: 'debts that enslave',
      rules: [
        { id: 'usury', text: 'interest on loans is capped at a tenth', needs: 'writing' },
        { id: 'release', text: 'those enslaved for debt go free in the fourth year', needs: 'ruler' },
        { id: 'nointerest', text: 'lending at interest is forbidden', needs: 'temple' }
      ]
    },
    // sickness that keeps coming: shunning the sick is the oldest answer; a trading city that cannot afford to shut holds arrivals apart (Ragusa's
    // trentino of 1377, 30 days on the islands outside the port); a ruler can close the gates altogether, and the town goes hungry for want of trade
    sickness: {
      why: 'the sickness',
      rules: [
        { id: 'shun', text: 'the sick are kept apart, tended by their own kin' },
        { id: 'quarantine', text: 'those who come from sick places wait thirty days outside the town', needs: 'writing' },
        { id: 'gates', text: 'when sickness is near, the gates are closed to all', needs: 'ruler' }
      ]
    },
    trade: {
      why: 'trade',
      rules: [
        { id: 'weights', text: 'weights and measures are fixed and checked', trade: 0.25, needs: 'money' },
        { id: 'witness', text: 'a bargain made before witnesses binds both sides', trade: 0.15 }
      ]
    }
  };
  // Local ways: each skill is a need; how a people meets it depends on what its lands give (Brian Arthur: technologies are new combinations of what is at hand).
  // e = the people's surroundings at its settlements. The first way that fits is kept: later work builds on it. Each way does one thing on the map.
  const WAYS = {
    shelter: [
      { id: 'snow', name: 'snow houses', fit: e => e.cold * 2 - e.timber, fx: { cold: 1 } },
      { id: 'stilt', name: 'stilt houses', fit: e => e.wet + e.river * 0.8 + e.timber * 0.5 - e.cold, fx: { food: 0.02 } },
      { id: 'reed', name: 'reed houses', fit: e => e.river + e.coast * 0.5 - e.timber * 0.5, fx: { food: 0.01 } },
      { id: 'stonehut', name: 'stone huts', fit: e => e.stone * 1.5 + e.hill * 0.5, fx: { defence: 0.1 } },
      { id: 'longhouse', name: 'timber longhouses', fit: e => e.timber * 1.4 - e.dry, fx: { store: 0.1 } },
      { id: 'pit', name: 'pit houses', fit: e => e.dry + e.cold * 0.5, fx: { store: 0.1 } },
      { id: 'kelp', name: 'kelp-woven shelters', fit: e => e.sea * 3, fx: { food: 0.02 } }
    ],
    tools: [
      { id: 'flint', name: 'flint blades', fit: e => e.flint * 2 + e.stone * 0.5, fx: { defence: 0.05 } },
      { id: 'obsidian', name: 'obsidian blades', fit: e => e.hill * 1.2 + e.volcanic * 2, fx: { defence: 0.08 } },
      { id: 'bone', name: 'bone and antler tools', fit: e => e.cold + 0.3, fx: { food: 0.01 } },
      { id: 'shell', name: 'shell tools', fit: e => e.coast * 1.2 + e.sea * 2, fx: { trade: 0.05 } }
    ],
    farming: [
      { id: 'paddy', name: 'flooded paddies', fit: e => e.wet * 1.5 + e.warm + e.river * 0.5, fx: { food: 0.05, swing: 0.02 } },
      { id: 'terrace', name: 'hill terraces', fit: e => e.hill * 1.8 + e.wet * 0.3, fx: { food: 0.03, swing: -0.03 } },
      { id: 'swidden', name: 'slash-and-burn plots', fit: e => e.timber * 1.2 + e.warm * 0.5, fx: { food: 0.02 } },
      { id: 'fields', name: 'grain fields', fit: e => e.temperate * 1.2 + e.river * 0.6, fx: { food: 0.04 } },
      { id: 'oasis', name: 'oasis gardens', fit: e => e.dry * 2 + e.river, fx: { store: 0.15 } }
    ],
    seafarm: [
      { id: 'kelpbed', name: 'tended kelp beds', fit: e => 1, fx: { food: 0.03 } },
      { id: 'reefgarden', name: 'reef gardens', fit: e => e.warm * 2, fx: { food: 0.04 } }
    ],
    clothing: [
      { id: 'furs', name: 'sewn furs', fit: e => e.cold * 2 + e.hides, fx: { cold: 1 } },
      { id: 'wool', name: 'woven wool', fit: e => e.herd * 1.5 + e.temperate * 0.5, fx: { trade: 0.05 } },
      { id: 'bark', name: 'bark cloth', fit: e => e.warm + e.timber * 0.6, fx: { food: 0.01 } },
      { id: 'flax', name: 'woven plant fibre', fit: e => e.temperate + e.river * 0.5, fx: { trade: 0.05 } }
    ],
    pottery: [
      { id: 'coil', name: 'coiled pots', fit: e => 0.5, fx: { store: 0.1 } },
      { id: 'kiln', name: 'kiln-fired jars', fit: e => e.timber + e.river * 0.5, fx: { store: 0.2 } }
    ],
    writing: [
      { id: 'tablets', name: 'clay tablets', fit: e => e.river * 1.5 + e.dry, fx: { store: 0.1 } },
      { id: 'bark', name: 'writing on bark', fit: e => e.timber * 1.3, fx: { trade: 0.05 } },
      { id: 'knots', name: 'knotted cords', fit: e => e.hill * 1.2 + 0.2, fx: { trade: 0.08 } },
      { id: 'shellmarks', name: 'marks scratched on shell', fit: e => e.coast + e.sea * 2, fx: { trade: 0.05 } }
    ],
    metal: [
      { id: 'copper', name: 'copper', fit: e => 0.6, fx: { defence: 0.05 } },
      { id: 'bronze', name: 'bronze', fit: e => e.ore * 1.2 + e.trade * 0.5, fx: { defence: 0.12 } },
      { id: 'iron', name: 'iron', fit: e => e.ore * 1.5 + e.timber * 0.5 - 0.4, fx: { defence: 0.18 } }
    ]
  };
  function wayFx(sp, key) {
    let v = 0;
    if (OFF.ways || !sp || !sp.ways) return 0;
    for (const n in sp.ways) {
      const w = (WAYS[n] || []).find(x => x.id === sp.ways[n].id);
      if (w && w.fx[key]) v += w.fx[key];
    }
    return v;
  }
  const SYL = ['ka', 'lo', 'mi', 'ren', 'tha', 'vel', 'or', 'su', 'dar', 'nim', 'ash', 'ul', 'bri', 'gan', 'sef', 'ty', 'mor', 'ela'];
  const memory = () => (typeof globalThis.Memory !== 'undefined' ? globalThis.Memory : require('./memory.js')); // what peoples remember; the turning (memory.js)
  const wealth = () => (typeof globalThis.Wealth !== 'undefined' ? globalThis.Wealth : require('./wealth.js')); // rich and poor (wealth.js)
  const works = () => (typeof globalThis.Works !== 'undefined' ? globalThis.Works : require('./works.js')); // the realm's treasury and public works (works.js)
  const persons = () => (typeof globalThis.Persons !== 'undefined' ? globalThis.Persons : require('./persons.js')); // named persons who lean on what their people do (persons.js)
  const disease = () => (typeof globalThis.Disease !== 'undefined' ? globalThis.Disease : require('./disease.js')); // sickness: born in animals, carried by people (disease.js)
  const campaign = () => (typeof globalThis.Campaign !== 'undefined' ? globalThis.Campaign : require('./campaign.js')); // hosts that march, eat and besiege (campaign.js)
  const boats = () => (typeof globalThis.Boats !== 'undefined' ? globalThis.Boats : require('./boats.js')); // craft that evolve, and crossings (boats.js)
  const wonders = () => (typeof globalThis.Wonders !== 'undefined' ? globalThis.Wonders : require('./wonders.js')); // great works begun by rulers' ambitions (wonders.js)
  const insight = () => (typeof globalThis.Insight !== 'undefined' ? globalThis.Insight : require('./insight.js')); // the world made readable: history samples, why-feed (insight.js)
  const tools = () => (typeof globalThis.Tools !== 'undefined' ? globalThis.Tools : require('./tools.js')); // implements that evolve, held by whatever the people has to hold them (tools.js)
  const buildings = () => (typeof globalThis.Buildings !== 'undefined' ? globalThis.Buildings : require('./buildings.js')); // houses (buildings.js)
  const culture = () => (typeof globalThis.Culture !== 'undefined' ? globalThis.Culture : require('./culture.js')); // the skill tree (build 68: what refugees carry)
  const tongue = () => (typeof globalThis.Language !== 'undefined' ? globalThis.Language : require('./language.js')); // tongues (build 68: loanwords)
  const diplomacy = () => (typeof globalThis.Diplomacy !== 'undefined' ? globalThis.Diplomacy : require('./diplomacy.js')); // grievances, wars with reasons, terms, alliances (build 69)
  const lives = () => (typeof globalThis.Lives !== 'undefined' ? globalThis.Lives : require('./lives.js')); // build 84: lives the player follows (watch only)
  const mark = () => (typeof globalThis.Mark !== 'undefined' ? globalThis.Mark : require('./mark.js')); // build 85: the peoples' mark on the planet
  const calamity = () => (typeof globalThis.Calamity !== 'undefined' ? globalThis.Calamity : require('./calamity.js')); // build 86: calamities and answers
  const thought = () => (typeof globalThis.Thought !== 'undefined' ? globalThis.Thought : require('./thought.js')); // build 94: schools of thought
  const chronicleM = () => (typeof globalThis.Chronicle !== 'undefined' ? globalThis.Chronicle : require('./chronicle.js')); // build 97: centuries written down
  const tellings = () => (typeof globalThis.Tellings !== 'undefined' ? globalThis.Tellings : require('./tellings.js')); // what peoples say happened, beliefs, rite places (build 70)
  const ledger = () => (typeof globalThis.Ledger !== 'undefined' ? globalThis.Ledger : require('./ledger.js')); // causes written down when things happen (ledger.js, build 61)
  let MindMod = null;
  const mind = () => {
    if (MindMod) return MindMod;
    try {
      MindMod = typeof globalThis.Mind !== 'undefined' ? globalThis.Mind : require('./mind.js');
    } catch (e) {
      MindMod = { temperament: null };
    }
    return MindMod;
  };

  function gauss(P) {
    let u = P.rand();
    if (u < 1e-9) u = 1e-9;
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(6.2831853 * P.rand());
  }
  function ev(P, st, text) {
    (st.events || (st.events = [])).unshift({ year: P.year, geo: P.geoYears || 0, text });
    if (st.events.length > 14) st.events.length = 14;
  }
  function rev(P, R, text) {
    (R.events || (R.events = [])).unshift({ year: P.year, geo: P.geoYears || 0, text });
    if (R.events.length > 14) R.events.length = 14;
  }
  function has(st, kind) {
    return !!(st.parts && st.parts.some(p => p.kind === kind && !p.ruin)); /* a ruin (works.js, build 67) is not a standing part */
  }
  function wallLevel(st) {
    if (OFF.walls) return 0;
    let w = 0;
    for (const p of st.parts || []) if (PART[p.kind] && PART[p.kind].wall && !p.ruin) w += PART[p.kind].wall;
    return Math.min(4, Math.max(w, works().wallLevel(st))); /* the stronger of what the town built and what the realm paid for */
  }
  function storeCap(st, sp) {
    if (OFF.stores) return 0.25;
    let c = 0.25 + (sp && sp.skills && sp.skills.pottery ? 0.15 : 0) + wayFx(sp, 'store');
    for (const p of st.parts || []) if (PART[p.kind] && PART[p.kind].cap && !p.ruin) c = Math.max(c, PART[p.kind].cap + (sp && sp.skills.pottery ? 0.15 : 0));
    return c + works().storeBonus(st);
  }
  function ensure(P, st) {
    if (!st.id) st.id = P._stId = (P._stId || 0) + 1;
    if (st.vigor === undefined) {
      st.vigor = 1;
      st.food = 0.2;
      st.stock = {};
      st.accept = {};
      st.parts = [];
      st.events = [];
      st.famines = 0;
      st.raids = 0;
      st.wallRaids = 0;
      st.trades = 0;
      st.money = '';
      st.realm = 0;
      st.nppMean = 0;
    }
    for (const g in GOODS) if (st.accept[g] === undefined) st.accept[g] = 0.1 + 0.2 * GOODS[g].money;
  }
  /** How much a people talks usefully: speaking peoples share news of food and danger. Its worth is learned in the close-up: news that led
   *  to food (counted there, watched or not) raises it, news that led nowhere lowers it. */
  function talkOf(sp) {
    if (OFF.talk || !sp.skills || !sp.skills.language) return 0;
    const ok = sp.newsOK || 0,
      bad = sp.newsBad || 0;
    return sp.skills.language.q * (0.5 + 0.5 * (sp.social || 0)) * (0.5 + (0.5 * (ok + 2)) / (ok + bad + 3));
  }
  /** Boldness, read from the lineage's evolved brain: a brain that weighs danger lightly raids more readily. */
  function boldOf(sp) {
    if (sp._boldYear === sp._by && sp._bold !== undefined) return sp._bold;
    sp._boldYear = sp._by;
    let b = 0.5;
    const M = mind();
    if (M.temperament && sp.brain) {
      try {
        const t = M.temperament(sp.brain, sp.brain, sp.nh || 6).traits;
        b = clamp(0.5 - 0.6 * Math.tanh(t.caution.self), 0.05, 0.95);
      } catch (e) {}
    }
    b = clamp(b + tellings().boldBonus(sp), 0.05, 0.95); /* build 70: a people that believes itself chosen is bolder */
    sp._bold = b;
    return b;
  }
  function nameWord(P, sp) {
    const L = sp && sp.lang;
    let w;
    if (L && L.lex) {
      const c = ['big', 'good', 'sun', 'stone', 'fire', 'home', 'people', 'water'][(P.rand() * 8) | 0];
      w = L.lex[c] || '';
    }
    if (!w || w.length < 3) w = SYL[(P.rand() * SYL.length) | 0] + SYL[(P.rand() * SYL.length) | 0];
    if (w.length < 5) w += SYL[(P.rand() * SYL.length) | 0];
    w = w.replace(/(.{2,3})\1+/g, '$1');
    if (w.length > 9) {
      const m = w.slice(0, 9).match(/^.*[aeiou]/);
      w = m && m[0].length >= 4 ? m[0] : w.slice(0, 8);
    }
    return w[0].toUpperCase() + w.slice(1); /* a house name: short, said in the people's own tongue */
  }
  function realmTitle(R, P) {
    const seat = P.settlements.find(s => s.id === R.seat),
      sn = seat ? seat.name : R.seatName || '?';
    const peoples = new Set(P.settlements.filter(s => s.realm === R.id).map(s => s.sp)).size,
      n = P.settlements.filter(s => s.realm === R.id).length;
    const mem = P.settlements.filter(s => s.realm === R.id),
      pop = mem.reduce((t, s) => t + (s.size || 0), 0),
      sp = P.animals.find(a => a.id === R.sp);
    R.state =
      pop >= 20000 ||
      (!!(sp && sp.skills.writing) && pop >= 5000) ||
      mem.filter(s => (s.tier || 0) >= 2).length >= 3; /* a state: big enough, or with writing and officials, to be more than a chief's following */
    return R.conc < 0.35
      ? R.state
        ? `Republic of ${sn}`
        : `League of ${sn}`
      : R.conc < 0.65
        ? R.state
          ? `Kingdom of ${sn}`
          : `Chiefdom of ${sn}`
        : peoples > 1 && n >= 6 && R.conc > 0.8
          ? `Empire of ${sn}`
          : `Kingdom of ${sn}`;
  }
  function ruler(R) {
    return R.conc < 0.35
      ? R.state
        ? 'an elected council'
        : 'a council of elders'
      : R.conc < 0.65
        ? R.state
          ? 'a king bound by a council of the great families'
          : R.legit === 'war'
            ? 'a war chief'
            : 'a chief'
        : R.succ === 'seized'
          ? 'a warlord who took power'
          : R.legit === 'gods'
            ? R.conc > 0.85
              ? 'a god-king'
              : 'a priest-king'
            : 'a king';
  }
  function formText(R) {
    const how =
      { chosen: 'chosen from among the families', inherited: `handed down in the house of ${R.house}`, seized: 'taken by force' }[R.succ] || '';
    const why =
      {
        elders: 'because the old families have always led',
        war: 'because they lead in war',
        gods: 'because the gods favour them',
        wealth: 'because they keep the stores and the trade'
      }[R.legit] || '';
    return `${ruler(R)}, ${how}, followed ${why}`;
  }

  /** The combined effect of a people's norms on one measure: written law makes them firmer. */
  function normFx(sp, key, base) {
    if (OFF.norms) return base;
    let v = base;
    for (const n of sp.norms || []) {
      const r = (NORMS[n.topic].rules.find(x => x.id === n.id) || {})[key];
      if (r === undefined) continue;
      const f = n.strength * (n.written ? 1.25 : 1);
      v = key === 'famine' ? v * (1 - (1 - r) * f) : v + r * f;
    }
    return v;
  }
  /** One model year (or one clock step of many years) of society. ctx: { byId, fights } from growCivil. */
  /** One year of town life, run straight through (off the page, and in tests). */
  function year(P, ctx) {
    const g = yearGen(P, ctx, null, null);
    while (!g.next().done);
  }
  /** Build 61: the same year of town life in segments, so no single step of the page holds the phone for long. Off the page (save = null) it never
   *  pauses and runs exactly as one call. On the page it pauses between phases and every few raids; at each pause it hands save() a plain copy of
   *  what the rest of the year still needs (the ground each town held, what it produced, the counts so far, the raids still to weigh), so a save
   *  made part-way carries on exactly: R is that copy when the year resumes after a load. */
  function* yearGen(P, ctx, R, save) {
    const ph = R ? R.ph || 0 : 0;
    if (ph === 0) P.clock = (P.clock || 0) + Math.max(1, P.p.geo || 0); /* years lived, for memories (memory.js) */
    const S = P.settlements;
    if (ph === 0 && !S.length) {
      P.realms = (P.realms || []).filter(() => false);
      summary(P);
      return;
    }
    const W = P.W,
      H = P.H,
      N = P.N,
      own = P.owner,
      yrs = Math.max(1, P.p.geo || 0),
      byId = ctx.byId,
      long = yrs > 1,
      hist = !!(P.yearStep && P.yearStep() > 1); /* build 101: a history pace (2 to 30 years a step): long, but its year-by-year parts run year by year */
    if (!P.realms) P.realms = [];
    let bySt = null, byNum = null, tilesOf = null, prod = null, famines = 0, raids = 0, conquests = 0, pairs = null, pi = 0, piY = -1;
    const learn = 1 - Math.pow(0.9, Math.min(yrs, 40));
    /** Deaths in a settlement are deaths on the planet: thin its people's numbers on the ground it holds. Half the loss, since the place's own
     *  vigor already carries the rest while it recovers; the planet's own growth brings the numbers back in good years. */
    const thin = (st, frac) => {
      const sp = byId.get(st.sp),
        T = tilesOf.get(st);
      if (OFF.thin || !sp || !T || !(frac > 0)) return;
      const f = 1 - Math.min(0.6, 0.5 * frac);
      for (const q of T) sp.cover[q] *= f;
      P.thinned = (P.thinned || 0) + frac * (st.size || 0);
    };
    const game = P.animals.filter(a => a.land); /* (build 63) what the people can hunt: any other land animal on their ground, hunters included */
    const sea = q => P.elev[q] <= 0,
      nb = q => {
        const i = q % W,
          j = (q / W) | 0;
        return [j * W + ((i + 1) % W), j * W + ((i + W - 1) % W), j > 0 ? q - W : q, j < H - 1 ? q + W : q];
      };
    const big = st => Math.max(1, ((st.size || 0) + 10) / 1000); /* a city needs metal for many more hands than a village */
    const want = (st, sp, g) =>
      g === 'ore'
        ? sp.skills.metal
          ? big(st)
          : 0.2
        : g === 'tin'
          ? sp.skills.bronze
            ? 0.3 * big(st)
            : 0.02
          : g === 'iron'
            ? sp.skills.iron
              ? big(st)
              : 0
            : g === 'gold'
              ? sp.skills.tools
                ? 0.15
                : 0
              : g === 'coal'
                ? sp.skills.industry
                  ? 1
                  : sp.skills.iron
                    ? 0.2
                    : 0
                : g === 'obsidian'
                  ? sp.skills.metal
                    ? 0.05
                    : sp.skills.tools
                      ? 0.4
                      : 0
                  : g === 'flint'
                    ? sp.skills.metal
                      ? 0.1
                      : 0.6
                    : g === 'salt'
                      ? 0.5
                      : g === 'shells'
                        ? 0.3
                        : g === 'hides'
                          ? sp.skills.clothing
                            ? 0.4
                            : 0.1
                          : g === 'stone'
                            ? st.tier >= 1
                              ? 1
                              : 0.1
                            : g === 'timber'
                              ? 0.6
                              : 0;
    const pay = (seller, buyer, sb, g) => {
      let best = null,
        bv = 0;
      for (const m in GOODS) {
        if (m === g || GOODS[m].food) continue;
        const s = (buyer.stock[m] || 0) - want(buyer, sb, m);
        if (s <= 0.05) continue;
        const v = seller.accept[m] * Math.sqrt(GOODS[m].money) * (0.6 + 0.4 * Math.min(1, s));
        if (v > bv) {
          bv = v;
          best = m;
        }
      }
      if (!best) return null;
      seller.accept[best] += (1 - seller.accept[best]) * 0.25 * learn * GOODS[best].money;
      buyer.accept[best] += (1 - buyer.accept[best]) * 0.1 * learn * GOODS[best].money;
      /* a good that keeps, carries and divides well is taken more gladly the next time */ for (const m in GOODS)
        if (m !== best) seller.accept[m] *= 1 - 0.04 * learn;
      return best;
    };
    const realmOf = st => (st.realm ? P.realms.find(R => R.id === st.realm) : null);
    const might = (st, sp) => {
      const R = realmOf(st);
      return (
        ((st.size || 0) + 10) *
        (0.5 + (sp.attack || 0.3)) *
        (1 + 0.5 * (sp.skills.spear ? sp.skills.spear.q : 0)) *
        gear(st) /* what its fighters carry */ *
        st.vigor *
        (R ? 1 + 0.3 * R.conc + 0.1 * Math.min(5, P.settlements.filter(s => s.realm === R.id).length - 1) : 1) *
        (R ? 1 + 0.4 * (R.army || 0) : 1) /* soldiers paid from the treasury (works.js) */
      );
    };
    const defence = (st, sp) =>
      might(st, sp) *
      (1 + 1.2 * wallLevel(st)) /* before cannon, walls favoured the defender heavily */ *
      (1 + 0.3 * (sp.talk || 0)) /* warned in time */ *
      (1 + normFx(sp, 'fear', 0)) /* a people known to answer every wrong is a harder target */ *
      (1 + wayFx(sp, 'defence'));
    const freeLand = (st, sp) => {
        const i0 = st.k % W,
          j0 = (st.k / W) | 0;
        let free = 0;
        for (let dj = -6; dj <= 6; dj++) {
          const j = j0 + dj;
          if (j < 0 || j >= H) continue;
          for (let di = -6; di <= 6; di += 2) {
            const q = j * W + ((i0 + di + W) % W);
            if (P.elev[q] > 0 === sp.land && !own[q] && sp.cover[q] > 0.05) free++;
          }
        }
        return free;
      },
      hemmed = (st, sp) => freeLand(st, sp) < 6;
    /* build 68: refugees. From a famine or a sacked town some flee to the nearest town within ten tiles that is not hungry itself. Taken in by
       another people, they carry what they know: the hosts get on with crafts the refugees hold (progress toward them), and better at crafts both hold.
       Planet.OFF_SPREAD gives back build 67. */
    const migrate = (st, sp, frac, why, eid) => {
      if (P.constructor && P.constructor.OFF_SPREAD) return;
      const ch = persons().fleeShare(P, st, sp, why); /* build 107: the leader's network leans on how many go */
      const n = Math.round((st.size || 0) * Math.min(0.15 * Math.max(1, ch.k), frac * ch.k));
      if (n < 3) return;
      let to = null, bd = 10.01;
      for (const o of S) {
        if (o === st || (o.short || 0) > 0.05 || o.besieged || o.land === false !== (st.land === false)) continue;
        const di = Math.abs((o.k % W) - (st.k % W)), d = Math.hypot(Math.min(di, W - di), ((o.k / W) | 0) - ((st.k / W) | 0));
        if (d < bd) { bd = d; to = o; }
      }
      if (!to) return;
      const host = byId.get(to.sp);
      if (!host) return;
      const D = P._demog?.();
      if (D && (st.dem !== undefined || to.dem !== undefined)) {
        if (st.dem === undefined || to.dem === undefined) {
          const dem = (st.dem === undefined ? host : sp).dem;
          dem.blocked ||= {};
          dem.blocked[why] = (dem.blocked[why] || 0) + 1;
          ledger().add(P, 'migration-blocked', { text: 'Migration across the demographic boundary was blocked', t: st.id, x: to.id });
          return;
        }
        D.move(st, to, n);
      } else {
        to.size = (to.size || 0) + n;
        st.size = Math.max(1, (st.size || 0) - n);
      }
      const w = Math.min(1, n / Math.max(30, to.size)), C = culture();
      let crafts = 0;
      if (host !== sp) {
        for (const id of Object.keys(sp.skills)) {
          const a = sp.skills[id], b = host.skills[id];
          if (!a || typeof a.q !== 'number') continue;
          if (!b) {
            if (!C.check(host, id, new Set(Object.keys(host.skills))).ok) continue;
            if (host.learning && host.learning.id === id) host.learning.prog = Math.min(0.99, host.learning.prog + 0.3 * w);
            else { const pg = host.progress || (host.progress = {}); pg[id] = Math.min(0.9, (pg[id] || 0) + 0.3 * w); }
            crafts++;
          } else if (typeof b.q === 'number' && a.q > b.q) { b.q = Math.round((b.q + (a.q - b.q) * 0.5 * w) * 1000) / 1000; if (b.cap !== undefined && b.q > b.cap) b.cap = b.q; crafts++; }
        }
        if (sp.lang && host.lang && host.skills.language) { const Cn = tongue().CONCEPTS; tongue().borrow(host.lang, sp.lang, Cn[(st.id + P.year) % Cn.length]); }
      }
      const Lg = ledger();
      Lg.add(P, 'migrated', {
        text: `About ${n} of the ${sp.name} fled ${why === 'sack' ? 'the sack of' : 'the famine at'} ${st.name} to ${to.name}${host !== sp ? ', a town of the ' + host.name : ''}`,
        p: sp.id, pn: sp.name, t: st.id, tn: st.name, x: to.id, xn: to.name, q: host.id, qn: host.name,
        c: [eid ? Lg.E(eid, why === 'sack' ? 'the sack' : 'the famine') : Lg.W(why), Lg.F('dist', bd, 'tiles to the nearest town not going hungry'), host !== sp ? Lg.F('crafts', crafts, 'crafts they brought that the hosts lacked or did worse') : null, ch.p && Math.abs(ch.k - 1) > 0.12 ? Lg.W(`${ch.p.nm} the ${(persons().ROLES[ch.p.role] || { title: ch.p.role }).title} ${ch.k > 1 ? 'urged them to go' : 'bade them stay'}`) : null],
        d: { n, crafts }
      });
      ev(P, to, `Took in about ${n} ${host !== sp ? 'of the ' + sp.name + ' ' : ''}fleeing ${why === 'sack' ? 'the sack of' : 'the famine at'} ${st.name}`);
    };
    const sackPopulation = (town, sp) => {
      const Lg = ledger(), se = Lg.last(P, e => e.k === 'sack' && e.t === town.id, 1);
      const transfer = () => migrate(town, sp, 0.5, 'sack', se ? se.id : 0);
      const D = P._demog?.();
      if (!D || town.dem === undefined) return transfer();
      const lineages = new Map([...byId].map(([id, lineage]) => [String(id), lineage]));
      const losses = D.sack(town, lineages, transfer);
      for (const [id, n] of losses) {
        Lg.add(P, 'sack-deaths', { text: 'People died in the sack', p: +id, t: town.id, d: { n } });
      }
    };
    /* a town taken by a host: held, or (stormed, by strangers) sacked; the same outcomes as a conquest by raiding */
    const conquer = (X, Y, sx, sy, kin, how, why) => {
      if (!S.includes(Y)) return;
      {
        const Lg = ledger(),
          war = Lg.last(P, e => e.k === 'war' && ((e.q === sx.id && e.p === sy.id) || (e.q === sy.id && e.p === sx.id)), 300);
        const tid = Lg.add(P, how === 'sack' && !kin ? 'sack' : 'conquest', {
          text: how === 'sack' && !kin ? `${Y.name} was stormed and sacked by a host of the ${sx.name}` : `${Y.name} was taken by a host of the ${sx.name}`,
          p: sy.id, pn: sy.name, t: Y.id, tn: Y.name, x: X.id, xn: X.name, q: sx.id, qn: sx.name,
          c: [Lg.W(why), war ? Lg.E(war.id, war.text) : null],
          d: { realm: Y.realm || 0 }
        });
        diplomacy().onTaken(P, Y.realm || 0, X.realm || 0, how === 'sack' && !kin ? 'sack' : 'conquest', tid, how === 'sack' && !kin ? `${Y.name} was sacked by them` : `${Y.name} was taken by them`);
      }
      if (how === 'sack' && !kin) {
        thin(Y, 0.8);
        sackPopulation(Y, sy);
        memory().remember(P, sy, 'lost', `the sack of ${Y.name} by the ${sx.name}`, 2); works().burned(P, Y, sy, sx); // build 93: a library burns
        memory().remember(P, sx, 'victory', `the sack of ${Y.name}`, 0.8);
        sy.lostTowns = (sy.lostTowns || 0) + 1;
        warNote(P, X, Y, sx, sy, 0, 0, true);
        buildings().ruin(P, Y, 'sacked by the ' + sx.name);
        S.splice(S.indexOf(Y), 1);
        P.sacked++;
        P.log_(sx, `sacked ${Y.name} of the ${sy.name}`);
        P.log_(sy, `lost ${Y.name} to the ${sx.name}, ${why}`);
        const R0 = realmOf(X);
        if (R0) rev(P, R0, `Sacked ${Y.name} of the ${sy.name}`);
        return;
      }
      const RR = realmOf(X) || found(P, X, sx, 'war'),
        old = realmOf(Y);
      /* build 108: note the taking while the town still stands on its own side. It used to be noted after the town had been moved into
         the taker's realm, so both sides were the same and warNote returned at once: a war never counted a town its hosts took, could not
         be won by taking them, and a town taken from no realm began no war at all. */
      warNote(P, X, Y, sx, sy, 0, 0, true);
      Y.realm = RR.id;
      Y.cohes = 0.5;
      P.conquests = (P.conquests || 0) + 1;
      ev(P, Y, `Taken by the ${sx.name}, ${why}: now part of the ${realmTitle(RR, P)}`);
      rev(P, RR, `Took ${Y.name} of the ${sy.name}`);
      if (old && old !== RR) {
        rev(P, old, `Lost ${Y.name} to the ${realmTitle(RR, P)}`);
        old.defeat = P.year;
      }
      memory().remember(P, sy, 'lost', `the taking of ${Y.name} by the ${sx.name}`, sx === sy ? 0.8 : 1.5);
      memory().remember(P, sx, 'victory', `the taking of ${Y.name}`, 0.6);
      sy.lostTowns = (sy.lostTowns || 0) + 1;
      P.log_(sx, `took ${Y.name} of the ${sy.name}`);
      if (sy !== sx) P.log_(sy, `${Y.name} was taken by the ${sx.name}`);
    };
    const worksH = { byId, realmOf, rev: (R, t) => rev(P, R, t), ev: (st, t) => ev(P, st, t), atWar: R => (P.wars || []).some(w => !w.ended && (w.ar === R.id || w.br === R.id)), state: R => !!R.state, stone: (st, sp) => (st.stock.stone || 0) > 1 || P.hasStone(sp), hungry: st => 0.5 * (st.hungryHH || 0) };
    /* what a pause hands on (plain numbers and ids, copied, so nothing that runs later can change a save already taken) */
    const carry = k => ({
      ph: k,
      tiles: tilesOf ? Array.from(tilesOf, ([st, T]) => [st.id, T.slice()]) : null,
      prod: prod ? prod.map(o => Object.assign({}, o)) : null,
      famines,
      raids,
      conquests,
      pairs: pairs ? pairs.map(([A, B, sa, sb, kin]) => [A.id, B.id, sa ? sa.id : 0, sb ? sb.id : 0, kin ? 1 : 0]) : null,
      pi
    });
    if (R) {
      const byStId = id => S.find(s => s.id === id);
      if (R.tiles) {
        tilesOf = new Map();
        for (const [id, T] of R.tiles) {
          const st = byStId(id);
          if (st) tilesOf.set(st, T.slice());
        }
      }
      if (R.prod) prod = R.prod.map(o => Object.assign({}, o));
      famines = R.famines || 0;
      raids = R.raids || 0;
      conquests = R.conquests || 0;
      if (R.pairs) pairs = R.pairs.map(([a, b, x, y, kin]) => [byStId(a) || { id: a, gone: 1 }, byStId(b) || { id: b, gone: 1 }, byId.get(x), byId.get(y), kin ? true : undefined]);
      pi = R.pi || 0;
      piY = pi;
      byNum = S.slice();
      bySt = new Map(S.map(st => [st.k, st]));
    }
    if (ph < 1) {
      boats().year(P, S, yrs, long, { byId, ev: (st, t) => ev(P, st, t) }); // boats vary and are selected by the crossings a people wants; colonies across the water (boats.js)
      tools().year(P, S, yrs, long); // cutting, digging and hunting tools vary and are selected (tools.js)
      for (const st of S) ensure(P, st);
      for (const a of P.animals) {
        a.talk = talkOf(a);
        a._by = P.year;
      }
      if (save) {
        save(carry(1));
        yield;
      }
    }
    if (ph < 2) {
      bySt = new Map(S.map(st => [st.k, st])),
      byNum = S.map(st => st);
      // the ground each settlement holds, as numbered when this year began (sackings below remove places from S, not from this list)
      tilesOf = new Map(S.map(st => [st, []]));
      for (let q = 0; q < N; q++) {
        const o = own[q];
        if (o && byNum[o - 1]) tilesOf.get(byNum[o - 1]).push(q);
      }
      // what the player's Peace stones and War drums do to the mood around each settlement (0 to about 1)
      for (const st of S) {
        st.peace = 0;
        st.warlike = 0;
      }
      for (const a of P.artifacts || []) {
        if (a.type !== 'peace' && a.type !== 'war') continue;
        const ai = a.k % W,
          aj = (a.k / W) | 0;
        for (const st of S) {
          const di = Math.abs((st.k % W) - ai),
            dd = Math.min(di, W - di) ** 2 + (((st.k / W) | 0) - aj) ** 2;
          if (dd > 100) continue;
          const g = Math.exp(-dd / 30);
          if (a.type === 'peace') st.peace = Math.min(1.5, st.peace + g);
          else st.warlike = Math.min(1.5, st.warlike + g);
        }
      }
      if (save) {
        save(carry(2));
        yield;
      }
    }
    if (ph < 3) {
      // ---- what each settlement's ground gives ----
      prod = S.map(() => ({
        grain: 0,
        fish: 0,
        meat: 0,
        salt: 0,
        shells: 0,
        flint: 0,
        ore: 0,
        tin: 0,
        iron: 0,
        gold: 0,
        coal: 0,
        obsidian: 0,
        stone: 0,
        timber: 0,
        hides: 0,
        game: 0,
        coast: 0,
        tiles: 0,
        free: 0
      }));
      const dug = P.dug && P.dug.length === N ? P.dug : (P.dug = new Float32Array(N)),
        mines = S.map(st => {
          const sp = byId.get(st.sp);
          if (!sp) return null;
          const m = mineOf(sp);
          for (const kd in m) {
            const g = ORE[kd].good;
            m[kd] *=
              clamp(1.2 - ((st.stock && st.stock[g]) || 0) / (3 * MINE_WANT[g] * Math.max(1, (st.size || 0) / 1000) + 0.5), 0.1, 1) *
              clamp(Math.sqrt(((st.size || 0) + 10) / 300), 0.5, 5);
          }
          return m;
        }); /* digging follows need (full stores, little digging) and hands: a city works its mines far harder than a village */
      for (let q = 0; q < N; q++) {
        const o = own[q];
        if (!o) continue;
        const st = byNum[o - 1];
        if (!st) continue;
        const pr = prod[o - 1],
          sp = byId.get(st.sp);
        if (!sp) continue;
        pr.tiles++;
        const coast = nb(q).some(x => sea(x) !== sea(q)),
          T = P.Tmean[q];
        if (!sea(q)) {
          const r = P.resourceAt(q);
          if (r === 'stone') pr.stone += 0.2;
          if (P.elev[q] > 250 && (q * 7 + 3) % 5 === 0) pr.flint += 0.1;
          const dp = P.depositsAt(q),
            mf = mines[o - 1];
          if (dp && mf) {
            let work = 0,
              rich = 0;
            for (const kd in ORE)
              if (dp[kd] && mf[kd]) {
                work = Math.max(work, Math.min(mf[kd], 5));
                rich = Math.max(rich, dp[kd]);
              }
            if (work > 0) {
              const x = (yrs * Math.min(work, 1.5)) / (MINE_LIFE * rich),
                left0 = 1 - dug[q],
                left =
                  x > 1e-6
                    ? (left0 * (1 - Math.exp(-x))) / x
                    : left0; /* what is left on average over the span; more hands dig faster but not without limit */
              for (const kd in ORE) if (dp[kd] && mf[kd]) pr[ORE[kd].good] += ORE[kd].rate * dp[kd] * mf[kd] * (DEEP + (1 - DEEP) * left);
              dug[q] = 1 - left0 * Math.exp(-x);
            }
          }
          /* build 63: the people hunt the plant-eating animals on their ground; what they take is gone from the herds (and the herds grow back, or do not) */
          if (!OFF.hunt) for (const a of game) if (a.id !== st.sp && a.cover[q] > 0) { const c = a.cover[q], h = (P.p.huntRate === undefined ? 0.03 : P.p.huntRate) * (sp.skills.spear ? 1 + sp.skills.spear.q : 1); a.cover[q] = c * (1 - h); pr.game += c; pr.meat += c * h; } /* the base rate is a calibration knob for the sweep (AUD-015); unset it is exactly 0.03, no draw is taken here */
          let tall = 0;
          for (const pl of P.species) if (pl.g && pl.g.h > 0.35) tall += pl.cover[q];
          pr.timber +=
            0.15 *
            Math.min(1, tall) *
            (1 - (st.cut || 0)) *
            (1 + (st.kit && (st.kit.kind === 'iron' || st.kit.kind === 'steel') ? 0.2 : 0)); /* charcoal-burning thins the woods; iron axes fell more */
          if (T < 4) pr.hides += 0.05;
          if (coast && T > 16 && P.rain[q] < 700) pr.salt += 0.15;
        }
        if (coast || (sea(q) && P.elev[q] > -300)) {
          pr.coast++;
          pr.fish += 0.05 * (P.plank ? Math.min(1, P.plank[q] + 0.2) : 0.5);
          if (T > 18) pr.shells += 0.08;
          if (sea(q) && T > 15) pr.salt += 0.03;
        }
      }
      if (save) {
        save(carry(3));
        yield;
      }
    }
    if (ph < 4) {
      // ---- food: the harvest, the store, famine ----
      famines = 0;
      S.forEach((st, n) => {
        const sp = byId.get(st.sp);
        if (!sp) return;
        const pr = prod[n];
        const npp = P.npp[st.k] || (P.plank ? P.plank[st.k] : 0.5) || 0.3;
        st.nppMean = st.nppMean ? st.nppMean + (npp - st.nppMean) * Math.min(1, 0.2 * yrs) : npp;
        const r = clamp(npp / Math.max(1e-3, st.nppMean), 0.5, 1.3),
          farm = !!(sp.skills.farming || sp.skills.seafarm),
          sigma = (!sp.land ? 0.07 : farm ? 0.22 : 0.09) + (farm ? wayFx(sp, 'swing') : 0);
        const meanH =
            1.03 +
            (farm ? 0.06 : 0) +
            (farm && st.kit ? TOOLS[st.kit.kind] || 0 : 0) +
            wayFx(sp, 'food') +
            0.05 * (sp.talk || 0) +
            0.04 * Math.min(1, pr.coast / 6) /* the shore is a second larder */ +
            (boats().fishK(P, st, sp) - 1) /* and boats reach the fish offshore (boats.js) */ +
          (OFF.hunt || !sp.land ? 0 : 0.06 * Math.min(1, (pr.meat || 0) / Math.max(1, pr.tiles) / 0.006)) /* and game hunted on its ground (build 63): less as the herds are hunted out */,
          cap = storeCap(st, sp),
          relief = st.relief || 0;
        const storeBefore = st.food; /* (build 61) for the cause ledger */
        if (!OFF.hunt && sp.land && pr.tiles) {
          /* (build 63) game on its ground, against what it was when first counted: hunted out is written down, with the numbers */
          const g = pr.game / pr.tiles;
          if (st.game0 === undefined) st.game0 = g;
          else if (g < 0.5 * st.game0 && !st.gameLow) {
            st.gameLow = P.year;
            const Lg = ledger();
            Lg.add(P, 'overhunt', { text: `The game around ${st.name} was hunted out`, p: sp.id, pn: sp.name, t: st.id, tn: st.name,
              c: [Lg.F('game', g, 'plant-eating animals on its ground now (cover per tile)'), Lg.F('was', st.game0, 'when first counted'), Lg.F('take', (P.p.huntRate === undefined ? 0.03 : P.p.huntRate) * (sp.skills.spear ? 1 + sp.skills.spear.q : 1), 'share of the herds taken each year', '')] });
          } else if (st.gameLow && g > 0.8 * st.game0) st.gameLow = 0;
        }
        let short;
        st.sigma = sigma;
        if (!long || hist) {
          /* build 101: at the history paces the harvests come one year at a time, as at the normal pace (the worst year of the step is the one that counts) */
          let worstShort = 0, worstHarv = Infinity, sumShort = 0;
          for (let yy = 0; yy < (hist ? P.yearStep() : 1); yy++) {
            const h = meanH * Math.sqrt(r) + gauss(P) * sigma,
              food0 = st.food;
            if (h / meanH < worstHarv) worstHarv = h / meanH;
            st.price = st.price || { grain: 1 };
            st.price.grain = wealth().grainPrice(st, sp, food0 + h);
            /* grain is dear when there is little of it (King's law) */ st.food = Math.min(cap, st.food + h - 1);
            const sh = st.food < 0 ? -st.food : 0;
            {
              const s0 = Math.max(0, -(food0 + h - 0.05 * (sp.talk || 0) * Math.sqrt(r) - 1)), TS = P.talkShort || (P.talkShort = [0, 0]);
              TS[0] += sh;
              TS[1] += s0;
            } /* the same year's shortfall without the news its people share, for tests */
            if (st.food < 0) st.food = 0;
            if (sh > worstShort) worstShort = sh;
            sumShort += sh;
          }
          short = worstShort;
          st.shortAvg = sumShort / (hist ? P.yearStep() : 1); /* build 107: the raiders' hunger over the step is the step's mean, not its worst year (raids are counted over the years of the step) */
          st.harv = worstHarv;
        } else {
          st.food = meanH >= 1 ? cap : cap * 0.3;
          const worst = meanH * Math.sqrt(r) - sigma * Math.sqrt(2 * Math.log(Math.min(yrs, 1e4))) * (0.6 + 0.8 * P.rand());
          short = Math.max(0, 1 - worst - 0.9 * cap - relief);
          st.harv = 1;
          st.price = st.price || { grain: 1 };
          st.price.grain = wealth().grainPrice(st, sp, worst + 0.9 * cap + relief);
        }
        st.short = short;
        if (short > 0.03) {
          st.lastLean = P.year;
          if ((st.gini || 0) > 0.4) memory().remember(P, sp, 'hardship', `the hungry years at ${st.name}, when the poor went short`, 0.25);
        }
        wealth().strain(P, st, sp, yrs, short); /* the poor feel a lean year long before a famine */
        if (short > 0.12) {
          famines++;
          st.famines++;
          (sp.npress || (sp.npress = {})).sharing = (sp.npress.sharing || 0) + 1;
          const hit = Math.min(
            0.6,
            Math.min(0.45, short * 0.8) * normFx(sp, 'famine', 1) * wealth().famineMult(st, sp, short)
          ); /* those who cannot pay go short first: the more unequal the town, the more a shortage kills (Sen) */
          wealth().famine(P, st, sp);
          memory().remember(P, sp, 'famine', `the famine at ${st.name}`, Math.min(2, hit * 4));
        {
          const Lg = ledger(),
            raid = Lg.last(P, e => e.k === 'raid' && e.t === st.id && e.d && e.d.won > 0, 1);
          Lg.add(P, 'famine', {
            text: `Famine at ${st.name}: about ${Math.round(hit * 100)}% of the ${sp.name} there died`,
            p: sp.id, pn: sp.name, t: st.id, tn: st.name,
            c: long
              ? [Lg.F('short', short, 'the worst shortfall in this span', ' of a year\'s food'), Lg.F('stores', cap, 'what its granaries can hold', ' years')]
              : [
                  Lg.F('harvest', st.harv, 'the harvest against an average year', '×'),
                  Lg.F('growth', r, 'plant growth on its land against its usual', '×'),
                  Lg.F('stores', storeBefore, 'food in store before the harvest', ' years'),
                  Lg.F('short', short, 'the shortfall', ' of a year\'s food'),
                  (st.gini || 0) > 0.4 ? Lg.F('gini', st.gini, 'inequality between households (Gini)') : null,
                  st.besieged ? Lg.W('it was under siege') : null,
                  raid ? Lg.E(raid.id, `raided by the ${raid.qn || 'enemy'} and robbed of food`) : null
                ],
            d: { hit }
          });
        }
          if (long) st.vigor = clamp(1 - 0.6 * short, 0.5, 1);
          else st.vigor *= 1 - hit;
          thin(st, hit);
          { const Lg = ledger(), fe = Lg.last(P, e => e.k === 'famine' && e.t === st.id, 1); migrate(st, sp, 0.25 * hit + 0.03, 'famine', fe ? fe.id : 0); diplomacy().onFamine(P, S, st, fe ? fe.id : 0); }
          if (!st.lastFamine || P.year - st.lastFamine > win(P, long, 0, 5) /* build 101: years */)
            ev(
              P,
              st,
              long
                ? `Bad years came in this span with too little stored: famines took about ${Math.round(hit * 100)}% at their worst`
                : `Famine: the harvest failed and about ${Math.round(hit * 100)}% died`
            );
          st.lastFamine = P.year;
        } else st.vigor = long ? clamp(1.02 - 0.3 * short, 0.6, 1.05) : Math.min(1.05, st.vigor + (1.02 - st.vigor) * 0.06);
        // goods stock: what is made, minus what perishes, worked out exactly over the whole span
        const resp = g =>
          st.price && st.price[g]
            ? clamp(Math.sqrt(st.price[g]), 0.5, 2)
            : 1; /* households put more work into what fetches a good price, and less into what does not (supply follows price) */
        const keep = g => {
          const d = Math.max(0.02, GOODS[g].decay),
            f = Math.pow(1 - d, yrs),
            made = (pr[g] || 0) * (GOODS[g].food ? 1 : resp(g));
          return (st.stock[g] || 0) * f + (made * (1 - f)) / d;
        };
        for (const g of TRADE) st.stock[g] = keep(g);
        forge(P, st, sp, pr, yrs, long);
        st.foodKind = farm ? (sp.land ? 'grain' : 'fish') : pr.coast > 2 ? 'fish' : 'meat';
      });
      // ---- trade along routes: food relief, goods, and what is taken in payment ----
      const kOf = new Map(S.map(st => [st.k, st]));
      for (const st of S) {
        st.relief = 0;
        st.tradedNow = 0;
        st.routeN = 0;
        st.inflow = {};
      }
      const FL = new Map(); FLOWS.set(P, { year: P.year, m: FL }); /* build 88: what went along each road this year (a view, never saved) */
      const flow = (X, Y, g, amt, cross) => { const key = X.k < Y.k ? X.k + ':' + Y.k : Y.k + ':' + X.k; let f = FL.get(key); if (!f) FL.set(key, (f = { a: X.k, b: Y.k, an: X.name, bn: Y.name, vol: 0, ab: 0, ba: 0, goods: {}, cross: !!cross })); const fwd = X.k === f.a; f.vol += amt; if (fwd) f.ab += amt; else f.ba += amt; const gk = (fwd ? '>' : '<') + g; f.goods[gk] = (f.goods[gk] || 0) + amt; };
      for (const rt of P.routes || []) {
        const A = kOf.get(rt.a),
          B = kOf.get(rt.b);
        if (!A || !B) continue;
        const sa = byId.get(A.sp),
          sb = byId.get(B.sp);
        if (!sa || !sb) continue;
        A.routeN++;
        B.routeN++;
        const capT =
          0.15 *
          (1 + 0.5 * (has(A, 'market') || has(B, 'market') ? 1 : 0)) *
          (A.money && A.money === B.money ? 1.5 : 1) *
          (sa.skills.wheel || sa.skills.currents ? 1.3 : 1) *
          (1 + normFx(sa, 'trade', 0) + wayFx(sa, 'trade') + 0.3 * Math.min(1, (A.peace || 0) + (B.peace || 0))) *
          ((sa.turn || sb.turn) && sa !== sb ? 0.5 : 1) /* a turned people closes itself to strangers */ *
          (1 + 0.5 * (works().roadBonus(A) + works().roadBonus(B))) /* roads the realm paid for carry more */ *
          persons().tradeBond(P, sa, sb) /* rulers who trust each other trade more (persons.js) */ *
          disease().tradeK(P, A, B, sa, sb); /* closed gates and quarantine cost trade (disease.js) */
        A.tradeRoutes = (A.tradeRoutes || 0) + 1;
        // food for a neighbour short of it: within a people as a favour; between peoples it must be paid for
        for (const [X, Y, sx, sy] of [
          [A, B, sa, sb],
          [B, A, sb, sa]
        ]) {
          Y.relief +=
            ((capT * Math.min(1, X.food / 0.5) * (X.size || 10)) / Math.max(10, Y.size || 10)) *
            0.5 *
            (Y.capped ? 0.6 : 1) *
            (1 +
              0.2 * normFx(sy, 'mkt', 0)); /* merchants do not bring grain where its price is held down, and bring more where it fetches what it will */
          if ((!long || hist) && Y.food < 0.15 && X.food > 0.4) {
            const x = Math.min(capT, X.food - 0.4);
            if (rt.cross && !pay(X, Y, sy, X.foodKind)) continue;
            X.food -= x; flow(X, Y, 'food', x, rt.cross);
            Y.food = Math.min(storeCap(Y, sy), Y.food + x * Math.min(2, (X.size || 10) / Math.max(10, Y.size || 10)));
            X.trades++;
            X.tradedNow++;
          }
        }
        for (const g of TRADE) {
          const da = (A.stock[g] || 0) - want(A, sa, g),
            db = (B.stock[g] || 0) - want(B, sb, g);
          if (da * db >= 0) continue;
          const [X, Y, sx, sy, sur, def] = da > 0 ? [A, B, sa, sb, da, -db] : [B, A, sb, sa, db, -da];
          const gap = X.price && Y.price && X.price[g] && Y.price[g] ? clamp(Math.sqrt(Y.price[g] / X.price[g]), 0.5, 2) : 1,
            amt = Math.min(sur, def, capT * 4 * gap); /* merchants carry more where the price gap pays for the road */
          if (amt < 0.02) continue;
          const m = pay(X, Y, sy, g);
          if (!m && (rt.cross || X.sp !== Y.sp)) continue; /* strangers want payment; kin give on trust */
          X.stock[g] -= amt; flow(X, Y, g, amt, rt.cross);
          Y.stock[g] = (Y.stock[g] || 0) + amt;
          Y.inflow[g] = (Y.inflow[g] || 0) + amt;
          /* a yearly flow along the road */ if (m) {
            const pp = q => clamp((Y.price && Y.price[q]) || 1, 0.3, 3),
              price = (((amt * (0.3 + 0.7 * GOODS[g].money)) / Math.max(0.2, GOODS[m].money)) * pp(g)) / pp(m);
            /* paid at the prices where it is sold */ Y.stock[m] = Math.max(0, (Y.stock[m] || 0) - price);
            X.stock[m] = (X.stock[m] || 0) + price;
            X.trades++;
            Y.trades++;
            X.tradedNow++;
            Y.tradedNow++;
          } else {
            X.favours = (X.favours || 0) + 1;
          }
        }
      }
      // ---- money: the good a settlement most readily takes in payment, once it has been used often enough ----
      for (const st of S) {
        const sp = byId.get(st.sp);
        if (!sp) continue;
        let m = null,
          mv = 0;
        for (const g in st.accept)
          if (st.accept[g] > mv) {
            mv = st.accept[g];
            m = g;
          }
        if (sp.skills.metal && st.accept.ore !== undefined)
          st.accept.ore = Math.max(st.accept.ore, 0.3); /* worked metal makes a better money than raw ore */
        /* a money is taken up above 0.55 and only given up below 0.4, so a town does not flip between monies year by year */
        const keep = st.money && st.accept[st.money] > 0.4 && st.trades >= 4 && (!m || mv < st.accept[st.money] + 0.15);
        const now = keep ? st.money : mv > 0.55 && st.trades >= 6 && GOODS[m].money >= 0.3 ? m : '';
        /* timber or stone may be bartered, but they make no money */ if (now !== st.money) {
          if (now && !(st.moneyWas && st.moneyWas[now] && P.year - st.moneyWas[now] < 40)) {
            ev(P, st, `Began to take ${GOODS[now].name} as money`);
            if (!sp.money) P.log_(sp, `began to trade in ${GOODS[now].name} at ${st.name}`);
          }
          if (st.money) (st.moneyWas || (st.moneyWas = {}))[st.money] = P.year;
          st.money = now;
        }
      }
      for (const sp of P.animals) {
        const c = {};
        for (const st of S) if (st.sp === sp.id && st.money) c[st.money] = (c[st.money] || 0) + 1;
        let m = '',
          mv = 0;
        for (const g in c)
          if (c[g] > mv) {
            mv = c[g];
            m = g;
          }
        sp.money = m;
        sp.reckon = m && sp.skills.writing && S.some(st => st.sp === sp.id && (has(st, 'temple') || has(st, 'palace'))) ? m : '';
      }
      for (const st of S) {
        const sp = byId.get(st.sp);
        if (sp) wealth().prices(st, sp, want);
      } // what goods fetch in each place (wealth.js)
      if (save) {
        save(carry(4));
        yield;
      }
    }
    if (ph < 5) {
      if (!pairs) {
        pairs = (ctx.fights || []).slice(); // close neighbours of different peoples who do not share stories
        for (let a = 0; a < S.length; a++)
          for (let b = a + 1; b < S.length; b++) {
            const A = S[a],
              B = S[b];
            if (A.sp !== B.sp || !A.realm || !B.realm || A.realm === B.realm) continue;
            const di = Math.abs((A.k % W) - (B.k % W)),
              d = Math.hypot(Math.min(di, W - di), ((A.k / W) | 0) - ((B.k / W) | 0));
            if (d <= 8) pairs.push([A, B, byId.get(A.sp), byId.get(B.sp), true]);
          } // two realms of one people can fall out too
        if (!diplomacy().OFF.all) {
          /* build 69: allies do not raid each other; realms at a declared war raid each other's near towns even if their peoples trade and share stories */
          pairs = pairs.filter(([A, B]) => !diplomacy().friends(P, A, B));
          const dp = diplomacy().declaredPairs(P), has = new Set(pairs.map(([A, B]) => Math.min(A.id, B.id) + ':' + Math.max(A.id, B.id)));
          for (const [ra, rb] of dp)
            for (const A of S) if (A.realm === ra) for (const B of S) if (B.realm === rb) {
              const di = Math.abs((A.k % W) - (B.k % W)), d = Math.hypot(Math.min(di, W - di), ((A.k / W) | 0) - ((B.k / W) | 0)), k = Math.min(A.id, B.id) + ':' + Math.max(A.id, B.id);
              if (d <= 10 && !has.has(k)) { has.add(k); pairs.push([A, B, byId.get(A.sp), byId.get(B.sp), A.sp === B.sp ? true : undefined]); }
            }
        }
      }
      const warSet = new Set(diplomacy().declaredPairs(P).map(([a, b]) => Math.min(a, b) + ':' + Math.max(a, b))); /* build 69: realms at a declared war */
      while (pi < pairs.length) {
        if (save && pi > 0 && pi > piY && pi % RAID_CHUNK === 0) {
          piY = pi;
          save(carry(4));
          yield;
        }
        const [A, B, sa, sb, kin] = pairs[pi++];
        if (!sa || !sb || !S.includes(A) || !S.includes(B)) continue;
        for (const [X, Y, sx, sy] of [
          [A, B, sa, sb],
          [B, A, sb, sa]
        ]) {
          if (!S.includes(X) || !S.includes(Y)) continue;
          const mx = might(X, sx),
            my = defence(Y, sy),
            win = 1 / (1 + Math.pow(my / Math.max(1e-9, mx), RAID_EXP)),
            lead = clamp(1 + persons().warPress(P, X, sx, Y, sy, win), 0.6, 1.5); /* the leader's own brain, memories, grudges and bonds tilt it (persons.js): a factor, so a leader can make a raid likelier or rarer but cannot conjure one where the people would never raid */
          const press =
            0.3 +
            1.2 * clamp((hist && X.shortAvg !== undefined ? X.shortAvg : X.short) || 0, 0, 1) +
            0.5 * clamp(1 - X.food / storeCap(X, sx), 0, 1) +
            0.8 * boldOf(sx) +
            0.4 * (sx.diet === 'carn' ? 1 : sx.diet === 'omni' ? 0.5 : 0) -
            (kin ? 0.3 : 0) +
            (kin ? normFx(sx, 'kin', 0) : normFx(sx, 'raid', 0)) +
            0.6 * X.warlike -
            0.5 * (X.peace + Y.peace) /* the player's drums and stones lean, never decide */ +
            (sx.turn ? 0.7 : 0) /* a turned people goes looking for war */ +
            (X.realm && Y.realm && warSet.has(Math.min(X.realm, Y.realm) + ':' + Math.max(X.realm, Y.realm)) ? 1.2 : 0) /* build 69: a declared war sends the raiders out */ -
            0.4 * Math.tanh(memory().mood(P, sx).fear) +
            0.2 * Math.tanh(memory().mood(P, sx).pride); /* fear from what it remembers holds it back; old victories embolden it */
          const lam = (lead * 0.012 * Math.max(0, press)) / (1 + 0.5 * wallLevel(Y)) /* raiders look for easier prey */,
            lamNo = (lead * 0.012 * Math.max(0, press - 0.6 * X.warlike + 0.5 * (X.peace + Y.peace))) / (1 + 0.5 * wallLevel(Y)),
            RL = P.raidLam || (P.raidLam = [0, 0]),
            RP = P.raidPersons || (P.raidPersons = [0, 0, 0]);
          RL[0] += lam;
          RL[1] += lamNo;
          RP[0] += lam;
          RP[1] += lam / lead;
          RP[2] += Math.abs(lead - 1); /* the same moment's raiding without its leader's lean, for tests */
          /* and what the same moment's raiding would have been without the player's drums and stones */ const n = long
            ? Math.min(6, lam * Math.min(yrs, 500))
            : lam;
          if (n <= 0) continue;
          const times = n >= 1 ? Math.round(n) : P.rand() < n ? 1 : 0;
          if (!times) continue;
          /* the odds the soldier-by-soldier battles give (battle.js), so watching a fight never changes history */ let won = 0;
          for (let t = 0; t < times; t++) if (P.rand() < win) won++;
          raids += times;
          P.raidWon = (P.raidWon || 0) + won;
          {
            const RW = P.raidWalls || (P.raidWalls = { walled: [0, 0], open: [0, 0] }),
              slot = RW[wallLevel(Y) > 0 ? 'walled' : 'open'];
            slot[0] += times;
            slot[1] += won;
            const wl = wallLevel(Y),
              my0 = wl ? my / (1 + 1.2 * wl) : my,
              win0 = 1 / (1 + Math.pow(my0 / Math.max(1e-9, mx), RAID_EXP)),
              RO = P.raidOdds || (P.raidOdds = [0, 0]);
            RO[0] += times * win;
            RO[1] += times * win0;
          }
          /* (build 61) the raid and why, written down now */
        let raidId = 0;
        {
          const Lg = ledger(),
            md = memory().mood(P, sx),
            before = Lg.last(P, e => (e.k === 'raid' || e.k === 'sack' || e.k === 'conquest') && e.t === X.id && e.x === Y.id, 60);
          raidId = Lg.add(P, 'raid', {
            text: times > 1 ? `The ${sx.name} of ${X.name} raided ${Y.name} ${times} times; ${won} got through` : `The ${sx.name} of ${X.name} raided ${Y.name}${won ? '' : ', and were held off'}`,
            p: sy.id, pn: sy.name, t: Y.id, tn: Y.name, x: X.id, xn: X.name, q: sx.id, qn: sx.name,
            c: [
              (X.short || 0) > 0.01 ? Lg.F('hunger', X.short, `hunger at ${X.name} (shortfall)`, ' of a year\'s food') : null,
              Lg.F('stores', X.food / storeCap(X, sx), `${X.name}'s stores, as a share of what it can keep`),
              Lg.F('bold', boldOf(sx), `the ${sx.name}'s boldness, read from their evolved brain`),
              Math.abs(lead - 1) > 0.02 ? Lg.F('leader', lead, 'their leader\'s own lean (temper, grudges, bonds)', '×') : null,
              X.warlike > 0.01 ? Lg.F('drums', X.warlike, 'war drums nearby (placed by you)') : null,
              X.peace + Y.peace > 0.01 ? Lg.F('peace', X.peace + Y.peace, 'peace stones nearby (placed by you), holding them back') : null,
              kin ? Lg.W('two realms of one people falling out') : null,
              sx.turn ? Lg.W(`the ${sx.name} have turned back under a strongman`) : null,
              md.fear > 0.05 ? Lg.F('fear', md.fear, 'fear from what they remember, holding them back') : null,
              md.pride > 0.05 ? Lg.F('pride', md.pride, 'pride in old victories') : null,
              before ? Lg.E(before.id, `${Y.name} had attacked ${X.name} before`) : null,
              Lg.F('odds', win, 'the chance each raid would get through')
            ],
            d: { times, won }
          });
          diplomacy().onRaid(P, X, Y, won, raidId); /* build 69: a grievance of the raided realm */
        }
        /* how raids fare against walled and open places, and what the same raids' odds would have been with no walls (the same moment, nothing else changed) */ warNote(
            P,
            X,
            Y,
            sx,
            sy,
            times,
            won
          );
          {
            const L = P.fightLog || (P.fightLog = []);
            L.push({
              id: (P.fightN = (P.fightN || 0) + 1),
              year: P.year,
              geo: P.geoYears || 0,
              x: X.id,
              y: Y.id,
              xn: X.name,
              yn: Y.name,
              xp: sx.name,
              yp: sy.name,
              times,
              won
            });
            if (L.length > 30) L.splice(0, L.length - 30);
          }
          /* the fights of the last few years, for the player to watch */ persons().raided(P, X, sx, Y, sy, times, won); /* grudges, memories and deeds for the persons on both sides */
          disease().contact(P, X, Y, times); /* raiders carry sickness both ways (disease.js) */
          Y.raids += times;
          (sy.npress || (sy.npress = {}))[kin ? 'feud' : 'strangers'] = (sy.npress[kin ? 'feud' : 'strangers'] || 0) + times;
          Y.wallRaids = (Y.wallRaids || 0) + won;
          Y.lastRaid = P.year;
          X.lastRaidOut = P.year;
          if (won) {
            const loot = Math.min(Y.food, 0.3);
            Y.food -= loot;
            X.food = Math.min(storeCap(X, sx), X.food + loot * 0.8);
            for (const g of ['ore', 'tin', 'iron', 'gold']) {
              const t = (Y.stock[g] || 0) * Math.min(0.5, 0.2 * won);
              Y.stock[g] -= t;
              X.stock[g] = (X.stock[g] || 0) + 0.8 * t;
            }
            /* raiders carry off metal */ if (Y.kit) Y.kit.share *= Math.max(0.5, 1 - 0.1 * won);
            /* and arms are lost in defeat */ const hurt = Math.min(0.3, 0.06 * won * (1 - 0.15 * wallLevel(Y)));
            Y.vigor = long ? Math.min(Y.vigor, 1 - hurt) : Y.vigor * (1 - hurt);
            thin(Y, hurt);
            thin(X, 0.15 * hurt); /* raiders fall too, far fewer (battle.js: winners lose about a tenth of what losers do) */
            ev(P, Y, times > 1 ? `Raided ${times} times by the ${sx.name} of ${X.name}; ${won} got through` : `Raided by the ${sx.name} of ${X.name}`);
            memory().remember(P, sy, 'raided', `the raids of the ${sx.name} on ${Y.name}`, Math.min(1.5, 0.25 * won));
            memory().remember(P, sx, 'victory', `the raids on ${Y.name}`, Math.min(1, 0.12 * won));
          } else {
            X.vigor *= long ? 1 : 0.97;
            if (times > 0 && wallLevel(Y)) ev(P, Y, `Held off a raid from ${X.name} behind its walls`);
          }
          // conquest: a far stronger neighbour takes the place. Where the losers cannot move away (hemmed in by sea, mountains or other peoples) they submit and are absorbed;
          // where they can, they scatter, as before. An organised realm absorbs; a loose band only drives them off.
          if (P.rand() < (long ? 0.08 : 0.004) && mx > 2 * my * (1 + 0.3 * wallLevel(Y))) {
            const R = realmOf(X),
              trap = hemmed(Y, sy);
            if ((R && R.conc >= 0.35) || trap) {
              let RR = R;
              if (!RR) RR = found(P, X, sx, 'war');
              const old = realmOf(Y);
              warNote(P, X, Y, sx, sy, 0, 0, true); /* build 108: as in conquer(): while Y is still on its own side */
              Y.realm = RR.id;
              Y.cohes = 0.5;
              conquests++;
              P.conquests = (P.conquests || 0) + 1;
              {
                const Lg = ledger();
                const cid = Lg.add(P, 'conquest', {
                  text: `${Y.name} was conquered by the ${sx.name} of ${X.name}`,
                  p: sy.id, pn: sy.name, t: Y.id, tn: Y.name, x: X.id, xn: X.name, q: sx.id, qn: sx.name,
                  c: [
                    Lg.E(raidId, `the raids of the ${sx.name} on ${Y.name}`),
                    Lg.F('ratio', mx / (my * (1 + 0.3 * wallLevel(Y))), 'the attackers\' strength against the defenders, walls counted', '×'),
                    trap ? Lg.W(`the ${sy.name} of ${Y.name} had nowhere to flee`) : null,
                    R ? Lg.F('conc', R.conc, `how firmly the ${RR.name || 'realm'} was ruled`) : Lg.W('the war founded a new realm')
                  ],
                  d: { realm: old ? old.id : 0 } /* the realm it was taken from (diplomacy.js, build 69) */
                });
                diplomacy().onTaken(P, old ? old.id : 0, RR.id, 'conquest', cid, `${Y.name} was conquered by them`);
              }
              ev(P, Y, `Conquered by the ${sx.name}: now part of the ${realmTitle(RR, P)}`);
              rev(P, RR, `Took ${Y.name} of the ${sy.name}${trap ? ', whose people had nowhere to flee' : ''}`);
              if (old && old !== RR) {
                rev(P, old, `Lost ${Y.name} to the ${realmTitle(RR, P)}`);
                old.defeat = P.year;
              }
              memory().remember(P, sy, 'lost', `the taking of ${Y.name} by the ${sx.name}`, sx === sy ? 0.8 : 1.5);
              memory().remember(P, sx, 'victory', `the taking of ${Y.name}`, 0.6);
              sy.lostTowns = (sy.lostTowns || 0) + 1;
              P.log_(sx, `conquered ${Y.name} of the ${sy.name}`);
              if (sy !== sx) P.log_(sy, `${Y.name} was conquered by the ${sx.name}`);
            } else if (!kin) {
              {
                const Lg = ledger();
                const sid = Lg.add(P, 'sack', {
                  text: `${Y.name} was sacked by the ${sx.name} of ${X.name}`,
                  p: sy.id, pn: sy.name, t: Y.id, tn: Y.name, x: X.id, xn: X.name, q: sx.id, qn: sx.name,
                  c: [
                    Lg.E(raidId, `the raids of the ${sx.name} on ${Y.name}`),
                    Lg.F('ratio', mx / (my * (1 + 0.3 * wallLevel(Y))), 'the attackers\' strength against the defenders, walls counted', '×'),
                    Lg.W(R ? `the ${R.name || 'realm'} was too loosely ruled to hold it` : 'the raiders had no realm to hold it'),
                    Lg.W(`the ${sy.name} could flee, and did`)
                  ],
                  d: { realm: Y.realm || 0 }
                });
                diplomacy().onTaken(P, Y.realm || 0, X.realm || 0, 'sack', sid, `${Y.name} was sacked by them`);
              }
              thin(Y, 0.8);
              sackPopulation(Y, sy);
              memory().remember(P, sy, 'lost', `the sack of ${Y.name} by the ${sx.name}`, 2); works().burned(P, Y, sy, sx); // build 93: a library burns
              memory().remember(P, sx, 'victory', `the sack of ${Y.name}`, 0.8);
              sy.lostTowns = (sy.lostTowns || 0) + 1;
              buildings().ruin(P, Y, 'sacked by the ' + sx.name);
              S.splice(S.indexOf(Y), 1);
              P.sacked++;
              P.log_(sx, `sacked ${Y.name} of the ${sy.name}`);
              P.log_(sy, `lost ${Y.name} to the ${sx.name} of ${X.name}`);
            }
          }
        }
      }
      if (save) {
        save(carry(5));
        yield;
      }
    }
    if (ph < 6) {
      diplomacy().year(P, S, yrs, long, { byId, might, wallLevel, boldOf, rev: (R, t) => rev(P, R, t), warNote: (X, Y, sx, sy, t, w, took) => warNote(P, X, Y, sx, sy, t, w, took) }); // build 69: grievances, wars with reasons, alliances (diplomacy.js)
      campaign().year(P, S, yrs, long, { battle: (X, Y, xWon, kind) => battleNote(P, X, Y, xWon, kind), held: (X, Y) => X && battleNote(P, Y, X, true, 'siege'), byId, might, defence, wallLevel, storeCap, thin, realmOf, boldOf, conquer, ev: (st, t) => ev(P, st, t), rev: (R, t) => rev(P, R, t), warNote: (X, Y, sx, sy, t, w, took) => warNote(P, X, Y, sx, sy, t, w, took) }); // hosts march, eat, fight and besiege (campaign.js)
      endWars(P, long);
      if (save) {
        save(carry(6));
        yield;
      }
    }
    if (ph < 7) {
      disease().year(P, S, yrs, long, { byId, thin, ev: (st, t) => ev(P, st, t), rev: (R, t) => rev(P, R, t) }); // sickness: spillover, spread, the dead (disease.js)
      if (save) {
        save(carry(7));
        yield;
      }
    }
    if (ph < 8) {
      wealth().year(P, S, yrs, long, {
        byId,
        realmOf,
        freeOf: st => {
          const sp = byId.get(st.sp);
          return !!sp && !hemmed(st, sp);
        },
        gauss: () => gauss(P),
        name: sp => nameWord(P, sp),
        thin,
        rev: (R, t) => rev(P, R, t)
      }); /* hunger thins the people on the ground; a ruling house that dies out is recorded */ // family lines: how rich and poor come about (wealth.js)
      if (save) {
        save(carry(8));
        yield;
      }
    }
    if (ph < 9) {
      wonders().year(P, S, yrs, long, worksH); // a ruler's great work has the first claim on the treasury (wonders.js)
      works().year(P, S, yrs, long, worksH); // and the rest is spent where it is needed (works.js)
      insight().sample(P); // a record of the world through time, for the history scrubber (insight.js)
      buildings().year(P, yrs, long); // houses: built, renovated, emptied, decaying, lived in again (buildings.js)
      if (save) {
        save(carry(9));
        yield;
      }
    }
    // ---- realms: leaders arise, realms grow by alliance, forms drift, and realms break apart ----
    for (const st of S) {
      if (st.realm && !P.realms.some(R => R.id === st.realm)) st.realm = 0;
    }
    for (const st of S) {
      if (st.realm) continue;
      const sp = byId.get(st.sp);
      if (!sp) continue;
      const store = clamp((storeCap(st, sp) - 0.25) / 1.5, 0, 1) /* whoever guards a big store gains power over those who need it */,
        threat = st.lastRaid && P.year - st.lastRaid < win(P, long, 2, 30) ? 1 : 0,
        egal = st.tier === 0 ? 0.75 : 0.4; /* bands that can walk away keep would-be bosses down */
      const lam = 0.0006 * (1 + 3 * store + 2 * threat + st.tier) * (1 - egal) * (sp.social || 0.5);
      if (P.rand() < 1 - Math.exp(-lam * Math.min(yrs, 2000))) found(P, st, sp, threat ? 'war' : store > 0.5 ? 'wealth' : 'elders');
    }
    for (const R of P.realms) {
      const mem = S.filter(s => s.realm === R.id);
      if (!mem.length) {
        R.dead = true;
        continue;
      }
      let seat = mem.find(s => s.id === R.seat);
      if (!seat) {
        seat = mem.slice().sort((a, b) => b.size - a.size)[0];
        rev(P, R, `Moved its seat to ${seat.name}`);
        R.seat = seat.id;
        R.seatName = seat.name;
      }
      const sp = byId.get(seat.sp);
      if (!sp) continue;
      R.sp = seat.sp;
      const reach = 6 + (sp.skills.wheel || sp.skills.currents ? 6 : 0) + (sp.skills.writing ? 6 : 0) + (sp.skills.herding ? 3 : 0) + (has(seat, 'palace') ? 3 : 0),
        dist = s => {
          const di = Math.abs((s.k % W) - (seat.k % W));
          return Math.hypot(Math.min(di, W - di), ((s.k / W) | 0) - ((seat.k / W) | 0));
        };
      // alliance and marriage bring in nearby free settlements of the same people
      for (const s of S)
        if (
          !s.realm &&
          s.sp === seat.sp &&
          dist(s) <= reach &&
          P.rand() < 1 - Math.exp(-0.002 * (1 + (s.peace || 0) + (seat.peace || 0)) * Math.min(yrs, 2000))
        ) {
          s.realm = R.id;
          ev(P, s, `Joined the ${realmTitle(R, P)} by alliance and marriage`);
          rev(P, R, `${s.name} joined by alliance`);
        }
      const all = S.filter(s => s.realm === R.id),
        war0 = clamp(
          all.filter(s => s.lastRaid && P.year - s.lastRaid < win(P, long, 3, 40)).length / all.length + (R.defeat && P.year - R.defeat < 40 ? 0.3 : 0),
          0,
          1
        );
      R.war = R.war === undefined ? war0 : R.war + (war0 - R.war) * Math.min(1, 0.05 * Math.min(yrs, 100));
      const war = R.war; /* how warlike its times are, remembered over generations */
      const store = all.reduce((t, s) => t + clamp((storeCap(s, byId.get(s.sp)) - 0.25) / 1.5, 0, 1), 0) / all.length,
        room =
          all.reduce((t, s) => t + clamp(freeLand(s, byId.get(s.sp) || sp) / 20, 0, 1), 0) /
          all.length /* where the unhappy can walk away, rulers stay weak */,
        temple = all.some(s => has(s, 'temple')),
        mkt = all.some(s => has(s, 'market') || s.money);
      const target = clamp(
          0.12 +
            0.35 * war +
            0.25 * store +
            Math.min(0.25, 0.05 * (all.length - 1)) +
            (temple ? 0.1 : 0) +
            (sp.skills.writing ? 0.1 : 0) -
            0.2 * room +
            0.15 * (R.lean || 0) +
            normFx(sp, 'conc', 0) +
            0.12 * (seat.warlike || 0) -
            0.06 * (seat.peace || 0) +
            (sp.turn ? 0.6 : 0),
          0.05,
          0.98
        ),
        old = R.conc;
      R.conc += (target - R.conc) * Math.min(1, 0.03 * Math.min(yrs, 100));
      const legit = {
        elders: 0.4 - 0.08 * (all.length - 1) + 0.1 * (R.lean || 0),
        war: 1.2 * war,
        gods: (temple ? 0.5 : 0) + (sp.lore ? 0.08 : 0),
        wealth: (mkt ? 0.2 : 0) + 0.35 * store - 0.05
      };
      let lg = R.legit || 'elders';
      for (const k in legit) if (legit[k] > legit[lg] + 0.12) lg = k;
      /* a reason to obey changes only when another clearly outweighs it */ if (lg !== R.legit) {
        rev(
          P,
          R,
          `Its rulers came to be followed ${{ elders: 'as the old families', war: 'as war leaders', gods: "as the gods' chosen", wealth: 'as keepers of the stores and trade' }[lg]}`
        );
        R.legit = lg;
      }
      if (R.succ === 'chosen' && R.conc > 0.55) {
        R.succ = 'inherited';
        if (
          !R.house ||
          !wealth().lineById(
            P.settlements.find(s => s.id === R.seat),
            R.houseLine
          )
        )
          wealth().pickHouse(P, R, 'inherit') || (R.house = R.house || nameWord(P, sp));
        rev(P, R, `Rule became hereditary in the house of ${R.house}`);
      } else if (R.succ !== 'chosen' && R.conc < 0.4) {
        R.succ = 'chosen';
        rev(P, R, 'Rulers came to be chosen again');
      }
      if (R.succ !== 'chosen' && P.rand() < 1 - Math.exp(-0.002 * Math.min(yrs, 500)) * (R.defeat && P.year - R.defeat < 30 ? 0.5 : 1)) {
        // a disputed succession
        if (P.rand() < 0.5) {
          R.succ = 'seized';
          wealth().pickHouse(P, R, 'seize') || (R.house = nameWord(P, sp));
          rev(P, R, `A disputed succession: the house of ${R.house} seized power`);
          R.crisis = P.year;
        } else rev(P, R, `A disputed succession was settled peacefully`);
      } else if (R.succ === 'seized' && P.year - (R.crisis || 0) > win(P, long, 1, 60)) {
        R.succ = 'inherited';
        rev(P, R, `The house of ${R.house} made its rule hereditary`);
      }
      // ---- money's ladder: goods, then weighed metal, then coin struck by a ruler; a ruler at war may debase it (Lydia's first coins about 600 BC; Rome's silver fell from nearly pure to about 5% in the third century) ----
      {
        const metal = all.some(s => s.stock && (s.stock.gold || 0) > 0.3)
          ? 'gold'
          : all.some(s => s.stock && ((s.stock.ore || 0) > 0.3 || s.money === 'ore'))
            ? 'ore'
            : '';
        if (!R.coin && metal && sp.skills.metal && R.conc >= 0.5 && (sp.skills.writing || R.state) && all.some(s => s.money)) {
          R.coin = { metal, purity: 1, year: P.year, geo: P.geoYears || 0, by: R.house || '' };
          rev(P, R, `${R.house ? 'The house of ' + R.house : 'The rulers'} struck the first coins, of ${GOODS[metal].name}`);
          P.log_(sp, `struck coins of ${GOODS[metal].name} in the ${R.name}`);
        }
        if (R.coin && !metal && !sp.skills.metal) {
          /* the metal is gone and so is the craft of striking it (forgotten, or a people that never had it came to rule): the coin passes out of use, and trade falls back to goods */
          rev(P, R, `The coin passed out of use: no one in the ${R.name} could strike it any more`);
          for (const s of all) { if (s.coin) s.coin = null; if (s.money === R.coin.metal) s.money = ''; }
          R.coin = null;
        }
        if (R.coin) {
          const war = (P.wars || []).some(w => !w.ended && (w.ar === R.id || w.br === R.id)),
            old = R.coin.purity;
          if (war && R.conc > 0.6)
            R.coin.purity = Math.max(0.2, R.coin.purity * Math.exp(-0.02 * Math.min(yrs, 50))); /* clipping silver from the coin to pay for war */
          else R.coin.purity = Math.min(1, R.coin.purity + 0.004 * Math.min(yrs, 100) * (sp.norms || []).some(n => n.id === 'weights'));
          if (R.coin.purity < old) {
            const f = R.coin.purity / old;
            for (const s of all) for (const h of s.hh || []) if (h.w < 0) h.w *= f;
            /* debts in coin shrink as the coin loses its worth */ if (old > 0.75 && R.coin.purity <= 0.75)
              rev(P, R, 'The coin was debased to pay for war: prices rose');
          }
          for (const s of all) {
            s.coin = { metal: R.coin.metal, realm: R.name, purity: R.coin.purity };
            if (s.money !== R.coin.metal) s.money = R.coin.metal;
          }
        }
      }
      wealth().unrest(P, R, all, sp, yrs, long, { rev: (Q, t) => rev(P, Q, t) }); // the hungry poor may rise (wealth.js)
      const name = realmTitle(R, P);
      if (name !== R.name) {
        if (R.name) rev(P, R, `The ${R.name} became the ${name}`);
        if (R.name && Math.floor(old * 3) !== Math.floor(R.conc * 3)) P.log_(sp, `the ${R.name} became the ${name}`);
        R.name = name;
      }
      // breakaways: places beyond the realm's reach, after a defeat or a disputed succession, may leave
      for (const s of all) {
        if (s === seat) continue;
        const coh =
          1 -
          Math.max(0, dist(s) - reach) / reach -
          (R.defeat && P.year - R.defeat < 30 ? 0.3 : 0) -
          (R.crisis && P.year - R.crisis < 30 ? 0.3 : 0) +
          (temple ? 0.1 : 0) +
          (has(seat, 'palace') ? 0.1 : has(seat, 'hall') ? 0.05 : 0) -
          (s.sp !== seat.sp ? 0.15 : 0);
        s.cohes = coh;
        if (coh < 0.35 && P.rand() < 1 - Math.exp(-0.004 * Math.min(yrs, 500))) {
          s.realm = 0;
          ev(P, s, `Broke away from the ${R.name}`);
          rev(P, R, `${s.name} broke away`);
          const ss = byId.get(s.sp);
          if (ss && (s.size || 0) > 200) {
            const N2 = found(P, s, ss, 'war');
            rev(P, N2, `Founded when ${s.name} broke away from the ${R.name}`);
          }
        }
      }
    }
    // a weak realm next to a strong, organised one of the same people may submit to it, bringing all its places
    for (const R of P.realms) {
      if (R.dead || R.conc < 0.5) continue;
      const seat = S.find(s => s.id === R.seat);
      if (!seat) continue;
      const mine = S.filter(s => s.realm === R.id),
        myM = mine.reduce((t, s) => t + (s.size || 0), 0);
      for (const Q of P.realms) {
        if (Q === R || Q.dead || Q.sp !== R.sp) continue;
        const qs = S.find(s => s.id === Q.seat);
        if (!qs) continue;
        const di = Math.abs((qs.k % W) - (seat.k % W)),
          d = Math.hypot(Math.min(di, W - di), ((qs.k / W) | 0) - ((seat.k / W) | 0));
        if (d > 14) continue;
        const qM = S.filter(s => s.realm === Q.id).reduce((t, s) => t + (s.size || 0), 0);
        if (myM < 2.5 * qM || P.rand() > 1 - Math.exp(-0.0015 * Math.min(yrs, 500))) continue;
        for (const s of S)
          if (s.realm === Q.id) {
            s.realm = R.id;
            ev(P, s, `Its rulers submitted to the ${R.name}`);
          }
        rev(P, R, `The ${Q.name} submitted and joined`);
        Q.dead = true;
        const sp = byId.get(R.sp);
        if (sp) P.log_(sp, `the ${Q.name} submitted to the ${R.name}`);
      }
    }
    P.realms = P.realms.filter(R => !R.dead && S.some(s => s.realm === R.id));
    memory().year(P, S, yrs, long, {
      pick: R => wealth().pickHouse(P, R, 'seize'),
      name: sp => nameWord(P, sp),
      rev: (R, t) => rev(P, R, t),
      ev: (st, t) => ev(P, st, t),
      boldOf
    }); // the turning: begins, holds or ends (memory.js)
    tellings().year(P, S, yrs, long, { ev: (st, t) => ev(P, st, t) }); // build 70: memories told and retold, beliefs, rite places (tellings.js)
    persons().year(P, S, yrs, long, { rev: (R, t) => rev(P, R, t), ev: (st, t) => ev(P, st, t), byId }); // named persons: born, rise, lean, die, remembered (persons.js)
    chronicleM().keep(P); // build 97: a century that ended is written down and kept (chronicle.js)
    thought().year(P, S, yrs, byId); // build 94: schools of thought taken up and spread (thought.js)
    calamity().year(P, S, yrs, byId); // build 86: fire mountains, floods and droughts, and how each town answers (calamity.js)
    mark().year(P, S, yrs, byId); // build 85: cleared forest, smoke, and the rising sea answered (mark.js)
    if (P.lives && P.lives.length) lives().year(P, S); // build 84: followed lives live the year (they read the world, never change it)
    // ---- local ways: the first time a people has a skill, it settles on a way of doing it that fits its lands ----
    for (const sp of P.animals) {
      const mine = S.filter(s => s.sp === sp.id);
      if (!mine.length || !sp.skills) continue;
      const need = Object.keys(WAYS).filter(n => sp.skills[n] && !(sp.ways && sp.ways[n]));
      if (!need.length) continue;
      const e = {
        cold: 0,
        warm: 0,
        temperate: 0,
        wet: 0,
        dry: 0,
        river: 0,
        coast: 0,
        sea: sp.land ? 0 : 1,
        hill: 0,
        stone: 0,
        timber: 0,
        flint: 0,
        ore: 0,
        hides: 0,
        volcanic: 0,
        herd: sp.skills.herding ? 1 : 0,
        trade: 0
      };
      for (const st of mine) {
        const T = P.Tmean[st.k],
          rn = P.rain[st.k],
          pr = prod[S.indexOf(st)] || {},
          f = 1 / mine.length;
        e.cold += f * clamp((5 - T) / 10, 0, 1);
        e.warm += f * clamp((T - 18) / 8, 0, 1);
        e.temperate += f * clamp(1 - Math.abs(T - 12) / 8, 0, 1);
        e.wet += f * clamp((rn - 1000) / 1000, 0, 1);
        e.dry += f * clamp((500 - rn) / 400, 0, 1);
        e.river += f * (P.flow[st.k] > 1000 ? 1 : 0);
        e.coast += f * clamp((pr.coast || 0) / 5, 0, 1);
        e.hill += f * clamp((P.elev[st.k] - 400) / 800, 0, 1);
        e.volcanic += f * (P.bound && P.bound[st.k] === 1 ? 1 : 0);
        e.stone += f * clamp((st.stock.stone || 0) / 3, 0, 1);
        e.timber += f * clamp((st.stock.timber || 0) / 3, 0, 1);
        e.flint += f * clamp((st.stock.flint || 0) / 2, 0, 1);
        e.ore += f * clamp((st.stock.ore || 0) / 2, 0, 1);
        e.hides += f * clamp((st.stock.hides || 0) / 2, 0, 1);
        e.trade += f * clamp((st.routeN || 0) / 3, 0, 1);
      }
      sp.ways = sp.ways || {};
      for (const n of need) {
        const w = WAYS[n].map(x => [x, x.fit(e) + 0.25 * P.rand()]).sort((a, b) => b[1] - a[1])[0][0];
        sp.ways[n] = { id: w.id, name: w.name, year: P.year, geo: P.geoYears || 0 };
        if (n !== 'tools' || sp.skills.language) P.log_(sp, `took up ${w.name}`);
      }
    }
    // ---- norms and law: trouble that repeats inside a speaking people gives rise to a rule; with writing and a ruler the rules are written down ----
    for (const sp of P.animals) {
      const mine = S.filter(s => s.sp === sp.id);
      if (!mine.length || !sp.skills.language) continue;
      const pr = sp.npress || (sp.npress = {});
      sp.norms = sp.norms || [];
      const crowd = mine.reduce((t, s) => t + (freeLand(s, sp) < 10 ? 1 : 0), 0);
      pr.land = (pr.land || 0) + crowd * Math.min(yrs, 50) * 0.02;
      if (mine.some(s => s.money)) pr.trade = (pr.trade || 0) + Math.min(yrs, 50) * 0.05 * mine.filter(s => s.money).length;
      const ruled = mine.some(s => s.realm && (P.realms.find(r => r.id === s.realm) || {}).conc >= 0.45),
        money = !!sp.money,
        bold = boldOf(sp);
      for (const topic in NORMS) {
        if (sp.norms.some(n => n.topic === topic) || (pr[topic] || 0) < 3) continue;
        const opts = NORMS[topic].rules.filter(
          r =>
            !r.needs ||
            (r.needs === 'ruler'
              ? ruled
              : r.needs === 'temple'
                ? mine.some(s => has(s, 'temple'))
                : r.needs === 'granary'
                  ? ruled && mine.some(s => has(s, 'granary'))
                  : r.needs === 'writing'
                    ? !!sp.skills.writing && money
                    : money)
        );
        if (!opts.length) continue;
        // which rule: a bold people leans to vengeance and driving strangers off; a ruled people to the ruler's claims; otherwise chance and how it lives
        const score = r =>
          P.rand() +
          (r.fear ? bold - 0.5 : 0) +
          (r.needs === 'ruler' ? 0.3 : 0) +
          (r.needs === 'money' ? 0.25 : 0) +
          (r.id === 'share' && (sp.social || 0) > 0.7 ? 0.3 : 0) +
          (r.needs === 'writing' || r.needs === 'temple' ? 0.3 : 0) -
          (r.id === 'dole' && sp.turn ? -0.3 : 0) +
          persons().ruleBias(P, sp, r); /* the ruler's goal, and the voice of the poor, weigh which rule it is (persons.js) */
        const rule = opts.slice().sort((a, b) => score(b) - score(a))[0];
        persons().ruleMade(P, sp, rule);
        sp.norms.push({ topic, id: rule.id, text: rule.text, strength: 0.5, born: P.year, geo: P.geoYears || 0, written: false });
        pr[topic] = 0;
        P.log_(sp, `made a rule after ${NORMS[topic].why}: ${rule.text}`);
        for (const s of mine) ev(P, s, `A new rule among the ${sp.name}: ${rule.text}`);
      }
      for (const n of sp.norms)
        n.strength = clamp(
          n.strength +
            (0.2 + 0.5 * (sp.talk || 0) - n.strength) * Math.min(1, 0.02 * Math.min(yrs, 100)) +
            0.3 * (sp.talk || 0) * Math.min(1, 0.01 * Math.min(yrs, 100)),
          0.1,
          1
        ); // talk spreads and upholds a rule
      if (sp.skills.writing && ruled && sp.norms.length >= 2 && !sp.code) {
        const R = P.realms.find(r => mine.some(s => s.realm === r.id) && r.conc >= 0.45),
          nm = R && R.house ? `Code of ${R.house}` : `Code of ${R ? (S.find(s => s.id === R.seat) || {}).name || 'the realm' : 'the people'}`;
        sp.code = { name: nm, year: P.year, geo: P.geoYears || 0, fines: money ? GOODS[sp.money].name : '' };
        for (const n of sp.norms) n.written = true;
        P.log_(
          sp,
          `wrote down its laws as the ${nm}${money ? ', with fines paid in ' + GOODS[sp.money].name : ', answering wrongs with like for like'}`
        );
        if (R) rev(P, R, `Its laws were written down as the ${nm}`);
      }
    }
    // ---- buildings: each one an answer to something that happened here ----
    for (const st of S) {
      const sp = byId.get(st.sp);
      if (!sp) continue;
      const R = realmOf(st);
      const build = (kind, why, extra) => {
        const p = Object.assign({ kind, year: P.year, geo: P.geoYears || 0, why, size: st.size || 0 }, extra || {});
        st.parts.push(p);
        ev(P, st, `Built ${extra && extra.label ? extra.label : 'a ' + PART[kind].name}: ${why}`);
        if (!works().OFF.shape) { const Lg = ledger(); Lg.add(P, 'built', { text: `${st.name} built ${extra && extra.label ? extra.label : 'a ' + PART[kind].name}`, p: sp.id, pn: sp.name, t: st.id, tn: st.name, c: [Lg.W(why)] }); }
        return p;
      };
      const timber = (st.stock.timber || 0) > 0.5,
        stone = (st.stock.stone || 0) > 1 || P.hasStone(sp);
      if (!has(st, 'pits') && (st.famines >= 1 || (sp.skills.pottery && st.food > 0.15)))
        build('pits', st.famines ? 'after a famine, to keep food for bad years' : 'to keep the surplus');
      if (!has(st, 'granary') && (sp.skills.farming || sp.skills.seafarm) && st.tier >= 1 && st.famines >= 2 && (timber || stone)) {
        build('granary', 'after repeated famines');
        if (timber) st.stock.timber -= 0.5;
      }
      const wl = wallLevel(st);
      if (wl === 0 && st.raids >= 1 && st.wallRaids >= 1)
        build(timber ? 'palisade' : 'bank', 'after raiders got in', { mat: timber ? 'timber' : 'earth' });
      if (!has(st, 'wall') && st.wallRaids >= 3 && st.tier >= 1 && stone) {
        const towers = Math.round(clamp(4 + 3 * Math.sqrt((st.size || 100) / 1000), 4, 40) * (P.elev[st.k] > 600 ? 0.7 : 1));
        /* a wall's length grows with the square root of the town it encloses; a steep hill needs fewer towers */ build(
          'wall',
          `after ${st.wallRaids} raids got through`,
          { mat: 'stone', towers, label: `a stone wall with ${towers} towers` }
        );
        st.wallRaids = 0;
        st.stock.stone = Math.max(0, (st.stock.stone || 0) - 1);
      }
      const lastRing = (st.parts || []).filter(p => p.kind === 'wall' || p.kind === 'ring').pop(),
        rings = st.parts.filter(p => p.kind === 'ring').length;
      if (lastRing && rings < 2 && (st.size || 0) > 1.7 * (lastRing.size || 1) && st.wallRaids >= 2 && stone) {
        const towers = Math.round(clamp(6 + 3.5 * Math.sqrt((st.size || 100) / 1000), 6, 50));
        build('ring', `the town had grown past its wall and raids came again`, {
          mat: 'stone',
          towers,
          label: `an outer wall with ${towers} towers`
        });
        st.wallRaids = 0;
      }
      if (!has(st, 'market') && st.money && st.routeN >= 2) build('market', `where routes meet and trade is paid in ${GOODS[st.money].name}`);
      if (R && R.seat === st.id) {
        if (R.conc >= 0.65 && !has(st, 'palace') && st.tier >= 1 && (stone || timber)) build('palace', `for ${ruler(R)} of the ${R.name}`);
        else if (!has(st, 'hall') && R.conc >= 0.3) build('hall', `where the ${R.conc < 0.35 ? 'council' : 'chief'} of the ${R.name} meets`);
      }
      if (
        !has(st, 'temple') &&
        st.tier >= 2 &&
        sp.lore &&
        ((R && R.legit === 'gods') || (sp.customs || []).some(c => c.lore || c.id === 'burial' || c.id === 'song'))
      )
        build('temple', 'where the stories are kept and the stores are counted');
      if (!has(st, 'harbour') && st.tier >= 2 && sp.land && prod[S.indexOf(st)] && prod[S.indexOf(st)].coast >= 3)
        build('harbour', 'for boats and the catch');
    }
    P.famineTotal = (P.famineTotal || 0) + famines;
    P.raidTotal = (P.raidTotal || 0) + raids;
    summary(P);
  }
  // ---- wars: raids between the same two sides make a war, named for their seats; it ends when the raiding stops, and the chronicle keeps who gained ----
  function side(P, st) {
    if (st.realm) {
      const R = (P.realms || []).find(r => r.id === st.realm);
      if (R) return { key: 'r' + R.id, name: R.name.replace(/^(League|Republic|Chiefdom|Kingdom|Empire) of /, ''), realm: R.id };
    }
    return { key: 's' + st.id, name: st.name, realm: 0 };
  }
  function warNote(P, X, Y, sx, sy, times, won, took) {
    const a = side(P, X),
      b = side(P, Y);
    if (a.key === b.key) return;
    P.wars = P.wars || [];
    let w = P.wars.find(v => !v.ended && ((v.a === a.key && v.b === b.key) || (v.a === b.key && v.b === a.key)));
    /* build 75: between two realms a raid is the small war, not a war: wars are declared (diplomacy.js) or begin with a town taken */
    if (!w && times > 0 && !took && a.realm && b.realm && diplomacy().deep()) return;
    if (!w) {
      w = {
        id: (P._warId = (P._warId || 0) + 1),
        a: a.key,
        b: b.key,
        an: a.name,
        bn: b.name,
        ar: a.realm,
        br: b.realm,
        name: warName(P, a, b),
        year: P.year,
        geo: P.geoYears || 0,
        raids: 0,
        wonA: 0,
        wonB: 0,
        takenA: 0,
        takenB: 0,
        last: P.year,
        peoples: sx === sy ? sx.name : sx.name + ' and ' + sy.name
      };
      P.wars.push(w);
      for (const R of P.realms || []) if (R.id === a.realm || R.id === b.realm) rev(P, R, `The ${w.name} began`);
      {
        const Lg = ledger(),
          first = Lg.last(P, e => (e.k === 'raid' || e.k === 'conquest' || e.k === 'sack') && e.x === X.id && e.t === Y.id, 1);
        Lg.add(P, 'war', {
          text: `The ${w.name} began`,
          p: sy.id, pn: sy.name, t: Y.id, tn: Y.name, x: X.id, xn: X.name, q: sx.id, qn: sx.name,
          c: [first ? Lg.E(first.id, first.text) : Lg.W(`a host of the ${sx.name} marched on ${Y.name}`)],
          d: { war: w.id }
        });
      }
    }
    const aIsX = w.a === a.key;
    w.raids += times;
    if (aIsX) w.wonA += won;
    else w.wonB += won;
    if (took) {
      if (aIsX) w.takenA++;
      else w.takenB++;
    }
    w.last = P.year;
  }
  /** Build 82: battles won and sieges held, counted on the war between the two sides (diplomacy.js weighs them when the war ends). */
  function battleNote(P, X, Y, xWon, kind) {
    if (!diplomacy().deep() || !X || !Y) return;
    const a = side(P, X), b = side(P, Y), w = (P.wars || []).find(v => !v.ended && ((v.a === a.key && v.b === b.key) || (v.a === b.key && v.b === a.key)));
    if (!w) return;
    const winnerIsA = (w.a === a.key) === !!xWon, f = kind === 'siege' ? 'held' : 'field';
    w[f + (winnerIsA ? 'A' : 'B')] = (w[f + (winnerIsA ? 'A' : 'B')] || 0) + 1;
    w.last = P.year;
  }
  function endWars(P, long) {
    for (const w of P.wars || []) {
      if (w.ended || (P.year - w.last < win(P, long, 2, 30) && !(w.sue && !diplomacy().OFF.all))) continue; /* build 69: a side worn down sues for peace */
      w.ended = P.year;
      w.endGeo = P.geoYears || 0;
      const deep = diplomacy().deep(), gainA = w.takenA * 3 + w.wonA + (deep ? 2 * (w.fieldA || 0) + 2 * (w.heldA || 0) : 0),
        gainB = w.takenB * 3 + w.wonB + (deep ? 2 * (w.fieldB || 0) + 2 * (w.heldB || 0) : 0); /* build 82: battles won and sieges held count twice a raid */
      w.outcome = diplomacy().deep() && w.raids === 0 && w.takenA + w.takenB === 0
        ? 'ended without a battle' /* build 80c: a war declared and never fought */
        : w.takenA + w.takenB === 0 && Math.abs(gainA - gainB) < 3
          ? 'ended with neither side the stronger'
          : gainA > gainB
            ? `ended with ${w.an} the stronger${w.takenA ? ', having taken ' + w.takenA + ' place' + (w.takenA > 1 ? 's' : '') : ''}`
            : `ended with ${w.bn} the stronger${w.takenB ? ', having taken ' + w.takenB + ' place' + (w.takenB > 1 ? 's' : '') : ''}`;
      { const terms = diplomacy().peace(P, w, gainA, gainB); if (terms) w.outcome += `; the terms: ${terms}`; } /* build 69 */
      for (const R of P.realms || []) if (R.id === w.ar || R.id === w.br) rev(P, R, `The ${w.name} ${w.outcome}`);
      {
        const Lg = ledger(),
          began = Lg.last(P, e => e.k === 'war' && e.d && e.d.war === w.id);
        Lg.add(P, 'peace', {
          text: `The ${w.name} ${w.outcome}`,
          p: began ? began.p : undefined, pn: began ? began.pn : undefined, q: began ? began.q : undefined, qn: began ? began.qn : undefined,
          c: [w.sue ? Lg.W('one side was worn down and sued for peace') : Lg.F('quiet', P.year - w.last, 'years since the last raid', ''), began ? Lg.E(began.id, began.text) : null, w.terms ? Lg.F('gain', gainA - gainB, `how far the war went one way (${w.an} against ${w.bn}: towns taken count three, raids won one)`) : null],
          d: { war: w.id, raids: w.raids, takenA: w.takenA, takenB: w.takenB }
        });
      }
      {
        const spOf = key => {
          const id = +key.slice(1);
          if (key[0] === 'r') {
            const R = (P.realms || []).find(r => r.id === id);
            return R ? P.animals.find(x => x.id === R.sp) : null;
          }
          const st = P.settlements.find(x => x.id === id);
          return st ? P.animals.find(x => x.id === st.sp) : null;
        };
        const d = gainA - gainB;
        if (Math.abs(d) >= 3 || (gainA + gainB >= 2 && Math.max(gainA, gainB) >= 2 * Math.min(gainA, gainB) + 1)) {
          /* even a small war that went one way leaves a small wound */ const [win, lose, wn] = d > 0 ? [w.a, w.b, w.an] : [w.b, w.a, w.bn],
            L = spOf(lose),
            V = spOf(win),
            wt = Math.min(2, 0.2 + 0.15 * Math.abs(d));
          if (L) memory().remember(P, L, 'defeat', `the ${w.name}, lost to ${wn}`, wt);
          if (V && V !== L) memory().remember(P, V, 'victory', `the ${w.name}`, 0.5 * wt);
        }
      } /* a war lost is remembered as a wound; a war won as a pride */
    }
    if (P.wars && P.wars.length > 40) P.wars = P.wars.filter(w => !w.ended).concat(P.wars.filter(w => w.ended).slice(-25));
  }
  function found(P, st, sp, legit) {
    const R = {
      id: (P._rmId = (P._rmId || 0) + 1),
      seat: st.id,
      seatName: st.name,
      sp: st.sp,
      conc: 0.3,
      succ: 'chosen',
      legit: legit || 'elders',
      house: '',
      founded: P.year,
      geo: P.geoYears || 0,
      events: [],
      lean: P.rand() - 0.5 /* some peoples lean more toward one ruler than others */
    };
    P.realms.push(R);
    st.realm = R.id;
    R.name = realmTitle(R, P);
    rev(
      P,
      R,
      `Founded at ${st.name}, led by ${ruler(R)}${legit === 'war' ? ' raised up by war' : legit === 'wealth' ? ' who keeps the stores' : ''}`
    );
    ev(P, st, `Became the seat of the ${R.name}`);
    P.log_(sp, `founded the ${R.name} at ${st.name}`);
    return R;
  }
  function summary(P) {
    const R = P.realms || [],
      S = P.settlements;
    P.society = {
      realms: R.length,
      leagues: R.filter(r => r.conc < 0.35).length,
      chiefdoms: R.filter(r => r.conc >= 0.35 && r.conc < 0.65).length,
      kingdoms: R.filter(r => r.conc >= 0.65).length,
      walled: S.filter(s => wallLevel(s) > 0).length,
      towers: S.reduce((t, s) => t + (s.parts || []).reduce((u, p) => u + (p.towers || 0), 0), 0),
      moneys: [...new Set(S.map(s => s.money).filter(Boolean))].map(g => GOODS[g].name),
      famines: P.famineTotal || 0,
      raids: P.raidTotal || 0,
      conquests: P.conquests || 0,
      rules: P.animals.reduce((t, a) => t + (a.norms || []).length, 0),
      codes: P.animals.filter(a => a.code).length,
      wars: (P.wars || []).filter(w => !w.ended).length,
      warsPast: (P.wars || []).filter(w => w.ended).length
    };
  }
  /** A settlement's state in words, for its card. */
  function describe(P, st) {
    if (!st || st.vigor === undefined) return null;
    const R = st.realm ? (P.realms || []).find(r => r.id === st.realm) : null,
      sp = P.animals.find(a => a.id === st.sp);
    return {
      realm: R
        ? {
            id: R.id,
            atWar: (P.wars || []).some(w => !w.ended && (w.a === 'r' + R.id || w.b === 'r' + R.id)),
            name: R.name,
            form: formText(R),
            seat: R.seat === st.id,
            founded: R.founded,
            geo: R.geo,
            events: R.events.slice(0, 6),
            members: P.settlements.filter(s => s.realm === R.id).map(s => s.name)
          }
        : null,
      food: st.food,
      cap: storeCap(st, sp),
      money: st.money ? GOODS[st.money].name : '',
      reckon: sp && sp.reckon ? GOODS[sp.reckon].name : '',
      walls: wallLevel(st),
      parts: (st.parts || []).map(p => ({
        name: p.label ? p.label.replace(/^an? /, '') : PART[p.kind].name,
        why: p.why,
        year: p.year,
        geo: p.geo,
        kind: p.kind,
        towers: p.towers || 0
      })),
      events: st.events.slice(0, 8),
      goods: TRADE.filter(g => (st.stock[g] || 0) > 0.3).map(g => GOODS[g].name),
      famines: st.famines,
      raids: st.raids,
      laws: sp ? (sp.norms || []).map(n => n.text) : [],
      code: sp && sp.code ? sp.code : null,
      ways: sp && sp.ways ? Object.values(sp.ways).map(w => w.name) : [],
      shelter: sp && sp.ways && sp.ways.shelter ? sp.ways.shelter.id : '',
      kit: st.kit && KIT[st.kit.kind] ? { kind: st.kit.kind, name: KIT[st.kit.kind].name, share: st.kit.share, armour: st.kit.armour || 0 } : null,
      mines: minesOf(P, st),
      cut: st.cut || 0
    };
  }
  /** The deposits in a settlement's lands, and how far each is worked out. */
  function minesOf(P, st) {
    const out = {},
      W = P.W,
      H = P.H,
      own = P.owner,
      n = P.settlements.indexOf(st) + 1;
    if (!own || n < 1) return [];
    for (let q = 0; q < P.N; q++) {
      if (own[q] !== n) continue;
      const d = P.depositsAt(q);
      if (!d) continue;
      for (const kd in ORE)
        if (d[kd]) {
          const o = out[kd] || (out[kd] = { kind: kd, tiles: 0, left: 0 });
          o.tiles++;
          o.left += 1 - (P.dug ? P.dug[q] : 0);
        }
    }
    return Object.values(out).map(o => ({ kind: o.kind, tiles: o.tiles, left: o.left / o.tiles }));
  }
  /** Everything the game knows about one realm, for its chronicle card. */
  /** A rivalry that flares again gets numbered, as the Punic Wars were: the Second War of X and Y. */
  const ORD = ['', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh', 'Eighth', 'Ninth', 'Tenth'];
  function warName(P, a, b) {
    const n = (P.wars || []).filter(o => (o.a === a.key && o.b === b.key) || (o.a === b.key && o.b === a.key)).length;
    const first = (P.wars || []).find(o => (o.a === a.key && o.b === b.key) || (o.a === b.key && o.b === a.key)),
      x = first ? first.an : a.name,
      y = first ? first.bn : b.name; /* keep the first war's order of names */
    return (n ? (ORD[n] || n + 1 + 'th') + ' ' : '') + `War of ${x} and ${y}`;
  }
  function chronicle(P, id) {
    const R = (P.realms || []).find(r => r.id === id);
    if (!R) return null;
    const mem = P.settlements.filter(s => s.realm === id),
      sp = P.animals.find(a => a.id === R.sp),
      key = 'r' + id;
    const wars = (P.wars || [])
      .filter(w => w.a === key || w.b === key)
      .slice()
      .reverse();
    return {
      id,
      name: R.name,
      form: formText(R),
      founded: R.founded,
      geo: R.geo,
      seat: (mem.find(s => s.id === R.seat) || {}).name || R.seatName,
      places: mem.map(s => ({
        name: s.name,
        people: (P.animals.find(a => a.id === s.sp) || {}).name || '',
        size: s.size || 0,
        walls: wallLevel(s),
        id: s.id
      })),
      peoples: [...new Set(mem.map(s => (P.animals.find(a => a.id === s.sp) || {}).name).filter(Boolean))],
      events: (R.events || []).slice(0, 12),
      wars: wars
        .slice(0, 6)
        .map(w => ({
          name: w.name,
          year: w.year,
          geo: w.geo,
          ended: w.ended || 0,
          endGeo: w.endGeo || 0,
          outcome: w.outcome || 'still going on',
          raids: w.raids,
          aided: w.aided === id
        })),
      atWar: wars.some(w => !w.ended),
      laws: sp ? (sp.norms || []).map(n => n.text) : [],
      code: sp && sp.code ? sp.code.name : '',
      money: sp && sp.money ? GOODS[sp.money].name : '',
      ways:
        sp && sp.ways
          ? Object.entries(sp.ways)
              .filter(([k]) => !(k === 'tools' && sp.skills.metal) && !(k === 'shelter' && sp.arch))
              .map(([, w]) => w.name)
          : []
    };
  } /* stone tools give way to metal, and first shelters to the houses a people builds (buildings.js) */
  const api = {
    RAID_EXP,
    boldOf,
    gear,
    KIT,
    ORE,
    bestKit,
    forge,
    minesOf,
    chronicle,
    OFF,
    year,
    yearGen,
    describe,
    GOODS,
    PART,
    NORMS,
    WAYS,
    wayFx,
    normFx,
    wallLevel,
    storeCap,
    realmTitle,
    formText,
    ruler,
    talkOf
  };
  api.flows = P => { const f = FLOWS.get(P); return f ? { year: f.year, list: [...f.m.values()] } : { year: -1, list: [] }; }; /* build 88 */
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Society = api;
})(typeof window !== 'undefined' ? window : globalThis);
