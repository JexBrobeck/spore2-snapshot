/* Spore 2 — close-up: one tile of the planet with individual animals in it.
 * Engine-agnostic, no DOM. Each animal senses, thinks with its own neural network, acts, eats, breeds and dies,
 * and keeps a history of its life. Brains that breed pull their lineage's brain toward themselves.
 */
(function (root) {
  'use strict';
  const Sim = typeof module !== 'undefined' && module.exports ? require('./sim.js') : root.PlanetSim;
  const Cult = typeof module !== 'undefined' && module.exports ? require('./culture.js') : root.Culture;
  const Lang = typeof module !== 'undefined' && module.exports ? require('./language.js') : root.Language;
  /* the ideas each line is built from, so it can be said in the speaker's own language; and the one idea that stands for each skill */
  const Mem = () =>
    typeof module !== 'undefined' && module.exports ? require('./memory.js') : root.Memory; /* memories, fear, desires (memory.js) */
  const speechOf = () =>
    typeof module !== 'undefined' && module.exports
      ? require('./speech.js')
      : root.Speech; /* looked up when first needed: speech.js loads after this file */
  const WAYS = ['east', 'south-east', 'south', 'south-west', 'west', 'north-west', 'north', 'north-east'];
  const GLOSS = {
    forage: [
      ['where', 'you', 'find', 'many', 'food'],
      ['dig', 'where', 'ground', 'wet']
    ],
    wary: [
      ['how', 'you', 'always', 'run'],
      ['watch', 'grass', 'not', 'ground']
    ],
    hunt: [
      ['how', 'you', 'catch'],
      ['come', 'from', 'two', 'side']
    ],
    nurture: [
      ['you', 'young', 'good', 'how'],
      ['feed', 'young', 'first', 'then', 'you']
    ],
    insight: [
      ['what', 'you', 'see'],
      ['i', 'see', 'that']
    ],
    stranger: [
      ['how', 'you', 'people', 'do', 'that'],
      ['we', 'know', 'that']
    ]
  };
  const KEY = {
    tools: 'stone',
    shelter: 'home',
    fire: 'fire',
    cooking: 'eat',
    spear: 'catch',
    clothing: 'skin',
    language: 'word',
    pottery: 'clay',
    farming: 'seed',
    herding: 'young',
    wheel: 'round',
    writing: 'word',
    metal: 'stone',
    philosophy: 'why',
    science: 'know',
    industry: 'fire',
    clean: 'sun',
    vents: 'water',
    seafarm: 'grass',
    reef: 'stone',
    currents: 'water',
    teeth: 'hard',
    ventpower: 'water'
  };
  /* What animals can work out for themselves and pass on. Tricks help the one who knows them at once; an insight is a glimpse of the
     next skill its kind could learn, and counts for nothing until enough of them share it. */
  const TRICKS = {
    forage: {
      name: 'better foraging',
      who: sp => sp.diet !== 'carn',
      found: 'found a quicker way to get at food',
      ask: 'Where do you find so much?',
      tell: 'Dig where the ground is wet.'
    },
    wary: {
      name: 'watchfulness',
      who: sp => sp.diet !== 'carn',
      found: 'learned where the hunters lie in wait',
      ask: 'How do you always get away?',
      tell: 'Watch the tall grass, not the open.'
    },
    hunt: {
      name: 'hunting craft',
      who: sp => sp.diet !== 'herb',
      found: 'worked out how to cut prey off',
      ask: 'How did you catch it?',
      tell: 'Come at it from two sides.'
    },
    nurture: {
      name: 'care of young',
      who: () => true,
      found: 'found a way to keep its young fed',
      ask: 'Your young are strong. How?',
      tell: 'Feed them first, then yourself.'
    }
  };
  const capFirst = t => t[0].toUpperCase() + t.slice(1);
  const { NI, NH, NO, NW } = Sim.BRAIN;
  const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
  const gauss = P => (P.rand() + P.rand() + P.rand() + P.rand() - 2) * 0.87;
  const _h = new Float64Array(NH);
  /* build 108 (audit AUD-008, Experiment A): a treatment hook for matched trials. It sees an animal's action after its own
     brain has run and may overwrite it. It must not draw a random number or touch the senses: the brain still runs, and the
     three treatments (intact, frozen, clamped) differ only in the action taken, so the comparison is not confounded by the
     patch's stream. The game never sets it; only a test harness does. */
  let TREAT = null;
  const setTreatment = fn => { TREAT = typeof fn === 'function' ? fn : null; };
  /** Run a brain: weights w, senses inp -> [turn -1..1, thrust 0..1]. */
  function think(w, inp, out, nh) {
    if (!(nh > 0)) nh = NH;
    for (let h = nh; h < NH; h++) _h[h] = 0;
    for (let h = 0; h < nh; h++) {
      let s = w[NI * NH + h];
      for (let i = 0; i < NI; i++) s += w[h * NI + i] * inp[i];
      _h[h] = Math.tanh(s);
    }
    const o0 = NI * NH + NH;
    let a = w[NW - 2],
      b = w[NW - 1];
    for (let h = 0; h < NH; h++) {
      a += w[o0 + h] * _h[h];
      b += w[o0 + NH + h] * _h[h];
    }
    out[0] = Math.tanh(a);
    out[1] = 1 / (1 + Math.exp(-b));
    return _h;
  }

  /** The senses a brain has, in plain words, grouped. */
  const senseList = m => {
    const out = ['food, danger and kin nearby', 'its own hunger'];
    if (m[10]) out.push('calls from its kin');
    if (m[8]) out.push('where food was a moment ago');
    if (m[12]) out.push('where good ground lies');
    return out;
  };
  /* a kind that keeps fire, carries weapons and has shelter to run to is much harder to catch */
  const cultDef = sp => {
    const k = sp.skills || {};
    return 1 + (k.fire ? 0.6 * k.fire.q : 0) + (k.spear ? 0.6 * k.spear.q : 0) + (k.shelter ? 0.3 * k.shelter.q : 0);
  };
  const FB_DRIFT = (typeof globalThis !== 'undefined' && globalThis.__FB_DRIFT) || { omni: 0.78, carn: 1.0, herb: 0.96 }; // see feedBack
  const NEXTSK = new WeakMap();
  const AUTONOMOUS_PATCHES = new WeakSet();
  const PENDING_NEWS = new WeakMap();
  const PENDING_PREDATION = new WeakMap();
  const PREDATION_MEMORY_WEIGHT = 0.3;
  const MAX_PENDING_PREDATION = 128;
  const canSharePredationMemory = (P, sp) => sp.skills?.language && P.settlements?.some(town => town.sp === sp.id);
  const PENDING_IDEAS = new WeakMap();
  const TILEMEM = new WeakMap(); /* build 104: what a tile's animals went through, kept beside the planet for the next visit (never saved, never read by the world) */
  class Patch {
    /** planet: a Planet. k: the cell to look at. opts.brain(sp): override the starting brain (used by tests). */
    constructor(planet, k, opts) {
      this.rs = Sim.seedState(((planet.p.seed | 0) * 73856093) ^ (k * 19349663) ^ ((planet.step_ | 0) * 83492791) ^ ((planet.year | 0) * 2654435761)); /* its own stream, derived from the seed, the tile and the date without drawing from the planet's, so looking at a tile cannot change the planet's future (build 52); the same tile at the same moment replays the same */
      const P = (this.P = planet);
      this.k = k;
      this.W = 600;
      this.H = 300;
      this.opts = opts || {};
      this.land = P.elev[k] > 0;
      this.t = 0;
      this.calls = [];
      this.alarms = 0;
      this.agents = [];
      this.food = [];
      this.events = [];
      this.births = 0;
      this.deaths = 0;
      this.kills = 0;
      this.meals = 0;
      this._id = 0;
      this.selected = null;
      this.ideas = 0;
      this.shared = 0;
      this.took = 0;
      this.links = [];
      this.bubbles = [];
      this.crossed = 0;
      this._took = new Map();
      this._wave = 0;
      this.talk = !(opts && opts.noTalk);
      this.rich = this.land ? clamp(P.npp[k] / 0.5, 0, 1) : P.plank[k];
      this.foodMax = Math.round(6 + 44 * this.rich);
      // food is not spread evenly: it grows in a few groves (blooms at sea) that slowly wander and now and then die back and spring up elsewhere.
      // An animal that only stumbles about finds little; one that searches, and stays where the food is, eats well.
      this.groves = [];
      for (let i = 0, n = 2 + Math.round(2 * this.rich); i < n; i++)
        this.groves.push({ x: this.rand() * this.W, y: this.rand() * this.H, vx: 0, vy: 0 });
      // what the food looks like: the plants actually growing on this tile
      /* a few fungi stand about as decoration, where fungi grow here (placed by a hash, so they use none of the patch's random numbers) */
      this.fungi = [];
      if (this.land) for (const fg of P.fungi || []) if (fg.cover && fg.cover[k] > 0.02) for (let i = 0, n = 2 + Math.round(5 * Math.min(1, fg.cover[k] * 3)); i < n; i++) { const h1 = Math.sin((fg.id * 12.9898 + i * 78.233) * 43758.5453) % 1, h2 = Math.sin((fg.id * 39.346 + i * 11.135) * 24634.6345) % 1; this.fungi.push({ x: Math.abs(h1) * this.W, y: Math.abs(h2) * this.H, fg, seed: fg.id * 10 + i, age: 0.4 + 0.6 * Math.abs(Math.sin(i * 3.1 + fg.id)) }); }
      this.flora = this.land ? P.species.filter(s => s.cover[k] > 0.02).map(s => ({ w: s.cover[k], color: s.color, h: s.g.h, name: s.name, L: s.L, type: s.leafType })) : [];
      for (let i = 0; i < this.foodMax; i++) this.addFood();
      this.lineages = P.animals.filter(a => a.land === this.land && a.cover[k] > 0.01);
      const home = (P.settlements || []).find(st => st.k === k); /* a settlement's makers are here in numbers */
      for (const sp of this.lineages) {
        const n = Math.max(home && home.sp === sp.id ? 10 + 2 * home.tier : 0, clamp(Math.round(sp.cover[k] * [18, 10, 6][sp.L.size]), 2, 22));
        for (let i = 0; i < n; i++) this.spawn(sp, null);
      }
      /* the persons of a settlement walk among its animals, carrying their own brains, fears and names (persons.js) */
      const Pz = typeof globalThis.Persons !== 'undefined' ? globalThis.Persons : typeof require !== 'undefined' ? require('./persons.js') : null;
      if (Pz && home)
        for (const p of Pz.forPatch(P, k)) {
          const a = this.agents.find(x => x.alive && x.sp.id === home.sp && !x.person);
          if (!a || !p.brain || p.brain.length !== a.brain.length) continue;
          a.brain = Float32Array.from(p.brain);
          a.person = p.id;
          a.pname = `${p.nm} of the house of ${p.house || 'the people'}, ${(Pz.ROLES[p.role] || {}).title || p.role}`;
          a.fear = Math.max(a.fear || 0, p.fear || 0);
          a.log.push({ t: this.t, text: `This is ${a.pname}` });
        }
      /* build 74: everyone else of the town is one of its folk, drawn from its households (folk.js): a name, a line, an age, a trade, a life */
      const Fk = typeof globalThis.Folk !== 'undefined' ? globalThis.Folk : typeof require !== 'undefined' ? require('./folk.js') : null;
      if (Fk && home) { let n = 0; for (const a of this.agents) if (a.alive && a.sp.id === home.sp && !a.person && !a.folk && a.sp.skills && a.sp.skills.language) { a.folk = Fk.person(P, home, n++); a.pname = Fk.title(a.folk); } }
      /* build 84: a life you follow lives here: they are among the crowd again, with their own brain */
      const Lv = typeof globalThis.Lives !== 'undefined' ? globalThis.Lives : typeof require !== 'undefined' ? require('./lives.js') : null;
      if (Fk && Lv && home) for (const L of Lv.at(P, home.id)) { const a = this.agents.find(x => x.alive && x.folk && !x.life); if (!a) break; a.folk = Lv.asFolk(P, L); a.life = L.id; a.pname = Fk.title(a.folk); if (L.brain && L.brain.length === a.brain.length) a.brain = Float32Array.from(L.brain); a.log.push({ t: this.t, text: `This is ${a.folk.nm}, whose life you follow` }); }
      /* a sickness raging in the settlement: some of its people are sick, and some of the beasts it came from (disease.js) */
      const Dz = typeof globalThis.Disease !== 'undefined' ? globalThis.Disease : typeof require !== 'undefined' ? require('./disease.js') : null;
      if (Dz && home && Dz.load(home) > 0.02) {
        const share = clamp(Dz.load(home) * 0.8, 0.08, 0.5),
          hosts = new Set();
        for (const id in home.dz || {}) {
          const d = (P.diseases || []).find(q => q.id === +id);
          if (d && d.host && home.dz[id].I > 0.002) hosts.add(d.host);
        }
        for (const a of this.agents) {
          if (!a.alive) continue;
          const mine = a.sp.id === home.sp;
          if ((mine && this.rand() < share) || (hosts.has(a.sp.id) && this.rand() < 0.15)) {
            a.sick = this.rand() < 0.3 ? 2 : 1; /* 2: too sick to move */
            a.log.push({ t: this.t, text: mine ? 'Sick with what is going through the town' : 'Sick: its kind carries the germ the town caught' });
          }
        }
        this.sickness = { share, name: (home.dzLast && home.dzLast.name) || '' };
      }
    }
    addFood() {
      let color = [70, 170, 120],
        size = 3,
        name = 'plankton',
        pl = null;
      if (this.land) {
        if (!this.flora.length) return;
        let r = this.rand() * this.flora.reduce((a, f) => a + f.w, 0),
          f = this.flora[0];
        for (const q of this.flora) {
          r -= q.w;
          if (r <= 0) {
            f = q;
            break;
          }
        }
        pl = f;
        color = f.color;
        size = 3 + 6 * f.h;
        name = f.name;
      }
      const gv = this.groves[(this.rand() * this.groves.length) | 0],
        sc = this.rand() < 0.12 ? 400 : 34; // a few strays grow anywhere
      this.food.push({
        x: (((gv.x + gauss(this) * sc) % this.W) + this.W) % this.W,
        y: (((gv.y + gauss(this) * sc) % this.H) + this.H) % this.H,
        color,
        size,
        name,
        pl /* the plant lineage this is, so the view can draw its parts (art.js) */
      });
    }
    spawn(sp, parent) {
      const max = 60 * (1 + sp.L.size),
        src = Sim.widenBrain(parent ? parent.brain : this.opts.brain ? this.opts.brain(sp) : sp.brain),
        brain = new Float32Array(NW);
      // a child is its parent with a few connections changed; most stay as they were, or good brains would dissolve faster than selection can keep them
      for (let i = 0; i < NW; i++) brain[i] = src[i] + (parent ? (this.rand() < 0.1 ? gauss(this) * 0.2 : 0) : gauss(this) * 0.05);
      const a = {
        id: ++this._id,
        sp,
        x: parent ? parent.x + gauss(this) * 8 : this.rand() * this.W,
        y: parent ? parent.y + gauss(this) * 8 : this.rand() * this.H,
        th: this.rand() * 6.283,
        e: max * (parent ? 0.4 : 0.5),
        max,
        age: 0,
        gen: parent ? parent.gen + 1 : 0,
        brain,
        meals: 0,
        kills: 0,
        kids: 0,
        escapes: 0,
        cool: 0,
        alive: true,
        tag: parent ? parent.tag : 0,
        nh: parent ? parent.nh : sp.nh,
        r: 5 + 3 * sp.L.size,
        born: this.t,
        log: [],
        thrust: 0,
        chased: 0,
        tricks: { forage: 0, wary: 0, hunt: 0, nurture: 0 },
        insight: null,
        talkCool: 1 + this.rand() * 2,
        spark: 0,
        taught: 0,
        learned: 0
      };
      if (parent && this.talk && sp.social >= 0.35) {
        /* the young of animals that live together pick up what a parent knows */ for (const k in parent.tricks)
          if (parent.tricks[k] && this.rand() < 0.7) a.tricks[k] = parent.tricks[k];
        if (parent.insight && sp.skills.language && this.rand() < 0.8) a.insight = parent.insight;
      }
      a.log.push({
        t: this.t,
        text: parent
          ? `Born to ${sp.name} #${parent.id}, generation ${a.gen}`
          : this.t > 0
            ? 'Wandered in from a neighbouring tile'
            : 'Already living here when you arrived'
      });
      {
        const M = Mem(),
          tf = parent ? 0 : this.tileFear(sp.id),
          pf = parent ? parent.fear || 0 : Math.max(M ? 0.3 * Math.tanh(M.mood(this.P, sp).fear) : 0, tf);
        a.fear = 0.3 * pf;
        if (tf > 0.1) a.tileStory = true;
        a.marks = [];
        if (a.fear > 0.05)
          a.marks.push({
            t: this.t,
            kind: 'told',
            text: parent
              ? `Grew up beside a frightened parent, #${parent.id}`
              : a.tileStory
                ? 'Grew up where its kind had been hunted'
                : `Grew up on its people's stories of hard times`
          });
      } /* fear is passed to the young: a frightened mother raises warier young (in rats, Meaney 2001; in snowshoe hares under predators, Sheriff et al. 2009), and a people's stories carry what it suffered */
      a.mask = Sim.senseMask(a.nh, sp.social);
      a.mem = { ft: -1e9, gt: -1e9, ht: -1e9, gn: 0 };
      a.calls = 0;
      a.heard = 0;
      a.callCool = this.rand() * 2; /* what its brain can take in, and what it holds in mind */
      this.agents.push(a);
      return a;
    }
    /** The next skill this lineage could learn, if any: what an insight would be a glimpse of. */
    nextSkill(sp) {
      const c = NEXTSK.get(sp); if (c && c.t === this.t0) return c.id; /* build 104: the cache lives beside the lineage, not on it (a field on it was saved, so watching changed the save) */
      const known = new Set(Object.keys(sp.skills)),
        sk = Cult.SKILLS.find(s => !sp.skills[s.id] && Cult.check(sp, s.id, known).ok && (s.id !== 'metal' || this.P.hasOre(sp)));
      NEXTSK.set(sp, { t: this.t0, id: sk ? sk.id : null });
      return sk ? sk.id : null;
    }
    /** An animal works something out for itself. Needs at least ganglia for a trick and a small brain for an insight; hunger sharpens it. */
    innovate(a) {
      const sp = a.sp,
        ns = sp.wits >= 0.6 ? this.nextSkill(sp) : null;
      if (ns && !a.insight && this.rand() < 0.35) {
        a.insight = ns;
        const sk = Cult.SKILLS.find(s => s.id === ns);
        a.log.push({ t: this.t, text: `Had an idea of its own: ${sk.idea}` });
        this.note(`${sp.name} #${a.id} had an idea: ${sk.idea}`);
      } else {
        const opts = Object.keys(TRICKS).filter(k => TRICKS[k].who(sp) && a.tricks[k] < 3);
        if (!opts.length) return;
        const k = opts[(this.rand() * opts.length) | 0];
        a.tricks[k]++;
        a.log.push({ t: this.t, text: `Worked something out: ${TRICKS[k].found}` });
        if (a === this.selected || this.rand() < 0.3) this.note(`${sp.name} #${a.id} ${TRICKS[k].found}`);
      }
      a.spark = 1.2;
      this.ideas++;
    }
    /** Two of a kind close together: one may pass on something the other lacks. Without Language only tricks spread, by watching;
     *  with Language insights spread too, and everything spreads faster. */
    share(a, b) {
      const sp = a.sp,
        speak = !!(sp.skills.language && b.sp.skills.language),
        stranger = b.sp !== sp,
        Sp = speechOf();
      /* between two peoples, what is said is only as clear as their understanding of each other's language: the rest can be lost or taken wrongly */
      const u = stranger && Sp ? Sp.understanding(a, b) : 1,
        garbled = speak && stranger && this.rand() > 0.15 + 0.85 * u;
      let what = null,
        words = null;
      for (const k in a.tricks)
        if (a.tricks[k] > b.tricks[k] && TRICKS[k].who(b.sp)) {
          what = k;
          break;
        }
      if (what) {
        if (speak && Sp) words = Sp.teach(b, a, this.describe(a), what, TRICKS[what], null);
        if (!garbled) {
          b.tricks[what] = a.tricks[what];
          b.log.push({
            t: this.t,
            text:
              speak && words
                ? `Asked ${sp.name} #${a.id}: "${words.q.text}" and was told: "${words.a.text}"`
                : `Learned ${TRICKS[what].name} from ${sp.name} #${a.id} by watching`
          });
        }
      } else if (speak && !b.insight) {
        /* a glimpse of a skill: its own kind's next one, or, between peoples, a skill one has and the other could learn */
        let id = !stranger ? a.insight : null;
        if (stranger) {
          const known = new Set(Object.keys(b.sp.skills)),
            sk = Cult.SKILLS.find(
              s => sp.skills[s.id] && !b.sp.skills[s.id] && Cult.check(b.sp, s.id, known).ok && (s.id !== 'metal' || this.P.hasOre(b.sp))
            );
          id = sk ? sk.id : null;
        }
        if (id) {
          what = 'insight';
          const sk = Cult.SKILLS.find(s => s.id === id);
          if (Sp) words = Sp.teach(b, a, null, stranger ? 'stranger' : 'insight', null, sk);
          if (!garbled) {
            b.insight = id;
            b.log.push({
              t: this.t,
              text: `Asked ${sp.name} #${a.id}: "${words ? words.q.text : ''}" and was told: "${words ? words.a.text : sk.idea}"`
            });
          }
        }
      }
      let news = null;
      if (speak && Sp && Sp.feedback && ((b.report && b.report.by === a.id) || (a.report && a.report.by === b.id))) {
        /* the second turn: one who was told where to eat meets its teller again and says how it went */
        const rp = b.report && b.report.by === a.id ? b : a,
          tl = rp === b ? a : b,
          r = rp.report;
        rp.report = null;
        const fb = Sp.feedback(rp, tl, r, this.rand());
        if (!fb.garbled) {
          if (r.paid) {
            this.thanks = (this.thanks || 0) + 1;
            tl.log.push({ t: this.t, text: `${rp.sp.name} #${rp.id} came back to say its tip was good` });
          } else {
            this.complaints = (this.complaints || 0) + 1;
            tl.mem.gn = Math.floor((tl.mem.gn || 0) / 2);
            if (tl.mem.gn < 2) tl.mem.gt = -1e9;
            tl.log.push({ t: this.t, text: `${rp.sp.name} #${rp.id} said the ground it told of was empty; it doubts that place now` });
          }
        }
        rp.log.push({
          t: this.t,
          text: r.paid
            ? `Went back to tell ${tl.sp.name} #${tl.id} its tip was good`
            : `Told ${tl.sp.name} #${tl.id} that the place it named was empty`
        });
        this.speakPair(rp, tl, fb, fb.garbled);
        this.note(`${rp.sp.name} #${rp.id} to ${tl.sp.name} #${tl.id}: "${fb.q.text}" "${fb.a.text}"` + (fb.garbled ? ' (taken wrongly)' : ''));
        if (fb.garbled) this.misheard = (this.misheard || 0) + 1;
        if (tl.sp !== rp.sp) this.crossed++;
        a.talkCool = b.talkCool = 1.5;
        this.links.push({ a: tl, b: rp, ttl: 0.9 });
        return true;
      }
      if (!what && speak && Sp) {
        /* nothing to teach: they may still have news for each other, from what each really has in mind */
        news = Sp.exchange(b, a, this.describe(b), this.describe(a), this.rand(), !!(b.trust && b.trust[a.id] <= -1));
        if (!news) return false;
        if (news.effect.type === 'doubt') {
          this.doubted = (this.doubted || 0) + 1;
          b.log.push({ t: this.t, text: `Would not ask ${sp.name} #${a.id} where to eat: its word led to nothing before` });
        }
        words = news;
        const e = news.effect,
          M = b.mem;
        if (e.type === 'ground' && b.mask[12]) {
          const src = a.mem,
            ang =
              WAYS.indexOf(e.way) *
              0.7854; /* the asker now holds that place in mind and will head for it when food is thin: right, or wrong if it took the words wrongly */
          if (news.garbled) {
            M.gx = (((b.x + Math.cos(ang) * e.dist) % this.W) + this.W) % this.W;
            M.gy = (((b.y + Math.sin(ang) * e.dist) % this.H) + this.H) % this.H;
          } else {
            M.gx = src.gx;
            M.gy = src.gy;
          }
          M.gt = this.t;
          M.gn = Math.max(M.gn || 0, 1);
          M.told = { x: M.gx, y: M.gy, by: a.id, kind: sp.name, t: this.t };
          b.told = (b.told || 0) + 1;
          b.log.push({
            t: this.t,
            text:
              `Asked ${sp.name} #${a.id} where to eat and was told: ${e.dist} paces ${e.trueWay}` + (news.garbled ? `, but took it as ${e.way}` : '')
          });
        } else if (e.type === 'warning') {
          M.ht = this.t;
          M.hwhat = e.what;
          M.hby = a.id;
          M.hdanger = true;
          b.log.push({ t: this.t, text: `Was told by ${sp.name} #${a.id} that a ${e.what} is about` });
        } else if (e.type === 'greeting') b.log.push({ t: this.t, text: `Met one of the ${sp.name} and asked who they were` });
        this.news = (this.news || 0) + 1;
      }
      if (!what && !news) return false;
      const lostIt = news ? news.garbled : garbled;
      if (lostIt) {
        this.misheard = (this.misheard || 0) + 1;
        if (!news) b.log.push({ t: this.t, text: `Asked ${sp.name} #${a.id} something but could not follow the answer` });
      }
      if (stranger) this.crossed++;
      if (speak && words) {
        this._pair = (this._pair || 0) + 1; /* each speaks its own people's language; the meaning is shown beneath */
        this.bubbles.push(
          { who: b, text: words.q.own || words.q.text, gloss: words.q.own ? words.q.text : '', ttl: 3.6, t0: 0, pair: this._pair },
          {
            who: a,
            text: words.a.own || words.a.text,
            gloss: words.a.own ? words.a.text : '',
            ttl: 5,
            t0: 1.3,
            gold: what === 'insight' && !garbled,
            pair: this._pair
          }
        );
        if (lostIt && !news && Sp) {
          const l = Sp.lost(b);
          this.bubbles.push({ who: b, text: l.own || l.text, gloss: l.own ? l.text : '', ttl: 4, t0: 3.2, pair: this._pair, lost: true });
        }
        if (this.bubbles.length > 7) this.bubbles.splice(0, this.bubbles.length - 7);
        if (a === this.selected || b === this.selected || stranger || what === 'insight' || this.rand() < 0.25)
          this.note(
            `${b.sp.name} #${b.id} asked ${sp.name} #${a.id}: "${words.q.text}" "${words.a.text}"` +
              (lostIt ? (news ? ' (taken wrongly)' : ' (not understood)') : '')
          );
      }
      a.talkCool = b.talkCool = 1.5;
      this.links.push({ a, b, ttl: 0.9, insight: what === 'insight' && !garbled });
      if (news || garbled) return true;
      a.taught++;
      b.learned++;
      this.shared++;
      if (a.taught === 1 || a.taught % 5 === 0)
        a.log.push({
          t: this.t,
          text:
            what === 'insight'
              ? `Told ${sp.name} #${b.id} its idea`
              : `Showed ${sp.name} #${b.id} ${TRICKS[what].name}` + (a.taught > 1 ? ` (has now taught ${a.taught} times)` : '')
        });
      return true;
    }
    /** The player does to one animal what can happen to it anyway: it has an idea, or works out a trick. Returns what happened, in words. */
    gift(a, kind) {
      if (!a || !a.alive) return 'It is gone.';
      const sp = a.sp;
      if (this.t - (a.gifted || -99) < 8) return 'Give it a moment to take in the last one.';
      if (kind === 'idea') {
        if (sp.wits < 0.6) return `A ${sp.name} needs at least a small brain to hold an idea toward a skill.`;
        const ns = this.nextSkill(sp);
        if (!ns) return `Nothing more is within the ${sp.name}'s reach until its body or brain changes.`;
        if (a.insight) return 'It is already carrying an idea. Watch it tell the others.';
        a.insight = ns;
        a.spark = 1.2;
        a.gifted = this.t;
        this.ideas++;
        const sk = Cult.SKILLS.find(s => s.id === ns);
        a.log.push({ t: this.t, text: `Had an idea (you put it there): ${sk.idea}` });
        this.note(`${sp.name} #${a.id} had an idea: ${sk.idea}`);
        return `It now carries an idea toward ${sk.name}: ${sk.idea}. If most of its kind here come to share it, it takes hold.`;
      }
      if (sp.wits < 0.3) return `A ${sp.name} needs at least ganglia to learn a trick.`;
      const opts = Object.keys(TRICKS).filter(k => TRICKS[k].who(sp) && a.tricks[k] < 3);
      if (!opts.length) return 'It knows every trick its kind can use.';
      const k = opts[(this.rand() * opts.length) | 0];
      a.tricks[k]++;
      a.spark = 1.2;
      a.gifted = this.t;
      this.ideas++;
      a.log.push({ t: this.t, text: `Worked something out (you showed it): ${TRICKS[k].found}` });
      return `It ${TRICKS[k].found}. Others of its kind can pick this up from it.`;
    }
    note(text) {
      this.events.unshift({ t: this.t, text });
      if (this.events.length > 8) this.events.pop();
    }
    /** Where an animal eats, it remembers: its memory of good ground drifts toward the places it has eaten. */
    ate(a) {
      const M = a.mem;
      if (M.told && Math.hypot(this.dx(a, M.told), this.dy(a, M.told)) < 30) {
        /* the place it was told of had food: the telling paid off */ this.newsPaid = (this.newsPaid || 0) + 1;
        this.recordNews(a.sp, 'newsOK');
        a.log.push({
          t: this.t,
          text: `Found food where ${M.told.kind} #${M.told.by} said it would be`
        });
        this.judge(a, M.told, true);
        M.told = null;
      }
      if (M.gt < -1e8) {
        M.gx = a.x;
        M.gy = a.y;
      } else {
        M.gx = (M.gx + 0.3 * this.dx({ x: M.gx, y: M.gy }, a) + this.W) % this.W;
        M.gy = (M.gy + 0.3 * this.dy({ x: M.gx, y: M.gy }, a) + this.H) % this.H;
      }
      M.gt = this.t;
      M.gn++;
    }
    /** What came of a tip: trust in the teller goes up or down, and the animal means to tell the teller next time they meet. */
    /** Two speech bubbles: the first speaker, then the answer, each in its own people's language with the meaning beneath. */
    speakPair(first, second, w, lostIt) {
      this._pair = (this._pair || 0) + 1;
      this.bubbles.push(
        { who: first, text: w.q.own || w.q.text, gloss: w.q.own ? w.q.text : '', ttl: 3.6, t0: 0, pair: this._pair },
        { who: second, text: w.a.own || w.a.text, gloss: w.a.own ? w.a.text : '', ttl: 5, t0: 1.3, pair: this._pair, lost: !!lostIt }
      );
      if (this.bubbles.length > 7) this.bubbles.splice(0, this.bubbles.length - 7);
    }
    judge(a, told, paid) {
      const T = a.trust || (a.trust = {});
      T[told.by] = Math.max(-3, Math.min(3, (T[told.by] || 0) + (paid ? 1 : -1.5)));
      if (paid) a.trusts = told.by;
      a.report = { by: told.by, kind: told.kind, paid, t: this.t };
    }
    die(a, why) {
      if (!a.alive) return;
      a.alive = false;
      a.cause = why;
      a.log.push({ t: this.t, text: 'Died: ' + why });
      this.deaths++;
      if (/^caught/.test(why) && Mem())
        for (const b of this.agents)
          if (b.alive && b.sp === a.sp && Math.hypot(this.dx(a, b), this.dy(a, b)) < 70) {
            Mem().mark(b, this.t, 'loss', `Saw #${a.id} of its kind ${why}`, 0.3);
            b.log.push({ t: this.t, text: `Saw #${a.id} ${why}` });
            this.traumas = (this.traumas || 0) + 1;
            if (canSharePredationMemory(this.P, b.sp)) this.recordPredation(b.sp, `the tale of #${a.id}, ${why}`);
          }
    } /* watching one's own kind taken leaves a lasting fear */
    /** Offset from a to b on the wrapped patch. */
    dx(a, b) {
      let d = b.x - a.x;
      if (d > this.W / 2) d -= this.W;
      else if (d < -this.W / 2) d += this.W;
      return d;
    }
    dy(a, b) {
      let d = b.y - a.y;
      if (d > this.H / 2) d -= this.H;
      else if (d < -this.H / 2) d += this.H;
      return d;
    }

    /** A random number from this tile's own stream. */
    rand() {
      return Sim.nextRand(this.rs);
    }
    /** What you watched happen here changes the planet. The close-up starts each tile below its own limit, so raw numbers rise anyway (by about
     *  half in two minutes on four test worlds); what carries real news is how each lineage did against the others here: who gained ground and who
     *  lost it. Each lineage's share now, against its share when last counted, nudges its numbers on this tile of the planet (fourth root, at most
     *  15% either way). Returns what changed. */
    // ordinary drift of each diet's share over two minutes of close-up, measured on 177 lineage-tiles of four saved worlds (geometric mean of the share ratio)
    lineageCounts() {
      const c = {};
      for (const a of this.agents) if (a.alive) c[a.sp.id] = (c[a.sp.id] || 0) + 1;
      return c;
    }
    /** Keep what the animals of this tile went through, for the next visit and for their people's stories (memory.js). */
    keepMemory() {
      /* build 104: watching changes nothing on the planet. What persons went through here reaches them only if you intervene (intervene() below);
         the tile's own memory of fear is kept beside the planet, for the next visit, never in it */
      if (false) { /* (persons' memories of a visit: see intervene) */ }
      const P = this.P,
        M = TILEMEM.get(P) || (TILEMEM.set(P, {}), TILEMEM.get(P)),
        by = {};
      for (const a of this.agents)
        if (a.alive) {
          const o = by[a.sp.id] || (by[a.sp.id] = { f: 0, n: 0 });
          o.f += a.fear || 0;
          o.n++;
        }
      const sp = {};
      for (const id in by) sp[id] = by[id].f / by[id].n;
      M[this.k] = { t: (P.clock || 0) + P.year, sp };
      const keys = Object.keys(M);
      if (keys.length > 24) {
        keys.sort((x, y) => M[x].t - M[y].t);
        delete M[keys[0]];
      }
    }
    /** The fear an animal born here inherits from what this tile's animals went through on earlier visits, fading over about ten years. */
    tileFear(id) {
      const TM = TILEMEM.get(this.P) || this.P.tileMem /* an old save's memories still count */, m = TM && TM[this.k];
      if (!m || !m.sp[id]) return 0;
      return m.sp[id] * Math.exp(-Math.max(0, (this.P.clock || 0) + this.P.year - m.t) / 10);
    }
    feedBack() {
      this.keepMemory();
      if (!this.fbC0) {
        this.fbC0 = this.lineageCounts();
        this.fbT0 = this.t;
        return [];
      }
      if (this.t - this.fbT0 < 20) return [];
      const c1 = this.lineageCounts(),
        c0 = this.fbC0,
        ids = new Set([...Object.keys(c0), ...Object.keys(c1)]),
        L = ids.size;
      if (L < 2) {
        this.fbC0 = c1;
        this.fbT0 = this.t;
        return [];
      }
      let N0 = 0,
        N1 = 0;
      for (const id of ids) {
        N0 += c0[id] || 0;
        N1 += c1[id] || 0;
      }
      const out = [];
      for (const id of ids) {
        const sp = this.P.animals.find(a => String(a.id) === String(id));
        if (!sp || !sp.cover) continue;
        const r =
          ((c1[id] || 0) + 0.5) /
          (N1 + 0.5 * L) /
          (((c0[id] || 0) + 0.5) / (N0 + 0.5 * L)) /
          (FB_DRIFT[sp.diet] || 1); /* how it did, against how its kind ordinarily does in two minutes here */
        if (Math.abs(Math.log(r)) < Math.log(1.5)) continue;
        const f = Math.max(0.85, Math.min(1.15, Math.pow(r, 0.25)));
        /* only what is out of the ordinary: a lineage wiped out here, or one that took over */ out.push({ name: sp.name, sp, f });
      }
      {
        let before = 0,
          after = 0;
        for (const o of out) {
          before += o.sp.cover[this.k];
          after += o.sp.cover[this.k] * o.f;
        }
        const norm = after > 0 ? before / after : 1;
        for (const o of out) o.f *= norm;
      } /* zero-sum on the tile: it would move ground between lineages, never add or remove animals */
      /* build 104: only proposed. The planet changes when you choose to intervene, and the ledger says so */
      const pend = this.pending || (this.pending = {});
      for (const o of out) { const p = pend[o.sp.id] || (pend[o.sp.id] = { name: o.name, f: 1 }); p.f = Math.max(0.7, Math.min(1.3, p.f * o.f)); }
      this.fbC0 = c1;
      this.fbT0 = this.t;
      return out.map(o => ({ name: o.name, f: o.f }));
    }
    /** Build 104: carry what happened here to the planet, by the player's choice: each lineage's ground on this tile moves by what you saw (zero-sum,
     *  at most 30% either way), what this tile's persons went through becomes theirs, and the chosen animal's brain (if any) becomes its lineage's.
     *  Recorded in the ledger as your act. Returns a line saying what changed. */
    get pendingIdeas() {
      if (!PENDING_IDEAS.has(this)) PENDING_IDEAS.set(this, new Map());
      return PENDING_IDEAS.get(this);
    }
    get pendingNewsCount() {
      return PENDING_NEWS.get(this)?.size || 0;
    }
    recordNews(sp, field) {
      if (AUTONOMOUS_PATCHES.has(this)) {
        sp[field] = Math.min(500, (sp[field] || 0) + 1);
        return;
      }
      let pending = PENDING_NEWS.get(this);
      if (!pending) PENDING_NEWS.set(this, pending = new Map());
      let counts = pending.get(sp);
      if (!counts) pending.set(sp, counts = { newsOK: 0, newsBad: 0 });
      counts[field] = Math.min(500, counts[field] + 1);
    }
    get hasPendingPredationMemory() {
      return Boolean(PENDING_PREDATION.get(this)?.stories.length);
    }
    get droppedPredationMemoryCount() {
      return PENDING_PREDATION.get(this)?.dropped || 0;
    }
    recordPredation(sp, text) {
      if (AUTONOMOUS_PATCHES.has(this)) {
        Mem().remember(this.P, sp, 'story', text, PREDATION_MEMORY_WEIGHT);
        return;
      }
      let pending = PENDING_PREDATION.get(this);
      if (!pending) PENDING_PREDATION.set(this, pending = { stories: [], dropped: 0 });
      // Keep the first 128 witness reports in order. Count later reports without storing their contents.
      if (pending.stories.length === MAX_PENDING_PREDATION) pending.dropped++;
      else pending.stories.push({ sp, text });
    }
    intervene(chosen) {
      const P = this.P, pend = this.pending || {}, parts = [];
      let before = 0, after = 0; const ids = Object.keys(pend).filter(id => P.animals.some(a => String(a.id) === id));
      for (const id of ids) { const sp = P.animals.find(a => String(a.id) === id); before += sp.cover[this.k]; after += sp.cover[this.k] * pend[id].f; }
      const norm = after > 0 ? before / after : 1;
      for (const id of ids) { const sp = P.animals.find(a => String(a.id) === id), f = pend[id].f * norm; sp.cover[this.k] = Math.min(1, sp.cover[this.k] * f); parts.push(`the ${sp.name} ${f > 1 ? 'gained' : 'lost'} ground here`); }
      const Pz = typeof globalThis.Persons !== 'undefined' ? globalThis.Persons : typeof require !== 'undefined' ? require('./persons.js') : null;
      if (Pz) for (const a of this.agents) if (a.person) Pz.fromPatch(P, a.person, a.alive ? a.fear || 0 : 1, a.alive ? '' : 'a hunt in the wild that nearly killed them');
      let brain = '';
      if (chosen && chosen.alive && chosen.brain && chosen.sp && chosen.sp.brain && chosen.brain.length === chosen.sp.brain.length && !chosen.folk && !chosen.person) {
        chosen.sp.brain = Float32Array.from(chosen.brain); chosen.sp._b777 = null; brain = `a ${chosen.sp.name}'s brain, ${chosen.kills || 0} catches and ${chosen.escapes || 0} escapes, now its whole lineage's`; parts.push(brain);
      }
      for (const id in this.cands || {}) { const c = this.cands[id]; if (!P.animals.includes(c.sp) || (brain && chosen && chosen.sp === c.sp)) continue; c.sp.brain = c.brain; c.sp._b777 = null; c.sp.mind = Sim.brainMind(c.brain, c.sp.nh || 3, c.sp.diet === 'carn', c.sp.social); c.sp.fromTile = (c.sp.fromTile || 0) + 1; P.tileBrains = (P.tileBrains || 0) + 1; parts.push(`a better-living ${c.sp.name} brain bred here, now its lineage's`); }
      this.cands = {};
      this.pending = {};
      for (const { sp, skill } of this.pendingIdeas.values()) {
        if (!P.animals.includes(sp) || sp.skills[skill.id] ||
          !Cult.check(sp, skill.id, new Set(Object.keys(sp.skills))).ok || !P.canWork(sp, skill.id)) continue;
        const result = P.teach(sp.id, skill.id, 'tell', 'idea');
        if (result.ok) parts.push(`an idea took hold toward ${skill.name}`);
      }
      this.pendingIdeas.clear();
      for (const [sp, counts] of PENDING_NEWS.get(this) || []) {
        if (!P.animals.includes(sp)) continue;
        let changed = false;
        for (const field of ['newsOK', 'newsBad']) {
          const before = sp[field] || 0;
          if (counts[field] && before < 500) {
            sp[field] = Math.min(500, before + counts[field]);
            changed = true;
          }
        }
        if (changed) parts.push(`shared the results of food reports with the ${sp.name}`);
      }
      PENDING_NEWS.delete(this);
      const memory = Mem();
      const sharedPredation = new Set();
      for (const { sp, text } of PENDING_PREDATION.get(this)?.stories || []) {
        if (P.animals.includes(sp) && canSharePredationMemory(P, sp) &&
            memory?.remember(P, sp, 'story', text, PREDATION_MEMORY_WEIGHT)) sharedPredation.add(sp);
      }
      for (const sp of sharedPredation) parts.push(`shared a story of a hunt with the ${sp.name}`);
      PENDING_PREDATION.delete(this);
      if (ids.length || brain) P.watchedChanges = (P.watchedChanges || 0) + ids.length + (brain ? 1 : 0);
      if (!parts.length) return '';
      const Lg = typeof globalThis.Ledger !== 'undefined' ? globalThis.Ledger : typeof require !== 'undefined' ? require('./ledger.js') : null;
      if (Lg) Lg.add(P, 'intervene', { text: `You stepped in on the ground you watched: ${parts.join('; ')}`, c: [Lg.W('the player chose to intervene, after watching this tile')], d: { k: this.k } });
      return parts.join('; ');
    }
    step(dt) {
      const persistPatch = __persist.probeNow();
      this.t += dt;
      this.t0 = Math.floor(this.t);
      const A = this.agents,
        F = this.food,
        inp = this._inp || (this._inp = new Float64Array(NI)),
        out = this._out || (this._out = new Float64Array(NO));
      if (F.length < this.foodMax && this.rand() < (0.6 + 6 * this.rich) * dt) this.addFood();
      for (const gv of this.groves) {
        gv.vx += gauss(this) * 2 * dt;
        gv.vy += gauss(this) * 2 * dt;
        gv.vx *= 1 - 0.3 * dt;
        gv.vy *= 1 - 0.3 * dt;
        gv.x = (gv.x + gv.vx * dt + this.W) % this.W;
        gv.y = (gv.y + gv.vy * dt + this.H) % this.H;
        if (this.rand() < dt / 70) {
          gv.x = this.rand() * this.W;
          gv.y = this.rand() * this.H;
        }
      }
      // this tile is one piece of a bigger world: where a lineage has run low here, others wander in from next door
      for (const sp of this.lineages) {
        if (this.rand() > 0.25 * dt) continue;
        let n = 0;
        for (const b of A) if (b.alive && b.sp === sp) n++;
        if (n < 3) {
          const a = this.spawn(sp, null);
          if (this.rand() < 0.5) a.x = 0;
          else a.y = 0;
        }
      }
      for (const a of A) {
        if (!a.alive) continue;
        const sp = a.sp,
          range = sp.sight > 0 ? 30 + 90 * sp.sight : 25,
          carn = sp.diet === 'carn',
          c = Math.cos(a.th),
          s = Math.sin(a.th);
        __persist.probeEligible();
        const persistSense = __persist.probeNow();
        // --- sense: nearest food, nearest threat, nearest kin
        let fd = range,
          fdx = 0,
          fdy = 0,
          fi = -1,
          prey = null,
          td = range,
          tdx = 0,
          tdy = 0,
          thr = null,
          md = range,
          mdx = 0,
          mdy = 0,
          kin = null,
          other = null,
          od = 30;
        if (!carn)
          for (let i = 0; i < F.length; i++) {
            const x = this.dx(a, F[i]),
              y = this.dy(a, F[i]),
              d = Math.hypot(x, y);
            if (d < fd) {
              fd = d;
              fdx = x;
              fdy = y;
              fi = i;
            }
          }
        const persistNeighbours = __persist.probeNow();
        for (const b of A) {
          if (b === a || !b.alive) continue;
          const x = this.dx(a, b),
            y = this.dy(a, b),
            d = Math.hypot(x, y);
          if (b.sp === sp) {
            if (d < md) {
              md = d;
              mdx = x;
              mdy = y;
              kin = b;
            }
            continue;
          }
          if (d < od && sp.skills.language && b.sp.skills.language) {
            od = d;
            other = b;
          }
          if (b.sp.diet === 'carn' && !carn && d < td) {
            td = d;
            tdx = x;
            tdy = y;
            thr = b;
          }
          if (
            (carn || sp.diet === 'omni') &&
            b.sp.diet !== 'carn' &&
            !(b.sp.skills && b.sp.skills.fire) &&
            b.sp.L.size <= sp.L.size + (carn ? 1 : -1) &&
            d < fd
          ) {
            /* hunters leave fire-keepers alone */ fd = d;
            fdx = x;
            fdy = y;
            fi = -1;
            prey = b;
          }
        }
        const persistAfterNeighbours = __persist.probeNow();
        if (fi >= 0) prey = null;
        const fw = fd < range ? 1 - fd / range : 0,
          tw = td < range ? 1 - td / range : 0,
          mw = md < range ? 1 - md / range : 0,
          nf = fd || 1,
          nt = td || 1,
          nm = md || 1;
        inp[0] = (fw * (fdx * c + fdy * s)) / nf;
        inp[1] = (fw * (-fdx * s + fdy * c)) / nf;
        inp[2] = (tw * (tdx * c + tdy * s)) / nt;
        inp[3] = (tw * (-tdx * s + tdy * c)) / nt;
        inp[4] = a.e / a.max;
        inp[5] = (mw * (mdx * c + mdy * s)) / nm;
        inp[6] = (mw * (-mdx * s + mdy * c)) / nm;
        inp[7] = 1;
        for (let i = 8; i < NI; i++) inp[i] = 0;
        const m = a.mask,
          M = a.mem,
          span = Sim.traceSpan(a.nh),
          bear = (px, py, st, i) => {
            const q = { x: px, y: py },
              ux = this.dx(a, q),
              uy = this.dy(a, q),
              ud = Math.hypot(ux, uy) || 1;
            inp[i] = (st * (ux * c + uy * s)) / ud;
            inp[i + 1] = (st * (-ux * s + uy * c)) / ud;
            return ud;
          };
        if (fw > 0) {
          M.fx = (a.x + fdx + this.W) % this.W;
          M.fy = (a.y + fdy + this.H) % this.H;
          M.ft = this.t;
          M.what = prey ? prey.sp.name : 'food';
        } else if (m[8] && this.t - M.ft < 4 * span && Math.hypot(this.dx(a, { x: M.fx, y: M.fy }), this.dy(a, { x: M.fx, y: M.fy })) > 3)
          bear(M.fx, M.fy, Math.exp(-(this.t - M.ft) / span), 8); /* food it saw a moment ago, kept in mind once out of sight */
        if (M.told) {
          const td0 = Math.hypot(
            this.dx(a, M.told),
            this.dy(a, M.told)
          ); /* it went where it was told: if nothing is there it notices, gives the place up, and remembers who sent it */
          if (td0 < 9 && fw === 0) {
            this.newsEmpty = (this.newsEmpty || 0) + 1;
            this.recordNews(a.sp, 'newsBad');
            a.log.push({ t: this.t, text: `Went where ${M.told.kind} #${M.told.by} said to eat and found nothing` });
            a.letdown = { by: M.told.by, kind: M.told.kind, t: this.t };
            this.judge(a, M.told, false);
            M.gt = -1e9;
            M.gn = 0;
            M.told = null;
          } else if (this.t - M.told.t > 90) M.told = null;
        }
        if (m[12] && fw === 0 && M.gt > -1e8 && Math.hypot(this.dx(a, { x: M.gx, y: M.gy }), this.dy(a, { x: M.gx, y: M.gy })) > 8)
          bear(M.gx, M.gy, Math.exp(-(this.t - M.gt) / 40), 12); /* where it has eaten well before */
        if (m[10]) {
          let best = null;
          for (const cl of this.calls)
            if (cl.sp === sp && cl.by !== a && this.t - cl.t < 1.5 && Math.hypot(this.dx(a, cl), this.dy(a, cl)) < 140 && (!best || cl.t > best.t))
              best = cl;
          if (best) {
            bear(best.tx, best.ty, 1 - (this.t - best.t) / 1.5, 10);
            if (M.hc !== best) {
              M.hc = best;
              M.ht = this.t;
              M.hwhat = best.what;
              M.hby = best.by.id;
              M.hdanger = best.danger;
              a.heard++;
              if (a.heard === 1 || a.heard % 10 === 0)
                a.log.push({
                  t: this.t,
                  text:
                    `Heard #${best.by.id} call out: ${best.danger ? 'a ' + best.what + ' coming' : best.what + ' to catch'}` +
                    (a.heard > 1 ? ` (call number ${a.heard})` : '')
                });
            }
          }
          a.callCool -= dt;
          const seenFoe = !carn && thr && td < range ? thr : null,
            seenPrey = carn && prey && fd < range ? prey : null;
          if (a.callCool <= 0 && (seenFoe || seenPrey)) {
            const tg = seenFoe || seenPrey;
            a.callCool = 3;
            a.calls++;
            this.alarms++;
            this.calls.push({ x: a.x, y: a.y, tx: tg.x, ty: tg.y, t: this.t, sp, by: a, what: tg.sp.name, danger: !!seenFoe });
            if (a.calls === 1)
              a.log.push({ t: this.t, text: seenFoe ? `Called a warning to its kin: a ${tg.sp.name}` : `Called its pack to a ${tg.sp.name}` });
          }
        } /* animals of a kind that live together call when they see danger (or, hunters, prey), and the others hear it: alarm calls are known in fish, birds and mammals */
        // --- what it feels changes what it notices: fear turns up danger and the pull of its own kind, and turns down the pull of food
        {
          const f = a.fear || 0;
          if (f > 0.01) {
            const tg = 1 + 1.5 * f,
              kg = 1 + f * (sp.social || 0),
              fg = 1 - 0.3 * f;
            inp[2] *= tg;
            inp[3] *= tg;
            inp[5] *= kg;
            inp[6] *= kg;
            inp[0] *= fg;
            inp[1] *= fg;
            if (m[8]) {
              inp[8] *= fg;
              inp[9] *= fg;
            }
          }
          a.fear = f * Math.exp(-dt / 240);
        } /* frightened animals feed less and keep closer to their kind ('the landscape of fear': Zanette et al. 2011); fear fades slowly */
        a.near = { threat: !!thr && td < range, kin: !!kin && md < range };
        // --- what it wants decides what it attends to: its strongest desire turns up the senses that serve it (attention follows motivation)
        if (Mem()) {
          if (!(a.goalT > this.t - 0.5)) {
            a.goalT = this.t;
            a.goal = Mem().drives(a, a.near).goal;
          }
          const g = a.goal,
            up = 1.25;
          if (g === 'food') {
            inp[0] *= up;
            inp[1] *= up;
            if (m[8]) {
              inp[8] *= up;
              inp[9] *= up;
            }
          } else if (g === 'company' || g === 'young') {
            inp[5] *= up;
            inp[6] *= up;
          } else if (g === 'safety') {
            inp[2] *= up;
            inp[3] *= up;
          } else if (g === 'explore') {
            inp[0] *= 0.9;
            inp[1] *= 0.9;
            inp[5] *= 0.9;
            inp[6] *= 0.9;
          }
        }
        if (a.e < 0.15 * a.max && !(a.hungerMark > this.t - 60) && Mem()) {
          a.hungerMark = this.t;
          Mem().mark(a, this.t, 'hunger', 'Went hungry, close to starving', 0.05);
        }
        // --- think and act
        const persistBrain = __persist.probeNow();
        const hid = think(a.brain, inp, out, a.nh);
        __persist.probeAgent(persistNeighbours - persistSense + persistBrain - persistAfterNeighbours,
          persistAfterNeighbours - persistNeighbours, __persist.probeNow() - persistBrain, a.nh);
        if (TREAT) TREAT(a, out, this);
        if ((a.fear || 0) > 0.05 && !(a.near && a.near.threat)) {
          if (a.scan > 0) {
            a.scan -= dt;
            out[1] *= 0.15;
          } else if (this.rand() < a.fear * 0.6 * dt) a.scan = 0.6;
        } /* a frightened animal keeps stopping to look about (vigilance), time it does not spend feeding */
        if (a.sick) out[1] *= a.sick === 2 ? 0 : 0.35; /* the sick barely move, and the worst not at all */
        a.thrust = out[1];
        if (a === this.selected) a.act = { inp: Array.from(inp), hid: Array.from(hid), out: Array.from(out) };
        const sv = this.land ? Math.max(sp.speed.land, sp.speed.air * 1.3) : sp.speed.water,
          v = 14 + 34 * sv;
        a.th += (out[0] * 3 + gauss(this) * 0.4) * dt;
        a.x = (a.x + Math.cos(a.th) * v * out[1] * dt + this.W) % this.W;
        a.y = (a.y + Math.sin(a.th) * v * out[1] * dt + this.H) % this.H;
        // --- eat
        a.cool -= dt;
        if (fi >= 0 && fd < a.r + 2 && !(a.scan > 0)) {
          F.splice(fi, 1);
          a.e = Math.min(a.max, a.e + (sp.diet === 'herb' ? 18 : 11) * (1 + 0.12 * a.tricks.forage) * Math.min(2, sp.cFood || 1));
          /* what its kind has learned (tools, cooking, farming) feeds each of them better */ a.meals++;
          this.meals++;
          this.ate(a);
        } else if (prey && prey.alive && fd < a.r + prey.r && a.cool <= 0) {
          a.cool = 1;
          if (
            this.rand() <
            (sp.attack * (1 + 0.15 * a.tricks.hunt)) /
              (sp.attack * (1 + 0.15 * a.tricks.hunt) + (prey.sp.defence + 0.05) * (1 + 0.25 * prey.tricks.wary) * cultDef(prey.sp))
          ) {
            this.die(prey, `caught by ${sp.name} #${a.id}`);
            a.e = Math.min(a.max, a.e + (carn ? 45 : 22) * (1 + prey.sp.L.size));
            a.kills++;
            this.kills++;
            this.ate(a);
            a.log.push({ t: this.t, text: `Caught ${prey.sp.name} #${prey.id}` });
            this.note(`${sp.name} #${a.id} caught ${prey.sp.name} #${prey.id}`);
          } else {
            prey.escapes++;
            if (Mem()) Mem().mark(prey, this.t, 'chased', `Escaped ${sp.name} #${a.id}`, 0.15);
            if (prey.escapes === 1 || prey.escapes % 5 === 0)
              prey.log.push({ t: this.t, text: `Escaped ${sp.name} #${a.id}` + (prey.escapes > 1 ? ` (escape number ${prey.escapes})` : '') });
          }
        }
        // --- think for itself, and talk
        a.talkCool -= dt;
        if (a.spark > 0) a.spark -= dt;
        if (this.talk && sp.wits >= 0.3 && this.rand() < dt * 0.004 * (0.15 + sp.wits) * (a.e < 0.4 * a.max ? 1.6 : 1)) this.innovate(a);
        if (this.talk && a.trust && sp.skills.language && a.talkCool <= 0 && a.e < 0.55 * a.max && this.rand() < dt * 0.6) {
          /* hungry: go to one whose word paid off before, if it is near enough to reach */
          let best = null,
            bd = 60;
          for (const b of A)
            if (b.alive && b !== a && a.trust[b.id] > 0 && b.talkCool <= 0 && b.sp.skills.language) {
              const d = Math.hypot(this.dx(a, b), this.dy(a, b));
              if (d < bd) {
                bd = d;
                best = b;
              }
            }
          if (best && this.share(best, a)) {
            this.sought = (this.sought || 0) + 1;
            if (a.sought === undefined) a.log.push({ t: this.t, text: `Went to ${best.sp.name} #${best.id} to ask, since its word was good before` });
            a.sought = (a.sought || 0) + 1;
          }
        }
        if (
          this.talk &&
          kin &&
          kin.alive &&
          md < 30 &&
          sp.social > 0 &&
          a.talkCool <= 0 &&
          kin.talkCool <= 0 &&
          this.rand() < dt * 0.5 * sp.social * (sp.skills.language ? 2.5 : 1)
        )
          this.share(a, kin);
        if (
          this.talk &&
          other &&
          other.alive &&
          a.talkCool <= 0 &&
          other.talkCool <= 0 &&
          this.rand() <
            dt * 0.3 * (0.4 + 0.6 * ((sp.under && sp.under[other.sp.id]) || (sp.lang && other.sp.lang ? Lang.similarity(sp.lang, other.sp.lang) : 0)))
        )
          this.share(a, other); /* two peoples who can both speak learn from each other when they meet */
        // --- live, breed, die
        a.age += dt;
        a.e -= 1.2 * (1 + 0.6 * sp.L.size) * (0.4 + 0.6 * out[1] * out[1]) * (0.6 + sp.cost / 60) * dt;
        if (a.e <= 0) {
          this.die(a, 'starved');
          if (a === this.selected || this.rand() < 0.2) this.note(`${sp.name} #${a.id} starved`);
          continue;
        }
        if (a.age > sp.life * 3) {
          this.die(a, 'old age');
          continue;
        }
        if (a.e > 0.8 * a.max && a.age > 6 && A.length < 110) {
          let same = 0;
          for (const b of A) if (b.alive && b.sp === sp) same++;
          if (same < [34, 20, 12][sp.L.size] * (sp.diet === 'carn' ? 0.4 : 1)) {
            a.e -= (0.4 - 0.04 * a.tricks.nurture) * a.max;
            const kid = this.spawn(sp, a);
            a.kids++;
            this.births++;
            a.log.push({ t: this.t, text: `Had offspring #${kid.id}` });
            // a brain that breeds pulls its lineage's brain toward itself: this is how what works here is remembered
            /* but only if it really lives better: a parent's brain is put through the same trials as every other variant, and the lineage takes it up only if it does better than what the lineage has */
            if (Sim.brainTrial && this.rand() < 0.15) {
              const carn = sp.diet === 'carn',
                nh = sp.nh || 3;
              if (
                Sim.brainTrial(a.brain, nh, carn, undefined, sp.social, this.P.homeEnv ? this.P.homeEnv(sp) : null) + Sim.brainTrial(a.brain, nh, carn, 777, sp.social, this.P.homeEnv ? this.P.homeEnv(sp) : null) >
                Sim.brainTrial(sp.brain, nh, carn, undefined, sp.social, this.P.homeEnv ? this.P.homeEnv(sp) : null) + Sim.brainTrial(sp.brain, nh, carn, 777, sp.social, this.P.homeEnv ? this.P.homeEnv(sp) : null) + 0.3 /* build 105: in its own home's days */
              ) {
                /* build 104: kept as a candidate; it becomes the lineage's only if you intervene */
                (this.cands || (this.cands = {}))[sp.id] = { brain: Float32Array.from(a.brain), sp, from: a.id };
              }
            }
            if (kid.gen > (this.genSeen || 0)) this.genSeen = kid.gen; /* build 104: generations seen here are the close-up's own */
          }
        }
      }
      for (let i = this.links.length - 1; i >= 0; i--) if ((this.links[i].ttl -= dt) <= 0) this.links.splice(i, 1);
      if (this.calls.length) this.calls = this.calls.filter(cl => this.t - cl.t < 1.5);
      for (let i = this.bubbles.length - 1; i >= 0; i--) {
        const B = this.bubbles[i];
        B.t0 -= dt;
        if ((B.ttl -= dt) <= 0 || !B.who.alive) this.bubbles.splice(i, 1);
      }
      // An insight can take hold locally. Watching offers it for Intervene; the autonomous roamer still advances the world.
      if (this.talk && this.t - this._wave > 1) {
        this._wave = this.t;
        for (const sp of this.lineages) {
          let n = 0;
          const tally = {};
          for (const b of A)
            if (b.alive && b.sp === sp) {
              n++;
              if (b.insight) tally[b.insight] = (tally[b.insight] || 0) + 1;
            }
          let ns = null,
            h = 0;
          for (const id in tally)
            if (tally[id] > h) {
              h = tally[id];
              ns = id;
            }
          if (!ns || sp.skills[ns] || this.t - (this._took.get(sp.id + ns) || -1e9) < 90)
            continue; /* the same skill can be pushed on again, but a new idea needs time to grow */
          if (n >= 4 && h / n >= 0.6) {
            this._took.set(sp.id + ns, this.t);
            const sk = Cult.SKILLS.find(s => s.id === ns);
            if (!sk) continue;
            const autonomous = AUTONOMOUS_PATCHES.has(this);
            const r = autonomous ? this.P.teach(sp.id, ns, 'tell', 'idea') : null;
            if (!autonomous) this.pendingIdeas.set(sp.id + ':' + ns, { sp, skill: sk });
            this.took++;
            for (const b of A)
              if (b.sp === sp && b.insight === ns) {
                b.insight = null;
                if (b.alive) b.log.push({ t: this.t, text: `The idea took hold among its kind: ${sk.idea}` });
              }
            this.note(
              `An idea took hold among the ${sp.name}: ${sk.idea}.` +
                (r && r.ok ? ` They are ${r.prog < 0.1 ? (r.prog * 100).toFixed(1) : Math.round(r.prog * 100)}% of the way to ${sk.name}.` :
                  !autonomous ? ' You can carry it to the wider lineage with Intervene.' : '')
            );
          }
        }
      }
      if (this.deaths && this.t - (this._swept || 0) > 2) {
        this._swept = this.t;
        this.agents = A.filter(a => a.alive || a === this.selected);
      }
      __persist.probePatch(persistPatch);
    }
    counts() {
      const m = new Map();
      for (const a of this.agents) if (a.alive) m.set(a.sp, (m.get(a.sp) || 0) + 1);
      return [...m.entries()].map(([sp, n]) => ({ sp, n })).sort((x, y) => y.n - x.n);
    }
    /** Everything known about one animal, for a card now and for the dialogue AI later. */
    describe(a) {
      return {
        name: `${a.sp.name} #${a.id}`,
        lineage: a.sp.name,
        kind: a.sp.kind,
        alive: a.alive,
        cause: a.cause || '',
        age: a.age,
        lifespan: a.sp.life * 3,
        energy: a.e / a.max,
        generation: a.gen,
        tricks: Object.keys(a.tricks)
          .filter(k => a.tricks[k])
          .map(k => ({ id: k, name: TRICKS[k].name, level: a.tricks[k] })),
        insight: a.insight ? Cult.SKILLS.find(s => s.id === a.insight) : null,
        taught: a.taught,
        learned: a.learned,
        grasp: a.sp.grasp,
        wits: a.sp.wits,
        brainCells: a.sp.nh,
        meals: a.meals,
        kills: a.kills,
        offspring: a.kids,
        escapes: a.escapes,
        drive: a.e < 0.35 * a.max ? 'hungry' : a.e > 0.8 * a.max ? 'ready to breed' : 'content',
        brainDrift: Math.sqrt(a.brain.reduce((q, v, i) => q + (v - a.sp.brain[i]) * (v - a.sp.brain[i]), 0) / NW),
        log: a.log.slice(-8),
        senses: senseList(a.mask),
        memory: this.memory(a),
        fear: a.fear || 0,
        marks: (a.marks || []).slice(-6),
        wants: Mem() && a.alive ? Mem().drives(a, a.near || {}) : null
      };
    }
    /** What one animal holds in mind right now: the facts its brain is using, and the dialogue AI will speak from. Ages in seconds of tile time. */
    memory(a) {
      const M = a.mem,
        t = this.t,
        span = Sim.traceSpan(a.nh),
        dir = (px, py) => {
          const q = { x: px, y: py },
            ux = this.dx(a, q),
            uy = this.dy(a, q);
          return {
            dist: Math.round(Math.hypot(ux, uy)),
            way: ['east', 'south-east', 'south', 'south-west', 'west', 'north-west', 'north', 'north-east'][
              ((Math.round(Math.atan2(uy, ux) / 0.7854) % 8) + 8) % 8
            ]
          };
        };
      const ld = a.letdown && t - a.letdown.t < 120 ? { by: a.letdown.by, kind: a.letdown.kind, ago: t - a.letdown.t } : null;
      const tr = a.trust ? Object.keys(a.trust).map(id => ({ id: +id, v: a.trust[id] })) : [];
      return {
        letdown: ld,
        trusts: a.trusts || null,
        trust: tr
          .filter(x => x.v > 0)
          .sort((x, y) => y.v - x.v)
          .map(x => x.id)
          .slice(0, 3),
        doubts: tr
          .filter(x => x.v < 0)
          .sort((x, y) => x.v - y.v)
          .map(x => x.id)
          .slice(0, 3),
        food: a.mask[8] && t - M.ft < 4 * span && t - M.ft > 0.2 ? Object.assign({ ago: t - M.ft, what: M.what }, dir(M.fx, M.fy)) : null,
        ground: a.mask[12] && M.gt > -1e8 ? Object.assign({ ago: t - M.gt, meals: M.gn }, dir(M.gx, M.gy)) : null,
        call: M.ht > -1e8 ? { ago: t - M.ht, what: M.hwhat, by: M.hby, danger: M.hdanger } : null,
        callsGiven: a.calls,
        callsHeard: a.heard,
        canCall: !!a.mask[10],
        keepsSight: !!a.mask[8],
        knowsGround: !!a.mask[12]
      };
    }
  }
  /** Life goes on where nobody is looking. A Roamer keeps one unwatched tile of a planet alive at a time, a little for every step of the
   *  planet's clock, and moves on every two minutes of tile time: brains breed, animals have ideas and talk, ideas take hold and customs begin,
   *  through the autonomous path. Settlements are visited most. Nothing here needs the player. */
  class Roamer {
    constructor(planet) {
      this.P = planet;
      this.patch = null;
      this.visits = 0;
    }
    rand() {
      return this.P.rand();
    }
    pick() {
      const P = this.P,
        S = P.settlements || [];
      if (S.length && this.rand() < 0.7) return S[(this.rand() * S.length) | 0].k;
      let best = -1,
        bv = 0;
      for (let n = 0; n < 40; n++) {
        const k = (this.rand() * P.N) | 0;
        let v = 0;
        for (const a of P.animals) if (a.cover[k] > 0.01 && a.land === P.elev[k] > 0) v += a.cover[k] * (0.2 + a.wits);
        if (v > bv) {
          bv = v;
          best = k;
        }
      }
      return best;
    }
    /** Run n small steps of tile time. Returns false when there is nowhere with animals to visit. */
    step(n) {
      const P = this.P;
      if (!P.animals.length) {
        this.patch = null;
        return false;
      }
      if (!this.patch || this.patch.t > 120 || this.patch.P !== P) {
        const k = this.pick();
        if (k < 0) {
          this.patch = null;
          return false;
        }
        this.patch = new Patch(P, k);
        this.visits++;
        P.unseenVisits = (P.unseenVisits || 0) + 1;
      }
      const p = this.patch,
        i0 = p.ideas,
        s0 = p.shared,
        t0 = p.took;
      AUTONOMOUS_PATCHES.add(p); /* also applies to patches revived from older saves */
      for (const sp of p.lineages) if (sp.skills?.language && !sp.lang && P.animals.includes(sp)) P.ensureLang(sp);
      for (let i = 0; i < n; i++) p.step(0.05);
      P.unseenIdeas = (P.unseenIdeas || 0) + p.ideas - i0;
      P.unseenShared = (P.unseenShared || 0) + p.shared - s0;
      P.unseenTook = (P.unseenTook || 0) + p.took - t0;
      return true;
    }
  }
  const api = { Patch, Roamer, think, TRICKS, setTreatment };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.CloseUp = api;
})(typeof window !== 'undefined' ? window : globalThis);
