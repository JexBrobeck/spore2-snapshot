/* Spore 2 — culture: the skill tree of the tribal and civilization stages.
 * Engine-agnostic, no DOM. A skill has requirements: other skills first, and things the body and brain must be able to do.
 * Some requirements are yes/no (fire needs air). Others are a matter of degree: a tool can be held in hands, feet or a mouth,
 * with varying success, and that degree becomes the skill's quality.
 */
(function (root) {
  'use strict';
  // each need: test(sp) -> 0..1 (0 = cannot), and the words to show when it fails or limits
  const NEEDS = {
    // real animals hold tools without hands: dolphins carry sponges in their beaks, crows shape hooks with theirs, octopuses carry shells
    hold: {
      test: sp => sp.grasp,
      fail: 'nothing to hold it with (hooves cannot grasp)',
      part: sp => (sp.gripBy === 'mouth' ? 'mouth only' : sp.gripBy)
    },
    grip: {
      test: sp => (sp.grasp >= 0.3 ? sp.grasp : 0),
      fail: 'needs hands, arms, a trunk, a beak, a grasping tail or feet that can grasp',
      part: sp => sp.gripBy
    },
    // fine work: hands do it best, but a trunk, grasping arms or a grasping tail can manage, less well
    hands: { test: sp => (sp.grasp >= 0.5 ? sp.grasp : 0), fail: 'needs hands, grasping arms, a trunk or a grasping tail', part: sp => sp.gripBy },
    ganglia: { test: sp => (sp.wits >= 0.3 ? 1 : 0), fail: 'needs at least ganglia' },
    brain: {
      test: sp => (sp.wits >= 0.6 ? (sp.wits >= 1 ? 1 : 0.7) : 0),
      fail: 'needs at least a small brain',
      part: sp => (sp.wits >= 1 ? 'large brain' : 'small brain')
    },
    bigbrain: { test: sp => (sp.wits >= 1 ? 1 : 0), fail: 'needs a large brain' },
    land: { test: sp => (sp.land ? 1 : 0), fail: 'cannot be done under water' },
    // fire needs oxygen: the charcoal record shows no wildfires when oxygen was below about 15% (fire needs roughly 15 to 16% in a 1-atmosphere sky)
    air: {
      test: sp => ((sp.air === undefined ? 0.21 : sp.air) >= 0.15 ? 1 : 0),
      fail: 'too little oxygen in the air for a fire to keep burning (it needs about 15%)'
    },
    sea: { test: sp => (sp.land ? 0 : 1), fail: 'only a sea people would need this' },
    eatsPlants: { test: sp => (sp.diet !== 'carn' ? 1 : 0), fail: 'a pure meat eater has no use for crops' },
    eatsMeat: { test: sp => (sp.diet !== 'herb' ? 1 : 0), fail: 'a pure plant eater does not hunt' },
    groups: { test: sp => (sp.social >= 0.35 ? 0.5 + 0.5 * sp.social : 0), fail: 'needs to live in groups' },
    walks: { test: sp => (sp.land && sp.speed.land > 0 && sp.L.limbs === 2 ? 1 : 0), fail: 'needs legs on the ground' }
  };
  // Order and pace follow the human record in shape, not in scale: stone tools about 3.3 million years ago, control of fire between about 1.7 and 0.4 million,
  // clothing about 170,000, pottery about 18,000, farming about 11,500, the wheel about 6,000 and writing about 5,000. Early steps are slow; later ones come fast.
  // `years` is how long a fully able lineage needs with no other skills, in real years. Each skill held makes the next 25% faster.
  // At one year a step almost nothing happens; the deep-time clock (10,000 years or a million a step) is where culture unfolds.
  const SKILLS = [
    {
      id: 'tools',
      name: 'Stone tools',
      idea: 'a stone struck on a stone breaks to a sharp edge',
      years: 500000,
      tier: 'Tribal',
      after: [],
      needs: ['brain', 'hold'],
      fx: { food: 0.1 },
      gives: 'cutting, digging and pounding'
    },
    {
      id: 'shelter',
      name: 'Shelter',
      idea: 'branches leaned together keep the rain off',
      years: 200000,
      tier: 'Tribal',
      after: [],
      needs: ['brain', 'hold'],
      fx: { cold: 3, food: 0.05 },
      gives: 'nests and dens: young survive bad weather'
    },
    {
      id: 'fire',
      name: 'Fire',
      idea: 'a glowing ember can be carried and fed',
      years: 400000,
      tier: 'Tribal',
      after: ['tools'],
      needs: ['land', 'grip', 'brain', 'air'],
      fx: { cold: 6 },
      gives: 'warmth, light, safety at night'
    },
    // the sea road. Fire cannot burn under water, so a sea people takes its heat from where the sea floor splits open: hot vents, where real water
    // comes out at a few hundred degrees and lays down minerals. Enough to soften shell and harden mud, never enough to smelt metal, so no sea people reaches Industry.
    {
      id: 'vents',
      name: 'Vent craft',
      idea: 'water from the hot vents softens shell and hardens mud',
      years: 400000,
      tier: 'Tribal',
      after: ['tools'],
      needs: ['sea', 'grip', 'brain'],
      fx: { cold: 4 },
      gives: 'heat and minerals from the sea floor, where fire cannot burn'
    },
    {
      id: 'cooking',
      name: 'Cooking',
      idea: 'meat left by the fire is easier to eat',
      years: 100000,
      tier: 'Tribal',
      after: ['fire'],
      needs: [],
      fx: { food: 0.15 },
      gives: 'more energy from the same food'
    },
    {
      id: 'spear',
      name: 'Hunting weapons',
      idea: 'a sharp stone bound to a stick strikes from further away',
      years: 150000,
      tier: 'Tribal',
      after: ['tools'],
      needs: ['eatsMeat', 'grip'],
      fx: { attack: 0.5, food: 0.1 },
      gives: 'takes prey larger than itself'
    },
    {
      id: 'clothing',
      name: 'Clothing',
      idea: 'a skin worn keeps the cold out',
      years: 100000,
      tier: 'Tribal',
      after: ['tools'],
      needs: ['grip'],
      fx: { cold: 10 },
      gives: 'lives in much colder places'
    },
    {
      id: 'language',
      name: 'Language',
      idea: 'a sound can stand for a thing that is not here',
      years: 100000,
      tier: 'Tribal',
      after: [],
      needs: ['bigbrain', 'groups'],
      gives: 'knowledge passes between individuals and down the generations'
    },
    {
      id: 'pottery',
      name: 'Pottery',
      idea: 'clay hardens where the fire was',
      years: 20000,
      tier: 'Tribal',
      after: ['fire'],
      needs: ['hands'],
      fx: { food: 0.05 },
      gives: 'stores food and water'
    },
    {
      id: 'farming',
      name: 'Agriculture',
      idea: 'where seeds are dropped, the plant comes back',
      years: 20000,
      tier: 'Civilization',
      after: ['tools', 'language'],
      needs: ['land', 'eatsPlants', 'grip'],
      fx: { food: 0.5 },
      gives: 'settles down; many more mouths fed'
    },
    // real animals already farm the sea: damselfish weed and guard their own algae gardens, and people have farmed oysters and kelp for thousands of years
    {
      id: 'seafarm',
      name: 'Sea farming',
      idea: 'kelp cut back grows again, and shellfish set out on a reef multiply',
      years: 20000,
      tier: 'Civilization',
      after: ['tools', 'language'],
      needs: ['sea', 'grip'],
      fx: { food: 0.5 },
      gives: 'kelp beds and shellfish reefs: settles down; many more mouths fed'
    },
    // the rest of the sea road. Pacific islanders built from coral and armed themselves with shark teeth and woven armour (Kiribati), and real currents
    // carry floating loads across oceans; the sea's own heat engine is the temperature gap between warm surface water and the cold deep (OTEC), or the vents.
    {
      id: 'reef',
      name: 'Reef building',
      idea: 'coral set on a frame grows into it, and a wall of it mends itself',
      years: 6000,
      tier: 'Civilization',
      after: ['seafarm', 'vents'],
      needs: ['sea', 'grip'],
      gives: 'grows its walls and halls from living coral: sea towns need no quarried stone'
    },
    {
      id: 'currents',
      name: 'Current roads',
      idea: 'the sea runs in rivers of its own, and a load let go in one arrives far away',
      years: 8000,
      tier: 'Civilization',
      after: ['language', 'seafarm'],
      needs: ['sea', 'groups', 'bigbrain'],
      gives: 'carries loads on the great currents: trade reaches twice as far'
    },
    {
      id: 'teeth',
      name: 'Tooth and spine arms',
      idea: 'a row of shed teeth set in a hard shaft cuts like a saw',
      years: 2500,
      tier: 'Civilization',
      after: ['vents', 'reef'],
      needs: ['sea', 'hands'],
      fx: { attack: 0.3 },
      gives: 'blades edged with shed teeth and spines, and armour woven tight from fibre and sinew: the sea\'s answer to copper'
    },
    {
      id: 'herding',
      name: 'Herding',
      idea: 'the young of the herd will follow whoever feeds them',
      years: 2500,
      tier: 'Civilization',
      after: ['language'],
      needs: ['land', 'walks', 'groups'],
      fx: { food: 0.2 },
      gives: 'keeps other animals for food and work'
    },
    // the healing branch: only a people that has known sickness looks for these (disease.js), and plague years speed the search
    {
      id: 'healers',
      name: 'Healers',
      idea: 'some leaves ease a fever, and some hands know how to tend the sick',
      years: 1500,
      tier: 'Tribal',
      after: ['language'],
      needs: ['brain'],
      gives: 'fewer of the sick die; healers become known among their people'
    },
    {
      id: 'wheel',
      name: 'The wheel',
      idea: 'a round thing rolls where a flat thing drags',
      years: 11000,
      tier: 'Civilization',
      after: ['tools', 'pottery'],
      needs: ['land', 'hands', 'bigbrain'],
      gives: 'first for shaping pots, then for moving heavy loads'
    },
    {
      id: 'writing',
      name: 'Writing',
      idea: 'marks can hold a count after the counter has gone',
      years: 3500,
      tier: 'Civilization',
      after: ['language', ['farming', 'seafarm']],
      needs: ['grip'],
      gives: 'knowledge outlives the knower'
    },
    {
      id: 'sanitation',
      name: 'Clean water and drains',
      idea: 'what flows away from the town must not flow back into its wells',
      years: 1500,
      tier: 'Civilization',
      after: ['writing', 'pottery'],
      needs: ['hands'],
      gives: 'sickness that travels in water nearly stops; fewer fevers where marshes are drained'
    },
    {
      id: 'metal',
      name: 'Metalworking',
      idea: 'some stones run like water in a hot fire',
      years: 2500,
      tier: 'Civilization',
      after: ['fire', 'pottery'],
      needs: ['hands'],
      gives: 'stronger tools and weapons'
    },
    {
      id: 'bronze',
      name: 'Bronze',
      idea: 'a little of a pale soft metal makes copper hard',
      years: 2000,
      tier: 'Civilization',
      after: ['metal'],
      needs: ['hands'],
      gives: 'harder tools and arms, and helmets; but it needs tin, which is rare, so it must often be traded from far away'
    },
    {
      id: 'iron',
      name: 'Ironworking',
      idea: 'a red stone in a hotter fire, beaten again and again, gives a grey metal',
      years: 7000,
      tier: 'Civilization',
      after: ['metal'],
      needs: ['hands'],
      gives: 'iron ore is everywhere, so many more can be armed and the fields ploughed deeper; it burns a great deal of wood'
    },
    {
      id: 'philosophy',
      name: 'Philosophy',
      idea: 'the same question can be asked of everything',
      years: 3000,
      tier: 'Civilization',
      after: ['writing'],
      needs: ['bigbrain'],
      gives: 'asks why; the root of science and law'
    },
    // inoculation grows out of generations of living with a sickness that leaves survivors immune (China by the Ming dynasty; India, Africa, the Ottoman lands)
    {
      id: 'inoculation',
      name: 'Inoculation',
      idea: 'a little of the sickness, given on purpose, guards against the rest of it',
      years: 1200,
      tier: 'Civilization',
      after: ['healers', 'writing'],
      needs: ['grip'],
      gives: 'children are given a mild case of a sickness they would catch anyway; a few die of it, the rest are spared'
    },
    // the industrial tier. With everything before it held, these come about 12 times faster than the years given: roughly 500, 200 and 300 years, as on Earth so far.
    {
      id: 'science',
      name: 'Science',
      idea: 'a guess can be tried, and thrown away if it fails',
      years: 11000,
      tier: 'Industrial',
      after: ['philosophy', 'writing'],
      needs: ['bigbrain', 'groups'],
      gives: 'tests ideas against the world; everything after comes faster'
    },
    {
      id: 'industry',
      name: 'Industry',
      idea: 'heat can be made to push, and the push to do work',
      years: 800,
      tier: 'Industrial',
      after: ['science', 'iron', 'wheel'],
      needs: ['land', 'hands'],
      fx: { food: 0.5, attack: 0.5 },
      gives: 'engines and factories: far more of everything, paid for by burning fossil carbon into the air'
    },
    {
      id: 'germs',
      name: 'Germ theory',
      idea: 'sickness is made of living things too small to see, passed from one to another',
      years: 500,
      tier: 'Industrial',
      after: ['science'],
      needs: ['bigbrain'],
      gives: 'the right answers to every sickness, and an end to wrong healing'
    },
    {
      id: 'vaccines',
      name: 'Vaccines',
      idea: "a beast's mild sickness can guard against a deadly cousin of it",
      years: 250,
      tier: 'Industrial',
      after: ['germs', ['herding', 'seafarm']],
      needs: ['grip'],
      gives: 'immunity without the risk: a sickness can be made to die out'
    },
    {
      id: 'medicine',
      name: 'Medicine',
      idea: 'what kills the small living things can be found, made and given',
      years: 400,
      tier: 'Industrial',
      after: ['germs'],
      needs: ['hands'],
      gives: 'most of the sick live; more children grow up'
    },
    // no fossil carbon is burned under the sea: a sea people's engines run on the heat of the vents and the gap between warm and cold water
    {
      id: 'ventpower',
      name: 'Heat engines of the deep',
      idea: 'where hot water meets cold, the difference can be made to push',
      years: 1500,
      tier: 'Industrial',
      after: ['science', 'currents', 'teeth'],
      needs: ['sea', 'hands'],
      fx: { food: 0.5, attack: 0.5 },
      gives: 'engines and workshops driven by the vents and the cold deep: far more of everything, with nothing burned'
    },
    {
      id: 'clean',
      name: 'Clean energy',
      idea: 'the wind and the sun push without burning anything',
      years: 1100,
      tier: 'Industrial',
      after: ['industry'],
      needs: ['bigbrain'],
      gives: 'the same plenty without the burning'
    }
  ];
  const byId = Object.fromEntries(SKILLS.map(s => [s.id, s]));
  // an entry of `after` is a skill id, or a list of ids of which any one will do (writing needs farming on land or sea farming)
  const has = (known, pre) => (Array.isArray(pre) ? pre.some(p => has(known, p)) : known instanceof Set ? known.has(pre) : !!known[pre]);
  const preName = pre => (Array.isArray(pre) ? pre.map(p => byId[p].name).join(' or ') : byId[pre].name);
  const preQ = (qual, pre) => (Array.isArray(pre) ? Math.max(0, ...pre.map(p => (qual[p] === undefined ? 0 : qual[p]))) : qual[pre]);
  /** Can this lineage learn this skill right now? known: a Set of skill ids it already has.
   *  Returns { ok, quality 0..1, why: [what is missing], how: [what limits or shapes it] }. */
  /* Build 64: what each skill answers. A people looks hardest for what eases the problems it actually has (sim.js growCulture). */
  const SOLVES = {
    tools: ['hunger'], shelter: ['cold'], fire: ['cold', 'hunger'], vents: ['cold'], cooking: ['hunger', 'sickness'], spear: ['hunger', 'raids'],
    clothing: ['cold'], language: ['quarrels', 'raids'], pottery: ['hunger'], farming: ['hunger'], seafarm: ['hunger'], reef: ['raids', 'cold'],
    currents: ['distance'], teeth: ['raids'], herding: ['hunger'], healers: ['sickness'], wheel: ['distance'], writing: ['quarrels', 'distance'],
    sanitation: ['sickness'], metal: ['raids', 'hunger'], bronze: ['raids'], iron: ['raids', 'hunger'], philosophy: ['quarrels'], inoculation: ['sickness'],
    science: ['sickness', 'hunger'], industry: ['hunger', 'distance'], germs: ['sickness'], vaccines: ['sickness'], medicine: ['sickness'], ventpower: ['cold'], clean: ['sickness']
  };
  function check(sp, id, known) {
    const sk = byId[id],
      why = [],
      how = [];
    let q = 1;
    for (const pre of sk.after) if (!known || !has(known, pre)) why.push('learn ' + preName(pre) + ' first');
    for (const n of sk.needs) {
      const N = NEEDS[n],
        v = N.test(sp);
      if (v <= 0) why.push(N.fail);
      else {
        if (v < q) q = v;
        if (N.part) how.push(N.part(sp));
      }
    }
    return { ok: !why.length, quality: why.length ? 0 : q, why, how };
  }
  /** The whole tree for one lineage, assuming it learns everything it can in order.
   *  A skill is only as good as the weakest thing it rests on, so quality carries down the tree. */
  function outlook(sp) {
    const known = new Set(),
      qual = {},
      out = [];
    for (let pass = 0; pass < SKILLS.length; pass++)
      for (const sk of SKILLS) {
        if (known.has(sk.id)) continue;
        const r = check(sp, sk.id, known);
        if (r.ok) {
          known.add(sk.id);
          qual[sk.id] = Math.min(r.quality, ...sk.after.map(a => preQ(qual, a)));
        }
      }
    for (const sk of SKILLS) {
      const r = check(sp, sk.id, known);
      const body = r.why.filter(w => !w.startsWith('learn ')),
        blockedBy = sk.after.filter(a => !has(known, a)).map(preName);
      out.push({
        id: sk.id,
        name: sk.name,
        tier: sk.tier,
        gives: sk.gives,
        ok: known.has(sk.id),
        quality: known.has(sk.id) ? qual[sk.id] : 0,
        how: r.how,
        why: body.concat(blockedBy.length ? ['out of reach without ' + blockedBy.join(' and ')] : [])
      });
    }
    return out;
  }
  /** The quality of a skill a lineage has just learned: its own needs, and no better than what it rests on. known: { id: { q } }. */
  function solves(id) { return SOLVES[id] || []; }
  function learnedQuality(sp, id, known) {
    let q = 1;
    for (const n of byId[id].needs) q = Math.min(q, NEEDS[n].test(sp));
    for (const a of byId[id].after) {
      const aq = Array.isArray(a) ? Math.max(0, ...a.map(x => (known[x] ? known[x].q : 0))) : known[a] ? known[a].q : 1;
      q = Math.min(q, aq);
    }
    return q;
  }
  /** What a set of learned skills does for a lineage on the planet map. Each effect is scaled by the skill's quality. */
  function effects(known) {
    const fx = { food: 1, cold: 0, attack: 1 };
    for (const id in known) {
      const f = byId[id].fx;
      if (!f) continue;
      const q = known[id].q;
      if (f.food) fx.food += f.food * q;
      if (f.cold) fx.cold += f.cold * q;
      if (f.attack) fx.attack += f.attack * q;
    }
    return fx;
  }
  const api = { SKILLS, NEEDS, check, outlook, learnedQuality, effects, SOLVES, solves };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Culture = api;
})(typeof window !== 'undefined' ? window : globalThis);
