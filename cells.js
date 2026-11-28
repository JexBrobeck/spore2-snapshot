/* Spore 2: the cell stage.
 * A single cell in a drop of sea, built from organelles. It swims, feeds, divides; each division the player picks the daughter from a few
 * variants (or leaves it to chance); with adhesion molecules daughters stay attached, and a colony of cells becomes the founder of a plant,
 * fungus or animal lineage on the planet. Wild cells around it live and evolve by the same rules without a player.
 * Engine-agnostic: no page code here. The page draws Stage.cells / Stage.food and calls step(dt), steer(x, y), divide(choice), edit(id, +1|-1).
 *
 * Real basis, in short:
 *  - Mitochondria: aerobic respiration yields roughly 15 times the energy of fermentation from the same food, but needs oxygen.
 *  - Chloroplasts: once free-living cyanobacteria, taken in by a host cell; they make sugar from light.
 *  - Which coat a cell has sets its kingdom, as in Planetary Life: a green cell wall (cellulose in plants and green algae, chitin in fungi)
 *    protects and stiffens but rules out swallowing other cells; the skin-coloured extracellular matrix is the animal way. A cell has one or the other.
 *  - Plants need chloroplasts and light receptors (an eyespot); fungi have the green wall and no chloroplasts.
 *  - Division follows the planet's reproduction rate (energy needed to divide) and mutation rate (how many daughters differ, and how much).
 *  - Lysosomes digest what a cell swallows (phagocytosis), as amoebae and our white cells do.
 *  - The Golgi packs enzymes for export; fungi feed by digesting outside the cell and absorbing the result.
 *  - Choanoflagellates (the nearest living relatives of animals) have a flagellum, a collar of microvilli for feeding, and cadherin-like
 *    adhesion proteins; some form colonies. Animals are held together by an extracellular matrix of collagen.
 *  - Volvox is a colony of up to thousands of flagellated green cells held in a jelly matrix, each with an eyespot that steers toward light.
 *  - Ciliates fire extrusomes (trichocysts, toxicysts) at prey and attackers.
 */
(function (root) {
  'use strict';
  const Sim = typeof module !== 'undefined' && module.exports ? require('./sim.js') : root.PlanetSim;

  /* What a cell can be built from. cost: evolution points to add one; up: energy a second to keep it; max: how many a cell can hold. */
  const ORGANELLES = [
    {
      id: 'mito',
      name: 'Mitochondria',
      short: 'mito',
      cost: 3,
      up: 0.05,
      max: 3,
      desc: 'Burn food with oxygen for far more energy. Each one: food gives 60% more energy (needs at least 1% oxygen).'
    },
    {
      id: 'chloro',
      name: 'Chloroplasts',
      short: 'chloro',
      cost: 4,
      up: 0.04,
      max: 4,
      desc: 'Make sugar from light. Each one earns energy in bright water but makes the cell a little slower.'
    },
    { id: 'flag', name: 'Flagellum', short: 'flag', cost: 3, up: 0.08, max: 2, desc: 'A long whip that drives the cell along. Faster swimming.' },
    {
      id: 'cilia',
      name: 'Cilia',
      short: 'cilia',
      cost: 3,
      up: 0.06,
      max: 1,
      desc: 'Many short hairs: a little speed, and a current that sweeps in food (food from a wider reach).'
    },
    { id: 'vacuole', name: 'Vacuole', short: 'vac', cost: 2, up: 0.01, max: 2, desc: 'Stores water and food. Holds more energy.' },
    {
      id: 'lyso',
      name: 'Lysosomes',
      short: 'lyso',
      cost: 2,
      up: 0.03,
      max: 1,
      desc: 'Digest what the cell swallows. Lets it engulf smaller cells that have no wall, and heal faster.'
    },
    {
      id: 'golgi',
      name: 'Golgi apparatus',
      short: 'golgi',
      cost: 2,
      up: 0.03,
      max: 1,
      desc: 'Packs enzymes for export: digests dead matter outside the cell and soaks up dissolved food from the water, as fungi do.'
    },
    {
      id: 'centrioles',
      name: 'Centrioles',
      short: 'cent',
      cost: 2,
      up: 0.02,
      max: 1,
      desc: "Organise the cell's scaffolding when it divides. Dividing costs a quarter less; a little tougher."
    },
    {
      id: 'wall',
      name: 'Cell wall (green)',
      short: 'wall',
      cost: 3,
      up: 0.02,
      max: 1,
      needs: c => (c.ecm ? 'a cell has one coat: remove the extracellular matrix first' : ''),
      desc: 'The green coat of plants and fungi: stiff cellulose or chitin. Much tougher, but slower, and it can no longer swallow other cells.'
    },
    {
      id: 'ecm',
      name: 'Extracellular matrix (skin)',
      short: 'ECM',
      cost: 3,
      up: 0.03,
      max: 1,
      needs: c => (c.wall ? 'a cell has one coat: remove the green cell wall first' : ''),
      desc: 'The skin-coloured coat of animals: a flexible web of proteins. More health and some protection, it keeps the cell able to change shape and swallow, and cells in it can hold together.'
    },
    {
      id: 'adhesion',
      name: 'Adhesion molecules',
      short: 'adh',
      cost: 2,
      up: 0.02,
      max: 1,
      needs: c => (c.wall || c.ecm ? '' : 'needs a cell wall or an extracellular matrix to anchor to'),
      desc: 'Proteins on the surface that bind cells to each other. Daughters stay attached: the road to a many-celled body.'
    },
    {
      id: 'eyespot',
      name: 'Light receptors',
      short: 'eye',
      cost: 2,
      up: 0.01,
      max: 1,
      desc: 'An eyespot: pigment that senses where light comes from. Steers toward light, chloroplasts earn more, and a green-walled cell with chloroplasts needs it to become a plant.'
    },
    {
      id: 'toxin',
      name: 'Toxin vesicles',
      short: 'tox',
      cost: 3,
      up: 0.04,
      max: 1,
      desc: 'Fires poison at cells it touches. Hurts rivals and attackers.'
    }
  ];
  const ORG = Object.fromEntries(ORGANELLES.map(o => [o.id, o]));
  const W = 400,
    H = 200,
    SLOTS0 = 5,
    COLONY_GOAL = 10; /* Planetary Life needs 10 cells to leave the cell stage */

  /** Everything a design (organelle counts) does, worked out once. o2 is the oxygen percentage of the planet's air. */
  function traits(c, o2) {
    const n = k => c[k] || 0,
      aerobic = (o2 || 0) >= 1;
    const used = ORGANELLES.reduce((s, o) => s + n(o.id), 0);
    let speed = 14 + 14 * n('flag') + 6 * n('cilia');
    speed *= (n('wall') ? 0.65 : 1) * (1 - 0.07 * n('chloro'));
    return {
      used,
      speed,
      hp: 10 + 4 * n('wall') + 5 * n('ecm'),
      def: 3 * n('wall') + n('ecm') + n('centrioles'),
      store: 20 + 12 * n('vacuole'),
      upkeep: 0.22 + ORGANELLES.reduce((s, o) => s + n(o.id) * o.up, 0),
      food: (aerobic ? 1 + 0.6 * n('mito') : 1) * (1 + 0.15 * n('golgi')),
      reach: 1 + 0.6 * n('cilia'),
      light: 0.42 * n('chloro') * (1 + 0.2 * n('eyespot')),
      engulf: n('lyso') > 0 && !n('wall'),
      absorb: n('golgi') > 0,
      osmo: 0.14 * n('golgi'),
      toxin: 3 * n('toxin'),
      sticky: n('adhesion') > 0,
      divide: n('centrioles') ? 0.375 : 0.5,
      heal: n('lyso') ? 0.6 : 0.2,
      seesLight: n('eyespot') > 0,
      r: 5 + 0.35 * used + 1.2 * n('vacuole')
    };
  }
  /** What a many-celled colony of this design would become, and why. Mirrors how the three kingdoms really began. */
  function kingdomOf(c) {
    /* as in Planetary Life: the coat, chloroplasts and light receptors decide */
    if (c.ecm)
      return {
        k: 'animal',
        why: 'a skin-coloured coat (extracellular matrix) and no wall: the animal road, like the choanoflagellate colonies animals came from'
      };
    if (c.wall && c.chloro && c.eyespot)
      return { k: 'plant', why: 'a green wall, chloroplasts and light receptors: a green colony like Volvox, the start of the plant road' };
    if (c.wall && c.chloro)
      return {
        k: null,
        why: 'a green wall and chloroplasts but no light receptors. Add light receptors to become a plant, or drop the chloroplasts to become a fungus'
      };
    if (c.wall)
      return {
        k: 'fungus',
        why:
          'a green wall and no chloroplasts: it must feed on others, the fungal road' +
          (c.golgi ? ', absorbing food through its Golgi as fungi do' : '')
      };
    return {
      k: null,
      why: 'no coat yet. Evolve the skin-coloured extracellular matrix for the animal road, or the green cell wall for plants and fungi'
    };
  }
  const key = c => ORGANELLES.map(o => c[o.id] || 0).join('');
  const clone = c => Object.assign({}, c);

  class Stage {
    /** A drop of sea at planet cell k. opts.seed for tests. */
    constructor(planet, k, opts = {}) {
      this.P = planet;
      this.k = k;
      this.W = W;
      this.H = H;
      this.t = 0;
      this.opts = opts;
      this.rs = Sim.seedState(opts.seed !== undefined ? opts.seed : planet.rand() * 4294967296);
      const j = (k / planet.W) | 0,
        lat = planet.lat ? planet.lat[j] : 0;
      this.o2 = planet.p.o2 * Math.max(0.003, planet.p.pressure);
      this.sun = Math.max(0.15, Math.cos((lat * Math.PI) / 180)) * Math.min(1.6, (planet.p.solar || 1361) / 1361); /* light reaching this sea */
      this.rich = Math.max(0.25, Math.min(2, 0.5 + (planet.plank ? planet.plank[k] : 0.5) * 2)); /* how much drifting food there is */
      this.T = planet.Ts ? planet.Ts[k] : 15;
      this.rep = Math.max(
        0.2,
        (planet.p.repRate === undefined ? 1 : planet.p.repRate) * (planet.artRep ? planet.artRep[k] : 1)
      ); /* how fast cells divide here */
      this.mut = Math.max(
        0,
        (planet.p.mutRate === undefined ? 1 : planet.p.mutRate) * (planet.artMut ? planet.artMut[k] : 1)
      ); /* how often and how far daughters differ */
      this.food = [];
      this.cells = [];
      this.bits = [];
      this.events = [];
      this.id = 0;
      this.points = 6;
      this.goal = 0;
      this.made = null;
      this.offer = null;
      this.eaten = 0;
      this.divisions = 0;
      for (let i = 0; i < 70 * this.rich; i++) this.addFood();
      // the player's cell: a bare membrane and nucleus
      this.me = this.spawn({}, W / 2, H / 2, true);
      this.me.colony = [{ c: {}, dx: 0, dy: 0 }];
      // wild single cells, a few designs, each a lineage of its own
      const starts = [
        {},
        { flag: 1 },
        { chloro: 1 },
        { cilia: 1, lyso: 1 },
        { mito: 1 },
        { wall: 1, chloro: 1 },
        { flag: 1, lyso: 1, mito: 1 },
        { ecm: 1, flag: 1 },
        { wall: 1, golgi: 1 }
      ];
      for (let i = 0; i < 24; i++) {
        const c = clone(starts[i % starts.length]);
        if (!(this.o2 >= 1)) delete c.mito;
        this.spawn(c, this.rand() * W, this.rand() * H, false);
      }
    }
    rand() {
      return Sim.nextRand(this.rs);
    }
    light(y) {
      return this.sun * Math.exp((-1.6 * y) / H);
    } /* bright near the surface (top), dim below */
    addFood(x, y, dead) {
      this.food.push({
        x: x === undefined ? this.rand() * W : x,
        y: y === undefined ? this.rand() * H : y,
        v: dead ? 4 : 2.5 + this.rand(),
        dead: !!dead
      });
    }
    spawn(c, x, y, mine) {
      const tr = traits(c, this.o2),
        a = {
          id: ++this.id,
          c,
          tr,
          x,
          y,
          vx: 0,
          vy: 0,
          th: this.rand() * 6.283,
          e: tr.store * 0.5,
          hp: tr.hp,
          mine,
          alive: true,
          age: 0,
          tx: x,
          ty: y,
          kids: 0
        };
      this.cells.push(a);
      return a;
    }
    note(text) {
      this.events.unshift({ t: this.t, text });
      if (this.events.length > 8) this.events.pop();
    }

    /* ---- the player's cell ---- */
    get slots() {
      return Math.min(9, SLOTS0 + Math.floor((this.me.colony.length - 1) / 2));
    }
    /** Can organelle id be added (+1) or taken away (-1) now? Returns '' if yes, or the reason. */
    canEdit(id, d) {
      const o = ORG[id],
        c = this.me.colony[0].c,
        n = c[id] || 0;
      if (d < 0)
        return n > 0
          ? id !== 'adhesion' && (id === 'wall' || id === 'ecm') && c.adhesion && !(id === 'wall' ? c.ecm : c.wall)
            ? 'adhesion molecules need it to anchor to'
            : ''
          : 'none to remove';
      if (n >= o.max) return 'no room for more';
      if (traits(c, this.o2).used >= this.slots)
        return `all ${this.slots} places are full` + (this.slots < 9 ? ' (a bigger colony has room for more)' : '');
      if (o.needs && o.needs(c)) return o.needs(c);
      if (this.points < o.cost) return `needs ${o.cost} evolution points (you have ${Math.floor(this.points)})`;
      return '';
    }
    /** Change the player's design: every cell of the colony shares it. Points are spent on adding and half given back on removing. */
    edit(id, d) {
      const why = this.canEdit(id, d);
      if (why) return why;
      const c = this.me.colony[0].c;
      c[id] = (c[id] || 0) + d;
      if (!c[id]) delete c[id];
      this.points += d > 0 ? -ORG[id].cost : ORG[id].cost / 2;
      for (const m of this.me.colony) m.c = c;
      this.retrait();
      this.note(`${d > 0 ? 'Evolved' : 'Lost'} ${ORG[id].name.toLowerCase()}`);
      this.checkGoals();
      return '';
    }
    retrait() {
      const me = this.me,
        t = traits(me.colony[0].c, this.o2),
        n = me.colony.length,
        hp0 = me.tr ? me.tr.hp : 0;
      me.c = me.colony[0].c;
      me.tr = Object.assign({}, t, {
        store: t.store * n,
        hp: t.hp * n,
        upkeep: t.upkeep * n * 0.92,
        speed: (t.speed * (n > 1 ? 0.9 : 1)) / Math.sqrt(Math.max(1, n * 0.5)),
        r: t.r * Math.sqrt(n) * 1.15,
        light: t.light * n,
        osmo: t.osmo * n,
        reach: t.reach * Math.sqrt(n)
      });
      me.hp = Math.min(me.tr.hp, me.hp + Math.max(0, me.tr.hp - hp0));
      me.e = Math.min(me.e, me.tr.store);
    } /* a new cell brings its own health */
    steer(x, y) {
      this.me.tx = x;
      this.me.ty = y;
    }
    /** Energy a cell must hold before it divides: less where life reproduces fast (reproduction rate, growth artifacts). */
    need(tr) {
      const me = this.me,
        colony = me && tr === me.tr && me.colony.length > 1,
        base = colony
          ? Math.min(tr.store, traits(me.colony[0].c, this.o2).store * 2)
          : tr.store; /* a colony grows a cell at a time: it needs about two cells' worth of energy, not the whole colony's */
      return base * Math.max(0.45, Math.min(1, 0.98 / Math.sqrt(this.rep)));
    }
    get ready() {
      return this.me.alive && this.me.e >= this.need(this.me.tr) && !this.made;
    }
    /** Variants of the daughter to choose from: the same cell, and some with one change each, the way a mutation would. */
    /** How many changed daughters a division offers: none at mutation rate 0, five at the usual rate, up to eleven where mutation is boosted. */
    get nVariants() {
      return Math.max(0, Math.min(11, Math.round(5 * this.mut)));
    }
    /** One random change to a design, within the rules; null if it found none. */
    mutate(c0, slots) {
      for (let tries = 0; tries < 40; tries++) {
        const o = ORGANELLES[(this.rand() * ORGANELLES.length) | 0],
          c = clone(c0),
          add = this.rand() < 0.65 || !c[o.id];
        if (add) {
          if ((c[o.id] || 0) >= o.max || traits(c, this.o2).used >= slots || (o.needs && o.needs(c))) continue;
          c[o.id] = (c[o.id] || 0) + 1;
        } else {
          c[o.id]--;
          if (!c[o.id]) delete c[o.id];
          if (c.adhesion && !c.wall && !c.ecm) continue;
        }
        return { c, change: (add ? 'gains ' : 'loses ') + o.name.replace(/ \(.*\)/, '').toLowerCase() };
      }
      return null;
    }
    /** Variants of the daughter to choose from: the same cell, and some changed ones, the way mutation would make them. A higher mutation rate gives more choices, and some with two changes. */
    variants() {
      const base = this.me.colony[0].c,
        out = [{ c: clone(base), change: 'the same as the parent' }],
        seen = new Set([key(base)]),
        n = 1 + this.nVariants;
      for (let tries = 0; out.length < n && tries < 120; tries++) {
        let m = this.mutate(base, this.slots);
        if (!m) continue;
        if (this.rand() < this.mut - 1) {
          const m2 = this.mutate(m.c, this.slots);
          if (m2) m = { c: m2.c, change: m.change + ', ' + m2.change };
        }
        if (seen.has(key(m.c))) continue;
        seen.add(key(m.c));
        out.push(m);
      }
      return out;
    }
    /** Divide: the daughter is variant v (from variants()). With adhesion molecules it stays attached; otherwise the parent swims off and you go on as the daughter. */
    divide(v) {
      const me = this.me;
      if (!this.ready) return 'not ready: fill the energy bar by feeding';
      const c = clone(v.c),
        cost = (this.need(me.tr) * me.tr.divide) / 0.98;
      me.e -= cost;
      this.divisions++;
      if (me.c.adhesion && c.adhesion) {
        const n = me.colony.length,
          a = n * 2.4,
          rr = 7 * Math.sqrt(n);
        me.colony.push({ c, dx: Math.cos(a) * rr, dy: Math.sin(a) * rr });
        for (const m of me.colony) m.c = c;
        this.retrait();
        this.note(
          `A daughter stayed attached: ${me.colony.length} cells` +
            (v.change !== 'the same as the parent' ? ` (it ${v.change}; the colony takes on its make-up)` : '')
        );
      } else {
        const old = this.spawn(clone(me.c), me.x + 8, me.y, false);
        old.e = me.e * 0.5;
        me.colony = [{ c, dx: 0, dy: 0 }];
        this.retrait();
        me.e = me.tr.store * 0.35;
        this.note(
          v.change === 'the same as the parent' ? 'Divided: the parent swims off on its own' : `Divided: you go on as a daughter that ${v.change}`
        );
      }
      this.points += 2;
      this.checkGoals();
      return '';
    }
    checkGoals() {
      const me = this.me;
      if (this.goal === 0 && this.divisions >= 1) this.goal = 1;
      if (this.goal === 1 && me.c.adhesion) this.goal = 2;
      if (this.goal >= 1 && this.goal < 3 && me.colony.length >= COLONY_GOAL) this.goal = 3;
      if (this.goal === 2 && !me.c.adhesion) this.goal = 1;
    }
    get goalText() {
      const me = this.me;
      return [
        'Feed and grow until your cell can divide.',
        'Make daughters stay attached: evolve a coat (green cell wall or skin-coloured matrix), then adhesion molecules.',
        `Build a colony: ${me.colony.length} of ${COLONY_GOAL} cells.`,
        this.made ? `Released onto the planet as ${this.made}.` : 'Your colony is many-celled. Release it onto the planet.'
      ][this.goal];
    }
    /** What the colony would become now. */
    get becomes() {
      return kingdomOf(this.me.colony[0].c);
    }
    /** Found a lineage on the planet from the colony. Returns { ok, text }. */
    release() {
      if (this.goal < 3 || this.made) return { ok: false, text: 'Build a colony of ' + COLONY_GOAL + ' cells first.' };
      const kd = kingdomOf(this.me.colony[0].c);
      if (!kd.k) return { ok: false, text: 'It cannot found a lineage yet: ' + kd.why + '.' };
      return this.found(kd, false);
    }
    /** Found a lineage of a kingdom on the planet near this tile, by the player's colony or (wild) by nature. */
    found(kd, wild) {
      const P = this.P;
      const near = test => {
        let best = -1,
          bd = 1e9;
        const W0 = P.W,
          i0 = this.k % W0,
          j0 = (this.k / W0) | 0;
        for (let k = 0; k < P.N; k++)
          if (test(k)) {
            const di = Math.min(Math.abs((k % W0) - i0), W0 - Math.abs((k % W0) - i0)),
              dj = ((k / W0) | 0) - j0,
              d = di * di + dj * dj;
            if (d < bd) {
              bd = d;
              best = k;
            }
          }
        return best;
      };
      let r = null;
      if (kd.k === 'animal') {
        const k = P.elev[this.k] <= 0 ? this.k : near(q => P.elev[q] <= 0);
        r =
          k >= 0
            ? P.designAnimalAt(
                k,
                0,
                Sim.A0 ? Sim.A0() : { digest: 0, limbs: 0, ends: 0, tail: 0, reach: 0, breath: 0, eyes: 0, skin: 0, size: 0, brain: 0, social: 0 },
                'herb'
              )
            : null;
      } else if (kd.k === 'plant') {
        const L = { roots: 0, stem: 0, branches: 0, leaves: 0, repro: 0 };
        for (const k of [this.k, near(q => P.elev[q] <= 0 && P.elev[q] > -300), near(q => P.elev[q] > 0 && P.elev[q] < 200)]) {
          if (k < 0) continue;
          r = P.designAt(k, 0, L, 'broad');
          if (r && r.ok) break;
        }
      } else {
        const k = near(q => P.elev[q] > 0 && P.plantTot[q] > 0.15);
        r = k >= 0 ? P.designFungusAt(k, 0, { roots: 0, stalk: 0, cap: 0, digest: 0 }, 'rot') : null;
        if (k < 0)
          return {
            ok: false,
            text: 'Fungi here feed on dead plants, and there are no plants on land yet. Grow plants first, or choose another road.'
          };
      }
      if (!r || !r.ok) return { ok: false, text: 'The planet would not take it here' + (r && r.why ? ': ' + r.why : '.') };
      const nm = r.name || (r.sp && r.sp.name) || '',
        what = `${nm ? nm + ', ' : ''}a ${kd.k === 'plant' ? 'green algal colony' : kd.k === 'fungus' ? 'water mould, the first fungus' : 'colonial swimmer, the first animal'}`;
      if (wild) {
        this.wildMade = what;
        P.wildFounded = (P.wildFounded || 0) + 1;
        this.note('Wild cells came together and settled on the planet: ' + what);
        if (P.log_ && r.sp) P.log_(r.sp, 'arose from wild cells that stuck together in the sea');
        return { ok: true, text: `Wild cells of one design stuck together and became ${what}.`, kingdom: kd };
      }
      this.made = what;
      this.note('Released onto the planet: ' + this.made);
      return { ok: true, text: `Your colony is now ${this.made}. ${kd.why[0].toUpperCase() + kd.why.slice(1)}.`, kingdom: kd.k, result: r };
    }

    /** Nature does it too: many-celled life arose on its own at least two dozen times on Earth (Grosberg and Strathmann 2007). A wild design that has
     *  a coat and adhesion molecules, is ready for a kingdom, and has at least three living cells founds that kingdom on the planet, if the planet does
     *  not have it yet. Checked every few seconds; once per kingdom per visit. */
    wildSeed() {
      const P = this.P,
        have = { animal: (P.animals || []).length > 0, plant: (P.species || []).length > 0, fungus: (P.fungi || []).length > 0 },
        n = new Map();
      for (const a of this.cells) {
        if (!a.alive || a.mine || !a.c.adhesion) continue;
        const key = JSON.stringify(
          Object.keys(a.c)
            .sort()
            .map(k => [k, a.c[k]])
        );
        const e = n.get(key) || { c: a.c, count: 0 };
        e.count++;
        n.set(key, e);
      }
      for (const e of n.values()) {
        if (e.count < 3) continue;
        const kd = kingdomOf(e.c);
        if (!kd.k || have[kd.k] || (this.seeded || (this.seeded = {}))[kd.k]) continue;
        this.seeded[kd.k] = true;
        const r = this.found(kd, true);
        if (r.ok) return r;
      }
      return null;
    }
    /* ---- time ---- */
    step(dt) {
      this.t += dt;
      const C = this.cells,
        F = this.food;
      if (Math.floor(this.t / 3) !== Math.floor((this.t - dt) / 3)) this.wildSeed();
      if (F.length < 70 * this.rich && this.rand() < dt * 6 * this.rich) this.addFood(); /* drifting food keeps arriving */
      for (const a of C) {
        if (!a.alive) continue;
        a.age += dt;
        const tr = a.tr;
        // where to go: the player steers; wild cells head for food or light and flee bigger hunters
        let gx = 0,
          gy = 0;
        if (a.mine) {
          gx = a.tx - a.x;
          gy = a.ty - a.y;
          const d = Math.hypot(gx, gy);
          if (d < 3) gx = gy = 0;
        } else {
          let best = null,
            bd = 60;
          for (const f of F) {
            const d = Math.abs(f.x - a.x) + Math.abs(f.y - a.y);
            if (d < bd && (!f.dead || tr.absorb || tr.engulf)) {
              bd = d;
              best = f;
            }
          }
          if (tr.engulf)
            for (const b of C)
              if (b !== a && b.alive && !b.c.wall && b.tr.r < tr.r * 0.8) {
                const d = Math.abs(b.x - a.x) + Math.abs(b.y - a.y);
                if (d < bd) {
                  bd = d;
                  best = b;
                }
              }
          if (best) {
            gx = best.x - a.x;
            gy = best.y - a.y;
          } else {
            gx = Math.cos(a.th);
            gy = Math.sin(a.th);
            if (this.rand() < dt) a.th += (this.rand() - 0.5) * 2;
          }
          if (tr.light > 0) gy -= (tr.seesLight ? 1.2 : 0.4) * Math.hypot(gx, gy || 1); /* up toward the light */
          for (const b of C)
            if (b !== a && b.alive && b.tr.engulf && !a.c.wall && a.tr.r < b.tr.r * 0.8) {
              const dx = a.x - b.x,
                dy = a.y - b.y,
                d = Math.hypot(dx, dy);
              if (d < 40) {
                gx += (dx / d) * 80;
                gy += (dy / d) * 80;
              }
            }
        }
        const gd = Math.hypot(gx, gy),
          thrust = gd > 0 ? 1 : 0;
        if (gd > 0) {
          a.vx += ((gx / gd) * tr.speed - a.vx) * Math.min(1, 3 * dt);
          a.vy += ((gy / gd) * tr.speed - a.vy) * Math.min(1, 3 * dt);
        } else {
          a.vx *= 1 - Math.min(1, 2 * dt);
          a.vy *= 1 - Math.min(1, 2 * dt);
        }
        a.x = Math.max(0, Math.min(W, a.x + a.vx * dt));
        a.y = Math.max(0, Math.min(H, a.y + a.vy * dt));
        // energy in and out
        a.e += (tr.light * this.light(a.y) + tr.osmo * this.rich) * dt;
        /* light for the green, dissolved food soaked up through the skin for absorbers (osmotrophy, as fungi feed) */ a.e -=
          tr.upkeep * (0.7 + 0.5 * thrust) * dt * (this.T < 0 ? 1.3 : 1);
        const reach = tr.r + 3 * tr.reach;
        for (let i = F.length - 1; i >= 0; i--) {
          const f = F[i];
          if (Math.abs(f.x - a.x) > reach || Math.abs(f.y - a.y) > reach) continue;
          if (Math.hypot(f.x - a.x, f.y - a.y) > reach) continue;
          if (f.dead && !tr.absorb && !tr.engulf) continue;
          a.e += f.v * tr.food * (f.dead && tr.absorb ? 1.5 : 1);
          F.splice(i, 1);
          if (a.mine) {
            this.points += 0.5;
            this.eaten++;
          }
        }
        if (!a.mine && a.age > 4 / this.rep && a.e >= this.need(tr)) {
          /* wild cells divide on their own, by the same rates: sooner where reproduction is fast, changed more often where mutation is high */ a.e *= 0.5;
          a.kids++;
          let c = clone(a.c);
          if (this.rand() < 0.2 * this.mut) {
            const m = this.mutate(c, 6);
            if (m) c = m.c;
          }
          if (C.filter(b => b.alive && !b.mine).length < 40) {
            const d = this.spawn(c, a.x + 4, a.y + 4, false);
            d.e = a.e;
          }
        }
        if (a.e > tr.store) a.e = tr.store;
        if (a.hp < tr.hp) a.hp = Math.min(tr.hp, a.hp + tr.heal * dt);
        if (a.e <= 0) this.kill(a, 'starved');
      }
      // contact: swallowing and poison
      for (const a of C) {
        if (!a.alive) continue;
        for (const b of C) {
          if (b === a || !b.alive) continue;
          const dx = b.x - a.x,
            dy = b.y - a.y,
            d = Math.hypot(dx, dy),
            rr = a.tr.r + b.tr.r;
          if (d > rr) continue;
          if (a.tr.toxin && !(a.mine && b.mine)) {
            b.hp -= Math.max(0, a.tr.toxin - b.tr.def) * dt;
            if (b.hp <= 0) {
              this.kill(b, a.mine ? 'poisoned by you' : 'poisoned');
              continue;
            }
          }
          if (a.tr.engulf && !b.c.wall && b.tr.r < a.tr.r * 0.8 && d < a.tr.r) {
            a.e += Math.max(2, b.e) * 0.7 * a.tr.food;
            if (a.mine) {
              this.points += 2;
              this.eaten++;
            }
            this.kill(b, a.mine ? 'swallowed by you' : 'swallowed', true);
            continue;
          }
          if (d > 0.01) {
            const push = (rr - d) * 0.5,
              ux = dx / d,
              uy = dy / d;
            a.x -= ux * push * 0.5;
            a.y -= uy * push * 0.5;
            b.x += ux * push * 0.5;
            b.y += uy * push * 0.5;
          }
        }
      }
      for (let i = C.length - 1; i >= 0; i--) if (!C[i].alive && !C[i].mine) C.splice(i, 1);
      if (!this.me.alive) this.respawn();
      if (C.filter(b => b.alive && !b.mine).length < 8) this.spawn({}, this.rand() * W, H - 10, false); /* more cells drift in */
    }
    kill(a, why, eaten) {
      a.alive = false;
      if (!eaten)
        for (let i = 0; i < 2 + a.tr.used; i++)
          this.addFood(
            a.x + (this.rand() - 0.5) * 10,
            a.y + (this.rand() - 0.5) * 10,
            true
          ); /* a dead cell leaves matter that absorbers can feed on */
      if (a.mine) {
        this.deaths = (this.deaths || 0) + 1;
        this.note(`Your ${a.colony.length > 1 ? 'colony' : 'cell'} was ${why}`);
      }
    }
    /** The player's line goes on: a sister cell of the same make-up takes over, a little poorer. */
    respawn() {
      const me = this.me,
        col = me.colony;
      const n = this.spawn(clone(col[0].c), this.rand() * W, this.rand() * H * 0.6, true);
      n.colony = col.length > 1 ? col.slice(0, Math.max(1, col.length - 1)) : col;
      this.cells.splice(this.cells.indexOf(me), 1);
      this.me = n;
      this.retrait();
      n.e = n.tr.store * 0.5;
      n.hp = n.tr.hp;
      this.points = Math.max(0, this.points - 2);
      this.checkGoals();
      this.note('A sister cell carries your line on' + (n.colony.length > 1 ? ` (${n.colony.length} cells held together)` : ''));
    }
    /** A summary for cards and tests. */
    describe() {
      const me = this.me,
        t = me.tr;
      return {
        cells: me.colony.length,
        design: clone(me.colony[0].c),
        energy: me.e / t.store,
        hp: me.hp / t.hp,
        speed: t.speed,
        def: t.def,
        food: t.food,
        light: t.light * this.light(me.y),
        upkeep: t.upkeep,
        points: this.points,
        slots: this.slots,
        rep: this.rep,
        mut: this.mut,
        choices: this.nVariants,
        needToDivide: this.need(t) / t.store,
        used: traits(me.colony[0].c, this.o2).used,
        goal: this.goal,
        goalText: this.goalText,
        becomes: this.becomes,
        ready: this.ready,
        wild: this.cells.filter(b => b.alive && !b.mine).length,
        kinds: new Set(this.cells.filter(b => !b.mine).map(b => key(b.c))).size,
        eaten: this.eaten,
        deaths: this.deaths || 0,
        events: this.events.slice(0, 5)
      };
    }
  }

  const api = { Stage, ORGANELLES, ORG, traits, kingdomOf, COLONY_GOAL };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Cells = api;
})(typeof window !== 'undefined' ? window : globalThis);
