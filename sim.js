/* Spore 2 — Phase 1 planet simulation core.
 * Engine-agnostic: no DOM, no rendering. Runs in a browser (window.PlanetSim) or node.
 * Model: seasonal energy-balance climate on a lat/lon grid + a simple moisture/rain model.
 * All constants are game approximations tuned so Earth-like inputs give an Earth-like planet.
 */
(function (root) {
  'use strict';
  const DEG = Math.PI / 180;
  const YEAR_S = 365.25 * 86400;
  const STEPS_PER_YEAR = 48;
  const W0 = 0.5; // weathering of the default Earth-like planet (calibrated)
  const VOLC0 = 0.045; // mean plate-edge activity of a typical world (calibrated)
  const DT = YEAR_S / STEPS_PER_YEAR;

  const DEFAULTS = {
    seed: 7,
    tilt: 23.4, // axial tilt, degrees
    day: 24, // length of day, hours (sets how many wind belts form)
    volcanism: 1, // CO2 outgassing, relative to Earth
    geo: 0, // years of carbon-cycle chemistry per simulated year (0 = off)
    solar: 1361, // stellar flux at the planet, W/m2
    ecc: 0.017, // orbital eccentricity
    ocean: 0.7, // fraction of surface under water
    relief: 6000, // highest peaks, m
    pressure: 1.0, // surface pressure, atm
    o2: 21, // % of atmosphere
    co2: 280, // ppm
    ch4: 0.7, // ppm
    cloudAlbedo: 0.24, // reflectivity of full cloud cover (with A = 200 below, the default world settles at 13.6 C with 10% ice, as pre-industrial Earth)
    moonMass: 1, // relative to Earth's Moon (0 = no moon)
    moonDist: 1, // orbit distance relative to Earth's Moon
    extraTide: 0, // pull of any further moons, relative to our Moon
    mutRate: 1, // how often and how far offspring differ (planet-wide)
    repRate: 1, // how fast life grows and spreads (planet-wide)
    core: 1, // interior heat, 1 = Earth today: drives plate speed, volcanoes, and a little surface warmth
    surfaceAlbedo: 1, // how bright the ground and sea are, relative to their natural colour (Planetary Life's surface albedo); 1 = as they are
    rainArea: 1, // how widely rain spreads: above 1 even the dry belts get showers, below 1 the deserts widen
    rainRate: 1, // how fast moist air rains out where it rains: above 1 heavy rain near the coasts and less inland
    locked: 0 // 1 = tidally locked: one face always to the sun, the other in endless night
  };

  const BIOMES = [
    { id: 0, name: 'Deep ocean', color: [18, 52, 99] },
    { id: 1, name: 'Shallow sea', color: [36, 92, 142] },
    { id: 2, name: 'Sea ice', color: [214, 228, 236] },
    { id: 3, name: 'Ice sheet', color: [240, 244, 247] },
    { id: 4, name: 'Tundra', color: [150, 152, 128] },
    { id: 5, name: 'Taiga', color: [62, 98, 80] },
    { id: 6, name: 'Cold desert', color: [171, 160, 136] },
    { id: 7, name: 'Steppe', color: [168, 170, 96] },
    { id: 8, name: 'Temperate forest', color: [72, 128, 66] },
    { id: 9, name: 'Temperate rainforest', color: [40, 104, 74] },
    { id: 10, name: 'Hot desert', color: [214, 186, 128] },
    { id: 11, name: 'Savanna', color: [176, 164, 78] },
    { id: 12, name: 'Tropical forest', color: [58, 136, 52] },
    { id: 13, name: 'Rainforest', color: [22, 100, 44] },
    { id: 14, name: 'Scorched rock', color: [120, 84, 70] },
    { id: 15, name: 'Barren ground', color: [156, 140, 120] }
  ];

  // A plant is built from upgrade lines. Each line evolves (or devolves) one level at a time.
  // Leaves earn the energy budget; every level of every other line spends from it.
  const LINES = [
    {
      id: 'roots',
      name: 'Roots',
      levels: [
        { name: 'No roots', cost: 0, rain: 250, gives: 'lives only on wet shores and riverbanks' },
        { name: 'Rhizoids', cost: 3, rain: 650, gives: 'shallow anchors for soaked ground' },
        { name: 'Short roots', cost: 6, rain: 380, gives: 'reaches water in moist soil' },
        { name: 'Long roots', cost: 10, rain: 200, gives: 'reaches water in dry soil' },
        { name: 'Taproot', cost: 15, rain: 90, gives: 'reaches deep water under desert ground' }
      ]
    },
    {
      id: 'stem',
      name: 'Stem',
      levels: [
        { name: 'No stem', cost: 0, h: 0.03, gives: 'hugs the ground' },
        { name: 'Veined stem', cost: 5, h: 0.15, gives: 'lifts water, so it stands up' },
        { name: 'Woody stem', cost: 12, h: 0.4, gives: 'stiff enough for a shrub' },
        { name: 'Trunk', cost: 22, h: 0.75, gives: 'holds a tree above its rivals' }
      ]
    },
    {
      id: 'branches',
      name: 'Branches',
      levels: [
        { name: 'No branches', cost: 0 },
        { name: 'One branch', cost: 4 },
        { name: 'Two branches', cost: 8 },
        { name: 'Three branches', cost: 12 },
        { name: 'Full crown', cost: 16 }
      ],
      gives: 'each branch carries more leaves (more energy) and adds height and shade'
    },
    {
      id: 'leaves',
      name: 'Leaves',
      levels: [
        { name: 'Green surface', cap: 30, gives: 'catches a little light on its skin' },
        { name: 'Microphyll', cap: 50, gives: 'small scale-like leaves' },
        { name: 'Megaphyll', cap: 80, gives: 'true broad leaves, and the door to every leaf type' }
      ]
    },
    {
      id: 'repro',
      name: 'Reproduction',
      levels: [
        { name: 'Spores', cost: 0, spread: 1, gives: 'needs damp ground to spread' },
        { name: 'Seeds', cost: 6, spread: 2, gives: 'travels far and waits out dry spells' },
        { name: 'Flowers', cost: 10, spread: 2.6, gives: 'spreads and diversifies faster' },
        { name: 'Fruit', cost: 16, spread: 3.6, gives: 'the most offspring, and food for animals' }
      ]
    }
  ];
  // Leaf types (open to plants with megaphylls) fit a plant to a climate.
  const LEAF_TYPES = {
    broad: { name: 'Broad leaf', cap: 1, water: 1, cold: 0, hot: 0, gives: 'the all-rounder' },
    needle: { name: 'Needle', cap: 0.8, water: 0.6, cold: 6, hot: 0, gives: 'keeps working through long cold seasons' },
    deciduous: {
      name: 'Shedding leaf',
      cap: 0.9,
      water: 1,
      cold: 3,
      hot: 3,
      gives: 'drops in the bad season, so it takes a wider range of climates'
    },
    succulent: { name: 'Fleshy leaf', cap: 0.7, water: 0.5, cold: 0, hot: 5, gives: 'stores water: half the rain, more heat' },
    blade: { name: 'Grass blade', cap: 0.85, water: 0.9, cold: 1, hot: 1, gives: 'regrows fast and spreads quickly' },
    drip: { name: 'Giant drip-tip leaf', cap: 1.25, water: 1, cold: -2, hot: 2, minRain: 900, gives: 'huge output, but only where it pours' }
  };
  const L0 = () => ({ roots: 0, stem: 0, branches: 0, leaves: 0, repro: 0 });
  /** Energy a plant earns (cap) and spends (cost). */
  const plantEnergy = (L, type) => {
    const T = LEAF_TYPES[L.leaves >= 2 ? type : 'broad'] || LEAF_TYPES.broad;
    let cost = 2;
    for (const ln of LINES) cost += ln.levels[L[ln.id]].cost || 0;
    return { cost, cap: Math.round(LINES[3].levels[L.leaves].cap * T.cap * (1 + 0.15 * L.branches)) };
  };
  /** Why a combination cannot exist, or '' if it can. */
  const plantCheck = (L, type) => {
    for (const ln of LINES) if (!(L[ln.id] >= 0 && L[ln.id] < ln.levels.length)) return ln.name + ' cannot go further.';
    if (L.stem >= 1 && L.roots < 1) return 'A stem needs roots to feed it.';
    if (L.leaves >= 1 && L.stem < 1) return 'Leaves need a stem to hang on.';
    if (L.branches > L.stem * 2) return 'That many branches needs a stronger stem.';
    if (L.repro >= 1 && L.leaves < 1) return 'Seeds need leaves to pay for them.';
    if (type !== 'broad' && L.leaves < 2) return 'Leaf types need megaphylls first.';
    const e = plantEnergy(L, type);
    if (e.cost > e.cap) return 'Energy limit surpassed. Evolve the leaves or add a branch.';
    return '';
  };
  const ARTIFACTS = {
    heat: { name: 'Heater', mark: 'H', color: '#e2553a' },
    cool: { name: 'Cooler', mark: 'C', color: '#4a8fe0' },
    co2up: { name: 'CO2 vent', mark: '+C', color: '#8a6a4a' },
    co2dn: { name: 'CO2 scrubber', mark: '-C', color: '#8a6a4a' },
    o2up: { name: 'Oxygen vent', mark: '+O', color: '#3aa3a3' },
    o2dn: { name: 'Oxygen scrubber', mark: '-O', color: '#3aa3a3' },
    mutup: { name: 'Mutation booster', mark: '+M', color: '#a25bd0' },
    mutdn: { name: 'Mutation damper', mark: '-M', color: '#a25bd0' },
    repup: { name: 'Growth booster', mark: '+G', color: '#4aa84a' },
    repdn: { name: 'Growth damper', mark: '-G', color: '#4aa84a' },
    shield: { name: 'Meteor shield', mark: 'S', color: '#6b7a90' },
    energy: { name: 'Energy collector', mark: 'E', color: '#c79a1e' },
    peace: { name: 'Peace stone', mark: 'P', color: '#d9cfa8' },
    war: { name: 'War drum', mark: 'W', color: '#a8322a' } // they lean peoples nearby toward trade or toward raiding; they decide nothing (society.js)
  };
  // ----- fungi: their own lines. Digestion earns the energy budget; the feeding mode says what they digest. -----
  const FLINES = [
    {
      id: 'roots',
      name: 'Threads',
      levels: [
        { name: 'Surface threads', cost: 0, rain: 700, gives: 'lives only in soaked ground' },
        { name: 'Short threads', cost: 4, rain: 400, gives: 'reaches into moist soil' },
        { name: 'Long threads', cost: 8, rain: 200, gives: 'reaches water in dry soil' },
        { name: 'Deep web', cost: 13, rain: 90, gives: 'survives under desert ground' }
      ]
    },
    {
      id: 'stalk',
      name: 'Stalk',
      levels: [
        { name: 'No stalk', cost: 0, spread: 1, gives: 'spores stay close' },
        { name: 'Short stalk', cost: 4, spread: 1.6, gives: 'lifts spores into the breeze' },
        { name: 'Tall stalk', cost: 9, spread: 2.4, gives: 'spores travel far' }
      ]
    },
    {
      id: 'cap',
      name: 'Cap',
      levels: [
        { name: 'No cap', cost: 0, rep: 1, gives: 'few spores' },
        { name: 'Button cap', cost: 4, rep: 1.5, gives: 'more spores' },
        { name: 'Broad cap', cost: 8, rep: 2.2, gives: 'many more spores' },
        { name: 'Gilled cap', cost: 13, rep: 3, gives: 'the most spores' }
      ]
    },
    {
      id: 'digest',
      name: 'Digestion',
      levels: [
        { name: 'Simple enzymes', cap: 30, gives: 'breaks down soft remains' },
        { name: 'Strong enzymes', cap: 50, gives: 'breaks down tough stems' },
        { name: 'Wood rot', cap: 70, gives: 'breaks down wood itself' }
      ]
    }
  ];
  const FMODES = {
    rot: { name: 'Decomposer', cap: 1, hue: 28, gives: 'feeds on dead plant matter and returns its nutrients to the soil' },
    myco: { name: 'Mycorrhizal', cap: 1.2, hue: 280, gives: 'trades with plant roots, so both grow and spread better' },
    para: { name: 'Parasitic', cap: 1.35, hue: 350, gives: 'feeds on living plants and thins them out' }
  };
  const F0 = () => ({ roots: 0, stalk: 0, cap: 0, digest: 0 });
  const fungusEnergy = (L, mode) => {
    let cost = 2;
    for (const ln of FLINES) cost += ln.levels[L[ln.id]].cost || 0;
    return { cost, cap: Math.round(FLINES[3].levels[L.digest].cap * (FMODES[mode] || FMODES.rot).cap) };
  };
  const fungusCheck = (L, mode) => {
    for (const ln of FLINES) if (!(L[ln.id] >= 0 && L[ln.id] < ln.levels.length)) return ln.name + ' cannot go further.';
    if (L.cap >= 2 && L.stalk < 1) return 'A broad cap needs a stalk under it.';
    const e = fungusEnergy(L, mode);
    if (e.cost > e.cap) return 'Energy limit surpassed. Evolve its digestion.';
    return '';
  };
  const F_FOUNDERS = [
    { name: 'Rotcap', g: { tOpt: 14, tW: 15 }, L: { roots: 2, stalk: 1, cap: 2, digest: 2 }, mode: 'rot' },
    { name: 'Rootweb', g: { tOpt: 12, tW: 16 }, L: { roots: 2, stalk: 1, cap: 1, digest: 1 }, mode: 'myco' },
    { name: 'Blight', g: { tOpt: 20, tW: 12 }, L: { roots: 1, stalk: 0, cap: 0, digest: 1 }, mode: 'para' }
  ];
  const MAX_FUNGI = 10;

  // ----- animals: digestion earns the energy budget; the mouth says what they eat; limbs and lungs say where they live -----
  const ALINES = [
    {
      id: 'digest',
      name: 'Digestion',
      levels: [
        { name: 'Gastrovascular cavity', cap: 40, gives: 'one opening does everything' },
        { name: 'Simple gut', cap: 65, cost: 2, gives: 'food moves one way through a tube; enough for meat, which digests easily' },
        {
          name: 'Digestive system',
          cap: 95,
          cost: 6,
          gives: 'long gut and fermenting chambers: what it takes to live well on plants. Costly tissue to keep'
        }
      ]
    },
    {
      id: 'limbs',
      name: 'Limbs',
      levels: [
        { name: 'No limbs', cost: 0, gives: 'drifts and wriggles in water' },
        { name: 'Fins', cost: 5, gives: 'swims well' },
        { name: 'Legs', cost: 10, gives: 'walks on land (with lungs)' },
        { name: 'Wings', cost: 16, gives: 'flies, and spreads far' }
      ]
    },
    // what the legs end in. All of it grows from what were once fins. Not a ladder: any of the three can arise from plain tips or from each other.
    {
      id: 'ends',
      name: 'Hands and feet',
      levels: [
        { name: 'Plain limb tips', cost: 0, gives: 'stumps: slow on land, cannot hold anything' },
        { name: 'Feet', cost: 3, gives: 'steady walker; toes can hold things a little' },
        { name: 'Hooves', cost: 5, gives: 'fastest runner, a hard kick, cannot hold anything' },
        { name: 'Hands', cost: 7, gives: 'grasps and carries; a little slower on the ground' }
      ]
    },
    // a tail steadies a runner and drives a swimmer; a grasping tail is a third way to hold things, between feet and hands
    {
      id: 'tail',
      name: 'Tail',
      levels: [
        { name: 'No tail', cost: 0, gives: 'nothing to carry' },
        { name: 'Tail', cost: 2, gives: 'balance on land, push in water: a little faster' },
        { name: 'Grasping tail', cost: 5, gives: 'holds on, and holds things, about half as well as a hand' }
      ]
    },
    // other ways to hold things than hands. Real animals: crows shape hooks with their beaks, elephants work with their trunks, octopuses carry shells in their arms.
    // Not a ladder: any of the three can arise from a plain mouth or from each other.
    {
      id: 'reach',
      name: 'Mouth and arms',
      levels: [
        { name: 'Plain mouth', cost: 0, grip: 0.1, gives: 'can carry a thing in its jaws, barely' },
        { name: 'Beak', cost: 3, grip: 0.4, gives: 'picks up, carries and shapes small things, as crows do' },
        { name: 'Trunk', cost: 6, grip: 0.75, gives: 'a nose that grasps: strong and fine enough for real work, as with elephants' },
        { name: 'Grasping arms', cost: 7, grip: 0.85, gives: 'supple arms that hold and handle, as an octopus does; nearly as good as hands' }
      ]
    },
    {
      id: 'breath',
      name: 'Breathing',
      levels: [
        { name: 'Gills', cost: 0, gives: 'breathes water' },
        { name: 'Sack-like lungs', cost: 6, gives: 'breathes air' }
      ]
    },
    {
      id: 'eyes',
      name: 'Eyes',
      levels: [
        { name: 'No eyes', cost: 0, sight: 0, gives: 'feels its way' },
        { name: 'Pinhole eye', cost: 4, sight: 0.4, gives: 'tells light from dark and sees shapes' },
        { name: 'Complex eye', cost: 9, sight: 1, gives: 'sharp sight for finding food and prey' }
      ]
    },
    {
      id: 'skin',
      name: 'Skin',
      levels: [
        { name: 'Thin skin', cost: 0, gives: 'no protection' },
        { name: 'Scales', cost: 5, gives: 'harder to kill' },
        { name: 'Fur', cost: 8, gives: 'insulation: survives much colder places' }
      ]
    },
    {
      id: 'size',
      name: 'Size',
      levels: [
        { name: 'Small', cost: 0, gives: 'needs little, breeds fast' },
        { name: 'Medium', cost: 8, gives: 'stronger, needs more oxygen' },
        { name: 'Large', cost: 18, gives: 'strongest, breeds slowly, needs the most oxygen' }
      ]
    },
    // how many brain cells the animal may use. Costly to run. "wits" is what the skills of later stages will ask for.
    {
      id: 'brain',
      name: 'Brain',
      levels: [
        { name: 'Nerve net', cost: 0, nh: 3, wits: 0.1, gives: 'reflexes only (3 brain cells)' },
        { name: 'Ganglia', cost: 4, nh: 4, wits: 0.3, gives: 'knots of nerves (4 brain cells)' },
        { name: 'Small brain', cost: 10, nh: 6, wits: 0.6, gives: 'weighs up several things at once (6 brain cells)' },
        { name: 'Large brain', cost: 20, nh: 8, wits: 1, gives: 'room to learn new behaviour (8 brain cells)' }
      ]
    },
    // living together: safety in numbers, hunting as a pack, and someone to learn from. The skills of later stages ask for it.
    {
      id: 'social',
      name: 'Social life',
      levels: [
        { name: 'Solitary', cost: 0, soc: 0, gives: 'lives alone' },
        { name: 'Family groups', cost: 3, soc: 0.35, gives: 'parents and young stay together' },
        { name: 'Herds and packs', cost: 6, soc: 0.7, gives: 'safety in numbers; hunters bring down more' },
        { name: 'Bands', cost: 10, soc: 1, gives: 'plans and shares together (needs a small brain)' }
      ]
    }
  ];
  // Real animals: meat is more digestible than plants (herbivores extract roughly four fifths of what carnivores do from their food) and
  // carnivores get by with short, simple guts, while plant eaters need long guts and fermentation. Gut is costly tissue, like brain.
  const ADIETS = {
    herb: { name: 'Snout (plant eater)', cap: 1, capBy: [0.8, 0.9, 1], gives: 'eats plants on land and plankton in the sea' },
    omni: { name: 'Basic mouth (eats anything)', cap: 0.9, capBy: [0.85, 0.95, 0.95], gives: 'eats plants and animals, neither very well' },
    carn: {
      name: 'Mandible (meat eater)',
      cap: 1.3,
      capBy: [1.3, 1.45, 1.3],
      gives: 'hunts plant eaters; meat digests easily, so even a simple gut yields a lot (needs a gut to hold big meals)'
    }
  };
  /** What a body plan would be able to do, before any animal is made from it: the traits the skill tree asks about. Mirrors makeAnimal. */
  function animalTraits(L0, diet) {
    const L = Object.assign(A0(), L0);
    if (L.limbs !== 2) L.ends = 0;
    const tg = L.tail === 2 ? 0.5 : 0,
      eg = [0.1, 0.3, 0, 1][L.ends],
      rg = L.reach ? RGRIP[L.reach] : 0,
      grasp = Math.max(eg, tg, rg, 0.1 * (L.ends === 2 && !tg ? 0 : 1));
    const bl = ALINES.find(l => l.id === 'brain').levels[L.brain],
      land = L.breath >= 1 && L.limbs >= 2;
    return {
      L,
      diet,
      land,
      grasp,
      gripBy: gripName(grasp, eg, tg, rg),
      wits: bl.wits,
      nh: bl.nh,
      social: ALINES.find(l => l.id === 'social').levels[L.social].soc,
      speed: { land: L.limbs === 2 ? 1 : 0 }
    };
  }
  const tongue = () => (typeof globalThis.Language !== 'undefined' ? globalThis.Language : require('./language.js'));
  const buildings = () => (typeof globalThis.Buildings !== 'undefined' ? globalThis.Buildings : require('./buildings.js'));
  const society = () => (typeof globalThis.Society !== 'undefined' ? globalThis.Society : require('./society.js'));
  const culture = () => (typeof globalThis.Culture !== 'undefined' ? globalThis.Culture : require('./culture.js'));
  const ledger = () => (typeof globalThis.Ledger !== 'undefined' ? globalThis.Ledger : require('./ledger.js')); // causes written down when things happen (build 61)
  const persons = () => (typeof globalThis.Persons !== 'undefined' ? globalThis.Persons : require('./persons.js')); // named persons (persons.js)
  const memory = () => (typeof globalThis.Memory !== 'undefined' ? globalThis.Memory : require('./memory.js')); /* build 83 */
  const disease = () => (typeof globalThis.Disease !== 'undefined' ? globalThis.Disease : require('./disease.js')); // sickness (disease.js)
  const boats = () => (typeof globalThis.Boats !== 'undefined' ? globalThis.Boats : require('./boats.js')); // water parts peoples unless their boats can cross it (boats.js)
  const RGRIP = [0.1, 0.4, 0.75, 0.85],
    gripName = (grasp, eg, tg, rg) =>
      grasp <= 0
        ? 'nothing'
        : eg >= 1
          ? 'hands'
          : rg >= grasp && rg >= 0.4
            ? ['mouth', 'beak', 'trunk', 'arms'][RGRIP.indexOf(rg)]
            : tg >= grasp && tg > eg
              ? 'tail'
              : grasp >= 0.3
                ? 'feet'
                : 'mouth';
  const A0 = () => ({ digest: 0, limbs: 0, ends: 0, tail: 0, reach: 0, breath: 0, eyes: 0, skin: 0, size: 0, brain: 0, social: 0 });
  // Every animal lineage carries a small neural network: 14 senses -> up to 8 hidden cells (the Brain line says how many are in use) -> 2 actions (turn, thrust).
  // What a brain can take in grows with its size. SENSES[i].lvl is the Brain level that wires sense i in (0 nerve net, 1 ganglia, 2 small brain, 3 large brain).
  // Real basis: even simple animals steer by smell, sight and touch; fish and insects pass alarm signals to their kind; keeping a hidden thing in mind (object
  // permanence, working memory) needs a centralised brain; a lasting map of where food is (birds that cache food, primates that return to fruiting trees) goes with large brains.
  const SENSES = [
    { id: 'foodA', name: 'food ahead', lvl: 0 },
    { id: 'foodR', name: 'food to the side', lvl: 0 },
    { id: 'threatA', name: 'danger ahead', lvl: 0 },
    { id: 'threatR', name: 'danger to the side', lvl: 0 },
    { id: 'energy', name: 'own hunger', lvl: 0 },
    { id: 'kinA', name: 'kin ahead', lvl: 0 },
    { id: 'kinR', name: 'kin to the side', lvl: 0 },
    { id: 'bias', name: 'always on', lvl: 0 },
    { id: 'traceA', name: 'food it saw a moment ago, ahead', lvl: 2 },
    { id: 'traceR', name: 'food it saw a moment ago, to the side', lvl: 2 },
    { id: 'callA', name: 'a call from its kin, ahead', lvl: 1, social: true },
    { id: 'callR', name: 'a call from its kin, to the side', lvl: 1, social: true },
    { id: 'groundA', name: 'good ground it remembers, ahead', lvl: 3 },
    { id: 'groundR', name: 'good ground it remembers, to the side', lvl: 3 }
  ];
  const BRAIN = { NI: SENSES.length, NH: 8, NO: 2 };
  BRAIN.NW = BRAIN.NI * BRAIN.NH + BRAIN.NH + BRAIN.NH * BRAIN.NO + BRAIN.NO;
  const brainLevel = nh => (nh >= 8 ? 3 : nh >= 6 ? 2 : nh >= 4 ? 1 : 0);
  /** Which senses a brain of nh cells has (1) or lacks (0). Calls need a kind that lives with others. */
  function senseMask(nh, soc) {
    const l = brainLevel(nh),
      m = new Float64Array(BRAIN.NI);
    SENSES.forEach((s, i) => {
      m[i] = s.lvl <= l && (!s.social || soc > 0) ? 1 : 0;
    });
    return m;
  }
  /** How long a sight stays in mind, in seconds of close-up time: a small brain holds it a moment, a large brain longer. */
  const traceSpan = nh => (nh >= 8 ? 5 : 2);
  /* ---- how well a brain lives ----
   * A fixed set of short trials, the same for every lineage, using the same senses and the same steering as the close-up.
   * The result, set against what bare instinct scores, is the lineage's "mind": it decides how much of the food around it a lineage
   * actually gets on the map, and how much it loses to hunters. So a better brain now means a more successful animal everywhere. */
  const _bh = new Float64Array(8),
    _bi = new Float64Array(BRAIN.NI),
    _bo = [0, 0];
  function brainRun(w, inp, nh) {
    const { NI, NH, NW } = BRAIN;
    for (let h = 0; h < NH; h++) _bh[h] = 0;
    for (let h = 0; h < nh; h++) {
      let x = w[NI * NH + h];
      for (let i = 0; i < NI; i++) x += w[h * NI + i] * inp[i];
      _bh[h] = Math.tanh(x);
    }
    const o0 = NI * NH + NH;
    let a = w[NW - 2],
      b = w[NW - 1];
    for (let h = 0; h < NH; h++) {
      a += w[o0 + h] * _bh[h];
      b += w[o0 + NH + h] * _bh[h];
    }
    _bo[0] = Math.tanh(a);
    _bo[1] = 1 / (1 + Math.exp(-b));
  }
  const TRIAL_EPS = 21,
    TRIAL_ZERO = {
      h: 60,
      c: 30
    }; /* seven kinds of day, three of each. TRIAL_ZERO sets the scale of Mind: chosen so that brains evolved for a few thousand years land between about 1.5 and 4.5 times instinct, plant eaters and hunters alike */
  function brainTrial(w, nh, carn, seed0, soc, env) {
    let seed = (seed0 || 12345) >>> 0,
      score = 0;
    const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296,
      R = 70,
      dt = 0.1,
      V = 30;
    const lvl = brainLevel(nh),
      hear = lvl >= 1 && soc !== 0,
      keep = lvl >= 2,
      roam = lvl >= 3,
      span = traceSpan(nh);
    for (let ep = 0; ep < TRIAL_EPS; ep++) {
      /* seven kinds of day:
         0 plain foraging; 1 a hunter about (hunters: fast prey that dodges); 2 a full belly (rest) or an empty one (food is worth double);
         3 a hunter about with kin nearby, where staying close to kin is safety; 4 thick cover: food shows only now and then, so it must be kept in mind;
         5 a stalker that cannot be seen until it is close, though kin further off can see it and call (hunters: prey only a packmate can see, who calls);
         6 a lean season: nothing to eat nearby, only at good ground far off that the animal may remember. */
      /* build 105: with `env` (the lineage's real home, Planet.homeEnv), the kinds of day come as often as they do where it lives, its hunters run
         as fast as its real hunters and its prey as fast as its real prey; without it, the old seven kinds three times each */
      const kind = env ? pickKind(env.mix, rnd()) : ep % 7,
        e = kind === 2 ? (((ep / 7) | 0) % 2 === 0 ? 0.92 : 0.12) : 0.5,
        full = e > 0.8,
        starving = e < 0.2,
        hunted = !carn && (kind === 1 || kind === 3 || kind === 5),
        herd = kind === 3,
        fast = carn && kind === 1,
        cover = kind === 4,
        stalk = kind === 5,
        lean = kind === 6,
        kinAbout = kind === 3 || kind === 5;
      let x = 0,
        y = 0,
        th = rnd() * 6.283,
        left = 4,
        fx = 0,
        fy = 0,
        tx = 0,
        ty = 0,
        kx = 0,
        ky = 0,
        gx = 0,
        gy = 0,
        mx = 0,
        my = 0,
        mt = -1e9,
        got = 0,
        effort = 0,
        caught = false,
        jink = 0;
      if (lean) {
        const a = rnd() * 6.283,
          d = 95 + rnd() * 25;
        gx = Math.cos(a) * d;
        gy = Math.sin(a) * d;
      }
      const place = () => {
        if (lean) {
          if (left-- <= 0) {
            fx = 1e6;
            fy = 1e6;
            return;
          }
          /* the good ground holds only so much in a lean season */ const a = rnd() * 6.283,
            d = rnd() * 8;
          fx = gx + Math.cos(a) * d;
          fy = gy + Math.sin(a) * d;
          return;
        }
        const a = rnd() * 6.283,
          d = carn && stalk ? 85 + rnd() * 25 : 25 + rnd() * 40;
        fx = x + Math.cos(a) * d;
        fy = y + Math.sin(a) * d;
      };
      place();
      if (hunted) {
        const a = rnd() * 6.283,
          d = stalk ? 45 : 55;
        tx = Math.cos(a) * d;
        ty = Math.sin(a) * d;
      }
      if (kinAbout) {
        const a = carn && stalk ? Math.atan2(fy, fx) + (rnd() - 0.5) * 1.6 : rnd() * 6.283,
          d = carn && stalk ? 40 : stalk ? 22 : 30;
        kx = Math.cos(a) * d;
        ky = Math.sin(a) * d;
      } /* a packmate ranges out ahead, toward where the prey is */
      for (let t = 0; t < 160 && !caught; t++) {
        const c = Math.cos(th),
          sn = Math.sin(th),
          dx = fx - x,
          dy = fy - y,
          fd = Math.hypot(dx, dy) || 1,
          seen = !cover || t % 24 < 4,
          fw = fd < R && seen ? 1 - fd / R : 0;
        for (let i = 0; i < BRAIN.NI; i++) _bi[i] = 0;
        _bi[0] = (fw * (dx * c + dy * sn)) / fd;
        _bi[1] = (fw * (-dx * sn + dy * c)) / fd;
        if (fw > 0) {
          mx = fx;
          my = fy;
          mt = t;
        }
        if (keep && fw === 0 && mt > -1e9) {
          const ux = mx - x,
            uy = my - y,
            ud = Math.hypot(ux, uy) || 1,
            s = Math.exp((-(t - mt) * dt) / span) * (ud > 3 ? 1 : 0);
          _bi[8] = (s * (ux * c + uy * sn)) / ud;
          _bi[9] = (s * (-ux * sn + uy * c)) / ud;
        } /* the food it saw, held in mind for a while after it goes out of sight (while it is in sight, the eyes do the work) */
        if (hunted) {
          const ux = tx - x,
            uy = ty - y,
            td = Math.hypot(ux, uy) || 1,
            tw = td < (stalk ? 14 : R) ? 1 - td / R : 0;
          _bi[2] = (tw * (ux * c + uy * sn)) / td;
          _bi[3] = (tw * (-ux * sn + uy * c)) / td;
          if (stalk && hear && Math.hypot(tx - kx, ty - ky) < R) {
            _bi[10] = (ux * c + uy * sn) / td;
            _bi[11] = (-ux * sn + uy * c) / td;
          } /* kin see it coming and call */
          const safe = herd && Math.hypot(kx - x, ky - y) < 14;
          if (td < 4 && !safe) caught = true;
          const hv = safe ? -0.3 : 0.72 * (env ? env.threat : 1);
          tx -= (ux / td) * V * hv * dt;
          ty -= (uy / td) * V * hv * dt;
        }
        if (carn && stalk && hear && Math.hypot(fx - kx, fy - ky) < R) {
          _bi[10] = (dx * c + dy * sn) / fd;
          _bi[11] = (-dx * sn + dy * c) / fd;
        } /* a packmate sees the prey and calls */
        if (kinAbout) {
          const ux = kx - x,
            uy = ky - y,
            md = Math.hypot(ux, uy) || 1,
            mw = md < R ? 1 - md / R : 0;
          _bi[5] = (mw * (ux * c + uy * sn)) / md;
          _bi[6] = (mw * (-ux * sn + uy * c)) / md;
        }
        if (lean && roam) {
          const ux = gx - x,
            uy = gy - y,
            ud = Math.hypot(ux, uy) || 1,
            s = ud > 6 ? 1 : 0;
          _bi[12] = (s * (ux * c + uy * sn)) / ud;
          _bi[13] = (s * (-ux * sn + uy * c)) / ud;
        } /* it remembers where the good ground is */
        _bi[4] = e;
        _bi[7] = 1;
        brainRun(w, _bi, nh);
        th += _bo[0] * 3 * dt;
        x += Math.cos(th) * V * _bo[1] * dt;
        y += Math.sin(th) * V * _bo[1] * dt;
        effort += _bo[1] * dt;
        if (carn && fd < 45 && !lean) {
          if (fast && t % 12 === 0) jink = (rnd() - 0.5) * 2.4;
          const pv = (fast ? 0.8 : 0.55) * (env ? env.prey : 1),
            ax = Math.atan2(dy, dx) + (fast ? jink : 0);
          fx += Math.cos(ax) * V * pv * dt;
          fy += Math.sin(ax) * V * pv * dt;
        } /* prey runs from a hunter that is close */
        if (fd < 5) {
          got++;
          place();
        }
      }
      const sc = (full ? 0 : starving ? 2 * got : got) - (full ? 0.25 : 0.04) * effort - (caught ? 2.5 : 0);
      score += sc;
      if (brainTrial.byKind) brainTrial.byKind[kind] += sc; /* the tests read this to see which days a brain does well on */
    }
    return score;
  }
  /** Mind: how well a brain lives, against the bare instincts of a nerve net (1.00). */
  const _base = {};
  function brainMind(w, nh, carn, soc, env) {
    const k = carn ? 'c' : 'h';
    if (env) {
      /* build 105: Mind is how much better than bare instinct this brain lives where it lives: both put through the same days of its own home.
         Its range is an outcome (no scale tuned to land it between set bounds); only a broad guard against nonsense. */
      const b = brainTrial(brainTemplate(0, null, carn), 3, carn, 4242, soc, env), s = brainTrial(w, nh, carn, 4242, soc, env);
      return Math.max(0.05, Math.min(10, Math.exp((s - b) / (Math.abs(b) + 10)))); /* exp: 1 at instinct, always above nought, no edge to pin against */
    }
    const b = _base[k] || (_base[k] = brainTrial(brainTemplate(0, null, carn), 3, carn));
    const z = TRIAL_ZERO[k];
    return Math.max(0.4, Math.min(5, (brainTrial(w, nh, carn, undefined, soc) + z) / (b + z)));
  }
  /** Build 105: a kind of day drawn by how often it comes at home (mix: seven weights). */
  function pickKind(mix, u) { let t = 0; for (let i = 0; i < 7; i++) t += mix[i]; let x = u * t; for (let i = 0; i < 7; i++) { x -= mix[i]; if (x <= 0) return i; } return 0; }
  /** A starting brain with bare instincts. Each cell a bigger brain adds comes with a weak instinct to use the sense it brings; evolution refines it from there. */
  function brainTemplate(noise, P, carn, cells) {
    const { NI, NH, NO, NW } = BRAIN,
      w = new Float32Array(NW),
      ih = (h, i, v) => {
        w[h * NI + i] = v;
      },
      ho = (o, h, v) => {
        w[NI * NH + NH + o * NH + h] = v;
      };
    // three cells of instinct: steer to food, steer from danger, speed up when food is ahead
    ih(0, 1, 3);
    ih(1, 3, 3);
    ih(2, 0, 2);
    ho(0, 0, 1.6);
    ho(0, 1, -2.2);
    ho(1, 2, 1.2);
    w[NW - 1] = 0.3;
    const S = cells === undefined ? 1 : cells; /* how strong the instincts of the added cells are */
    ih(3, 11, 3);
    ho(0, 3, (carn ? 1.2 : -1.4) * S); // ganglia: turn toward a packmate's call (hunters) or away from what kin warn of
    ih(4, 9, 3);
    ho(0, 4, 1.0 * S);
    ih(5, 8, 2);
    ho(1, 5, 0.7 * S); // small brain: keep heading for food that went out of sight
    ih(6, 13, 3);
    ho(0, 6, 0.9 * S);
    ih(7, 12, 2);
    ho(1, 7, 0.7 * S); // large brain: set out for good ground it remembers
    if (noise) for (let i = 0; i < NW; i++) w[i] += gauss(P) * noise;
    return w;
  }
  /** A brain saved before the senses were widened (8 senses) laid out for the present 14; the new senses start unconnected. */
  function widenBrain(old) {
    const { NI, NH, NW } = BRAIN,
      oNI = 8,
      w = new Float32Array(NW);
    if (!old || old.length === NW) return old;
    for (let h = 0; h < NH; h++) {
      for (let i = 0; i < oNI; i++) w[h * NI + i] = old[h * oNI + i];
      w[NI * NH + h] = old[oNI * NH + h];
      for (let o = 0; o < 2; o++) w[NI * NH + NH + o * NH + h] = old[oNI * NH + NH + o * NH + h];
    }
    w[NW - 2] = old[old.length - 2];
    w[NW - 1] = old[old.length - 1];
    return w;
  }
  const animalEnergy = (L, diet) => {
    let cost = 3;
    for (const ln of ALINES) cost += ln.levels[L[ln.id] || 0].cost || 0;
    return { cost, cap: Math.round(ALINES[0].levels[L.digest].cap * (ADIETS[diet] || ADIETS.herb).capBy[L.digest]) };
  };
  const animalCheck = (L, diet) => {
    for (const ln of ALINES) {
      if (L[ln.id] === undefined) L[ln.id] = 0;
      if (!(L[ln.id] >= 0 && L[ln.id] < ln.levels.length)) return ln.name + ' cannot go further.';
    }
    if (L.limbs >= 2 && L.breath < 1) return 'Legs and wings are no use without lungs.';
    if (L.ends > 0 && L.limbs !== 2) return 'Feet, hooves and hands grow on legs. Evolve fins into legs first.';
    if (diet === 'carn' && L.digest < 1) return 'A mandible needs at least a simple gut: meat comes in big meals.';
    if (L.social >= 3 && L.brain < 2) return 'Bands that plan together need at least a small brain.';
    const e = animalEnergy(L, diet);
    if (e.cost > e.cap) return 'Energy limit surpassed. Upgrade the digestive system.';
    return '';
  };
  // No founder starts ready to build a culture: Gripper has hands but only a small brain, like the early hand-users before large brains. Every road (hands, feet, trunk, beak, tail, sea arms) must evolve the large brain on its own, so the first people is not settled in advance.
  const A_FOUNDERS = [
    {
      name: 'Krill',
      g: { tOpt: 10, tW: 15 },
      L: { digest: 1, limbs: 1, breath: 0, eyes: 1, skin: 0, size: 0, brain: 1, social: 2, tail: 1 },
      diet: 'herb'
    },
    {
      name: 'Shark',
      g: { tOpt: 16, tW: 13 },
      L: { digest: 2, limbs: 1, breath: 0, eyes: 2, skin: 1, size: 2, brain: 2, social: 0, tail: 1 },
      diet: 'carn'
    },
    {
      name: 'Grazer',
      g: { tOpt: 15, tW: 14 },
      L: { digest: 2, limbs: 2, ends: 2, breath: 1, eyes: 1, skin: 0, size: 1, brain: 2, social: 2 },
      diet: 'herb'
    },
    {
      name: 'Woolback',
      g: { tOpt: 2, tW: 12 },
      L: { reach: 2, digest: 2, limbs: 2, ends: 2, breath: 1, eyes: 1, skin: 2, size: 2, brain: 2, social: 2 },
      diet: 'herb'
    },
    {
      name: 'Stalker',
      g: { tOpt: 16, tW: 13 },
      L: { digest: 2, limbs: 2, ends: 1, breath: 1, eyes: 2, skin: 0, size: 1, brain: 2, social: 1, tail: 1 },
      diet: 'carn'
    },
    {
      name: 'Gripper',
      g: { tOpt: 23, tW: 12 },
      L: { digest: 2, limbs: 2, ends: 3, breath: 1, eyes: 2, skin: 0, size: 1, brain: 2, social: 3 },
      diet: 'omni'
    },
    {
      name: 'Flitter',
      g: { tOpt: 20, tW: 14 },
      L: { reach: 1, digest: 1, limbs: 3, breath: 1, eyes: 2, skin: 0, size: 0, brain: 1, social: 1 },
      diet: 'omni'
    }
  ];
  const MAX_ANIMALS = 12;

  // An Earth-like starting flora (used for ready-made worlds).
  const FOUNDERS = [
    { name: 'Moss', g: { tOpt: 6, tW: 16 }, L: { roots: 3, stem: 0, branches: 0, leaves: 0, repro: 0 }, type: 'broad' },
    { name: 'Succulent', g: { tOpt: 27, tW: 12 }, L: { roots: 3, stem: 1, branches: 0, leaves: 2, repro: 1 }, type: 'succulent' },
    { name: 'Grass', g: { tOpt: 20, tW: 15 }, L: { roots: 3, stem: 1, branches: 0, leaves: 2, repro: 2 }, type: 'blade' },
    { name: 'Shrub', g: { tOpt: 20, tW: 14 }, L: { roots: 3, stem: 2, branches: 2, leaves: 2, repro: 2 }, type: 'broad' },
    { name: 'Conifer', g: { tOpt: 5, tW: 13 }, L: { roots: 3, stem: 3, branches: 2, leaves: 2, repro: 1 }, type: 'needle' },
    { name: 'Broadleaf', g: { tOpt: 15, tW: 11 }, L: { roots: 2, stem: 3, branches: 3, leaves: 2, repro: 3 }, type: 'deciduous' },
    { name: 'Junglewood', g: { tOpt: 26, tW: 8 }, L: { roots: 1, stem: 3, branches: 4, leaves: 2, repro: 3 }, type: 'drip' }
  ];
  const MAX_SPECIES = 14;
  // Customs: things a people makes up for itself. `what` is what they do; the rest is the small good it does them.
  const CUSTOMS = {
    feast: { nouns: ['Feast', 'Gathering', 'Long Table'], what: 'they eat together after a good hunt or harvest', pace: 0.05 },
    burial: { nouns: ['Rest', 'Mound', 'Last Walk'], what: 'they bury their dead and tell who they were', lore: true },
    song: { nouns: ['Song', 'Chant', 'Telling'], what: 'they sing the old stories so the young will know them', pace: 0.05, lore: true },
    count: {
      nouns: ['Count', 'Reckoning', 'Tally'],
      what: 'they count the days by the sky and know when the seasons turn',
      food: 0.05,
      needs: 'farming'
    },
    fair: { nouns: ['Fair', 'Meeting', 'Market'], what: 'once a year their settlements gather to trade', food: 0.04, needs: 'shelter' },
    healing: { nouns: ['Mending', 'Care', 'Watch'], what: 'they tend their sick and injured instead of leaving them', food: 0.03 },
    law: { nouns: ['Judging', 'Circle', 'Word'], what: 'their elders settle quarrels before they come to blows', attack: 0.1 },
    art: { nouns: ['Marks', 'Painted Wall', 'Carvings'], what: 'they paint and carve what they have seen', pace: 0.03 },
    rite: {
      nouns: ['Coming of Age', 'First Fire', 'Naming'],
      what: 'the young are tested and named before they are counted as grown',
      pace: 0.03,
      needs: 'fire'
    }
  };
  const SETTLE = ['Camp', 'Village', 'Town', 'City', 'Industrial city'];
  /* build 65: a town's ground reaches further as it grows (about 2 tiles for a camp, 5 for a large town, at most 8) */
  const townRadius = st => Math.round(Math.min(7, 2 + Math.sqrt(Math.max(0, st.size || 0)) / 30));
  /* build 65: the rank is only a name for its size: camp, village (60+), town (600+), city (3,000+); an industrial city is a city of a people with industry */
  const rankOf = (size, sp) => (size >= 3000 ? (sp && sp.skills && (sp.skills.industry || sp.skills.ventpower) ? 4 : 3) : size >= 600 ? 2 : size >= 60 ? 1 : 0);
  const GTC_PER_PPM = 2.12;
  const thoughtM = () => (typeof globalThis.Thought !== 'undefined' ? globalThis.Thought : require('./thought.js'));
  const IDEAS = new Set(['writing', 'healers', 'philosophy', 'sanitation', 'inoculation', 'science', 'germs', 'medicine', 'vaccines']); /* build 92: learned by talk, not by hands */ // 1 ppm of CO2 in the air is about 2.12 billion tonnes of carbon
  const SYL = [
    'ar',
    'bel',
    'cor',
    'dra',
    'el',
    'fen',
    'gal',
    'hy',
    'il',
    'jun',
    'kor',
    'lum',
    'mir',
    'nor',
    'os',
    'pel',
    'quer',
    'ros',
    'syl',
    'tor',
    'ul',
    'ver',
    'wy',
    'xan',
    'yar',
    'zel'
  ];
  /* Seeded random numbers (sfc32). Every planet owns its stream in this.rs, a plain array that is saved with the planet,
     so the same seed and the same player actions replay the same history. */
  function seedState(n) {
    let h = (n >>> 0) ^ 0x9e3779b9;
    const st = [];
    for (let i = 0; i < 4; i++) {
      h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
      h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
      h = ((h ^ (h >>> 16)) + i * 0x6d2b79f5) | 0;
      st.push(h >>> 0);
    }
    for (let i = 0; i < 12; i++) nextRand(st);
    return st;
  }
  function nextRand(st) {
    let a = st[0] | 0,
      b = st[1] | 0,
      c = st[2] | 0,
      d = st[3] | 0;
    const t = (((a + b) | 0) + d) | 0;
    st[3] = (d + 1) | 0;
    st[0] = b ^ (b >>> 9);
    st[1] = (c + (c << 3)) | 0;
    c = (c << 21) | (c >>> 11);
    st[2] = (c + t) | 0;
    return (t >>> 0) / 4294967296;
  }
  const gauss = P => (P.rand() + P.rand() + P.rand() + P.rand() - 2) * 0.87;
  /* build 102: a small private stream (splitmix-mixed seed into mulberry32) for one lineage-year's brain variants */
  const lineRand = s0 => { let a = s0 >>> 0; a = Math.imul(a ^ (a >>> 16), 0x7feb352d) >>> 0; a = Math.imul(a ^ (a >>> 15), 0x846ca68b) >>> 0; a = (a ^ (a >>> 16)) >>> 0;
    return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const NPP0 = 110; // Earth's yearly plant growth, Gt carbon (land + sea)
  const NPP_LAND = 2.1,
    NPP_SEA = 1.08; // growth scale factors (calibrated so the default world is Earth-like)

  function makeNoise(seed) {
    function h(x, y, z) {
      let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1440662683) ^ Math.imul(seed, 2246822519);
      n = Math.imul(n ^ (n >>> 13), 1274126177);
      n = Math.imul(n ^ (n >>> 15), 2246822519);
      return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
    }
    const s = t => t * t * (3 - 2 * t);
    return function (x, y, z) {
      const xi = Math.floor(x),
        yi = Math.floor(y),
        zi = Math.floor(z);
      const u = s(x - xi),
        v = s(y - yi),
        w = s(z - zi);
      const l = (a, b, t) => a + (b - a) * t;
      return l(
        l(l(h(xi, yi, zi), h(xi + 1, yi, zi), u), l(h(xi, yi + 1, zi), h(xi + 1, yi + 1, zi), u), v),
        l(l(h(xi, yi, zi + 1), h(xi + 1, yi, zi + 1), u), l(h(xi, yi + 1, zi + 1), h(xi + 1, yi + 1, zi + 1), u), v),
        w
      );
    };
  }

  const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
  /* build 108: a vm context has neither globalThis.Names nor require (t_icesea loads the modules that way), so naming is
   optional there and the syllable fallback is used rather than crashing at the first species */
  const names = () => (typeof globalThis.Names !== 'undefined' ? globalThis.Names : typeof require === 'function' ? require('./names.js') : null); /* build 75b */
  /* build 73: scratch arrays for the climate step, shared by every planet of a size and never saved */
  const SCRATCH = new Map();
  const scratch64 = (name, n) => { const key = name + n; let a = SCRATCH.get(key); if (!a) SCRATCH.set(key, (a = new Float64Array(n))); return a; };
  function hsl(h, s, l) {
    const f = n => {
      const k = (n + h / 30) % 12;
      return Math.round(255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1))));
    };
    return [f(0), f(8), f(4)];
  }
  const TROPIC_CLOUD = 0; /* how much brighter tropical storm clouds are than other clouds (calibrated against Earth) */
    const STORM = 0.6; /* build 55: storm-track rain (was 0.2): Earth's mid-latitude storm belts bring about as much rain as the subtropics' edges, not a third of it */
  const OLR0 = 200; /* outgoing longwave at 0 C before greenhouse, W/m2: 199.5 in build 55 after evaporative cooling and storm-track rain were added; back to 200 in build 56 after stronger tropical mixing, keeping the Earth-like world at 14 to 16 C (seeds 7, 12, 42) */
  const DIFF = 0.4; /* north-south heat transport (tried 0.26 to 0.4 in build 55: weaker transport froze the poles and, through ice, the whole world) */
  /* build 56: switches for the knockout tests (tests/knockouts.js), which compare a world with and without one system. Never set by the game. */
  const OFF = { plants: false, predators: false, fungi: false, trade: false, emissions: false, herds: false }; /* herds (build 63): true keeps the old animals, which never outgrow their food */
  const ET_COOL = 14; /* W/m2 carried off by evaporation from full, well-watered, warm plant cover (build 55). Set so evaporation offsets about half of the plants' albedo warming: in coupled climate models albedo dominates globally (removing forests cools the planet by about 1 K net), while evaporation cools the land locally. Life's net effect here: +1.0 to +1.4 C (it was +2.0 to +2.9 C without it). */
  const sstep = (a, b, x) => {
    const t = clamp((x - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  };

  /** How many people (a settled people's own, plus half of any speaking neighbours' who hold it too) it takes to keep a craft alive. Earlier crafts, and those later ones rest on, are never lost. */
  const KEEP_HANDS = { pottery: 25, herding: 30, reef: 50, wheel: 100, currents: 100, metal: 150, bronze: 150, iron: 150, teeth: 150, writing: 200, philosophy: 400 };
  /** A Float32Array kept as its non-zero entries only: { sp: 1, n, i: Uint16Array | Uint32Array, v: Float32Array }. */
function packArr(a) {
  if (!a || !a.length || a.sp) return a;
  let c = 0;
  for (let k = 0; k < a.length; k++) if (a[k] !== 0) c++;
  if (c * 6 >= a.length * 4) return a; /* dense: the whole array is smaller */
  const i = a.length < 65536 ? new Uint16Array(c) : new Uint32Array(c), v = new Float32Array(c);
  for (let k = 0, j = 0; k < a.length; k++) if (a[k] !== 0) { i[j] = k; v[j++] = a[k]; }
  return { sp: 1, n: a.length, i, v };
}
function unpackArr(p) {
  const a = new Float32Array(p.n);
  for (let j = 0; j < p.i.length; j++) a[p.i[j]] = p.v[j];
  return a;
}
class Planet {
    static DEMOG = false;
    _demog() {
      return Planet.DEMOG && !Planet.OFF_TOWNS ? globalThis.Demog || require('./demog.js') : null;
    }

    _canRetireAnimals(removals, cause) {
      const D = this._demog();
      return !D || removals.every(sp => !D.active(sp) || D.canRetire(sp, this.settlements, cause));
    }

    _retireAnimals(removals, cause) {
      const D = this._demog();
      if (!D) return true;
      const active = removals.filter(sp => sp.dem?.U != null);
      const towns = this.settlements;
      if (!this._canRetireAnimals(active, cause)) return false;
      const byId = new Map(this.animals.map(sp => [String(sp.id), sp]));
      const ids = new Set(active.map(sp => sp.id));
      for (const sp of active) {
        const { deaths } = D.retire(sp, towns, byId, cause);
        ledger().add(this, 'demographic-retirement', {
          text: sp.name + ' demographic retirement (' + cause + ')',
          p: sp.id, pn: sp.name, d: { deaths },
        });
      }
      for (let i = towns.length - 1; i >= 0; i--) {
        if (ids.has(towns[i].sp)) towns.splice(i, 1);
      }
      return true;
    }
    constructor(params, W, H) {
      this.W = W || 144;
      this.H = H || 72;
      this.p = Object.assign({}, DEFAULTS, params || {});
      this.rs = seedState(this.p.seed | 0);
      const N = (this.N = this.W * this.H);
      this.raw = new Float32Array(N); // raw terrain noise 0..1
      this.elev = new Float32Array(N); // metres relative to sea level
      this.T = new Float32Array(N); // sea-level-equivalent temperature, C
      this.Ts = new Float32Array(N); // surface temperature, C
      this.q = new Float32Array(N); // column water vapour, mm
      this.soil = new Float32Array(N); // soil moisture 0..1
      this.cloud = new Float32Array(N); // cloud fraction
      this.ice = new Float32Array(N); // snow / ice fraction
      this.albedo = new Float32Array(N); // top-of-atmosphere albedo
      this.veg = new Float32Array(N); // vegetation potential 0..1
      this.rain = new Float32Array(N); // annual rainfall, mm/yr (running)
      this.Tmean = new Float32Array(N); // annual mean surface T
      this.Tmin = new Float32Array(N);
      this.Tmax = new Float32Array(N);
      this.biome = new Uint8Array(N);
      this.flow = new Float32Array(N); // river discharge, m3/s
      this.down = new Int32Array(N); // cell each land cell drains into
      this.geoYears = 0;
      this.curV = new Float32Array(N); // ocean boundary current, + = toward the pole
      this.curU = new Int8Array(this.H); // ocean drift per latitude row, +1 = eastward
      this.upwell = new Float32Array(N); // cold nutrient-rich upwelling 0..1
      this.tide = new Float32Array(N); // tidal range on coasts, m
      this.species = []; // living plant lineages, each with its own cover map
      this.extinct = 0;
      this._spId = 0;
      this.plantTot = new Float32Array(N);
      this.settlements = [];
      this.abandoned = 0;
      this.sacked = 0;
      this.routes = [];
      this.owner = new Int16Array(N);
      this.fossil = 3000;
      this.burned = 0;
      this.emitRate = 0; // fossil carbon in the ground, billion tonnes: a guess at what a planet with a long history of life holds
      this.animals = [];
      this.aExtinct = 0;
      this.aGraze = new Float32Array(N);
      this.aPred = new Float32Array(N);
      this.animTot = new Float32Array(N);
      this.fungi = [];
      this.fExtinct = 0;
      this.fRot = new Float32Array(N);
      this.fMyco = new Float32Array(N);
      this.fPara = new Float32Array(N);
      this.fungTot = new Float32Array(N);
      this.edit = new Float32Array(N);
      this.rawBase = new Float32Array(N); // player terraforming, added on top of what the plates build
      this.artifacts = [];
      this.artHeat = new Float32Array(N);
      this.artMut = new Float32Array(N).fill(1);
      this.artRep = new Float32Array(N).fill(1);
      this.dust = 0; // ground covered by all plants, 0..1
      this.npp = new Float32Array(N); // yearly growth, kg carbon/m2 (the food base)
      this.biomass = new Float32Array(N); // standing plant mass, kg/m2
      this.plank = new Float32Array(N); // ocean plankton 0..1
      this.life = true;
      this._needSeed = true;
      this.windU = new Int8Array(this.H);
      this.windV = new Int8Array(this.H); // prevailing wind per latitude row
      this._accT = new Float32Array(N);
      this._accR = new Float32Array(N);
      this._mn = new Float32Array(N);
      this._mx = new Float32Array(N);
      this._tmp = new Float32Array(N);
      this.lat = new Float32Array(this.H);
      this.cosLat = new Float32Array(this.H);
      this.cosEdge = new Float32Array(this.H + 1);
      const dl = 180 / this.H;
      for (let j = 0; j < this.H; j++) {
        this.lat[j] = 90 - (j + 0.5) * dl;
        this.cosLat[j] = Math.cos(this.lat[j] * DEG);
      }
      for (let j = 0; j <= this.H; j++) this.cosEdge[j] = Math.max(0, Math.cos((90 - j * dl) * DEG));
      this.year = 0;
      this.step_ = 0;
      this.stats = {};
      this.generate();
    }

    /** Create the plates: where they sit, which carry continents, and how each one turns. */
    initPlates() {
      const seed = this.p.seed | 0;
      let rs = Math.imul(seed + 1, 2654435761) >>> 0;
      const rnd = () => {
        rs = (rs + 0x6d2b79f5) | 0;
        let t = Math.imul(rs ^ (rs >>> 15), 1 | rs);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
      const rv = () => {
        const y = 2 * rnd() - 1,
          a = 2 * Math.PI * rnd(),
          r = Math.sqrt(1 - y * y);
        return [r * Math.cos(a), y, r * Math.sin(a)];
      };
      const K = 8 + Math.floor(rnd() * 5),
        P = [];
      for (let n = 0; n < K; n++) P.push({ c0: rv(), pole: rv(), w: 0.4 + 0.6 * rnd(), cont: rnd() < 0.42, th: 0, U: new Float32Array(this.N) });
      P[0].cont = true;
      P[1].cont = false;
      P[2].cont = true;
      P[3].cont = false;
      const hot = [];
      for (let n = 3 + Math.floor(rnd() * 4); n > 0; n--) hot.push(rv());
      this._P = P;
      this._hot = hot;
      this._noise = makeNoise(seed);
      this._pend = 0;
    }

    /** Build the surface from the plates as they are now.
     *  Plate type sets continents and ocean floor. Colliding edges push up mountains that outlast the collision
     *  and slowly erode; spreading edges make ridges and rifts; fixed hotspots leave island chains on moving plates.
     *  dt = million years since the last build. */
    buildTerrain(dt, init) {
      const { W, H, N } = this,
        noise = this._noise,
        P = this._P,
        K = P.length,
        hot = this._hot;
      const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
      const rot = (p, k, th) => {
        const c = Math.cos(th),
          s = Math.sin(th),
          x = cross(k, p),
          d = (k[0] * p[0] + k[1] * p[1] + k[2] * p[2]) * (1 - c);
        return [p[0] * c + x[0] * s + k[0] * d, p[1] * c + x[1] * s + k[1] * d, p[2] * c + x[2] * s + k[2] * d];
      };
      for (const A of P) A.c = rot(A.c0, A.pole, A.th);
      this.plate = this.plate || new Uint8Array(N);
      this.bound = this.bound || new Uint8Array(N);
      this.volc = this.volc || new Float32Array(N);
      const gUp = 1 - Math.exp(-dt / 20);
      let vs = 0,
        va = 0;
      for (let j = 0; j < H; j++) {
        const la = this.lat[j] * DEG,
          py = Math.sin(la),
          r = Math.cos(la);
        for (let i = 0; i < W; i++) {
          const k = j * W + i,
            lo = ((i + 0.5) / W) * 2 * Math.PI,
            px = r * Math.cos(lo),
            pz = r * Math.sin(lo),
            p = [px, py, pz];
          // wobble the lookup point so plate edges are not straight lines
          const qx = px + 0.3 * (noise(px * 2.3 + 9, py * 2.3 + 9, pz * 2.3 + 9) - 0.5),
            qy = py + 0.3 * (noise(px * 2.3 + 31, py * 2.3 + 31, pz * 2.3 + 31) - 0.5),
            qz = pz + 0.3 * (noise(px * 2.3 + 57, py * 2.3 + 57, pz * 2.3 + 57) - 0.5);
          let i1 = 0,
            i2 = 0,
            d1 = -2,
            d2 = -2;
          for (let n = 0; n < K; n++) {
            const c = P[n].c,
              d = c[0] * qx + c[1] * qy + c[2] * qz;
            if (d > d1) {
              d2 = d1;
              i2 = i1;
              d1 = d;
              i1 = n;
            } else if (d > d2) {
              d2 = d;
              i2 = n;
            }
          }
          const d = Math.acos(clamp(d2, -1, 1)) - Math.acos(clamp(d1, -1, 1)); // 0 on the boundary
          const A = P[i1],
            B = P[i2];
          const va_ = cross(A.pole, p),
            vb_ = cross(B.pole, p);
          const vr = [A.w * va_[0] - B.w * vb_[0], A.w * va_[1] - B.w * vb_[1], A.w * va_[2] - B.w * vb_[2]];
          let nx = B.c[0] - A.c[0],
            ny = B.c[1] - A.c[1],
            nz = B.c[2] - A.c[2];
          const dn = nx * px + ny * py + nz * pz;
          nx -= dn * px;
          ny -= dn * py;
          nz -= dn * pz;
          const nl = Math.hypot(nx, ny, nz) || 1;
          const conv = (vr[0] * nx + vr[1] * ny + vr[2] * nz) / nl; // > 0: the two plates are colliding here
          const bw = Math.exp(-Math.pow(d / 0.16, 2)),
            bn = Math.exp(-Math.pow(d / 0.06, 2));
          // the crust's own texture travels with its plate
          const p0 = rot(p, A.pole, -A.th),
            off = 17 * i1;
          let f = 1.3,
            am = 1,
            sum = 0,
            tot = 0;
          for (let o = 0; o < 6; o++) {
            sum += am * noise(p0[0] * f + 11.3 * o + 50 + off, p0[1] * f + 7.7 * o + 50 + off, p0[2] * f + 3.1 * o + 50 + off);
            tot += am;
            am *= 0.52;
            f *= 2.05;
          }
          const base = A.cont ? 0.3 : -0.3,
            other = B.cont ? 0.3 : -0.3;
          let inst = 0,
            tgt = 0,
            vol = 0,
            bt = 0;
          if (conv > 0.15) {
            bt = 1;
            if (A.cont && B.cont)
              tgt += 0.6 * conv * bw; // continents collide: wide mountain belt
            else if (A.cont) {
              tgt += 0.5 * conv * bw;
              vol = conv * bw;
            } // ocean floor dives under a continent: coastal range, volcanoes
            else if (B.cont)
              inst -= 0.35 * conv * bn; // ... and a trench offshore
            else if (i1 > i2) {
              tgt += 0.55 * conv * bn;
              vol = conv * bn;
            } // ocean meets ocean: island arc
            else inst -= 0.3 * conv * bn;
          } else if (conv < -0.15) {
            bt = 2;
            if (A.cont) inst += 0.3 * conv * bw;
            else inst -= 0.12 * conv * bn; // rift valley, or mid-ocean ridge
            vol = -0.5 * conv * bn;
          } else bt = 3;
          for (const h of hot) {
            const a = Math.acos(clamp(h[0] * px + h[1] * py + h[2] * pz, -1, 1));
            if (a < 0.2) {
              const g = Math.exp(-Math.pow(a / 0.055, 2));
              tgt += 0.34 * g;
              vol += 1.5 * g;
            }
          }
          // uplift is remembered in the plate's own frame, so old ranges ride along and wear down
          const la0 = Math.asin(clamp(p0[1], -1, 1));
          let lo0 = Math.atan2(p0[2], p0[0]);
          if (lo0 < 0) lo0 += 2 * Math.PI;
          const k0 = Math.min(H - 1, Math.floor(((Math.PI / 2 - la0) / Math.PI) * H)) * W + (Math.floor((lo0 / (2 * Math.PI)) * W) % W);
          let U = A.U[k0];
          if (init) U = tgt;
          else if (tgt > U) U += (tgt - U) * gUp;
          else U += (tgt - U) * (1 - Math.exp((-dt * clamp(0.5 + this.rain[k] / 800, 0.5, 2.5)) / 60));
          A.U[k0] = U;
          this.rawBase[k] = base + (other - base) * 0.5 * Math.exp(-d / 0.07) + (sum / tot - 0.5) * 1.6 + inst + U;
          this.raw[k] = this.rawBase[k] + this.edit[k];
          this.plate[k] = i1;
          this.bound[k] = bn > 0.45 ? bt : 0;
          this.volc[k] = vol;
          vs += vol * r;
          va += r;
        }
      }
      this.plates = P.map(A => {
        const la = Math.asin(clamp(A.c[1], -1, 1)),
          lo = Math.atan2(A.c[2], A.c[0]),
          v = cross(A.pole, A.c);
        return {
          lat: la / DEG,
          lon: (lo / DEG + 360) % 360,
          cont: A.cont,
          east: A.w * (-Math.sin(lo) * v[0] + Math.cos(lo) * v[2]),
          north: A.w * (-Math.sin(la) * Math.cos(lo) * v[0] + Math.cos(la) * v[1] - Math.sin(la) * Math.sin(lo) * v[2])
        };
      });
      this.volcRaw = vs / va;
      this.p.volcanism = clamp(Math.pow(vs / va / VOLC0, 0.6) * this.p.core, 0.02, 4); // CO2 output follows plate-edge activity and core heat
    }

    /** Deep time: plates turn, the core cools. Rebuilds the surface once the plates have moved enough to matter. */
    tectonics() {
      const p = this.p;
      if (!(p.geo > 0)) return;
      const dM = p.geo / 1e6;
      this.p.core *= Math.exp(-dM / 3600);
      for (const A of this._P) A.th += A.w * 0.6 * DEG * this.p.core * dM;
      this._pend += dM;
      if (this._pend * 0.6 * this.p.core >= 0.5) {
        this.buildTerrain(this._pend, false);
        this.setSeaLevel();
        this._pend = 0;
        this.rebuilds = (this.rebuilds || 0) + 1;
      }
    }

    generate() {
      if (!this._canRetireAnimals(this.animals, 'cleared')) return;
      const { W, H, N } = this;
      this.rain.fill(800);
      this.edit.fill(0);
      this.artifacts = [];
      this.rebuildArtifacts();
      this.dust = 0;
      this.events = [];
      this.npp.fill(0);
      this.biomass.fill(0);
      this.plank.fill(0);
      this.plantTot.fill(0);
      this.extinct = 0;
      this.fExtinct = 0;
      this._spId = 0;
      this.fRot.fill(0);
      this.fMyco.fill(0);
      this.fPara.fill(0);
      this.fungTot.fill(0);
      this.aExtinct = 0;
      this.aGraze.fill(0);
      this.aPred.fill(0);
      this.animTot.fill(0);
      this.foundFlora();
      this.foundFungi();
      this.foundAnimals();
      /* Build 64b (Brendan, 26 Nov 2026): a new world does not get all its life at once. Only plankton lives in its sea at first; plants creep
         ashore, fungi follow them, grazers appear in the sea, then hunters, and only then do animals walk out onto land (plant eaters, omnivores,
         then hunters), each step waiting until the one before has taken hold (succession()). Planet.OFF_SUCCESSION gives the old start. */
      if (!Planet.OFF_SUCCESSION) {
        this.species = [];
        this.fungi = [];
        this.animals = [];
        this._needSeed = this._needSeedF = this._needSeedA = false;
        this.succ = { stage: 0, at: 0 };
      }
      this.initPlates();
      this.buildTerrain(0, true);
      this.setSeaLevel();
      for (let j = 0; j < H; j++)
        for (let i = 0; i < W; i++) {
          const k = j * W + i;
          this.T[k] = 28 - 45 * Math.pow(Math.sin(this.lat[j] * DEG), 2);
          this.q[k] = 15;
          this.soil[k] = 0.5;
          this.cloud[k] = 0.55;
          this.veg[k] = 0.4;
          this.rain[k] = 800;
          this._mn[k] = 1e9;
          this._mx[k] = -1e9;
          this._accT[k] = 0;
          this._accR[k] = 0;
          this.Tmean[k] = this.Tmin[k] = this.Tmax[k] = this.T[k];
        }
      this.year = 0;
      this.step_ = 0;
      this.geoYears = 0;
      this.flow.fill(0);
      if (!Planet._restoring) this.spinUp();
    }

    /** Recompute elevations so that `p.ocean` of the surface area is under water. */
    setSeaLevel(fromIce) {
      this._seaLevelElev(fromIce);
      this.routeRivers();
      this.routeCurrents();
      this.computeTides();
      this.settleLife();
    }
    /** Heights from the sea's level (the first part of setSeaLevel). */
    _seaLevelElev(fromIce) {
      const { W, H, N } = this;
      const idx = Array.from({ length: N }, (_, k) => k).sort((a, b) => this.raw[a] - this.raw[b]);
      let total = 0;
      for (let j = 0; j < H; j++) total += this.cosLat[j] * W;
      let acc = 0,
        level = 0;
      const target = clamp(this.p.ocean, 0, 1) * total;
      for (let n = 0; n < N; n++) {
        acc += this.cosLat[(idx[n] / W) | 0];
        level = this.raw[idx[n]];
        if (acc >= target) break;
      }
      const hi = this.raw[idx[N - 1]],
        lo = this.raw[idx[0]];
      if (this.p.ocean <= 0) level = lo - 0.05; // a dry world: the lowest basin floor sits just above where a sea would start
      const prevLevel = this._level;
      this._level = level;
      /* build 56: when ice sheets move the sea, land keeps its heights from the natural shore and shifts by exactly the change; before, the whole height
         curve was redrawn from the new shore, so a 120 m fall raised mid-height land by hundreds of metres, froze tropical highlands and held an ice age in
         place after its cause was gone. The player's ocean slider and new terrain still redraw it (they set the natural shore). */
      if (fromIce && this._levelRef === undefined) this._levelRef = prevLevel !== undefined ? prevLevel : level; /* the natural shore, kept from the first time ice moves the sea (not written otherwise, so a loaded world is unchanged) */
      else if (!fromIce && this._levelRef !== undefined) this._levelRef = level;
      const ref = this._levelRef === undefined ? level : this._levelRef, shift = fromIce ? -(this.seaLevelM || 0) : 0;
      for (let k = 0; k < N; k++) {
        const e = this.raw[k];
        if (e <= level) { this.elev[k] = -Math.pow(Math.min(1, (level - e) / Math.max(1e-6, level - lo)), 0.8) * 7000; continue; }
        if (!fromIce || ref === level) { this.elev[k] = Math.pow((e - level) / Math.max(1e-6, hi - level), 2.2) * this.p.relief + 1; continue; }
        this.elev[k] = e > ref
          ? Math.max(1, Math.pow((e - ref) / Math.max(1e-6, hi - ref), 2.2) * this.p.relief + 1 + shift)
          : 1 + Math.max(0, shift) * (e - level) / Math.max(1e-6, ref - level); /* sea floor laid bare: from the shore up to the old coast */
      }
    }
    /** After the shoreline moves, nothing is left standing in the wrong medium: no land plants under water, no fish on dry ground. */
    settleLife() {
      const N = this.N,
        el = this.elev;
      for (const sp of this.species || []) for (let k = 0; k < N; k++) if (el[k] <= 0) sp.cover[k] = 0;
      for (const sp of this.fungi || []) for (let k = 0; k < N; k++) if (el[k] <= 0) sp.cover[k] = 0;
      for (const sp of this.animals || []) for (let k = 0; k < N; k++) if (el[k] > 0 !== sp.land) sp.cover[k] = 0;
    }

    set(name, value) {
      this.p[name] = value;
      if (name === 'seed') {
        /* build 102: a new seed is a new world: every field is rebuilt as a fresh planet would have it (before, wars, history, the sea's baseline,
           mines dug and more were carried over from the old one). Page settings (sliced, splitSteps) are kept. */
        const keep = { sliced: this.sliced, splitSteps: this.splitSteps }, q = new Planet(Object.assign({}, this.p, { seed: value | 0 }), this.W, this.H);
        for (const k of Object.keys(this)) delete this[k];
        Object.assign(this, q);
        for (const k in keep) if (keep[k] !== undefined) this[k] = keep[k];
      } else if (name === 'ocean' || name === 'relief') this.setSeaLevel();
      else if (name === 'day') this.routeCurrents();
      else if (name === 'moonMass' || name === 'moonDist') this.computeTides();
      else if (name === 'core') this.p.volcanism = clamp(Math.pow(this.volcRaw / VOLC0, 0.6) * value, 0.02, 4);
    }

    /** Daily-mean top-of-atmosphere sunlight at a latitude, W/m2. */
    insolation(latDeg, decl, S) {
      const ph = latDeg * DEG,
        c = -Math.tan(ph) * Math.tan(decl);
      const h0 = c >= 1 ? 0 : c <= -1 ? Math.PI : Math.acos(c);
      return Math.max(0, (S / Math.PI) * (h0 * Math.sin(ph) * Math.sin(decl) + Math.cos(ph) * Math.cos(decl) * Math.sin(h0)));
    }

    /** Greenhouse offset to outgoing longwave, W/m2 (bigger = warmer). */
    greenhouse() {
      const p = this.p,
        P = Math.max(0.003, p.pressure);
      const co2 = 5.35 * Math.log((p.co2 * P + 1) / 281); /* build 55: what traps heat is the amount of CO2 in the air column, its share times the air's weight: 9% of a 10 bar sky is 30 times Earth's 0.03% of 1 bar per unit... not the share alone */
      const ch4 = 0.036 * (Math.sqrt(p.ch4 * 1000) - Math.sqrt(700));
      const press = 24 * Math.log(P);
      /* build 55: the moist greenhouse. Earth's water-vapour feedback is built into the cooling slope B, but past about 25 C global mean the air holds
         so much water that vapour's greenhouse grows faster than the planet can shed heat (towards a runaway, as on early Venus). Needs open water and air. */
      const tg = this.stats && isFinite(this.stats.meanT) ? this.stats.meanT : 15,
        wet = clamp(p.ocean * 3, 0, 1) * (P > 0.006 ? clamp(P / 0.3, 0, 1) : 0),
        moist = wet * Math.min(160, 1.4 * Math.max(0, tg - 25) * (1 + Math.max(0, tg - 25) / 40));
      return co2 + ch4 + press + moist - (this.mark ? this.mark.f : 0); /* build 85: smoke from the peoples' fires shades the ground (mark.js; 0 until it matters) */
    }

    step() {
      /* build 81: on a page that asks for it (splitSteps), a step with last year's work in it comes in two calls: the work, then the climate.
         The order is the same, so the world is the same; the clock (clock.js) counts the step when both are done, and can draw a frame between. */
      if (this.sliced && this.splitSteps && !this._half && this._job && this._job.length) { this._jobStep(); this._half = 1; return false; }
      if (this._half) delete this._half;
      else if (this._job && this._job.length) this._jobStep(); /* one stage (or slice) of last year's work, then this step's climate */
      const { W, H, N, p } = this;
      const frac = (this.step_ % STEPS_PER_YEAR) / STEPS_PER_YEAR;
      const L = 2 * Math.PI * frac; // 0 = northern spring equinox
      const decl = Math.asin(Math.sin(p.tilt * DEG) * Math.sin(L));
      const S = p.solar * Math.pow(1 + p.ecc * Math.cos(L - 283 * DEG), 2) * (1 - 0.25 * this.dust);
      this.dust *= 0.985; // comet dust dims the sun for a year or two
      this.decl = decl;
      const P = Math.max(0.003, p.pressure);
      const A = OLR0 - this.greenhouse() - 3 * (p.core - 1),
        B = 2.09; // a hotter interior warms the surface slightly
      const rayleigh = clamp(0.02 * P, 0, 0.25),
        liquidAir = P > 0.006 ? clamp(P / 0.3, 0, 1) : 0; /* transpiration needs air to breathe into */
      const C_LAND = 1.6e7 + 1.0e7 * Math.min(P, 10), /* build 55: ground plus the air above it (about 1e7 J/m2/K per bar): thin air swings hot and cold, thick air damps it (Earth: 2.6e7 as before) */
        C_OCEAN = 2.0e8 * (this._spin || 1); // the spin-up runs with a shallow sea so the climate settles in a few years
      const T = this.T,
        Ts = this.Ts,
        tmp = this._tmp;
      let sumQ = 0,
        sumASR = 0;

      // 1. radiation
      for (let j = 0; j < H; j++) {
        const Q0 = p.locked ? 0 : this.insolation(this.lat[j], decl, S),
          cw = this.cosLat[j], clat = Math.cos(this.lat[j] * DEG);
        for (let i = 0; i < W; i++) {
          const k = j * W + i,
            land = this.elev[k] > 0;
          const ts = T[k] - (land ? (6.5 * this.elev[k]) / 1000 : 0) + this.artHeat[k];
          let as, ice, et = 0;
          const sa = p.surfaceAlbedo === undefined ? 1 : p.surfaceAlbedo; /* the surface albedo slider brightens or darkens bare ground and open sea; snow and ice keep their own whiteness */
          if (land) {
            ice = sstep(0, -12, ts) * clamp(this.rain[k] / 120, 0.1, 1);
            let bare = (0.31 - 0.085 * this.veg[k]) * sa;
            if (this.land0 && !this.land0[k]) bare = Math.min(bare, 0.16 * sa); /* sea floor the falling sea has just laid bare is wet mud and marsh, dark until it dries and greens */
            as =
              bare +
              (0.58 - 0.1 * this.veg[k] - bare) *
                ice; /* full plant cover is a mix of grass and forest, albedo about 0.22; at the old 0.14 (dense forest everywhere) the plant feedback warmed the default world 7 C over two centuries */
            et = ET_COOL * this.veg[k] * clamp(this.rain[k] / 700, 0, 1) * clamp(ts / 15, 0, 1) * (1 - ice) * liquidAir; /* build 55: plants pull water from the soil and breathe it out; evaporating it carries heat away from the ground. Real climate models find a fully green world's land about 1.2 K cooler on average than a desert world's (Kleidon, Fraedrich and Heimann 2000), despite the darker leaves. */
          } else {
            ice = sstep(-2, -5, ts);
            as = 0.07 * sa + (0.5 - 0.07 * sa) * ice;
          } /* sea ice forms near -2 and closes over by -5 (real sea water freezes at about -1.8 C) */
          this.ice[k] = ice;
          const ac = clamp(this.cloud[k] * p.cloudAlbedo * (1 + TROPIC_CLOUD * sstep(16, 28, ts)) + rayleigh, 0, 0.9); /* deep tropical storm clouds are thicker and brighter than the thin clouds of cooler skies */
          const al = 1 - (1 - ac) * (1 - as);
          this.albedo[k] = al;
          const Q = p.locked ? S * Math.max(0, clat * Math.cos(((i + 0.5) / W - 0.5) * 2 * Math.PI)) : Q0; /* locked: the sun stands still over longitude 0 */
          const asr = Q * (1 - al);
          sumQ += Q * cw;
          sumASR += asr * cw;
          const C = land ? C_LAND : C_OCEAN;
          const a = A - 18 * (this.cloud[k] - 0.6);
          T[k] = (T[k] + (DT / C) * (asr - a - et)) / (1 + (DT * B) / C);
        }
      }

      // 2. heat transport: implicit north-south diffusion, then east-west mixing
      const dphi = Math.PI / H,
        Dk = (DIFF * Math.pow(P, 0.6) * clamp(Math.sqrt(p.day / 24), 0.35, 2.5)) / (dphi * dphi);
      const cp = this._cp || (this._cp = new Float64Array(H)),
        dp = this._dp || (this._dp = new Float64Array(H));
      /* build 73: each tile's heat capacity and its inverse, found once a step (the same numbers the loops below worked out tile by tile) */
      const elevA = this.elev, Carr = scratch64('C', N), iCarr = scratch64('iC', N); /* scratch, not part of the planet (a field on it would be saved) */
      for (let k = 0; k < N; k++) { const C = elevA[k] > 0 ? C_LAND : C_OCEAN; Carr[k] = C; iCarr[k] = 1 / C; }
      for (let i = 0; i < W; i++) {
        for (let j = 0; j < H; j++) {
          const k = j * W + i,
            C = Carr[k];
          const r = (Dk * DT) / (C * this.cosLat[j]);
          const a = j > 0 ? -r * this.cosEdge[j] : 0,
            c = j < H - 1 ? -r * this.cosEdge[j + 1] : 0,
            b = 1 - a - c;
          const m = j > 0 ? b - a * cp[j - 1] : b;
          cp[j] = c / m;
          dp[j] = (T[k] - (j > 0 ? a * dp[j - 1] : 0)) / m;
        }
        T[(H - 1) * W + i] = dp[H - 1];
        for (let j = H - 2; j >= 0; j--) T[j * W + i] = dp[j] - cp[j] * T[(j + 1) * W + i];
      }
      const airMix = Math.min(1, Math.pow(P, 0.6));
      const tropMix = this._tropMix || (this._tropMix = Float32Array.from(this.lat, l => 1 + 2 * Math.exp(-Math.pow(l / 22, 2)))); /* build 56: tropical air evens out east-west contrasts fast (on Earth the tropical upper air is nearly one temperature): three times the mixing at the equator, fading by 30 degrees. Without it a snowed-over tropical plain could hold itself frozen. */
      for (let pass = 0; pass < 4; pass++) {
        tmp.set(T);
        for (let j = 0; j < H; j++) {
          const rowF = 0.3 * airMix * tropMix[j], row = j * W;
          for (let i = 0; i < W; i++) {
            const k = row + i,
              ke = row + ((i + 1) % W);
            const f = (rowF / (iCarr[k] + iCarr[ke])) * (tmp[ke] - tmp[k]); /* build 55: air carries this heat, so thin air carries less */
            T[k] += f / Carr[k];
            T[ke] -= f / Carr[ke];
          }
        }
      }
      // ocean currents carry heat: drift along the wind, warm water poleward on one side of a basin, cold water back on the other
      tmp.set(T);
      for (let j = 0; j < H; j++) {
        const u = this.curU[j],
          eq = this.lat[j] > 0 ? 1 : -1;
        for (let i = 0; i < W; i++) {
          const k = j * W + i;
          if (this.elev[k] > 0) continue;
          const open = 1 - this.ice[k],
            v = this.curV[k];
          if (v !== 0) {
            const js = clamp(v > 0 ? j + eq : j - eq, 0, H - 1),
              ks = js * W + i;
            if (this.elev[ks] <= 0) T[k] += 0.45 * Math.min(1, Math.abs(v)) * open * (tmp[ks] - tmp[k]);
          }
          const ku = j * W + ((i - u + W) % W);
          if (this.elev[ku] <= 0) T[k] += 0.2 * open * (tmp[ku] - tmp[k]);
          T[k] -= 0.02 * this.upwell[k] * open;
        }
      }
      for (let k = 0; k < N; k++) Ts[k] = T[k] - (this.elev[k] > 0 ? (6.5 * this.elev[k]) / 1000 : 0) + this.artHeat[k]; // artifacts warm or chill their surroundings directly

      // 3. water cycle
      const liquid = P > 0.006 ? clamp(P / 0.3, 0.1, 1) : 0;
      const itcz = clamp((0.55 * decl) / DEG, -35, 35);
      const q = this.q,
        SUB = 8;
      const hc = p.locked ? 90 : clamp(30 * Math.sqrt(p.day / 24), 8, 90); // width of one circulation cell, degrees (a locked world turns once a year: one great cell)
      const rstep = this._rs || (this._rs = new Float32Array(N));
      rstep.fill(0);
      const ws = this._ws || (this._ws = new Float32Array(N));
      for (let k = 0; k < N; k++) ws[k] = 30 * Math.exp(0.064 * (clamp(Ts[k], -60, 55) - 15));
      // warm air holds about 6.5% more water per degree, but rain rises only 2 to 3% per degree on Earth: the air can shed only so much heat by raining.
      // So evaporation is scaled down as the whole planet warms (by last year's mean), which brings rain to about 3% per degree
      const tg = this.stats && isFinite(this.stats.meanT) ? this.stats.meanT : 15,
        evK = clamp(Math.exp(-0.06 * (tg - 15)), 0.25, 2);
      /* build 73: the arrays and the constants of the loop below read once, not on every tile (the same arithmetic, in the same order) */
      const elev = this.elev, soil = this.soil, veg = this.veg, iceA = this.ice, rRate = p.rainRate || 1, rSq = Math.sqrt(p.rainArea || 1);
      for (let s = 0; s < SUB; s++) {
        tmp.set(q);
        for (let j = 0; j < H; j++) {
          const rel = this.lat[j] - itcz,
            a = Math.abs(rel),
            sg = rel >= 0 ? 1 : -1;
          // prevailing winds: trades / westerlies / polar easterlies
          // wind belts alternate every `hc` degrees: trades, westerlies, polar easterlies, ...
          const band = Math.floor(Math.min(a, 89.9) / hc),
            u = band % 2 === 0 ? -1 : 1,
            v = band % 2 === 0 ? -sg : sg;
          if (s === 0) {
            this.windU[j] = u;
            this.windV[j] = v;
          }
          const jv = s % 3 === 0 ? clamp(j + v, 0, H - 1) : j; // row the air came from (j grows southward)
          const wI = Math.max(5, (8 * hc) / 30);
          let eff = 0.05 + 0.62 * Math.exp(-(a / wI) * (a / wI)),
            sink = 1;
          for (let n = 0; n < 4; n++) {
            const cs = (0.83 + 2 * n) * hc,
              cf = (1.67 + 2 * n) * hc;
            if (cs < 92) sink -= 0.85 * Math.exp(-Math.pow((a - cs) / (0.3 * hc), 2));
            if (cf < 88) eff += STORM * Math.exp(-Math.pow((a - cf) / (0.43 * hc), 2)); /* fronts and storms where warm and cold air meet (Earth: the westerly storm tracks, 40 to 60 degrees) */
          }
          sink = Math.max(0.1, sink);
          if (p.rainArea !== undefined && p.rainArea !== 1) sink = clamp(1 - (1 - sink) * Math.pow(1 / p.rainArea, 0.8), 0.05, 1);
          const es = eff * sink, ev0 = 0.2 * evK, row = j * W, rowU = jv * W;
          for (let i = 0; i < W; i++) {
            const k = row + i,
              ku = rowU + ((i - u + W) % W);
            let w = 0.75 * tmp[ku] + 0.25 * tmp[k];
            const wsat = ws[k], ek = elev[k];
            const land = ek > 0,
              rr = w / wsat,
              rh = rr < 0 ? 0 : rr > 1.5 ? 1.5 : rr;
            // evaporation
            let ev = ev0 * wsat * Math.max(0, 1 - rh) * liquid;
            if (land) {
              const so = soil[k];
              ev *= 0.75 * so * (0.4 + 0.6 * veg[k]) * (1 - iceA[k]);
              ev = Math.min(ev, so * 150);
              soil[k] = so - ev / 150;
            } else ev *= 1 - iceA[k];
            w += ev;
            // rain: large-scale uplift + mountains + supersaturation
            const hu = Math.max(0, elev[ku]),
              hk = Math.max(0, ek);
            const oro = hk > hu ? 1 + Math.min(4, (hk - hu) / 350) : 1 / (1 + (hu - hk) / 500);
            const f = es * oro * 0.5 * rRate * Math.min(1, (w / wsat) * 1.6 * rSq);
            let pr = w * (f < 0 ? 0 : f > 0.9 ? 0.9 : f);
            if (w - pr > wsat) pr = w - wsat;
            w -= pr;
            q[k] = w;
            rstep[k] += pr;
            if (land) { const sn = soil[k] + pr / 150; soil[k] = sn < 0 ? 0 : sn > 1 ? 1 : sn; }
          }
        }
      }

      // 4. clouds, yearly statistics
      { /* build 73: arrays read once (the same arithmetic) */
        const cloud = this.cloud, rain = this.rain, accT = this._accT, accR = this._accR, mn = this._mn, mx = this._mx, lq = Math.min(1, liquid * 1.2);
        for (let k = 0; k < N; k++) {
          const wsat = ws[k], rs = rstep[k], ts = Ts[k];
          const ct = clamp(0.2 + 0.42 * clamp(q[k] / wsat, 0, 1) + 0.38 * (1 - Math.exp(-rs / 22)), 0, 0.95) * lq;
          cloud[k] += 0.3 * (ct - cloud[k]);
          rain[k] += (rs * STEPS_PER_YEAR - rain[k]) * (2 / STEPS_PER_YEAR);
          accT[k] += ts;
          accR[k] += rs;
          if (ts < mn[k]) mn[k] = ts;
          if (ts > mx[k]) mx[k] = ts;
        }
      }
      this.planetAlbedo = sumQ > 0 ? 1 - sumASR / sumQ : 0;
      this.step_++;
      if (this.step_ % STEPS_PER_YEAR === 0) {
        if (this._spin) this.spinYear();
        else this.endYear();
      }
      return true;
    }

    /** A year of climate only, used while the planet is being made. */
    spinYear() {
      const N = this.N;
      for (let k = 0; k < N; k++) {
        this.Tmean[k] = this._accT[k] / STEPS_PER_YEAR;
        this.Tmin[k] = this._mn[k];
        this.Tmax[k] = this._mx[k];
        this.rain[k] = this._accR[k];
        this._accT[k] = 0;
        this._accR[k] = 0;
        this._mn[k] = 1e9;
        this._mx[k] = -1e9;
      }
      if (this.life && this.species.length) this.growPlants(true);
      /* the plants settle with the climate, so their darkening is part of the balance */ this.computeStats();
    }
    /** Let the climate settle before anyone sees the planet: three years with a sea a quarter as deep (about 12 real years of settling). Costs about 0.6 s on a desktop.
     *  Without this the default world warmed 3 C and lost half its ice in its first years with nothing changed. */
    spinUp() {
      this._spin = 0.25;
      for (let s = 0; s < 3 * STEPS_PER_YEAR; s++) this.step();
      this._spin = 0;
      this.step_ = 0;
    }
    /** The year's work as a list of stages. Rebuilt from (sliced, number of animal lineages) so a save made mid-year can carry on exactly. */
    _yearStages(sliced, nm, v) {
      if (!sliced || (v !== 61 && v !== 62)) return this._yearStages60(sliced, nm);
      /* Build 61 (the page): town life in segments, the year's end in pieces, and pieces with nothing to do this year run in the same step as
         the piece before them (`free`), so the year still fits its 48 steps. Off the page the year runs as before (_yearStages60), unchanged. */
      const G = mk => ({ mk, gen: () => mk(null) }),
        free = (f, test) => ((f.free = test), f),
        sea = () => !this._seaMove;
      return [
        G(r => this.growPlantsGen(r)),
        G(r => this.growFungiGen(r)),
        ...Array.from({ length: nm }, (_, i) => free(() => this.growMinds(i, nm), () => !this._mindsDue(i, nm))),
        G(r => this.growAnimalsGen(false, true, r)),
        v === 62 ? G(() => this._settlementDemography()) : () => {
          for (const a of this.animals) a.air = (this.p.o2 * Math.max(0.003, this.p.pressure)) / 100;
          this.growCulture();
          this.growSettlements();
        },
        G(r => this.growCivilGen(r)),
        () => {
          this.rivers();
          this.carbon();
          this.artifactsYear();
          this.naturalImpacts();
          this.orbitDrift();
          this.tectonics();
        },
        () => this.classify(),
        () => { this._seaMove = this.iceSeaA() ? 1 : 0; },
        free(() => { if (this._seaMove) this._seaLevelElev(true); }, sea),
        free(() => { if (this._seaMove) this.routeRivers(); }, sea),
        free(() => { if (this._seaMove) this.routeCurrents(); }, sea),
        free(() => { if (this._seaMove) { this.computeTides(); this.settleLife(); } }, sea),
        free(() => { if (this._seaMove) this.iceSeaB(); }, sea),
        () => {
          delete this._seaMove;
          this.computeStats();
          this.recordYear();
        }
      ];
    }
    /** Does any of this part's lineages put its brain to the test this year? (the same rule growMinds uses) */
    _mindsDue(part, parts) {
      const yrs = Math.max(1, this.p.geo || 0);
      for (const [idx, sp] of this.animals.entries()) {
        if (parts && idx % parts !== part) continue;
        if (!sp.brain) continue;
        if (yrs < 20 && (this.stepIndex() + sp.id) % Math.round(20 / yrs) !== 0) continue;
        return true;
      }
      return false;
    }
    /** The year's work as it was laid out up to build 60: still used off the page, and to finish a year that a build 60 save stopped part-way through. */
    _yearStages60(sliced, nm) {
      const G = mk => ({ mk, gen: () => mk(null) }); /* a stage done in segments (a generator); mk(resume) starts it part-way after a load */
      return [
        sliced ? G(r => this.growPlantsGen(r)) : () => this.growPlants(),
        sliced ? G(r => this.growFungiGen(r)) : () => this.growFungi(),
        ...(sliced ? Array.from({ length: nm }, (_, i) => () => this.growMinds(i, nm)) : []), /* one lineage's brain a frame */
        sliced ? G(r => this.growAnimalsGen(false, true, r)) : () => this.growAnimals(false, false),
        () => {
          for (const a of this.animals) a.air = (this.p.o2 * Math.max(0.003, this.p.pressure)) / 100;
          this.growCulture();
          if (this.dem && this._demog()) {
            for (const tick of this._settlementDemography(true)) { /* drain synchronous work */ }
          } else this.growSettlements();
        },
        () => this.growCivil(),
        () => {
          this.rivers();
          this.carbon();
          this.artifactsYear();
          this.naturalImpacts();
          this.orbitDrift();
          this.tectonics();
          this.classify();
          this.iceSea();
          this.computeStats();
          this.recordYear();
        }
      ];
    }
    /** Build 58: a short record of the last 40 years, kept by the simulation itself so the Story strip and every "Why?" can point at numbers that
     *  were really recorded (and say "no clear cause recorded" when they were not). Saved with the world. */
    recordYear() {
      const D = this._demog();
      if (D) D.assertStocks(new Map(this.animals.map(sp => [String(sp.id), sp])), this.settlements);
      const s = this.stats || {}, H = this.hist || (this.hist = []), names = this.histNames || (this.histNames = {});
      const r1 = v => Math.round(v * 10) / 10 + 0, r3 = v => Math.round(v * 1000) / 1000 + 0; /* + 0: never -0 (a save writes it as 0, so a loaded world would hash differently; build 85) */
      const a = {}, pl = {}, f = {}, t = {};
      for (const sp of this.animals || []) { a[sp.id] = [Math.round(sp.pop || 0), r3(sp.share || 0)]; names['a' + sp.id] = sp.name; (this.histDiet || (this.histDiet = {}))[sp.id] = { diet: sp.diet, land: !!sp.land }; }
      for (const sp of this.species || []) { pl[sp.id] = r3(sp.share || 0); names['p' + sp.id] = sp.name; }
      for (const sp of this.fungi || []) { f[sp.id] = r3(sp.share || 0); names['f' + sp.id] = sp.name; }
      let people = 0;
      for (const st of this.settlements || []) { people += st.size || 0; t[st.id] = [Math.round(st.size || 0), r3(st.nppMean || 0), st.famines || 0, Math.round(this.rain[st.k] || 0), r1(this.Tmean[st.k] || 0), Math.round(st.hungerDead || 0), Math.round(st.dzDeadYr || 0)]; names['t' + st.id] = st.name; }
      H.push({ y: this.year - this.yearStep() /* build 102: the year just lived (the calendar has already moved on) */, geo: this.geoYears || 0, T: r1(s.meanT || 0), ice: r3(s.ice || 0), rain: Math.round(s.rain || 0), landRain: Math.round(s.landRain || 0), plants: r3(s.plantCover || 0), pop: Math.round(s.animalPop || 0),
        co2: Math.round(this.p.co2), sea: this.seaLevelM || 0, dust: r3(this.dust || 0), wars: (this.wars || []).filter(w => !w.ended).length, towns: (this.settlements || []).length, people: Math.round(people), burned: Math.round(this.burned || 0), a, pl, f, t });
      if (H.length > 40) H.splice(0, H.length - 40); if (this.histDiet && Object.keys(this.histDiet).length > 200) { const keep = new Set(); for (const e of H) for (const id in e.a) keep.add(+id); for (const id in this.histDiet) if (!keep.has(+id)) delete this.histDiet[id]; }
    }
    /** After a restore: rebuild the waiting part of the year's work from _jd. */
    _resumeJob() {
      const d = this._jd;
      if (!d || d.i >= d.n) { this._job = null; this._jd = null; return; }
      const st = this._yearStages(!!d.sl, d.nm, d.v);
      if (st.length !== d.n) throw new Error('year work does not match the save');
      const h = st[d.i];
      if (d.gy && h && h.mk) h.gen = () => h.mk({ y: d.gy, mature: d.mature, iters: d.iters, soc: d.soc }); /* carry on part-way through the stage that was running */
      this._job = st.slice(d.i);
    }
    endYear() {
      const N = this.N;
      for (let k = 0; k < N; k++) {
        this.Tmean[k] = this._accT[k] / STEPS_PER_YEAR;
        this.Tmin[k] = this._mn[k];
        this.Tmax[k] = this._mx[k];
        this.rain[k] = this._accR[k];
        this._accT[k] = 0;
        this._accR[k] = 0;
        this._mn[k] = 1e9;
        this._mx[k] = -1e9;
      }
      this.year += this.yearStep(); /* build 101: one clock. At the history paces (2 to 30 years a step) the year counts the years that pass, so every 'within 30 years' means 30 years; deep time stays a step a year (an approximation mode) */
      if (this._job && this._job.length) this.flushYear();
      if (this.succ) this.succession(); /* build 57: last year's work not yet done is finished first (before, it was dropped when the new year's work replaced it) */
      const v = this._demog() ? 62 : 61;
      if (v === 62) this.dem = { job: (this.dem?.job || 0) + 1, sub: 0, span: this.yearStep(), prepared: false };
      const nm = Math.max(1, this.animals.length), stages = this._yearStages(this.sliced, nm, v);
      if (this.sliced) { this._job = stages; this._jd = { i: 0, n: stages.length, nm, sl: 1, gy: 0, mature: null, v }; } /* where the year's work stands, kept so a save can resume it exactly (build 53) */
      else {
        this._jd = null; /* off the page: each stage timed, so a slow year shows which part was slow (this.stageMs, milliseconds summed over years) */
        const names = ['plants', 'fungi', 'animals', 'culture', 'civil', 'world'], now = typeof performance !== 'undefined' ? () => performance.now() : () => Date.now();
        if (!this.stageMs) this.stageMs = {};
        stages.forEach((f, i) => { const t0 = now(); f(); const nm = names[i] || 'stage' + i; this.stageMs[nm] = (this.stageMs[nm] || 0) + (now() - t0); });
      }
    }
    /** Water locked up in ice sheets on land comes out of the sea (Brendan, 26 Nov 2026: albedo up, colder, ice spreads, the sea falls; and back).
     *  Sea ice floats and changes nothing. Scale from Earth: at the last glacial maximum ice sheets covered about 5% more of the planet and the sea
     *  stood about 120 m lower, laying bare continental shelves over roughly 3% of the surface. So each unit of land-ice area (as a share of the
     *  whole planet) takes ICE_SEA of a unit of sea area away, and moves the sea by about 2,400 m per unit (120 m per 5%).
     *  The first year only sets the baseline, so an old save or a fresh world keeps its coasts until the ice actually changes. */
    /** Ice sheets and the sea, in two halves (build 61) so the page can spread the shoreline's redrawing over several steps. Off the page it runs as one. */
    iceSea() {
      if (!this.iceSeaA()) return;
      this.setSeaLevel(true);
      this.iceSeaB();
    }
    /** The first half: how much ice, and where the sea should stand. True when the shoreline has to move. */
    iceSeaA() {
      const { W, H } = this, cw = this.cosLat;
      let a = 0, ice = 0;
      if (!this.land0 || this.land0.length !== this.N) { this.land0 = new Uint8Array(this.N); for (let k = 0; k < this.N; k++) this.land0[k] = this.elev[k] > 0 ? 1 : 0; }
      for (let j = 0; j < H; j++) { const w = cw[j]; for (let i = 0; i < W; i++) { const k = j * W + i; a += w; if (this.elev[k] > 0 && this.land0[k]) ice += w * sstep(2, -4, this.Tmax[k]); } } /* an ice sheet builds wherever even the warmest days of the year stay below freezing: snow that never melts piles up, wet or dry.
         Only the land that stood above the sea when the count began is counted: ice on shelves the falling sea has just laid bare would lock up yet more
         water, lower the sea further and bare more shelf, a loop that in this quick model would hold a world frozen after its cause is gone */
      const share = ice / a;
      this.iceShare = share;
      if (this.iceShare0 === undefined || !isFinite(this.iceShare0)) { this.iceShare0 = share; this.seaLevelM = 0; this.seaReadM = 0; return false; }
      /* about 90 to 120 m for each 5% of the planet newly under ice (1,800 m per unit: a little under the ice-age figure, because this model's ice sheets spread a little too readily), levelling off towards 500 m: an ice sheet cannot hold more water than
         the sky can carry to it, and estimates for the deepest snowball Earth are about that. Melting every ice sheet of a present-day Earth would raise it about 70 m. */
      if (this.p.ocean - (this.seaAdj || 0) <= 0.001) return false; /* build 55: a world without a sea has no water for its ice to take from or give back; before, melting ice on a dry world drowned land and made a sea from nothing */
      const want = Math.round(-500 * Math.tanh((1800 * (share - this.iceShare0)) / 500));
      /* build 108: the recorded level follows the ice exactly; the reading the player sees follows it slowly. A 4 m deadband used to hold the level back,
         so two worlds whose ice implied seas about 2 m apart could report levels 5 m apart (ref_planets R9, seed 42), and the level stood still while ice
         went on melting. Following the ice exactly fixed that, but the bare number then moved a metre or three in most years while the coast stood still:
         the ice count shifts by a few cells as the warmest days cross the ice line (seed 7 changed level in 16 of its first 30 years, and its shore in 2 of
         them). Ice sheets do not gain and lose metres of sea in a year, so the reading takes a quarter of the remaining gap each year (a four-year time
         constant): the panel number stays still and still arrives at the level the ice implies. It is a reading only — the shoreline, the land's height
         against the water and the flood messages all use the level itself, so the world is the world the ice makes. (Damping the level itself, first tried,
         moved the coasts by up to 0.14 points of the ocean and put society checks in five tests — t_wars, t_spread, t_victory, t_diplomacy2, t_towns — the
         wrong side of their thresholds: the sea is a physical quantity, the number on the panel is not.) */
      const was = this.seaLevelM || 0;
      const shown = this.seaReadM === undefined ? was : this.seaReadM;
      let read = Math.round(shown + (want - shown) * 0.25); if (read === 0) read = 0; /* Math.round turns anything in (-0.5, 0] into -0, and a saved -0 comes back as 0: the loaded world would not hash as the world saved (t_peoples) */
      this.seaReadM = read;
      if (want === was) return false;
      /* the shore moves at Earth's rates (its hypsometry): a 120 m fall bares about 5% of the sea floor (the continental shelves), a 70 m rise drowns
         about 4% of the land. This planet's own lowlands are drawn flatter than Earth's, so its height map would flood far too fast. */
      this.seaLevelM = want;
      const fall = -Math.min(0, want), adj = want < 0 ? -(0.05 * Math.min(fall, 120) / 120 + 0.05 * Math.max(0, fall - 120) / 400) * (this.p.ocean - (this.seaAdj || 0)) : (want / 70) * 0.04 * (1 - this.p.ocean + (this.seaAdj || 0)); /* past the shelf edge (about 120 m) the continental slope drops away steeply, so a deeper fall bares far less */
      const o0 = this.p.ocean, oc = clamp(o0 - (this.seaAdj || 0) + adj, 0, 1);
      if (Math.abs(oc - o0) < 0.0008) return false;
      this.seaAdj = oc - (o0 - (this.seaAdj || 0));
      this.p.ocean = oc;
      return true;
    }
    /** The second half, once the shore has been redrawn. */
    iceSeaB() {
      this.classify();
      const want = this.seaLevelM || 0, step = Math.round(want / 10) * 10, last = this._seaNoted || 0;
      if (Math.abs(step - last) >= 20) { this._seaNoted = step; this.note(step < last ? `Ice sheets grew on land: the sea fell to about ${Math.abs(step)} m ${step < 0 ? 'below' : 'above'} where it began, and coasts reached out` : `Ice sheets melted: the sea rose to about ${Math.abs(step)} m ${step < 0 ? 'below' : 'above'} where it began, and coasts drowned`); }
    }
    /** Run one piece of the year's waiting work: a stage, or one slice of a stage that comes in slices. */
    _jobStep() {
      const d = this._jd;
      let one = true;
      /* one piece of work a step; pieces that have nothing to do this year (build 61: `free`) ride along in the same step */
      while (this._job && this._job.length && (one || (typeof this._job[0] === 'function' && this._job[0].free && this._job[0].free()))) {
        one = false;
        const j = this._job[0];
        if (typeof j === 'function') { this._job.shift()(); if (d) d.i++; }
        else {
          if (!j.it) j.it = j.gen();
          if (j.it.next().done) { this._job.shift(); if (d) { d.i++; d.gy = 0; d.mature = null; d.iters = undefined; if (d.soc) delete d.soc; } }
          else break; /* a stage in segments: one segment a step */
        }
      }
      if (this._job && !this._job.length) { this._job = null; this._jd = null; }
    }
    /** Finish any of the year's work still waiting (before saving, or when something needs the year complete). */
    flushYear() {
      while (this._job && this._job.length) this._jobStep();
      this._job = null;
      this._jd = null;
    }

    get cover() {
      return this.species.map(s => s.cover);
    }
    get suit() {
      return this.species.map(s => s.suit);
    }

    /** Build a plant lineage from its genes and parts. Everything else about it follows from those. */
    makeSpecies(g, L, type, parent, name) {
      const N = this.N,
        sp = {
          id: ++this._spId,
          parent: parent ? parent.id : 0,
          parentName: parent ? parent.name : '',
          born: this.year,
          bornGeo: this.geoYears,
          low: 0,
          share: 0
        };
      L = sp.L = Object.assign(L0(), L);
      type = sp.leafType = L.leaves >= 2 && LEAF_TYPES[type] ? type : 'broad';
      const T = LEAF_TYPES[type],
        en = plantEnergy(L, type),
        tW = clamp(g.tW, 5, 20);
      const h = Math.min(1, LINES[1].levels[L.stem].h + 0.06 * L.branches);
      sp.rNeed = Math.max(LINES[0].levels[L.roots].rain, 60 + 420 * Math.pow(h, 1.2)) * T.water;
      if (T.minRain) sp.rNeed = Math.max(sp.rNeed, T.minRain); // roots set how dry it can live; tall plants need water
      sp.g = { tOpt: clamp(g.tOpt, -15, 45), tW, rMin: sp.rNeed, h };
      sp.cost = en.cost;
      sp.cap = en.cap;
      sp.viable = !plantCheck(L, type);
      sp.upkeep = (0.2 * en.cost) / Math.max(1, en.cap); // the nearer its budget, the better a spot it needs
      sp.tC = tW + T.cold;
      sp.tH = tW + T.hot;
      sp.sLo = type === 'needle' ? 0 : 2;
      sp.sHi = type === 'needle' ? 7 : 10;
      // flags the rest of the model reads
      const parts = (sp.parts = {
        cuticle: true,
        roots: L.roots > 0,
        vascular: L.stem > 0,
        wood: L.stem >= 2,
        leaves: L.leaves > 0,
        seeds: L.repro >= 1,
        flowers: L.repro >= 2,
        fruit: L.repro >= 3
      });
      sp.vigor =
        clamp(Math.sqrt(9 / tW), 0.55, 1) *
        clamp(0.55 + sp.rNeed / 900, 0.55, 1) * // generalists and drought specialists pay for it
        clamp(0.72 + (en.cap - en.cost) / 150, 0.5, 1.25); // spare energy means denser growth
      sp.prod = 0.0042 * en.cap * (0.6 + 0.8 * h) * clamp(Math.sqrt(12 / tW), 0.7, 1.4) * clamp(0.5 + sp.rNeed / 800, 0.5, 1.5);
      sp.bio = 0.4 + 30 * Math.pow(h, 1.5) * (parts.wood ? 1 : 0.3);
      sp.leaf = parts.leaves ? Math.min(1, 0.45 + 0.5 * h + 0.03 * L.branches) : 0.3;
      sp.shade = 0.5 + 0.5 * h;
      sp.spread = 0.5 * (1 - 0.6 * h) * LINES[4].levels[L.repro].spread * (type === 'blade' ? 1.5 : 1);
      sp.tree = L.stem >= 3;
      sp.kind =
        ['', 'seed ', 'flowering ', 'fruiting '][L.repro] +
        (L.roots < 1
          ? 'shore mat'
          : L.stem < 1
            ? 'moss'
            : L.stem === 1
              ? L.leaves < 2
                ? 'stem plant'
                : type === 'blade'
                  ? 'grass'
                  : type === 'succulent'
                    ? 'succulent'
                    : 'herb'
              : (type === 'needle' ? 'needle ' : '') + (L.stem >= 3 ? 'tree' : 'shrub'));
      sp.nParts = L.roots + L.stem + L.branches + L.leaves + L.repro + (type !== 'broad' ? 1 : 0);
      const jit = parent ? ((sp.id * 47) % 44) - 22 : 0; // sister lineages get visibly different shades
      sp.color = hsl(
        clamp(152 - (sp.g.tOpt - 5) * 3.3, 58, 170) + jit,
        0.22 + 0.4 * clamp(sp.rNeed / 900, 0, 1),
        clamp(0.64 - 0.36 * h + (((sp.id * 29) % 13) - 6) * 0.012 * (parent ? 1 : 0), 0.2, 0.75)
      );
      sp.name =
        name ||
        (!Planet.OFF_NAMES && '?') /* build 102: names.js names it just below, so no draws are spent on a name thrown away */ ||
        (() => {
          /* build 108: the fallback name (names switched off) draws from its own stream of the world's seed and the lineage's id,
             never the planet's, so turning naming off cannot change the future of the world (found by the independent audit) */
          const R = (() => { let h = ((this.p.seed | 0) ^ Math.imul(sp.id | 0, 0x9e3779b1)) >>> 0; return () => { h = (Math.imul(h ^ (h >>> 15), 2246822519) + 0x6d2b79f5) >>> 0; h = (h ^ (h >>> 13)) >>> 0; return h / 4294967296; }; })(),
            a = SYL[(R() * SYL.length) | 0],
            b = SYL[(R() * SYL.length) | 0];
          return a[0].toUpperCase() + a.slice(1) + b + (R() < 0.5 ? 'a' : 'is');
        })();
      const NM = names(); if (!Planet.OFF_NAMES && NM) { const nm = NM.name('plant', this.p.seed | 0, sp, parent); sp.name = nm.name; sp.latin = nm.latin; sp.genus = nm.genus; sp.gender = nm.gender; } /* build 75b: a name of its own, and a Latin one (names.js; draws from its own stream) */
      sp.cover = new Float32Array(N);
      sp.suit = new Float32Array(N);
      sp.log = [];
      sp.ms = 0; // its own history, and the largest share-of-land milestone it has passed
      return sp;
    }
    /** How well one lineage does in every land cell this year, 0..1. */
    computeSuit(sp) {
      const N = this.N,
        su = sp.suit,
        g = sp.g,
        p = this.p,
        wet = this._wet;
      const co2f = clamp((p.co2 - 60) / 140, 0, 1),
        fire = sp.tree && p.o2 > 25 ? 1 - clamp((p.o2 - 25) / 10, 0, 0.8) : 1;
      const r0 = sp.rNeed,
        r1 = r0 * 2.2 + 100,
        k0 = sp.vigor * co2f * fire;
      if (!sp.viable) {
        su.fill(0);
        sp.cover.fill(0);
        return;
      }
      const tC = sp.tC,
        tH = sp.tH,
        u = sp.upkeep,
        s0lo = sp.sLo,
        s0hi = sp.sHi,
        rooted = sp.parts.roots;
      for (let k = 0; k < N; k++) {
        if (this.elev[k] <= 0 || this.Tmax[k] < 1) {
          su[k] = 0;
          sp.cover[k] = 0;
          continue;
        }
        const d = this.Tmean[k] - g.tOpt,
          dT = d / (d < 0 ? tC : tH);
        let e = Math.exp(-dT * dT) * sstep(s0lo, s0hi, this.Tmax[k]) * sstep(r0, r1, this.rain[k]) * (rooted || wet[k] ? 1 : 0.05); // energy earned
        e = e > u ? (e - u) / (1 - u) : 0; // minus what its parts cost
        su[k] = Math.min(1, e * k0); // never more than full cover
      }
    }
    foundFlora() {
      this.species = FOUNDERS.map(f => this.makeSpecies(f.g, f.L, f.type, null, f.name));
      for (const sp of this.species) sp.log.push({ year: this.year, geo: this.geoYears, text: 'One of the first plants of this world' });
      this.life = true;
      this._needSeed = true;
    }

    /** One year of plant life: each lineage grows where the climate suits it, taller ones take the light first,
     *  plants spread into neighbouring land, and now and then a lineage throws off a changed daughter. */
    growPlants(still) {
      const ctx = this._plantsHead(null);
      for (let it = 0; it < ctx.iters; it++) this._plantsGrow(ctx, it, 0, ctx.order.length);
      this._plantsTail(ctx, still);
    }
    /** The start of a year's plant work: rootless shores, each lineage's suitability, whether this is the first planting.
     *  resume (a save made part-way, build 57): the work already done is not done again; its settings come from the save. */
    _plantsHead(resume) {
      const { W, H, N, p } = this,
        tmp = this._tmp;
      if (resume) return { mature: !!resume.mature, iters: resume.iters, order: this.species.slice().sort((a, b) => b.g.h - a.g.h), space: this._space || (this._space = new Float32Array(N)) };
      if (!this.life || OFF.plants) this.species = [];
      if (OFF.plants) this._needSeed = false;
      const wet = this._wet || (this._wet = new Uint8Array(N)); // shores and riverbanks: where rootless plants can live
      for (let j = 0; j < H; j++)
        for (let i = 0; i < W; i++) {
          const k = j * W + i;
          wet[k] =
            this.elev[k] > 0 &&
            (this.flow[k] > 3000 ||
              this.elev[j * W + ((i + 1) % W)] <= 0 ||
              this.elev[j * W + ((i + W - 1) % W)] <= 0 ||
              (j > 0 && this.elev[k - W] <= 0) ||
              (j < H - 1 && this.elev[k + W] <= 0))
              ? 1
              : 0;
        }
      for (const sp of this.species) this.computeSuit(sp);
      const mature = this._needSeed && this.life;
      this._needSeed = false;
      const space = this._space || (this._space = new Float32Array(N));
      const iters = !this.life ? 0 : mature ? 1 : p.geo >= 1000 ? 8 : 1;
      const order = this.species.slice().sort((a, b) => b.g.h - a.g.h);
      return { mature, iters, order, space };
    }
    /** One iteration's growth for lineages a..b of the order (the order fills the ground in turn; a = 0 starts the iteration afresh). */
    _plantsGrow(ctx, it, a, b) {
      const { W, H, p } = this, tmp = this._tmp, { mature, order, space } = ctx;
      if (a === 0) space.fill(1);
      const elev = this.elev, fMyco = this.fMyco, artRep = this.artRep, aGraze = this.aGraze, fPara = this.fPara, aOver = this.aOver, overOn = !!(aOver && !OFF.herds), gc = OFF.herds ? 0.08 : 0.12; /* build 73: read once */
        for (let oi = a; oi < b; oi++) { const sp = order[oi];
          const c = sp.cover,
            su = sp.suit;
          tmp.set(c);
          for (let j = 0; j < H; j++)
            for (let i = 0; i < W; i++) {
              const k = j * W + i;
              if (elev[k] <= 0) continue;
              const K = Math.min(space[k], space[k] * su[k] * (1 + 0.15 * fMyco[k]));
              let v = tmp[k]; // root partners help a plant fill its ground
              if (mature) v = K;
              else if (K > v) {
                const nb =
                  (tmp[j * W + ((i + 1) % W)] + tmp[j * W + ((i + W - 1) % W)] + (j > 0 ? tmp[k - W] : 0) + (j < H - 1 ? tmp[k + W] : 0)) / 4;
                v += Math.min(
                  K - v,
                  (0.6 * v + 3 * sp.spread * nb * su[k]) *
                    p.repRate *
                    artRep[k] *
                    (1 + 0.6 * fMyco[k]) *
                    (sp.parts.flowers ? 1 + 0.4 * aGraze[k] : 1)
                ); // animals carry pollen and seeds for flowering plants
              } else v += 0.3 * (K - v);
              if (v < 1e-4) v = 0;
              if (!mature) v *= (1 - 0.2 * fPara[k]) * (1 - gc * aGraze[k]) * (overOn ? 1 - 0.6 * aOver[k] : 1); // and grazers crop them; too many strip them (build 63)                       // parasites thin plants out
              c[k] = v;
              space[k] = Math.max(0, space[k] - v * sp.shade);
              if (!mature && v > 0.2 && this.rand() < 0.02 * (sp.parts.seeds ? 1 : 0.3)) {
                // now and then a seed or spore crosses water or skips ahead
                const far = sp.parts.seeds && this.rand() < 0.15 ? 4 : 1,
                  j2 = j + Math.round((this.rand() * 2 - 1) * 5 * far),
                  k2 = j2 * W + ((i + Math.round((this.rand() * 2 - 1) * 8 * far) + W * 4) % W);
                if (j2 >= 0 && j2 < H && elev[k2] > 0 && c[k2] === 0 && tmp[k2] === 0 && su[k2] > 0.15) c[k2] = 0.01;
              }
            }
        }
    }
    /** The end of a year's plant work: shares, evolution, and the totals the rest of the world reads. */
    _plantsTail(ctx, still) {
      const { W, H, N, p } = this, mature = ctx.mature;
      // how much land each lineage holds
      let landA = 0;
      for (const sp of this.species) sp.share = 0;
      for (let j = 0; j < H; j++) {
        const cw = this.cosLat[j];
        for (let i = 0; i < W; i++) {
          const k = j * W + i;
          if (this.elev[k] <= 0) continue;
          landA += cw;
          for (const sp of this.species) sp.share += sp.cover[k] * cw;
        }
      }
      for (const sp of this.species) {
        sp.share = landA ? sp.share / landA : 0;
        for (const m of [0.01, 0.05, 0.1, 0.2, 0.4])
          if (sp.share >= m && sp.ms < m) {
            sp.ms = m;
            sp.log.unshift({ year: this.year, geo: this.geoYears, text: `Spread to cover ${m * 100}% of the land` });
            if (sp.log.length > 12) sp.log.pop();
          }
      }
      if (this.life && !mature && !still) this.evolvePlants();
      const co2f = clamp((p.co2 - 60) / 140, 0, 1),
        spp = this.species,
        nS = spp.length;
      let nl = 0,
        ns = 0,
        bm = 0,
        pc = 0,
        la = 0;
      for (let j = 0; j < H; j++) {
        const cw = this.cosLat[j],
          area = 0.077 * cw; // Gt carbon per (kg/m2) for one cell
        for (let i = 0; i < W; i++) {
          const k = j * W + i;
          if (this.elev[k] > 0) {
            let v = 0,
              g = 0,
              b = 0,
              tot = 0;
            for (let t = 0; t < nS; t++) {
              const sp = spp[t],
                c = sp.cover[k];
              if (!c) continue;
              const s = sp.suit[k] / sp.vigor;
              tot += c;
              v += c * sp.leaf;
              g += c * s * sp.prod;
              b += c * sp.bio * (0.3 + 0.7 * s);
            }
            this.plantTot[k] = Math.min(1, tot);
            this.veg[k] += 0.5 * (Math.min(1, v) - this.veg[k]);
            this.npp[k] = g * NPP_LAND * (1 + 0.15 * this.fRot[k]);
            /* decomposers return nutrients */ this.biomass[k] = b;
            this.plank[k] = 0;
            nl += this.npp[k] * area;
            bm += b * area;
            pc += Math.min(1, tot) * cw;
            la += cw;
          } else {
            this.veg[k] = 0;
            this.biomass[k] = 0;
            this.plantTot[k] = 0;
            let pl = 0;
            if (this.life && !(this.Tmax[k] < -2)) {
              const dT = (this.Tmean[k] - 14) / 16,
                nut = 0.22 + 0.78 * Math.max(this.upwell[k], 0.65 * Math.min(1, this.tide[k] / 2), Math.abs(this.lat[j]) > 40 ? 0.5 : 0); /* build 56: tides stir up shore nutrients in proportion to their range (it was on or off: a world without its moon kept every tide-pool) */
              pl = (0.4 + 0.6 * Math.exp(-dT * dT)) * nut * co2f * (this.Tmean[k] < -1.5 ? 0.3 : 1);
              pl *= (1 - sstep(50, 73, this.Tmean[k])) * (OFF.plants ? 0 : 1); /* build 55: no photosynthesis above about 73 C (the hottest-living cyanobacteria); before, plankton grew at 40% whatever the heat */
            }
            this.plank[k] = pl;
            this.npp[k] = pl * 0.35 * NPP_SEA;
            ns += this.npp[k] * area;
          }
        }
      }
      this.nppLand = nl;
      this.nppSea = ns;
      this.bioTotal = bm;
      this.plantCover = la ? pc / la : 0;
    }
    /** On a page: the year's plant work in segments, each ending where a frame may be drawn (build 57: about 85 ms at once on a slow phone). */
    *growPlantsGen(resume) {
      const ctx = this._plantsHead(resume);
      if (this._jd) { this._jd.mature = ctx.mature; this._jd.iters = ctx.iters; }
      const seg = [], L = ctx.order.length, per = Math.max(1, Math.ceil((L * Math.max(1, ctx.iters)) / 4));
      for (let it = 0; it < ctx.iters; it++) for (let a0 = 0; a0 < L; a0 += per) { const a1 = a0, b1 = Math.min(L, a0 + per); seg.push(() => this._plantsGrow(ctx, it, a1, b1)); }
      seg.push(() => this._plantsTail(ctx, false));
      for (let u = resume ? resume.y : 0; u < seg.length; u++) { seg[u](); if (u < seg.length - 1) { if (this._jd) this._jd.gy = u + 1; yield; } }
    }

    // ----- animals -----
    makeAnimal(g, L, diet, parent, name) {
      const N = this.N,
        sp = {
          id: ++this._spId,
          animal: true,
          parent: parent ? parent.id : 0,
          parentName: parent ? parent.name : '',
          born: this.year,
          low: 0,
          share: 0,
          pop: 0,
          log: [],
          ms: 0
        };
      L = sp.L = Object.assign(A0(), L);
      diet = sp.diet = ADIETS[diet] ? diet : 'herb';
      if (L.limbs !== 2) L.ends = 0;
      const en = animalEnergy(L, diet),
        tW = clamp(g.tW, 5, 20),
        sight = ALINES.find(l => l.id === 'eyes').levels[L.eyes].sight,
        size = L.size,
        ends = L.ends;
      sp.g = { tOpt: clamp(g.tOpt, -15, 45), tW };
      sp.cost = en.cost;
      sp.cap = en.cap;
      sp.viable = !animalCheck(L, diet);
      sp.land = L.breath >= 1 && L.limbs >= 2; // lungs plus legs or wings: it lives on land
      sp.tC = tW + (L.skin === 2 ? 8 : 0);
      sp.tH = tW - (L.skin === 2 ? 2 : 0);
      sp.sight = sight;
      // the oxygen it needs, as % of a 1-atmosphere sky. Real animals: sponges and worms got by on a few percent; large animals, hunters, and active
      // animals on land came only as oxygen rose toward 10 to 20% (the Cambrian and after); a big brain is costly too (a human brain takes a fifth of the body's oxygen)
      sp.o2 = 2 + 4 * size + (sp.land ? 3 : 0) + (diet === 'carn' ? 2 : 0) + (L.skin === 2 ? 1.5 : 0) + (L.brain >= 3 ? 2 : L.brain === 2 ? 1 : 0);
      sp.speed = {
        land: L.limbs === 2 ? [0.8, 1, 1.25, 0.9][ends] : L.limbs === 3 ? 0.6 : 0,
        water: L.limbs === 1 ? 1 : L.limbs === 0 ? 0.3 : 0.4,
        air: L.limbs === 3 ? 1 : 0
      };
      sp.attack = Math.min(
        1,
        (diet === 'carn' ? 1 : diet === 'omni' ? 0.5 : 0.15) * (0.5 + 0.25 * size) * (0.6 + 0.4 * sight) * (diet !== 'herb' ? 1 + 0.12 * L.social : 1)
      );
      const bl = ALINES.find(l => l.id === 'brain').levels[L.brain];
      sp.nh = bl.nh;
      sp.wits = bl.wits;
      sp.social = ALINES.find(l => l.id === 'social').levels[L.social].soc;
      const tg = L.tail === 2 ? 0.5 : 0,
        eg = [0.1, 0.3, 0, 1][ends],
        rg = L.reach ? RGRIP[L.reach] : 0;
      sp.grasp = Math.max(eg, tg, rg, 0.1 * (ends === 2 && !tg ? 0 : 1));
      sp.gripBy = gripName(sp.grasp, eg, tg, rg);
      if (L.tail) {
        sp.speed.land *= 1.05;
        sp.speed.water *= 1.08;
      } // how well it can hold a thing: the tool skills of later stages will ask for this (a mouth alone gives 0.1)
      sp.defence = Math.min(
        1,
        (L.skin === 1 ? 0.4 : 0.05) +
          (ends === 2 ? 0.1 : 0) +
          (diet !== 'carn' ? 0.08 * L.social : 0) +
          0.2 * size +
          0.15 * Math.max(sp.speed.land, sp.speed.water, sp.speed.air)
      );
      sp.life = Math.round(20 * (1 + size) * (1 + (L.skin === 1 ? 0.5 : 0)));
      sp.upkeep = (0.2 * en.cost) / Math.max(1, en.cap);
      sp.vigor = clamp(Math.sqrt(9 / tW), 0.55, 1) * clamp(0.72 + (en.cap - en.cost) / 150, 0.5, 1.25);
      sp.rep = [1, 0.7, 0.45][size];
      sp.spread = 0.5 * (sp.land ? Math.max(sp.speed.land, sp.speed.air * 1.6) : sp.speed.water);
      sp.kind =
        (sp.land ? (L.limbs === 3 ? 'flying ' : 'land ') : 'sea ') + (diet === 'herb' ? 'plant eater' : diet === 'carn' ? 'hunter' : 'omnivore');
      sp.nParts = L.digest + L.limbs + (ends ? 1 : 0) + (L.reach ? 1 : 0) + L.tail + L.brain + L.social + L.breath + L.eyes + L.skin + L.size + 1;
      sp.color = hsl(
        (diet === 'carn' ? 5 : diet === 'omni' ? 45 : 190) + (parent ? ((sp.id * 37) % 30) - 15 : 0),
        0.6,
        clamp(0.5 + (((sp.id * 29) % 13) - 6) * 0.015, 0.35, 0.65)
      );
      sp.name =
        name ||
        (!Planet.OFF_NAMES && '?') /* build 102: names.js names it just below, so no draws are spent on a name thrown away */ ||
        (() => {
          /* build 108: the fallback name (names switched off) draws from its own stream of the world's seed and the lineage's id,
             never the planet's, so turning naming off cannot change the future of the world (found by the independent audit) */
          const R = (() => { let h = ((this.p.seed | 0) ^ Math.imul(sp.id | 0, 0x9e3779b1)) >>> 0; return () => { h = (Math.imul(h ^ (h >>> 15), 2246822519) + 0x6d2b79f5) >>> 0; h = (h ^ (h >>> 13)) >>> 0; return h / 4294967296; }; })(),
            a = SYL[(R() * SYL.length) | 0],
            b = SYL[(R() * SYL.length) | 0];
          return a[0].toUpperCase() + a.slice(1) + b + (R() < 0.5 ? 'on' : 'ax');
        })();
      const NM = names(); if (!Planet.OFF_NAMES && NM) { const nm = NM.name('animal', this.p.seed | 0, sp, parent); sp.name = nm.name; sp.latin = nm.latin; sp.genus = nm.genus; sp.gender = nm.gender; } /* build 75b: a name of its own, and a Latin one (names.js; draws from its own stream) */
      sp.brain = parent && parent.brain ? Float32Array.from(widenBrain(parent.brain)) : brainTemplate(0.2, this, diet === 'carn');
      if (parent && parent.nh < sp.nh) {
        const t = brainTemplate(0, null, diet === 'carn', 0.6),
          { NI, NH, NO } = BRAIN;
        for (let h = parent.nh; h < sp.nh; h++) {
          for (let i = 0; i < NI; i++) sp.brain[h * NI + i] = t[h * NI + i] + gauss(this) * 0.05;
          sp.brain[NI * NH + h] = 0;
          for (let o = 0; o < NO; o++) sp.brain[NI * NH + NH + o * NH + h] = t[NI * NH + NH + o * NH + h] + gauss(this) * 0.05;
        }
      } /* new brain cells bring the senses that go with them, and a weak instinct to use them; what already works is not disturbed */
      sp.brainGen = parent ? parent.brainGen || 0 : 0; // inherited, and reshaped by what its individuals live through
      // culture: skills are learned, not grown. A daughter lineage keeps what its parent knew, as far as its own body and brain still allow.
      sp.skills = {};
      sp.learning = null;
      sp.cFood = 1;
      sp.cCold = 0;
      sp.cAtk = 1;
      sp.customs = parent && parent.customs ? parent.customs.map(c => Object.assign({}, c)) : [];
      sp.lore = !!(parent && parent.lore);
      sp.curious = (parent && parent.curious) || 0;
      if (parent && parent.skills) {
        const C = culture(),
          known = new Set();
        for (const sk of C.SKILLS)
          if (parent.skills[sk.id] && C.check(sp, sk.id, known).ok) {
            known.add(sk.id);
            sp.skills[sk.id] = { q: C.learnedQuality(sp, sk.id, sp.skills), year: parent.skills[sk.id].year, geo: parent.skills[sk.id].geo || 0 };
          }
        this.applyCulture(sp);
        if (parent.lang && sp.skills.language)
          sp.lang = tongue().fork(parent.lang, this.year, () =>
            this.rand()
          ); /* a daughter people starts with its parent's words and drifts from there */
        if (parent.learning && !sp.skills[parent.learning.id] && C.check(sp, parent.learning.id, known).ok)
          sp.learning = { id: parent.learning.id, prog: parent.learning.prog };
      } // half-learned things carry over too
      sp.cover = new Float32Array(N);
      sp.suit = new Float32Array(N);
      return sp;
    }
    /** A people that can speak has a language; make one the moment it is needed. */
    ensureLang(sp) {
      if (sp.skills.language && !sp.lang) {
        sp.lang = tongue().create(this.year, () => this.rand());
        this.log_(sp, `now speak a language of their own, ${sp.lang.name}`);
      }
      return sp.lang || null;
    }
    applyCulture(sp) {
      const fx = culture().effects(sp.skills);
      sp.cFood = fx.food;
      sp.cCold = fx.cold;
      sp.cAtk = fx.attack;
      if (sp.skills.language)
        for (const c of sp.customs || []) {
          const e = CUSTOMS[c.kind];
          if (e.food) sp.cFood += e.food;
          if (e.attack) sp.cAtk += e.attack;
        }
    }
    /** A speaking people comes up with something that is not on any list of skills: a custom of its own, with a name of its own.
     *  Up to six. Each does a little; together they make one people unlike another. */
    inventCustom(sp) {
      if (!sp.skills.language) return null;
      const have = sp.customs || (sp.customs = []);
      if (have.length >= 6) return null;
      const open = Object.keys(CUSTOMS).filter(k => !have.some(c => c.kind === k) && (!CUSTOMS[k].needs || sp.skills[CUSTOMS[k].needs]));
      if (!open.length) return null;
      const kind = open[(this.rand() * open.length) | 0],
        C = CUSTOMS[kind];
      let nm = SYL[(this.rand() * SYL.length) | 0] + SYL[(this.rand() * SYL.length) | 0];
      nm = nm[0].toUpperCase() + nm.slice(1);
      const c = { kind, name: `the ${C.nouns[(this.rand() * C.nouns.length) | 0]} of ${nm}`, what: C.what, year: this.year, geo: this.geoYears || 0 };
      have.push(c);
      if (C.lore) sp.lore = true;
      this.applyCulture(sp);
      if (sp.cTrade) sp.cFood *= sp.cTrade;
      this.log_(sp, `began a custom of their own, ${c.name}: ${C.what}`);
      return c;
    }
    customPace(sp) {
      let m = 1;
      if (sp.skills.language) for (const c of sp.customs || []) m += CUSTOMS[c.kind].pace || 0;
      return m;
    }
    /** Once a year: every lineage that can, works on the next skill within its reach. Wits, company and numbers set the pace. */
    growCulture() {
      /* see forgetCulture below for the other direction */
      const C = culture();
      if (!Planet.OFF_SPREAD) this.spreadBetween(); /* build 68: what passes between peoples */
      if (!Planet.OFF_TONGUE) this._tongues(); /* build 71: number and direction words, and scripts */
      for (const sp of this.animals) {
        if (sp.skills.language) {
          this.ensureLang(sp);
          tongue().evolve(sp.lang, Math.max(1, this.p.geo), () => this.rand());
        } /* every speaking people has its own tongue, and it changes with the years */
        if (sp.wits < 0.3 || !(sp.share > 0)) continue;
        const known = new Set(Object.keys(sp.skills));
        /* build 64: which skill a people works toward is drawn by need, not taken in the list's order: each skill within reach is weighed by the
           problems it eases (hunger, cold, raids, sickness, distance, quarrels), a little curiosity, and whether a neighbour already uses it; the
           choice is looked at again every ten years, and progress toward a skill set aside is kept. Planet.OFF_NEED gives back the old order. */
        if (!sp.learning || (!Planet.OFF_NEED && this.stepIndex() % Math.max(1, Math.round(10 / this.yearStep())) === sp.id % Math.max(1, Math.round(10 / this.yearStep()))) /* every ten years (build 101: in steps of the pace) */) {
          const cands = C.SKILLS.filter(sk => !sp.skills[sk.id] && C.check(sp, sk.id, known).ok && this.canWork(sp, sk.id) && !(sp.turn && (sk.id === 'philosophy' || sk.id === 'science')));
          if (!cands.length) { if (!sp.learning) continue; }
          else {
            const next = Planet.OFF_NEED ? cands[0] : this._pickByNeed(sp, cands, C);
            if (!sp.learning || sp.learning.id !== next.id) {
              const keep = sp.progress || (sp.progress = {});
              if (sp.learning) keep[sp.learning.id] = sp.learning.prog;
              sp.learning = { id: next.id, prog: keep[next.id] || 0 };
              delete keep[next.id];
            }
          }
        }
        const sk = C.SKILLS.find(x => x.id === sp.learning.id);
        if (!C.check(sp, sk.id, known).ok) {
          sp.learning = null;
          continue;
        }
        if (sp.turn && (sk.id === 'philosophy' || sk.id === 'science')) continue; /* paused, not lost, while the askers are silenced */
        const pace =
          (0.4 + 0.6 * sp.wits) *
          (0.3 + 0.7 * sp.social) *
          (sp.skills.language ? 1.6 : 1) *
          (sp.skills.writing ? 1.5 : 1) *
          clamp(sp.share * 20, 0.2, 1) *
          (sp.curious > this.year ? 1.5 : 1) *
          this.customPace(sp) *
          Math.max(1, this.p.geo) *
          (0.4 + 0.6 * Math.min(1, sp.grasp / 0.85)) *
          (sp.lost && sp.lost[sk.id] ? 2 : 1) *
          (sp.turn ? 0.4 : 1) *
          disease().learnPace(this, sp, sk.id) /* plague years drive the search for answers (disease.js) */ *
          (sp.thought ? thoughtM().pace(sp, sk.id) : 1) /* build 94: a school of thought speeds the ideas it cares for */ *
          (Planet.OFF_IDEAS || !IDEAS.has(sk.id) ? 1 : this.ideaK(sp)) /* build 92: ideas move at the speed of talk, in towns, cities and along roads */ *
          (sp.persons && sp.persons.length ? persons().learnPace(this, sp, sk.id) : 1); /* a maker pushes the work on, or a dull one slows it (persons.js); a turned people silences its askers and loses many of its learned to flight (memory.js); clumsier holders work everything out more slowly; a skill once held and lost is found again twice as fast, from ruins, old pots and half-remembered stories */
        const from = sp.contact && sp.skills.language ? this.animals.find(o => sp.contact.has(o.id) && o.skills[sk.id]) : null; // a speaking people learns what a neighbour already knows far faster // skills take real spans of time: hundreds of thousands of years for the first, centuries for the last
        sp.learning.prog += (pace * (from ? 1 + 1.5 * ((sp.under && sp.under[from.id]) || 0) : 1) * (1 + 0.1 * known.size)) / sk.years; /* each skill held makes the next a little easier */
        /* now and then one of them has an idea of its own and it spreads: more often the more they live together, and more again once they can speak */
        if (sp.wits >= 0.6 && this.rand() < 0.03 * sp.social * (sp.skills.language ? 2 : 1)) {
          sp.learning.prog += (3 * pace * (1 + 0.1 * known.size)) / sk.years;
          sp.ownIdeas = (sp.ownIdeas || 0) + 1;
          if (this.rand() < 0.3) this.inventCustom(sp);
          if (sp.ownIdeas === 1 || sp.ownIdeas % 10 === 0)
            this.log_(
              sp,
              `had an idea of their own toward ${sk.name.toLowerCase()}: ${sk.idea}` + (sp.ownIdeas > 1 ? ` (their ${sp.ownIdeas}th)` : '')
            );
        } // culture builds on itself: each skill held makes the next come faster
        if (sp.learning.prog >= 1) {
          const again = !!(sp.lost && sp.lost[sk.id]), taughtYr = sp.taught;
          { const cap = C.learnedQuality(sp, sk.id, sp.skills); sp.skills[sk.id] = Planet.OFF_NEED ? { q: cap, year: this.year, geo: this.geoYears || 0 } : { q: Math.round(0.4 * cap * 1000) / 1000, cap, year: this.year, geo: this.geoYears || 0 }; } /* build 64: a new craft starts crude and improves with use */
          if (!Planet.OFF_SPREAD && from && !Planet.OFF_NEED && from.skills[sk.id] && typeof from.skills[sk.id].q === 'number') { /* build 68: learned from a neighbour, it starts as good as their teaching carried: their skill times how well the two understand each other */
            const S0 = sp.skills[sk.id], tq = Math.round(from.skills[sk.id].q * ((sp.under && sp.under[from.id]) || 0) * 1000) / 1000;
            if (tq > S0.q) { S0.q = tq; S0.cap = Math.max(S0.cap, tq); S0.from = from.id; }
          }
          sp.learning = null;
          if (!Planet.OFF_VOICE && sp.voice && sp.voice.skills.includes(sk.id)) { sp.voice.helped++; memory().remember(this, sp, 'voice', `the voice from the sky that taught us ${sk.name.toLowerCase()}, and it was true`, 1.5); } /* build 83: what the voice spoke of came true */
          this.applyCulture(sp);
          const mk = sp.persons && sp.persons.length ? persons().learned(this, sp, sk) : null;
          {
            const Lg = ledger(),
              prior = (sk.after || []).map(a => (Array.isArray(a) ? a.find(x => sp.skills[x]) : a)).filter(Boolean),
              priorE = prior.map(id => Lg.last(this, e => e.k === 'learned' && e.p === sp.id && e.d && e.d.skill === id)).filter(Boolean),
              fromE = from ? Lg.last(this, e => e.k === 'learned' && e.p === from.id && e.d && e.d.skill === sk.id) : null;
            Lg.add(this, 'learned', {
              text: `The ${sp.name} ${again ? 'found again' : 'learned'} ${sk.name.toLowerCase()}`,
              p: sp.id, pn: sp.name,
              c: [
                from ? Lg.W(`learned from the ${from.name}, who already used it`) : null,
                fromE ? Lg.E(fromE.id, fromE.text) : null,
                mk ? Lg.W(`first worked out by ${mk.nm}${mk.house ? ' of the house of ' + mk.house : ''}`) : null,
                again ? Lg.W('they had known it once, and ruins and old stories helped') : null,
                taughtYr && this.year - taughtYr <= 30 ? Lg.W('helped along by your answers') : null,
                !Planet.OFF_VOICE && sp.voice && sp.voice.skills.includes(sk.id) ? Lg.W('the voice from the sky had spoken of it') : null,
                ...priorE.map(e => Lg.E(e.id, e.text)),
                Lg.F('wits', sp.wits, 'their wits (brain)'),
                Lg.F('social', sp.social, 'how much they live together')
              ],
              d: { skill: sk.id, q: sp.skills[sk.id].q }
            });
          }
          this.log_(
            sp,
            'learned ' + sk.name.toLowerCase() + (sp.lost && sp.lost[sk.id] ? ' again' : '') + (from ? ' from the ' + from.name : '') + (mk ? `, first worked out by ${mk.nm} of the house of ${mk.house || 'the people'}` : '')
          );
        }
      }
      if (!Planet.OFF_NEED) this.improveCrafts();
      this.forgetCulture();
      this.splitPeoples();
    }
    /** Build 64b: the order in which life takes hold on a new world. Each step waits until the one before has taken hold, and for at least the
     *  years given (whatever the clock: in deep time each of those years is a long age). While the world is too harsh for life, the clock of
     *  succession waits too. The newcomers start small along the shores and spread from there. */
    succession() {
      const S = this.succ;
      if (!S || S.stage >= 8) return;
      if ((this.stats || {}).balanced === false) { S.at = this.year; return; }
      const since = this.year - S.at, share = L => (L || []).reduce((t, x) => t + (x.share || 0), 0);
      let pl = 0, n = 0;
      for (let k = 0; k < this.N; k += 3) if (this.elev[k] <= 0) { pl += this.plank ? this.plank[k] : 0; n++; }
      pl = n ? pl / n : 0;
      const step = (g, text) => { if (g) this._introduce(g); this.note(text); S.stage++; S.at = this.year; };
      if (S.stage === 0 && pl > 0.02 && since >= 15) step('flora', 'The first plants crept ashore from the shallows');
      else if (S.stage === 1 && since >= 10) step(null, 'Water moulds rot dead algae in the shallows: the first fungi, still in the sea');
      else if (S.stage === 2 && share(this.species) >= 0.03 && since >= 10) step('fungi', 'Fungi followed the plants onto land');
      else if (S.stage === 3 && (this.p.o2 === undefined || this.p.o2 >= 3) && since >= 10) step('seaGrazers', 'The first animals: grazers of the plankton in the sea');
      else if (S.stage === 4 && share(this.animals) >= 0.02 && since >= 15) step('seaHunters', 'Hunters appeared in the sea, living off the grazers');
      else if (S.stage === 5 && share(this.species) >= 0.08 && since >= 20) step('landGrazers', 'Animals walked out of the shallows onto land, plant eaters first');
      else if (S.stage === 6 && since >= 15) step('landOmni', 'Omnivores followed them ashore');
      else if (S.stage === 7 && since >= 15) step('landHunters', 'Hunters came ashore after the plant eaters');
    }
    _introduce(g) {
      const N = this.N, W = this.W, H = this.H, el = this.elev;
      const coast = k => { const i = k % W, j = (k / W) | 0, land = el[k] > 0; for (const q of [j * W + ((i + 1) % W), j * W + ((i + W - 1) % W), j > 0 ? k - W : k, j < H - 1 ? k + W : k]) if (el[q] > 0 !== land) return true; return false; };
      if (g === 'flora') {
        this.species = FOUNDERS.map(f => this.makeSpecies(f.g, f.L, f.type, null, f.name));
        for (const sp of this.species) { this.computeSuit(sp); for (let k = 0; k < N; k++) if (el[k] > 0 && coast(k) && sp.suit[k] > 0.1) sp.cover[k] = 0.02; sp.log.push({ year: this.year, geo: this.geoYears, text: 'Among the first plants to creep ashore' }); }
        return;
      }
      if (g === 'fungi') {
        this.fungi = F_FOUNDERS.map(f => this.makeFungus(f.g, f.L, f.mode, null, f.name));
        for (const sp of this.fungi) {
          this.fungusSuit(sp);
          for (let k = 0; k < N; k++) { if (el[k] <= 0 || !(sp.suit[k] > 0.1)) continue; let c = 0; for (const p of this.species) c += p.cover[k]; if (c > 0.05) sp.cover[k] = 0.02; }
          sp.log.push({ year: this.year, geo: this.geoYears, text: 'Among the first fungi on land' });
        }
        return;
      }
      const landOf = f => f.L.breath >= 1 && f.L.limbs >= 2;
      const pick = { seaGrazers: f => !landOf(f) && f.diet === 'herb', seaHunters: f => !landOf(f) && f.diet === 'carn', landGrazers: f => landOf(f) && f.diet === 'herb', landOmni: f => landOf(f) && f.diet === 'omni', landHunters: f => landOf(f) && f.diet === 'carn' }[g];
      for (const f of A_FOUNDERS.filter(pick)) {
        const a = this.makeAnimal(f.g, f.L, f.diet, null, f.name);
        if (landOf(f)) a.parentName = 'animals of the shallows';
        this.animalSuit(a);
        for (let k = 0; k < N; k++) if (el[k] > 0 === a.land && coast(k) && a.suit[k] > 0.05) a.cover[k] = 0.02;
        a.log.push({ year: this.year, geo: this.geoYears, text: landOf(f) ? 'Among the first animals to walk out onto land' : 'Among the first animals of this world, in the sea' });
        this.animals.push(a);
      }
    }
    /** Build 64: what a people struggles with now, each 0..1, from its towns (or, for a people without towns, its lands). */
    _problems(sp) {
      const S = (this.settlements || []).filter(st => st.sp === sp.id), n = S.length, avg = f => (n ? S.reduce((t, st) => t + f(st), 0) / n : 0);
      let T;
      if (n) T = avg(st => this.Tmean[st.k]);
      else { let a = 0, w = 0; for (let k = 0; k < this.N; k += 3) { const c = sp.cover[k]; if (c > 0.05) { a += c * this.Tmean[k]; w += c; } } T = w ? a / w : 15; }
      const tl = sp.g ? sp.g.tOpt - 0.5 * sp.g.tW : 10, np = sp.npress || {};
      return {
        hunger: clamp(n ? avg(st => Math.min(1, 4 * (st.short || 0))) + 0.4 * avg(st => (st.lastFamine && this.year - st.lastFamine < 15 ? 1 : 0)) : 1.2 - (sp.cFood || 1), 0, 1),
        cold: clamp((tl - T) / 10, 0, 1),
        raids: clamp(avg(st => (st.lastRaid && this.year - st.lastRaid < 15 ? 1 : 0)), 0, 1),
        sickness: clamp(avg(st => (disease().load(st) > 0.01 ? 1 : 0)), 0, 1),
        distance: n > 1 ? clamp(avg(st => (st.routeN ? 0 : 1)), 0, 1) : 0.15,
        quarrels: clamp(((np.feud || 0) + (np.strangers || 0)) / 6, 0, 1)
      };
    }
    /** The skill within reach that their problems call for most (no chance drawn: an answer is not a dice roll). */
    _bestByNeed(sp, cands, C) {
      if (!cands.length) return null;
      const pr = this._problems(sp);
      let best = cands[0], bv = -1;
      for (const sk of cands) { let v = 0.15; for (const p of C.solves(sk.id)) v += pr[p] || 0; v /= Math.pow(sk.years / 1000, 0.25); if (v > bv) { bv = v; best = sk; } }
      return best;
    }
    _pickByNeed(sp, cands, C) {
      const pr = this._problems(sp), w = cands.map(sk => {
        let v = 0.15; /* curiosity: anything within reach can be found */
        for (const p of C.solves(sk.id)) v += pr[p] || 0;
        if (sp.contact && this.animals.some(o => sp.contact.has(o.id) && o.skills && o.skills[sk.id])) v += 0.8; /* a neighbour shows it can be done */
        return v / Math.pow(sk.years / 1000, 0.25); /* the easier steps a little likelier */
      });
      const tot = w.reduce((a, b) => a + b, 0);
      let r = this.rand() * tot;
      for (let i = 0; i < cands.length; i++) { r -= w[i]; if (r <= 0) return cands[i]; }
      return cands[cands.length - 1];
    }
    /** Build 64: crafts improve with use: each year a craft closes part of the gap to what the people's bodies allow, faster for a people that lives
     *  together, speaks and writes (teaching). Planet.OFF_TEACH slows it to what each would work out alone. */
    improveCrafts() {
      const yrs = Math.max(1, this.p.geo || 0);
      for (const sp of this.animals) {
        if (!sp.skills) continue;
        let moved = false;
        const base = 0.03 * (0.3 + 0.7 * (sp.social || 0)) * (sp.skills.language ? 1.5 : 1) * (sp.skills.writing ? 1.5 : 1) * (Planet.OFF_TEACH ? 0.25 : 1),
          r = 1 - Math.pow(1 - Math.min(0.9, base), Math.min(yrs, 2000));
        for (const id in sp.skills) {
          const k = sp.skills[id];
          if (!k || k.cap === undefined || k.q >= k.cap) continue;
          const q = k.q + (k.cap - k.q) * r;
          k.q = q > k.cap - 0.002 ? k.cap : Math.round(q * 1000) / 1000;
          moved = true;
        }
        if (moved) this.applyCulture(sp);
      }
    }
    /** Build 62: one kind, many peoples. Towns of a speaking people stay one people while something joins them: a trade route, a walk of five tiles
     *  or less, or a crossing their boats (or a strait) allows. A group of its towns cut off from the rest for 50 years becomes a people of its own:
     *  a daughter lineage with the same body and brain at first (they drift apart from here, as isolated populations do), taking its towns, the
     *  people living on its ground, its persons, and copies of what it knew (a little worse: copying is never perfect), its customs, laws, memories,
     *  and a tongue that begins to drift away (language.js fork). No random numbers are drawn from the planet's stream, and nothing changes in a
     *  world where no group is cut off. Switch: Planet.OFF_SPLIT. */
    splitPeoples() {
      if (Planet.OFF_SPLIT) return;
      const S = this.settlements;
      if (!S || S.length < 2) { if (this.cutoff) delete this.cutoff; return; }
      const W = this.W, routes = new Set((this.routes || []).map(r => r.a + ':' + r.b));
      const dist = (A, B) => { const di = Math.abs((A.k % W) - (B.k % W)); return Math.hypot(Math.min(di, W - di), ((A.k / W) | 0) - ((B.k / W) | 0)); };
      const seen = new Set();
      for (const sp of this.animals.slice()) {
        const mine = S.filter(st => st.sp === sp.id);
        for (const st of mine) seen.add(st.id);
        if (mine.length < 2 || !sp.skills || !sp.skills.language) continue;
        const up = new Map(mine.map(st => [st, st])), find = x => { while (up.get(x) !== x) x = up.get(x); return x; };
        for (let a = 0; a < mine.length; a++)
          for (let b = a + 1; b < mine.length; b++) {
            const A = mine[a], B = mine[b];
            if (find(A) === find(B)) continue;
            if (dist(A, B) <= 5 || routes.has(A.k + ':' + B.k) || routes.has(B.k + ':' + A.k) || boats().reach(this, A, B, sp, sp)) up.set(find(A), find(B));
          }
        const groups = new Map();
        for (const st of mine) { const r = find(st); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(st); }
        if (groups.size < 2) { if (this.cutoff) for (const st of mine) delete this.cutoff[st.id]; continue; }
        const G = [...groups.values()].sort((x, y) => y.reduce((t, s) => t + (s.size || 0), 0) - x.reduce((t, s) => t + (s.size || 0), 0) || Math.min(...x.map(s => s.id)) - Math.min(...y.map(s => s.id)));
        const cut = this.cutoff || (this.cutoff = {});
        for (const st of G[0]) delete cut[st.id];
        for (const g of G.slice(1)) {
          for (const st of g) if (cut[st.id] === undefined) cut[st.id] = this.year;
          const since = Math.min(...g.map(st => cut[st.id])); /* build 108: the group's clock starts when its oldest town was cut off; taking the newest let every town founded inside an isolated group restart the 50 years, so splits almost never happened */
          if (this.year - since >= 50) this._splitOff(sp, g, since);
        }
      }
      if (this.cutoff) { for (const id of Object.keys(this.cutoff)) if (!seen.has(+id)) delete this.cutoff[id]; if (!Object.keys(this.cutoff).length) delete this.cutoff; }
    }
    _splitOff(sp, group, since) {
      const N = this.N, W = this.W, H = this.H, ids = new Set(group.map(st => st.id));
      const d = {}, D = this._demog();
      for (const k of Object.keys(sp)) {
        if ((D && k === 'dem') || k === 'persons' || k === '_b777' || k === 'contact' || k === 'under' || k === 'res' || k === '_mood' || k === '_moodT') continue;
        const v = sp[k];
        d[k] = ArrayBuffer.isView(v) ? v.slice() : v && typeof v === 'object' ? structuredClone(v) : v;
      }
      const stem = String(group[0].name).split(' ').pop().replace(/[^A-Za-z]/g, '') || 'Far';
      d.id = ++this._spId;
      d.parent = sp.id;
      d.parentName = sp.name;
      d.born = this.year;
      d.bornGeo = this.geoYears || 0;
      d.name = /[aeiou]$/i.test(stem) ? stem + 'ns' : stem + 'i';
      d.peopleOf = { id: sp.id, name: sp.name, year: this.year, since };
      d.low = 0;
      d.log = [];
      d.persons = (sp.persons || []).filter(q => ids.has(q.st));
      if (sp.persons) sp.persons = sp.persons.filter(q => !ids.has(q.st));
      for (const id of Object.keys(d.skills || {})) d.skills[id] = Object.assign({}, d.skills[id], { q: Math.round((d.skills[id].q || 0) * 0.95 * 1000) / 1000 });
      if (sp.lang) { const rs = seedState((this.year * 7919 + d.id * 104729) | 0); d.lang = tongue().fork(sp.lang, this.year, () => nextRand(rs)); }
      /* the people on the cut-off ground: everything of the kind within four tiles of the group's towns, nearer to them than to the rest */
      const rest = this.settlements.filter(st => st.sp === sp.id && !ids.has(st.id));
      d.cover = new Float32Array(N);
      let moved = 0, total = 0;
      for (let k = 0; k < N; k++) {
        const c = sp.cover[k];
        if (!(c > 0)) continue;
        total += c;
        const i = k % W, j = (k / W) | 0, dd = st => { const di = Math.abs((st.k % W) - i); return Math.hypot(Math.min(di, W - di), ((st.k / W) | 0) - j); };
        const dg = Math.min(...group.map(dd));
        if (dg > 4) continue;
        const dr = rest.length ? Math.min(...rest.map(dd)) : Infinity;
        if (dg <= dr) { d.cover[k] = c; sp.cover[k] = 0; moved += c; }
      }
      const f = total > 0 ? moved / total : 0;
      d.share = (sp.share || 0) * f; sp.share = (sp.share || 0) * (1 - f);
      d.pop = Math.round((sp.pop || 0) * f); sp.pop = (sp.pop || 0) - d.pop;
      if (D?.active(sp)) D.split(sp, d, this.settlements, f);
      for (const st of group) { st.sp = d.id; st.lineage = d.name; if (this.cutoff) delete this.cutoff[st.id]; }
      this.animals.push(d);
      this.splits = (this.splits || 0) + 1;
      this.log_(sp, `the towns of ${group.map(st => st.name).join(', ')} went their own way as the ${d.name}`);
      this.log_(d, `became a people of their own, apart from the ${sp.name}${d.lang ? ', speaking ' + d.lang.name : ''}`);
      const Lg = ledger();
      Lg.add(this, 'split', {
        text: `The ${d.name} became a people of their own, apart from the ${sp.name}`,
        p: d.id, pn: d.name, q: sp.id, qn: sp.name, t: group[0].id, tn: group[0].name,
        c: [Lg.F('years', this.year - since, 'years cut off from the rest of the people', ''), Lg.W('no trade route, short walk or boat crossing joined their towns to the others'), Lg.F('towns', group.length, 'towns that went their own way', '')],
        d: { towns: group.length }
      });
      return d;
    }
    /** Build 68: spread between peoples. Peoples joined by trade routes (and a town one people holds under another's rule, which binds them as three
     *  routes would) pass on what they know: a craft both hold improves toward the better teacher's level times how well they understand each other;
     *  words are borrowed, mostly from the people with more towns and crafts to the one with fewer; and a town held long enough under another people's
     *  rule is absorbed: by kin, wholly (the town and its folk join the rulers); by strangers, in speech and ways (the conquered take up the rulers' words).
     *  Planet.OFF_SPREAD gives back build 67. Famine and war refugees are in society.js (migrate). */
    spreadBetween() {
      const S = this.settlements; if (!S.length) return;
      const yrs = Math.max(1, this.p.geo), spOf = new Map(this.animals.map(a => [a.id, a])), stAt = new Map(S.map(s => [s.k, s])), pairs = new Map();
      const addPair = (x, y, w) => { if (!x || !y || x === y) return; const lo = x.id < y.id ? x : y, hi = lo === x ? y : x, key = lo.id + ':' + hi.id; const p = pairs.get(key) || { a: lo, b: hi, n: 0 }; p.n += w; pairs.set(key, p); };
      for (const r of this.routes || []) if (r.cross) { const A = stAt.get(r.a), B = stAt.get(r.b); if (A && B) addPair(spOf.get(A.sp), spOf.get(B.sp), 1); }
      for (const st of S) { const R = (this.realms || []).find(q => q.id === st.realm); if (R && R.sp !== st.sp) addPair(spOf.get(st.sp), spOf.get(R.sp), 3); }
      for (const pr of [...pairs.values()].sort((u, v) => u.a.id - v.a.id || u.b.id - v.b.id)) {
        this._learnFrom(pr.a, pr.b, pr.n, yrs); this._learnFrom(pr.b, pr.a, pr.n, yrs);
        this._loans(pr.a, pr.b, pr.n, yrs);
      }
      this._absorb(spOf);
    }
    /** Build 71: a tongue gains the words its people's life asks for (numbers, directions), often borrowed from a neighbour; a writing people
     *  has a script, taken from the neighbour it learned writing from or drawn as pictures of its own, which in time becomes syllables, then letters
     *  (as signs for words gave way to signs for sounds: Sumerian to Phoenician to Greek), or takes the letters of a neighbour that has them.
     *  Draws come from a stream of the year and the people, never the planet's. Planet.OFF_TONGUE gives back build 70. */
    _tongues() {
      const Lg = ledger(), yrs = Math.max(1, this.p.geo);
      for (const sp of this.animals) {
        if (!sp.skills.language || !sp.lang) continue;
        const K = sp.skills, want = ['one', 'three'];
        if (K.herding || K.farming || K.pottery || K.seafarm) want.push('four', 'five');
        if (sp.money || K.writing || K.metal) want.push('ten');
        if (K.writing) want.push('hundred');
        if (K.farming || K.seafarm) want.push('sunrise', 'sunset');
        if (K.boats || K.wheel || K.currents) want.push('north', 'south');
        const near = this.animals.filter(o => o !== sp && o.lang && sp.contact && sp.contact.has(o.id) && ((sp.under && sp.under[o.id]) || 0) >= 0.25);
        if (want.some(c => !sp.lang.lex[c])) {
          const rs = seedState((this.year * 6271 + sp.id * 92821) | 0);
          const got = tongue().gain(sp.lang, want, () => nextRand(rs), near.map(o => o.lang), 0.6);
          const big = got.filter(g => ['five', 'ten', 'hundred'].includes(g.c));
          for (const g of big) Lg.add(this, 'learned', { text: `The ${sp.name} began to count to ${g.c}: "${g.w}"${g.from ? `, a word taken from ${g.from}` : ''}`, p: sp.id, pn: sp.name, c: [Lg.W(g.c === 'hundred' ? 'writing kept tallies too long to hold in the head' : g.c === 'ten' ? 'trade and metal asked for counting past the fingers of a hand' : 'flocks and fields asked for counting')], d: { word: g.c } });
        }
        if (!K.writing) continue;
        const S = sp.script;
        if (!S) {
          const from = near.find(o => o.script && o.skills.writing);
          sp.script = from ? { kind: from.script.kind, seed: from.script.seed, from: from.name, year: this.year } : { kind: 'pictures', seed: (sp.id * 2654435761) >>> 0, from: '', year: this.year };
          Lg.add(this, 'learned', { text: `The ${sp.name} began to write, in ${sp.script.kind === 'pictures' ? 'pictures, one sign for each word' : sp.script.kind === 'syllables' ? 'signs for syllables' : 'letters, a sign for each sound'}${from ? `, taken from the ${from.name}` : ' of their own'}`, p: sp.id, pn: sp.name, c: [from ? Lg.W(`their neighbours the ${from.name} already wrote`) : Lg.W('no neighbour they understood wrote yet')], d: { script: sp.script.kind } });
          continue;
        }
        const age = this.year - S.year, nb = near.find(o => o.script && o.script.kind === 'letters');
        const next = S.kind === 'pictures' && (age >= 400 || (nb && age >= 50)) ? 'syllables' : S.kind === 'syllables' && (age >= 600 || (nb && age >= 50)) ? 'letters' : '';
        if (next) {
          const took = next === 'letters' && nb && age < 600;
          Object.assign(S, { kind: next, year: this.year, from: took ? nb.name : S.from, seed: took ? nb.script.seed : S.seed });
          Lg.add(this, 'learned', { text: `The ${sp.name}'s writing became ${next === 'syllables' ? 'signs for syllables' : 'letters, a sign for each sound'}${took ? `, taken from the ${nb.name}` : ''}`, p: sp.id, pn: sp.name, c: [took ? Lg.W(`the ${nb.name} wrote in letters, and they understood each other`) : Lg.F('years', age, 'years of writing in the old way')], d: { script: next } });
        }
        void yrs;
      }
    }
    /** x improves the crafts it shares with y toward y's level times their understanding. The first real lift is written in the ledger. */
    _learnFrom(x, y, n, yrs) {
      const und = (x.under && x.under[y.id]) || 0; if (und < 0.25) return;
      const C = culture(), r = Math.min(1, 0.004 * n * yrs) * (typeof globalThis.Tellings !== 'undefined' ? globalThis.Tellings : require('./tellings.js')).learnMult(x); /* build 70: a people that fears strangers learns from them slowly */
      for (const id of Object.keys(y.skills)) {
        const xs = x.skills[id], ys = y.skills[id];
        if (!xs || !ys || typeof xs.q !== 'number' || typeof ys.q !== 'number') continue;
        const tq = ys.q * und; if (tq <= xs.q + 0.01) continue;
        const q0 = xs.q; xs.q = Math.round((xs.q + (tq - xs.q) * r) * 1000) / 1000; if (xs.cap !== undefined && xs.q > xs.cap) xs.cap = xs.q;
        if (xs.from !== y.id && tq - q0 > 0.1) {
          xs.from = y.id; const sk = C.SKILLS.find(k => k.id === id), Lg = ledger();
          Lg.add(this, 'spread', { text: `The ${x.name} began to learn better ${sk ? sk.name.toLowerCase() : id} from the ${y.name}`, p: x.id, pn: x.name, q: y.id, qn: y.name,
            c: [Lg.F('theirs', ys.q, `how good the ${y.name} are at it`), Lg.F('ours', q0, `how good the ${x.name} were`), Lg.F('under', und, 'how well they understand each other'), Lg.F('routes', n, 'routes between them (a held town counts three)')], d: { skill: id } });
        }
      }
    }
    /** Loanwords: a few words a century pass along busy routes, mostly from the people with more towns and crafts. */
    _loans(a, b, n, yrs) {
      if (!a.lang || !b.lang || !a.skills.language || !b.skills.language) return;
      const und = (a.under && a.under[b.id]) || 0; if (und < 0.25) return;
      const pr = sp => 1 + this.settlements.filter(s => s.sp === sp.id).length + Object.keys(sp.skills).length / 4, pa = pr(a), pb = pr(b);
      /* draws from a stream of its own (seeded by year and pair), so words passing do not shift every later draw of the planet */
      const rs = seedState((this.year * 7919 + a.id * 104729 + b.id * 1299709) | 0), rnd = () => nextRand(rs);
      const e = Math.min(3, 0.008 * n * yrs * und), k = Math.floor(e) + (rnd() < e % 1 ? 1 : 0), Cn = tongue().CONCEPTS;
      for (let i = 0; i < k; i++) {
        const aLends = rnd() < pa / (pa + pb), c = Cn[Math.floor(rnd() * Cn.length)];
        tongue().borrow(aLends ? b.lang : a.lang, aLends ? a.lang : b.lang, c);
      }
    }
    /** A town held under another people's rule for long enough (120 years, more for a big town) is absorbed. */
    _absorb(spOf) {
      const root = sp => { let x = sp, n = 0; while (x && x.peopleOf && n++ < 20) { const p = spOf.get(x.peopleOf.id); if (!p) return 'g' + x.peopleOf.id; x = p; } return x ? x.id : 0; };
      for (const st of this.settlements) {
        const R = (this.realms || []).find(q => q.id === st.realm);
        if (!R || R.sp === st.sp) { if (st.heldBy) delete st.heldBy; continue; }
        if (!st.heldBy || st.heldBy.r !== R.id) st.heldBy = { r: R.id, since: this.year };
        const need = Math.round(120 * (1 + (st.size || 0) / 3000));
        if (st.absorbed || this.year - st.heldBy.since < need) continue;
        const sy = spOf.get(st.sp), sx = spOf.get(R.sp); if (!sy || !sx) continue;
        const Lg = ledger(), yrsHeld = this.year - st.heldBy.since;
        if (root(sy) === root(sx) && sy.land === sx.land) {
          const D = this._demog(), owned = st.dem !== undefined;
          if (D && owned !== (sx.dem?.U != null)) continue;
          /* kin: the town and the folk around it join the rulers' people */
          const W = this.W, others = this.settlements.filter(o => o !== st && o.sp === sy.id), i0 = st.k % W, j0 = (st.k / W) | 0;
          const dd = (o, i, j) => { const di = Math.abs((o.k % W) - i); return Math.hypot(Math.min(di, W - di), ((o.k / W) | 0) - j); };
          let moved = 0, total = 0;
          for (let dj = -3; dj <= 3; dj++) for (let di = -3; di <= 3; di++) {
            const j = j0 + dj; if (j < 0 || j >= this.H) continue; const i = (i0 + di + W) % W, k = j * W + i, c = sy.cover[k]; if (!(c > 0)) continue;
            const dt = Math.hypot(di, dj); if (dt > 3 || others.some(o => dd(o, i, j) < dt)) continue;
            sx.cover[k] = Math.min(1, (sx.cover[k] || 0) + c); sy.cover[k] = 0; moved += c;
          }
          for (let k = 0; k < this.N; k++) total += sy.cover[k] || 0;
          const f = total + moved > 0 ? moved / (total + moved) : 0, sh = (sy.share || 0) * f; sy.share = (sy.share || 0) - sh; sx.share = (sx.share || 0) + sh;
          if (sy.persons) { const go = sy.persons.filter(q => q.st === st.id); sy.persons = sy.persons.filter(q => q.st !== st.id); sx.persons = (sx.persons || []).concat(go); }
          if (D && owned) D.absorb(st, sx.id);
          else st.sp = sx.id;
          st.lineage = sx.name; st.absorbed = this.year; delete st.heldBy;
          Lg.add(this, 'absorbed', { text: `${st.name} became a town of the ${sx.name}, its folk one people with their rulers`, p: sx.id, pn: sx.name, q: sy.id, qn: sy.name, t: st.id, tn: st.name,
            c: [Lg.F('years', yrsHeld, 'years held under their rule'), Lg.W(`the ${sy.name} and the ${sx.name} were of one stock`)] });
          this.log_(sx, `took ${st.name} of the ${sy.name} in as their own`);
        } else {
          /* strangers: the held town takes up the rulers' words and ways, and understanding between the two grows full */
          st.absorbed = this.year;
          let n = 0;
          if (sy.lang && sx.lang) { const Cn = tongue().CONCEPTS; for (let i = 0; i < Cn.length && n < 12; i++) if (tongue().borrow(sy.lang, sx.lang, Cn[(i + st.id) % Cn.length])) n++; }
          (sy.bil || (sy.bil = {}))[sx.id] = 1; (sx.bil || (sx.bil = {}))[sy.id] = Math.max((sx.bil || {})[sy.id] || 0, 0.5);
          Lg.add(this, 'absorbed', { text: `The folk of ${st.name} took up the speech and ways of the ${sx.name}, who ruled them`, p: sy.id, pn: sy.name, q: sx.id, qn: sx.name, t: st.id, tn: st.name,
            c: [Lg.F('years', yrsHeld, 'years held under their rule'), Lg.F('words', n, 'words of the rulers taken into their tongue'), Lg.W(`the ${sy.name} and the ${sx.name} were not of one stock, so the town stayed ${sy.name}`)] });
          this.log_(sy, `the folk of ${st.name} took up the ways of the ${sx.name}`);
        }
      }
    }
    /** Knowledge lives in people. A craft needs enough hands that hold it, its own or a speaking neighbour's, or it slips away:
     *  Tasmania, cut off by the sea, lost fishing and bone tools (Henrich 2004); in Oceania, islands with fewer people and less contact kept fewer tools
     *  (Kline and Boyd 2010); Greece forgot writing for four centuries after its palaces fell. Only a settled people's craft can go, and only one that nothing
     *  else it holds rests on, so a people with Science keeps its Philosophy and Writing. Writing and stories slow the loss. Gentle: centuries, not years. */
    forgetCulture() {
      if (Planet.OFF_FORGET) return;
      const S = this.settlements;
      if (!S.length) return;
      const C = culture(),
        heads = new Map(),
        yrs = Math.max(1, this.p.geo);
      for (const st of S) heads.set(st.sp, (heads.get(st.sp) || 0) + st.size);
      const restsOn = (sp, id) =>
        Object.keys(sp.skills).some(
          o =>
            o !== id &&
            (C.SKILLS.find(s => s.id === o) || { after: [] }).after.some(a =>
              Array.isArray(a) ? a.includes(id) && !a.some(x => x !== id && sp.skills[x]) : a === id
            )
        );
      for (const sp of this.animals) {
        const h = heads.get(sp.id);
        if (!h || !sp.skills) continue;
        for (const id of Object.keys(sp.skills)) {
          const need = KEEP_HANDS[id];
          if (!need || restsOn(sp, id)) continue;
          let have = h;
          if (sp.contact && sp.under)
            for (const o of this.animals)
              if (o !== sp && sp.contact.has(o.id) && o.skills[id] && (sp.under[o.id] || 0) >= 0.25) have += 0.5 * (heads.get(o.id) || 0);
          if (have >= need) continue;
          const short = 1 - have / need,
            rate = ((short * short) / 1000) * (sp.skills.writing && id !== 'writing' ? 0.5 : 1) * (sp.lore ? 0.7 : 1) * ((this.settlements || []).some(s => s.sp === sp.id && s.works && s.works.learning >= 2) ? 0.5 : 1); /* build 93: what is in a library is not easily lost */
          if (this.rand() >= 1 - Math.exp(-rate * yrs)) continue;
          const name = (C.SKILLS.find(s => s.id === id) || { name: id }).name,
            L = sp.lost || (sp.lost = {}),
            n = ((L[id] && L[id].n) || 0) + 1;
          {
            const Lg = ledger(), nm2 = (C.SKILLS.find(s => s.id === id) || { name: id }).name;
            Lg.add(this, 'forgot', {
              text: `The ${sp.name} forgot ${nm2.toLowerCase()}`,
              p: sp.id, pn: sp.name,
              c: [Lg.F('hands', have, 'people left who held it'), Lg.F('need', need, 'people it takes to keep it alive'), sp.skills.writing && id !== 'writing' ? Lg.W('writing slowed the loss, but could not stop it') : null],
              d: { skill: id }
            });
          }
          delete sp.skills[id];
          if (sp.ways) delete sp.ways[id];
          L[id] = { year: this.year, geo: this.geoYears || 0, n, heads: Math.round(have) };
          if (id === 'writing' && sp.code) {
            sp.codeLost = sp.code.name;
            sp.code = null;
            for (const r of sp.norms || []) r.written = false;
          }
          this.forgotten = (this.forgotten || 0) + 1;
          this.applyCulture(sp);
          if (n <= 2)
            this.log_(
              sp,
              `forgot ${name.toLowerCase()}: too few of them were left to keep it alive (about ${Math.round(have).toLocaleString()} where it takes ${need.toLocaleString()})` +
                (id === 'writing' && sp.codeLost ? '; the ' + sp.codeLost + ' is now only remembered' : '')
            );
          break;
        }
      } // at most one craft lost a year per people
    }
    /** Peoples: each settlement holds the ground around it; settlements of one lineage trade; neighbours of different lineages
     *  learn from each other, and now and then the stronger sacks the weaker. */
    /** One line on what would move this world forward, read from its present state. The player can ignore it. */
    advice() {
      const st = this.stats || {},
        A = this.animals,
        C = culture(),
        p = this.p;
      if (st.balanced === false && (p.ocean || 0) < 0.05)
        return 'This world has no seas, so nothing can live here yet. An icy comet brings water: choose the Impact tool with an icy comet and tap the planet.';
      if (st.balanced === false)
        return 'Conditions here are too harsh for life. Check the temperature and air pressure readouts, and adjust the sun, the air or the core until it reads balanced.';
      if (!this.species.length && !(this.nppSea > 0.01) && !A.length)
        return 'There is no life here. Tap First cells only to seed the sea, then give it deep time.';
      if (!this.species.length)
        return 'Life is still in the sea. Set the clock to 1 million years a step and it will come ashore where tides and rain keep the shore wet.';
      if (!A.length)
        return 'Plants are established but no animals yet. They arise in the sea once there is plankton and about 3% oxygen, over tens of millions of years: set 1 million years a step, or build the first animal in the Cells view.';
      if (!A.some(a => a.land))
        return 'Animals live only in the sea. Wait for one to walk out, or design one with legs and lungs from a sea animal (tap its chip, then Evolve).';
      const able = A.filter(a => a.land && a.wits >= 1 && a.grasp >= 0.3),
        skilled = A.filter(a => Object.keys(a.skills).length).sort((a, b) => Object.keys(b.skills).length - Object.keys(a.skills).length);
      if (!able.length && !skilled.some(a => a.wits >= 1) && !(this.settlements || []).length)
        return "No animal can build a culture yet: that needs a large brain and a way to hold things. Give it deep time (10,000 years a step), or tap an animal's chip, Evolve, and add both.";
      const lead = skilled[0] || able[0],
        n = Object.keys(lead.skills).length;
      if (!n)
        return `${lead.name} could learn skills. The first takes hundreds of thousands of years: set the clock to 10,000 years a step and it will get there by itself. If you like, open the Close-up on a tile where it lives and show it how.`;
      const mine = this.settlements.filter(x => x.sp === lead.id);
      if (!mine.length)
        return lead.wits < 1
          ? `${lead.name} has ${n} skill${n > 1 ? 's' : ''} but cannot settle until a daughter line evolves a large brain. In deep time that may come by itself, to it or to another kind; or evolve one yourself.`
          : !lead.skills.language
            ? `${lead.name} has ${n} skill${n > 1 ? 's' : ''} and roams in bands. It will settle once it has Language (which needs a large brain and a life in groups) and Shelter. It needs nothing from you.`
            : `${lead.name} has ${n} skill${n > 1 ? 's' : ''} and will settle once it has Shelter and lives thickly enough somewhere. It needs nothing from you.`;
      {
        /* a host in the field, or one of its towns under siege (campaign.js) */
        const sieged = mine.find(x => x.besieged),
          host = (this.hosts || []).find(h => h.sp === lead.id && h.state !== 'home');
        if (sieged) return `${sieged.name} is under siege. Its stores decide how long it holds; walls and a granary paid for in peace are what save it. The town's card has a War hosts section; a Peace stone nearby leans its neighbours toward peace, but it cannot lift a siege.`;
        if (host) return `A host of ${lead.name}, ${host.men.toLocaleString('en-US')} strong, is ${host.state === 'siege' ? 'besieging ' + host.targetName : 'marching on ' + host.targetName}. It eats the land it crosses and loses men every season; follow its banner on the map, and watch its battles from the town's card.`;
      }
      {
        const sick = mine.find(x => disease().load(x) > 0.02);
        if (sick) {
          const healer = (lead.persons || []).find(q => q.role === 'healer' && q.alive !== false);
          return `A sickness${sick.dzLast && sick.dzLast.name ? ', the ' + sick.dzLast.name + ',' : ''} is raging at ${sick.name}. ${lead.name} will find its own answers, faster for the suffering${lead.skills.healers ? '' : ' (it has no healers yet)'}. ${healer ? `You can hearten ${healer.nm}, its healer: tap the town, Talk, and answer them.` : 'Good years keep the hungry from being the first to die.'} The Sickness map shows where it goes.`;
        }
      }
      if (lead.skills.industry && !lead.skills.clean)
        return `${lead.name} is burning fossil carbon and CO2 is at ${Math.round(p.co2)} ppm. It will reach Clean energy in its own time, about three centuries. You can hurry it by answering one of its people about the hot summers, or soften the damage with CO2 scrubbers.`;
      if (lead.skills.clean)
        return `${lead.name} has reached Clean energy, as far as the skill tree goes for now. Claim another planet in the Solar system view and begin again.`;
      if (lead.skills.farming && lead.res && !this.hasStone(lead))
        return `${lead.name} farms but has no building stone in its lands, so its villages cannot become towns. Raise land near them into hills.`;
      if (lead.skills.metal && !lead.skills.iron && !this.hasRes(lead, 'iron') && lead.skills.science)
        return `${lead.name} has no iron ore in its lands or a neighbour's, so it cannot learn Ironworking or reach Industry. Iron lies in hills and wet lowland bogs.`;
      if (lead.skills.pottery && !lead.skills.metal && !this.hasOre(lead))
        return `${lead.name} has no metal ore in its lands, so it cannot learn Metalworking or reach Industry. It needs lands in the hills, or a speaking neighbour to trade with.`;
      const other = skilled.find(a => a !== lead && lead.contact && lead.contact.has(a.id));
      if (other && !(lead.lore && other.lore))
        return `${lead.name} and ${other.name} are neighbours and may fight. Peoples who both keep stories trade instead; they may come to that through customs of their own, or you can give each a story (Close-up, third button).`;
      if (!lead.lore)
        return `${lead.name} has ${n} skills. What it knows would die with it: it has no stories yet. A custom of burial or song would fix that in time, or you can give one of its people a story (Close-up, third button).`;
      if (lead.skills.farming && p.geo > 100)
        return `${lead.name} farms: history now moves in centuries. Set the clock to 100 years a step so it is not skipped.`;
      if (C.outlook(lead).every(x => !x.ok || lead.skills[x.id] || !disease().canLearn(this, lead, x.id))) /* the healing branch only for a people that has known sickness */
        return lead.land
          ? `${lead.name} has learned all ${n} skills its body allows. A daughter with better hands or a bigger brain could go further: design one from its card (Evolve).`
          : `${lead.name} has learned all ${n} skills a sea people can. Its road runs by vents, reefs and currents instead of fire and metal; a daughter with better hands or a bigger brain could go further: design one from its card (Evolve).`;
      const realms = (this.realms || []).filter(R => this.settlements.some(st => st.realm === R.id && st.sp === lead.id));
      return `${lead.name} has ${n} of ${C.SKILLS.length} skills and ${mine.length} settlement${mine.length > 1 ? 's' : ''}${
        realms.length
          ? ', ruled as the ' +
            realms
              .slice(0, 2)
              .map(R => R.name)
              .join(' and the ')
          : ''
      }. Everything from here happens by itself. Tap a settlement for its story and its Town view, or open the Realms layer.`;
    }
    /** A random number in [0, 1) from this planet's own seeded stream. */
    rand() {
      return nextRand(this.rs);
    }
    /** Everything needed to bring this planet back: its own fields, minus functions (those are rebuilt from the seed). Safe to hand to structuredClone or IndexedDB. */
    snapshot() {
      /* The year's waiting work is not finished here (that would change the future): where it stands is in _jd, and restore() rebuilds it. */
      const o = {};
      for (const k of Object.keys(this)) if (typeof this[k] !== 'function' && k !== '_job' && k !== 'sliced' && k !== 'splitSteps' && k !== 'stageMs') o[k] = this[k];
      if (o._jd) o._jd = Object.assign({}, o._jd);
      /* A lineage keeps two whole-map arrays (where it lives, where it could). Only about a tenth of the map is ever non-zero, so the saved picture keeps just those: the same numbers in a fifth of the room. */
      for (const key of ['species', 'fungi', 'animals']) if (Array.isArray(o[key])) o[key] = o[key].map(x => Object.assign({}, x, { cover: packArr(x.cover), suit: packArr(x.suit) }));
      return o;
    }
    /** Rebuild a planet from snapshot(). */
    static restore(snap) {
      Planet._restoring = true;
      let q;
      try {
        q = new Planet(snap.p, snap.W, snap.H);
      } finally {
        Planet._restoring = false;
      }
      for (const k of Object.keys(snap)) q[k] = snap[k];
      if (!('succ' in snap)) delete q.succ; /* build 64b: a saved world carries on as it was saved; only new worlds go through succession */
      if (q._jd) q._jd = Object.assign({}, q._jd);
      if (Array.isArray(q._depC)) { const a = new Array(q.N); q._depC.forEach((v, i) => { if (v !== undefined && v !== null) a[i] = v; }); q._depC = a; } /* build 85: the deposits cache comes back with its gaps as gaps (a save filled them with empties, so a loaded world hashed differently from the one it came from) */
      q._resumeJob();
      for (const key of ['species', 'fungi', 'animals']) if (Array.isArray(q[key])) q[key] = q[key].map(x => { if (x.cover && x.cover.sp) x.cover = unpackArr(x.cover); if (x.suit && x.suit.sp) x.suit = unpackArr(x.suit); return x; }); /* (older saves hold the whole arrays and pass through) */
      for (const a of q.animals || []) {
        if (a.L && a.L.reach === undefined) a.L.reach = 0;
        /* saves from before beaks, trunks and arms */ if (a.brain && a.brain.length !== BRAIN.NW) {
          a.brain = widenBrain(a.brain);
          a.mind = 0;
        } /* saves from before the senses were widened */
      }
      return q;
    }
    /** What the ground offers a settled people: metal ore in some mountain rock, building stone in high country, good soil on river lowlands. */
    resourceAt(k) {
      const e = this.elev[k];
      if (e <= 0) return null;
      const d = this.depositsAt(k);
      return d.copper ? 'ore' : e > 450 ? 'stone' : this.flow[k] > 800 ? 'soil' : null;
    }
    /** What lies in the rock of a land tile, each as a richness from 0 (none) to 1. Placed by what the ground is, as on Earth:
     *  copper in mountains, most of all over subducting plates and volcanic arcs (porphyry copper); tin rare and in clusters, in high granite country
     *  and washed down into rivers below it (where early tin was mostly found); iron common in hills and in wet, cool lowland bogs; gold in a few
     *  mountain provinces and the rivers below them; coal in old lowland basins; obsidian on volcanic ground. A vein the player has had a landslide bare
     *  (P.veins) adds to these. Deterministic for a planet's seed, and moves with the land as plates and erosion reshape it. */
    depositsAt(k) {
      const key = Math.floor((this.geoYears || 0) / 10000) * 100000 + Math.floor(this.year / 25);
      if (this._depKey !== key || !this._depC) { this._depKey = key; this._depC = new Array(this.N); } /* what lies in the rock changes slowly: worked out again every 25 years, or 10,000 in deep time */
      return this._depC[k] || (this._depC[k] = this.depositsAtNow(k));
    }
    depositsAtNow(k) {
      const e = this.elev[k],
        d = { copper: 0, tin: 0, iron: 0, gold: 0, coal: 0, obsidian: 0 };
      if (e <= 0) return d;
      const sd = this.p.seed || 1,
        hh = salt => Math.abs(Math.sin(k * 12.9898 + sd * 78.233 + salt * 39.7) * 43758.5453) % 1,
        W = this.W,
        i = k % W,
        j = (k / W) | 0;
      const reg = salt => Math.abs(Math.sin(((i >> 3) + 101 * (j >> 3)) * 7.123 + sd * 3.77 + salt * 11.3) * 24634.6345) % 1; // provinces of 8 by 8 tiles
      const h0 = Math.abs(Math.sin(k * 12.9898 + sd * 78.233) * 43758.5453) % 1,
        arc = (this.bound && this.bound[k] === 1) || (this.volc && this.volc[k] > 0.3),
        volc = this.volc ? this.volc[k] : 0,
        flow = this.flow[k],
        rain = this.rain[k],
        T = this.Tmean[k];
      if (e > 350 && h0 < 0.1 + (arc ? 0.08 : 0)) d.copper = 0.4 + 0.6 * hh(1);
      if (reg(2) < 0.12) {
        if (e > 450 && hh(3) < 0.15) d.tin = 0.4 + 0.6 * hh(4);
        else if (flow > 800 && hh(5) < 0.12) d.tin = 0.3 + 0.3 * hh(4);
      }
      if (e > 150 && hh(6) < 0.2) d.iron = 0.4 + 0.6 * hh(7);
      else if (e < 300 && rain > 900 && T < 14 && hh(8) < 0.25) d.iron = 0.25 + 0.25 * hh(7);
      if (reg(9) < 0.25 && ((e > 500 && hh(10) < 0.05) || (flow > 1500 && hh(11) < 0.1))) d.gold = 0.3 + 0.7 * hh(12);
      if (e > 20 && e < 500 && rain > 500 && reg(13) < 0.25 && hh(14) < 0.3) d.coal = 0.4 + 0.6 * hh(15);
      if (volc > 0.3 && hh(16) < 0.2) d.obsidian = 0.5 + 0.5 * hh(17);
      const v = this.veins && this.veins[k];
      if (v && d[v] !== undefined) d[v] = Math.max(d[v], 0.8);
      return d;
    }
    /** Can a people get at a material: in its own lands, from a speaking neighbour who has it, or in its stores by trade? */
    hasRes(sp, kind) {
      const good = kind === 'ore' ? 'ore' : kind;
      if (sp.res && (sp.res[kind] > 0 || sp.res[kind + 'From'])) return true;
      return (this.settlements || []).some(st => st.sp === sp.id && st.stock && (st.stock[good] || 0) > 0.05);
    }
    /** Material needs of the skills that work metal: no smelting what a people cannot get. */
    canWork(sp, id) {
      if (!disease().canLearn(this, sp, id)) return false; /* the healing branch is only sought by a people that has known sickness (disease.js) */
      if (id === 'metal') return this.hasRes(sp, 'ore');
      if (id === 'bronze') return this.hasRes(sp, 'ore') && this.hasRes(sp, 'tin');
      if (id === 'iron') return this.hasRes(sp, 'iron');
      return true;
    }
    hasOre(sp) {
      return this.hasRes(sp, 'ore');
    }
    hasStone(sp) {
      if (sp.land === false && sp.skills && sp.skills.reef) return true; /* a sea people grows its town walls from living coral */
      return !!(sp.res && (sp.res.stone > 0 || sp.res.stoneFrom));
    }
    /** Town life for one year, straight through (off the page). */
    growCivil() {
      const ctx = this._civilPre();
      if (ctx) society().year(this, ctx); /* no towns: no town life this year (as before build 61) */
    }
    /** Build 61: the same on the page, in segments: who holds which ground, routes and contact first, then town life itself (society.js yearGen),
     *  pausing between its phases. A save made part-way keeps where it stands in _jd.soc and carries on exactly. */
    *growCivilGen(resume) {
      const R = resume && resume.soc;
      let ctx;
      if (R) {
        ctx = { byId: new Map(this.animals.map(a => [a.id, a])), fights: this._thawFights(R.fights) };
      } else {
        ctx = this._civilPre();
        if (!ctx) return; /* no towns this year */
      }
      const S = this.settlements,
        ids = R && R.fights ? R.fights : null;
      const freeze = ph => ph === 0 ? { pos: ctx.fights.map(f => [S.indexOf(f[0]), S.indexOf(f[1]), f[2] ? f[2].id : 0, f[3] ? f[3].id : 0]) } : { id: ctx.fights.map(f => [f[0].id, f[1].id, f[2] ? f[2].id : 0, f[3] ? f[3].id : 0]) };
      const save = c => { if (this._jd) { this._jd.gy = (this._jd.gy || 0) + 1; c.fights = freeze(c.ph); this._jd.soc = c; } };
      if (!R) save({ ph: 0 }), yield;
      yield* society().yearGen(this, ctx, R && R.ph ? R : null, save);
    }
    _thawFights(F) {
      const S = this.settlements, byId = new Map(this.animals.map(a => [a.id, a]));
      if (!F) return [];
      if (F.pos) return F.pos.map(([a, b, x, y]) => [S[a], S[b], byId.get(x), byId.get(y)]);
      const st = id => S.find(s => s.id === id) || { id, gone: 1 };
      return F.id.map(([a, b, x, y]) => [st(a), st(b), byId.get(x), byId.get(y)]);
    }
    _civilPre() {
      const W = this.W,
        H = this.H,
        S = this.settlements,
        own = this.owner,
        byId = new Map(this.animals.map(a => [a.id, a]));
      own.fill(0);
      this.routes = [];
      for (const a of this.animals) {
        a.cTrade = 1;
        a.contact = null;
        a.res = null;
        a.under = null;
      }
      if (!S.length) {
        this.realms = [];
        this.society = null;
        return;
      }
      const best = new Float32Array(this.N);
      S.forEach((st, n) => {
        const sp = byId.get(st.sp);
        if (!sp) return;
        const r = Planet.OFF_TOWNS ? 2 + 2 * st.tier : townRadius(st), /* build 65: its ground reaches as far as its numbers (was: two tiles per rank) */
          i0 = st.k % W,
          j0 = (st.k / W) | 0;
        st.land = 0; // territory: reaches further as the place grows
        for (let dj = -r; dj <= r; dj++) {
          const jj = j0 + dj;
          if (jj < 0 || jj >= H) continue;
          for (let di = -r; di <= r; di++) {
            const d = Math.hypot(di, dj);
            if (d > r) continue;
            const q = jj * W + ((i0 + di + W) % W);
            if (this.elev[q] > 0 !== sp.land) continue;
            const sc = r + 1 - d;
            if (sc > best[q]) {
              best[q] = sc;
              own[q] = n + 1;
            }
          }
        }
      });
      for (const st of S) st.res = { ore: 0, stone: 0, soil: 0, tin: 0, iron: 0, gold: 0, coal: 0, obsidian: 0 };
      for (let q = 0; q < this.N; q++)
        if (own[q]) {
          const st = S[own[q] - 1];
          st.land++;
          const r = this.resourceAt(q);
          if (r) st.res[r]++;
          if (this.elev[q] > 0) {
            const d = this.depositsAt(q);
            for (const kd of ['tin', 'iron', 'gold', 'coal', 'obsidian']) if (d[kd]) st.res[kd]++;
          }
        }
      for (const st of S) {
        const sp = byId.get(st.sp);
        if (!sp) continue;
        const R = sp.res || (sp.res = { ore: 0, stone: 0, soil: 0, tin: 0, iron: 0, gold: 0, coal: 0, obsidian: 0, oreFrom: '', stoneFrom: '' });
        for (const kd in st.res) R[kd] = (R[kd] || 0) + st.res[kd];
      } // a people pools what all its settlements hold
      const dist = (a, b) => {
          const di = Math.abs((a.k % W) - (b.k % W));
          return Math.hypot(Math.min(di, W - di), ((a.k / W) | 0) - ((b.k / W) | 0));
        },
        links = new Map(),
        fights = [],
        met = new Set();
      for (let a = 0; a < S.length; a++)
        for (let b = a + 1; b < S.length; b++) {
          const A = S[a],
            B = S[b],
            d = dist(A, B),
            sa = byId.get(A.sp),
            sb = byId.get(B.sp);
          if (!sa || !sb) continue;
          if (!boats().reach(this, A, B, sa, sb)) continue; /* open water between them that neither people's boats can cross (boats.js) */
          if (A.sp === B.sp) {
            if (d <= (sa.skills.wheel || sa.skills.currents ? 24 : 12)) {
              if (!OFF.trade) this.routes.push({ a: A.k, b: B.k, sp: A.sp });
              if (!OFF.trade) links.set(A.sp, (links.get(A.sp) || 0) + 1);
            }
          } // trade within a people; the wheel doubles its reach
          else {
            if (d <= 14) {
              (sa.contact || (sa.contact = new Set())).add(sb.id);
              (sb.contact || (sb.contact = new Set())).add(sa.id);
              // how well the two understand each other: alike languages are understood at once; unlike ones take generations of living side by side
              let und = 0;
              if (sa.skills.language && sb.skills.language && sa.lang && sb.lang) {
                const yrs = Math.max(1, this.p.geo),
                  ba = sa.bil || (sa.bil = {}),
                  bb = sb.bil || (sb.bil = {});
                const pk = Math.min(sa.id, sb.id) + ':' + Math.max(sa.id, sb.id);
                if (!met.has(pk)) {
                  met.add(pk);
                  ba[sb.id] = bb[sa.id] = Math.min(1, (ba[sb.id] || 0) + yrs / 400);
                } /* once a step for each pair of peoples, however many of their settlements touch */
                und = Math.max(tongue().similarity(sa.lang, sb.lang), ba[sb.id]);
                (sa.under || (sa.under = {}))[sb.id] = und;
                (sb.under || (sb.under = {}))[sa.id] = und;
              }
              const talk = und >= 0.25; // two speaking peoples can deal: what one lacks in ore or stone it gets from the other
              if (talk) {
                for (const kd of ['tin', 'iron', 'coal']) {
                  if (!sa.res[kd] && sb.res[kd]) sa.res[kd + 'From'] = sb.name;
                  if (!sb.res[kd] && sa.res[kd]) sb.res[kd + 'From'] = sa.name;
                }
                if (!sa.res.ore && sb.res.ore) sa.res.oreFrom = sb.name;
                if (!sb.res.ore && sa.res.ore) sb.res.oreFrom = sa.name;
                if (!sa.res.stone && sb.res.stone) sa.res.stoneFrom = sb.name;
                if (!sb.res.stone && sa.res.stone) sb.res.stoneFrom = sa.name;
              }
              if (talk && sa.lore && sb.lore && !OFF.trade) {
                this.routes.push({ a: A.k, b: B.k, sp: A.sp, cross: true });
                links.set(A.sp, (links.get(A.sp) || 0) + 1);
                links.set(B.sp, (links.get(B.sp) || 0) + 1);
                continue;
              }
            } // peoples who share stories trade and do not fight
            if (d <= 7) fights.push([A, B, sa, sb]);
          }
        }
      for (const a of this.animals) {
        if (!Object.keys(a.skills).length) continue;
        a.cTrade = 1 + 0.04 * Math.min(6, links.get(a.id) || 0);
        this.applyCulture(a);
        if (a.res && a.skills.farming) a.cFood -= 0.2 * a.skills.farming.q * (1 - Math.min(1, a.res.soil / 6));
        a.cFood *= a.cTrade;
      } // farming gives its full half again only with good river soil in a people's lands
      // industry burns fossil carbon. Earth's own burning runs near 10 billion tonnes of carbon a year and a little under half of it stays in the air.
      // Over thousands of years the sea takes up most of the rest, so on long steps a fifth is left to the slow carbon cycle.
      this.emitRate = 0;
      const yrs = Math.max(1, this.p.geo);
      for (const a of this.animals) {
        if (!a.skills.industry || a.skills.clean) continue;
        let heads = 0,
          coal = 0;
        for (const st of S)
          if (st.sp === a.id) {
            heads += st.size;
            if ((st.res && st.res.coal > 0) || (st.stock && (st.stock.coal || 0) > 0.3)) coal += st.size;
          }
        const coalShare = heads > 0 ? coal / heads : 0;
        a.coalShare = coalShare;
        /* coal under its towns or coming by road: England burned coal because it had coal (Nef); a people without it burns wood and peat, far less */ const ramp =
            Math.min(1, ((this.geoYears || 0) - (a.skills.industry.geo || 0) + (this.year - a.skills.industry.year) + 1) / 200),
          rate = Math.min(12, (10 * heads) / 100000) * ramp * (0.35 + 0.65 * coalShare),
          burn = Math.min(this.fossil, rate * yrs);
        if (burn <= 0) continue;
        this.fossil -= burn;
        this.burned += burn;
        this.emitRate += burn / yrs;
        if (!OFF.emissions) this.p.co2 = clamp(this.p.co2 + (burn / GTC_PER_PPM) * (yrs <= 100 ? 0.45 : 0.2), 1, 500000);
      }
      return { byId, fights }; // then town life: food stores, goods and money, raids and conquest, buildings and realms (society.js)
    }
    /** The player answers an animal's question (or shows a speechless one how): its lineage's learning takes a step.
     *  If the question was about a skill the lineage can reach, it turns to that skill. Once a year per lineage. */
    /** A dying lineage that was told stories to pass on leaves what it knew to its nearest living relative, as far as that body allows. */
    /* ---------- UI-001-P2: the death archive ----------
       A chain entry is a death record. A shape is what a lineage left behind. Only a chain eviction writes a
       tombstone: a shape can belong to a living lineage, so losing one says nothing about that lineage's fate. */
    deadArchive() {
      if (!this.deadLines) this.deadLines = {
        chain: [], shape: [], dropped: 0, droppedProtected: 0,
        deathsTotal: 0, deathsRecorded: 0, deathsRetained: 0, tombDropped: 0,
        tomb: { id: new Uint32Array(256), why: new Uint8Array(256), len: 0 }
      };
      return this.deadLines;
    }
    tombFind(id) { const T = this.deadArchive().tomb; for (let i = 0; i < T.len; i++) if (T.id[i] === id) return i; return -1; }
    /** Admit or replace one tombstone. The ring is dense: a replacement removes the old slot (clearing the tail it
     *  vacated) and appends at the newest position; an admission at capacity drops slot 0 and latches tombDropped.
     *  `why` is always 1 here — only a discarded death record writes one. */
    tombWrite(id) {
      const A = this.deadArchive(), T = A.tomb, at = this.tombFind(id);
      if (at >= 0) {
        for (let i = at; i < T.len - 1; i++) { T.id[i] = T.id[i + 1]; T.why[i] = T.why[i + 1]; }
        T.len -= 1; T.id[T.len] = 0; T.why[T.len] = 0;
      } else if (T.len === 256) {
        T.id.copyWithin(0, 1); T.why.copyWithin(0, 1); T.len = 255;
        T.id[255] = 0; T.why[255] = 0;
        if (A.tombDropped < 65535) A.tombDropped += 1;
      }
      T.id[T.len] = id; T.why[T.len] = 1; T.len += 1;
    }
    /** The chain entries a living lineage's parent chain still reaches. Those are the last to be evicted. */
    protectedChains(exclude) {
      const A = this.deadArchive(), by = new Map(), out = new Set();
      for (const e of A.chain) by.set(e.id, e);
      /* no depth cap: the walk stops because every step adds a new id, and the chain is finite */
      const walk = id => { while (id && by.has(id) && !out.has(id)) { out.add(id); id = by.get(id).parent; } };
      for (const key of ['animals', 'species', 'fungi']) for (const l of this[key] || []) if (l.id !== exclude) walk(l.parent);
      return out;
    }
    /** One lineage died: its death record joins the chain, its last shape joins the shape list, and a chain over the
     *  cap evicts the oldest unprotected entry — the one event that writes a tombstone. */
    recordDeath(sp, kind, group) {
      const A = this.deadArchive();
      A.deathsTotal += 1;
      let cells = 0;
      if (sp.cover) for (let k = 0; k < this.N; k++) if (sp.cover[k] >= 0.001) cells += 1;
      A.shape.push({ id: sp.id, cells });
      if (A.shape.length > 64) A.shape.shift(); /* a shape leaving the ring is not an event about the lineage */
      A.chain.push({ id: sp.id, kind, name: sp.name || '', parent: sp.parent || 0, parentName: sp.parentName || '',
        born: sp.born || 0, died: this.year, group: group || sp.id });
      A.deathsRecorded += 1;
      while (A.chain.length > 256) {
        const keep = this.protectedChains(sp.id);
        let at = A.chain.findIndex(e => !keep.has(e.id));
        if (at < 0) { at = 0; if (A.droppedProtected < 65535) A.droppedProtected += 1; }
        const gone = A.chain.splice(at, 1)[0];
        if (A.dropped < 65535) A.dropped += 1;
        this.tombWrite(gone.id);
      }
      A.deathsRetained = A.chain.length;
    }
    /* EXTINCT-001: the share of land where a lineage's suitability still reached 0.15, area-weighted — the threshold
     * the model already uses for a seed or spore. This is a measurement of suitable conditions, not a verdict about
     * climate: suit mixes warmth, water, rooting, upkeep, CO2 and vigour. Returns a percentage, 0 when there is none. */
    suitableShare(sp) {
      const { W, H, N } = this;
      if (!sp.suit || sp.suit.length !== N || !this.cosLat) return 0;
      let land = 0, fits = 0;
      for (let j = 0; j < H; j++) {
        const cw = this.cosLat[j];
        for (let i = 0; i < W; i++) {
          const k = j * W + i;
          if (this.elev[k] <= 0) continue;
          land += cw;
          if (sp.suit[k] >= 0.15) fits += cw;
        }
      }
      return land ? (100 * fits) / land : 0;
    }
    /* EXTINCT-001: one record of why a lineage left the world, written at the moment it goes. Bookkeeping only: it
     * reads what the year already computed, draws no random numbers, and is skipped whole when the ledger is off.
     * how: 'wither' (under the four-year rule), 'cap' (an evolving newcomer took its place), 'design' (a lineage the
     * player set down took its place), 'wipe' (the player removed it and its descendants). */
    noteExtinction(sp, kind, how, o) {
      o = o || {};
      const Lg = ledger();
      if (Lg.OFF.all) return 0;
      const noun = kind === 'fungus' ? 'fungus' : kind === 'animal' ? 'animal' : 'plant',
        ofWhat = kind === 'animal' ? (sp.land ? 'its share of the land at the end' : 'its share of the sea at the end') : 'its share of the land at the end',
        c = [], d = {};
      let text;
      if (how === 'wither') {
        text = `${sp.name} died out`;
        c.push(Lg.W(kind === 'animal' ? 'fewer than 1 in 10,000 of the planet for four years running' : 'fewer than 1 in 10,000 of the land for four years running'));
        c.push(Lg.F('share', sp.share || 0, ofWhat));
        const fits = this.suitableShare(sp);
        if (fits > 0) c.push(Lg.F('suitability', fits, 'the share of land where this lineage still had suitable conditions (suitability at least 0.15)', '%'));
      } else if (how === 'cap' || how === 'design') {
        text = how === 'cap' ? `${sp.name} was crowded out by ${o.by.name}` : `${sp.name} was displaced by ${o.by.name}, a lineage you set down`;
        c.push(Lg.W(`the world was full: ${o.cap} ${noun} lineages${how === 'cap' && o.why ? ', ' + o.why : ''}`));
        c.push(Lg.F('share', sp.share || 0, ofWhat));
        d.by = o.by.id;
      } else if (how === 'wipe') {
        text = `${sp.name} and its descendants were wiped out`;
        c.push(Lg.W('you wiped them out'));
        c.push(Lg.F('lineages', o.lineages, 'lineages lost with it'));
        d.group = o.group;
        d.lineages = o.lineages;
      } else return 0;
      return Lg.add(this, 'extinct', Object.assign({ text, p: sp.id, pn: sp.name, c }, Object.keys(d).length ? { d } : {}));
    }
    passOn(sp) {
      if (!sp.lore || !sp.skills || !Object.keys(sp.skills).length) return;
      const C = culture();
      const heir =
        this.animals.find(a => a !== sp && a.parent === sp.id) ||
        this.animals.find(a => a.id === sp.parent) ||
        this.animals.find(a => a !== sp && a.parent && a.parent === sp.parent);
      if (!heir) return;
      const known = new Set(Object.keys(heir.skills));
      let n = 0;
      for (const sk of C.SKILLS)
        if (sp.skills[sk.id] && !heir.skills[sk.id] && C.check(heir, sk.id, known).ok) {
          known.add(sk.id);
          heir.skills[sk.id] = { q: C.learnedQuality(heir, sk.id, heir.skills), year: sp.skills[sk.id].year, geo: sp.skills[sk.id].geo || 0 };
          n++;
        }
      if (n) {
        heir.lore = true;
        this.applyCulture(heir);
        this.log_(heir, `inherited ${n} skill${n > 1 ? 's' : ''} from the stories of ${sp.name}`);
      }
    }
    teach(spId, skillId, mode, src) {
      const sp = this.animals.find(a => a.id === spId),
        C = culture();
      if (!sp) return { ok: false, why: 'That lineage is gone.' };
      if (src !== 'idea' && sp.taught === this.year)
        return { ok: false, why: `${sp.name} has already been helped this year. Let the planet run on a year.` };
      const known = new Set(Object.keys(sp.skills));
      const can = id => !sp.skills[id] && C.check(sp, id, known).ok && this.canWork(sp, id);
      /* an answer cannot conjure ore */ let sk = skillId && can(skillId) ? C.SKILLS.find(x => x.id === skillId) : null;
      if (!sk) sk = sp.learning && can(sp.learning.id) ? C.SKILLS.find(x => x.id === sp.learning.id) : Planet.OFF_NEED ? C.SKILLS.find(x => can(x.id)) : this._bestByNeed(sp, C.SKILLS.filter(x => can(x.id)), C); /* build 66: an answer points at what their troubles call for */
      if (!sk) return { ok: false, why: `Nothing more is within ${sp.name}'s reach. Its body or brain would have to change first.` };
      if (!sp.learning || sp.learning.id !== sk.id) {
        /* SIM-FIX-001A: the same bookkeeping as the autonomous switch (see the ten-year choice above): keep the
           project set aside, take up the stored progress of the project chosen, and delete the restored entry. A
           player's answer or an idea no longer wipes research already done. */
        const keep = sp.progress || (sp.progress = {});
        if (sp.learning) keep[sp.learning.id] = sp.learning.prog;
        sp.learning = { id: sk.id, prog: keep[sk.id] || 0 };
        delete keep[sk.id];
      }
      // three ways to answer. tell: the most progress now. ask: little now, but they learn half again as fast for 30 steps of the clock.
      // story: little now, but what they know will outlive them: if the lineage dies, its nearest relative inherits its skills.
      // an answer is worth up to three steps of the lineage's own learning (so with help they learn up to four times as fast, whatever the clock),
      // and never more than a quarter of the skill for a speaking kind or a tenth for a speechless one. On a slow clock an early skill barely moves: culture needs deep time
      const own =
        ((0.4 + 0.6 * sp.wits) *
          (0.3 + 0.7 * sp.social) *
          (sp.skills.language ? 1.6 : 1) *
          (sp.skills.writing ? 1.5 : 1) *
          clamp(sp.share * 20, 0.2, 1) *
          Math.max(1, this.p.geo) *
          (1 + 0.25 * known.size)) /
        sk.years;
      const full = Math.min(3 * own, sp.skills.language ? 0.25 : 0.1),
        step = src === 'idea' ? full * 0.5 : mode === 'ask' || mode === 'story' ? full * 0.2 : full;
      /* an idea of their own that takes hold is worth half an answer */ sp.learning.prog = Math.min(0.999, sp.learning.prog + step);
      if (src !== 'idea') {
        sp.taught = this.year;
        const Lg = ledger(), pr = this._problems(sp), top = Object.entries(pr).sort((x, y) => y[1] - x[1])[0];
        if (!Planet.OFF_VOICE) { /* build 83: a people remembers being answered, as a voice that taught it */
          const V = sp.voice || (sp.voice = { n: 0, helped: 0, first: this.year, skills: [] }); V.n++; V.last = this.year; if (!V.skills.includes(sk.id)) V.skills.push(sk.id); if (V.skills.length > 8) V.skills.shift();
          memory().remember(this, sp, 'voice', `the voice from the sky that spoke to us of ${sk.name.toLowerCase()}`, 0.6);
        }
        Lg.add(this, 'told', { text: `You ${mode === 'ask' ? 'asked the ' + sp.name + ' a question back' : mode === 'story' ? 'gave the ' + sp.name + ' a story to pass on' : 'answered the ' + sp.name}, toward ${sk.name.toLowerCase()}`, p: sp.id, pn: sp.name,
          c: [Lg.W('told by the player'), top ? Lg.F(top[0], top[1], `their hardest problem then: ${top[0]}`) : null], d: { skill: sk.id, step: Math.round(step * 1000) / 1000 } });
      }
      if (mode === 'ask') sp.curious = this.year + 30;
      if (mode === 'story') sp.lore = true;
      if (src === 'idea') {
        sp.curious = Math.max(sp.curious || 0, this.year + 10);
        if (this.rand() < 0.35) this.inventCustom(sp);
      } /* an idea that takes hold leaves a people eager for more, as being asked a question back does */
      this.log_(
        sp,
        (src === 'idea'
          ? 'an idea of their own took hold'
          : mode === 'ask'
            ? 'was asked a question back and grew curious'
            : mode === 'story'
              ? 'was given a story to pass on'
              : sp.skills.language
                ? 'was answered'
                : 'was shown the way') +
          ': a step toward ' +
          sk.name.toLowerCase()
      );
      return { ok: true, skill: sk.name, step, prog: sp.learning.prog, mode: mode || 'tell', slow: full < 0.005 };
    }
    /** Where a lineage with shelter lives thickly on land, it settles. What it knows decides what the place becomes:
     *  camp (shelter) -> village (farming or herding: food that stays put) -> town (pottery and the wheel as well) -> city (writing). */
    *_settlementDemography(cultureDone = false, rates) {
      const D = this._demog(), job = this.dem;
      if (!D) {
        this.growCulture();
        this.growSettlements();
        return;
      }
      if (!job.prepared) {
        if (!cultureDone) {
          for (const a of this.animals) a.air = (this.p.o2 * Math.max(0.003, this.p.pressure)) / 100;
          this.growCulture();
        }
        this.growSettlements('prepare');
        job.prepared = true;
      }
      while (job.sub < job.span) {
        const byId = new Map(this.animals.map(sp => [String(sp.id), sp]));
        D.subyear(this, byId, rates);
        this.growSettlements('active', rates);
        D.assertStocks(byId, this.settlements);
        job.sub++;
        yield;
      }
      this.growSettlements('legacy');
    }

    growSettlements(phase, rates) {
      const D = phase ? this._demog() : null;
      const party = D && (rates || D.DEFAULTS).party;
      if ((!phase || phase === 'prepare') && !Planet.OFF_TOWNS) {
        /* build 65: how steady each tile's plant growth is, year on year (a running mean and variance), for where staying pays */
        const N = this.N, M = this.nppM && this.nppM.length === N ? this.nppM : (this.nppM = new Float32Array(N)), V = this.nppV && this.nppV.length === N ? this.nppV : (this.nppV = new Float32Array(N));
        for (let k = 0; k < N; k++) { const x = this.npp[k] || (this.plank ? this.plank[k] : 0); if (!M[k]) { M[k] = x; continue; } const d = x - M[k]; M[k] += 0.2 * d; V[k] = 0.8 * (V[k] + 0.2 * d * d); }
      }
      const W = this.W,
        H = this.H,
        S = this.settlements,
        byId = new Map(this.animals.map(a => [a.id, a]));
      const tierOf = sp => {
        const k = sp.skills;
        return !k.shelter || sp.wits < 1
          ? -1 // staying in one place and planning for it takes a large brain
          : k.industry || k.ventpower
            ? 4
            : k.writing
              ? 3
              : ((k.farming || k.herding) && k.pottery && k.wheel) || (k.seafarm && k.reef && k.currents)
                ? 2
                : k.farming || k.herding || k.seafarm
                  ? 1
                  : 0;
      }; // a sea people builds villages over its kelp beds and reefs; with writing they grow on to towns and cities
      if (!phase || phase === 'prepare') {
      for (let i = S.length - 1; i >= 0; i--) {
        const st = S[i],
          sp = byId.get(st.sp); // abandoned when its makers are gone, or the sea takes it
        if (!sp || (sp.land ? this.elev[st.k] > -(st.dike || 0) : this.elev[st.k] > 0) !== sp.land || (sp.cover[st.k] < 0.04 && !(st.dike && this.elev[st.k] <= 0)) || tierOf(sp) < 0) { /* build 85: a town behind dikes (mark.js) stands below the sea */
          {
            const Lg = ledger(),
              lost = sp && tierOf(sp) < 0 ? Lg.last(this, e => e.k === 'forgot' && e.p === sp.id, 300) : null;
            Lg.add(this, 'abandoned', {
              text: `${st.name} was abandoned`,
              p: st.sp, pn: sp ? sp.name : st.lineage, t: st.id, tn: st.name,
              c: [
                !sp ? Lg.W(`the ${st.lineage || 'people'} who built it had died out`) : null,
                sp && this.elev[st.k] > 0 !== sp.land ? Lg.W(sp.land ? 'the sea took its ground' : 'the sea drew back from it') : null,
                sp && sp.cover[st.k] < 0.04 ? Lg.F('cover', sp.cover[st.k], `how many ${sp.name} were left on its ground (0 to 1)`) : null,
                sp && tierOf(sp) < 0 ? Lg.W(sp.wits < 1 ? `the ${sp.name} no longer had the large brain it takes to stay in one place` : `the ${sp.name} had lost the skill of building shelter`) : null,
                lost ? Lg.E(lost.id, lost.text) : null
              ]
            });
          }
          if (D && st.dem !== undefined) D.abandon(st, new Map(this.animals.map(a => [String(a.id), a])));
          buildings().ruin(this, st, 'abandoned');
          S.splice(i, 1);
          this.abandoned++;
          if (sp) this.log_(sp, 'abandoned ' + st.name);
          continue;
        }
        if (Planet.OFF_TOWNS) {
          const t = tierOf(sp);
          if (t > st.tier && this.year - (st.grew || st.born) >= 6 && (st.tier < 1 || this.hasStone(sp))) {
            /* towns and cities are built of stone: its own, or a neighbour's by trade */ st.tier++;
            st.grew = this.year; // a place grows a step at a time
            this.log_(sp, st.name + ' grew into a ' + SETTLE[st.tier].toLowerCase());
          }
          st.size = Math.round(
            40 * Math.pow(5, st.tier) * sp.cover[st.k] * sp.cFood * (0.6 + 0.4 * sp.social) * (st.vigor === undefined ? 1 : st.vigor)
          );
        } else {
          /* build 65: a town is as big as the food its ground yields: plant growth on the ground it holds, worked by gathering, farming, herding
             (and storage), each as well as the people does it now; its people's numbers on the ground, its food ways and its luck (vigor) too.
             It moves a quarter of the way there each year, so a drought, a famine or a sack shrinks it, and good years let it grow. */
          const K = sp.skills, q = id => (K[id] ? K[id].q || 0 : 0), r = townRadius(st), i0 = st.k % W, j0 = (st.k / W) | 0;
          const g = 0.25 + 1.6 * Math.max(q('farming'), q('seafarm')) + 0.6 * q('herding') + 0.2 * q('pottery') + 0.3 * q('wheel') * Math.max(q('farming'), q('herding'));
          let food = 0;
          for (let dj = -r; dj <= r; dj++) {
            const j = j0 + dj;
            if (j < 0 || j >= H) continue;
            for (let di = -r; di <= r; di++) {
              if (di * di + dj * dj > r * r) continue;
              const k2 = j * W + ((i0 + di + W) % W);
              if (this.elev[k2] > 0 !== sp.land) continue;
              food += Math.min(2, (this.npp[k2] || (sp.land ? 0 : (this.plank ? this.plank[k2] : 0))) / 0.5);
            }
          }
          const target = 8 * food * g * sp.cFood * (0.6 + 0.4 * sp.social) * (0.4 + 0.6 * Math.min(1, sp.cover[st.k] / 0.3)) * (st.vigor === undefined ? 1 : st.vigor);
          st.target = Math.round(target);
          const yrs = Math.max(1, this.p.geo || 0), f = 1 - Math.pow(0.75, Math.min(yrs, 40));
          if (!D || st.dem === undefined) st.size = Math.round((st.size || 0) + (target - (st.size || 0)) * f);
          const rk = rankOf(st.size, sp);
          if (rk !== st.tier) {
            const up = rk > st.tier;
            st.tier = rk;
            st.grew = this.year;
            if (up) this.log_(sp, st.name + ' grew into a ' + SETTLE[st.tier].toLowerCase());
          }
        }
        /* famine and raids thin a place out; it recovers in good years */ st.lineage = sp.name;
        if (st.tier >= 1 && sp.land) {
          const i = st.k % W,
            j = (st.k / W) | 0,
            f = (1 - 0.15 * (Planet.OFF_TOWNS ? st.tier : Math.min(4, (st.size || 0) / 800))) * (1 - 0.3 * (st.cut || 0)); // fields and timber: the tall growth around a farming settlement is cut back, more as the place grows, and more where charcoal is burned for smelting
          for (const [di, dj] of [
            [0, 0],
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1]
          ]) {
            const jj = j + dj;
            if (jj < 0 || jj >= H) continue;
            const q = jj * W + ((i + di + W) % W);
            if (this.elev[q] <= 0) continue;
            for (const pl of this.species) if (pl.g.h > 0.35) pl.cover[q] *= f;
          }
        }
      }
      }
      if (phase === 'prepare') return;
      const ys = phase === 'active' ? 1 : phase === 'legacy' ? this.dem.span : this.yearStep(); /* build 101: at the history paces a people may found a town for each year the step covers, as it would year by year */
      for (const sp of ys > 1 ? this.animals.flatMap(a => Array(ys).fill(a)) : this.animals) {
        const t = tierOf(sp);
        if (t < 0 || !sp.skills.language) continue; /* settling for good takes language: before it, a kind roams in bands and returns to old haunts, but builds no place
          to stay (hearths at home bases go back nearly a million years; villages only to speaking people, from about 15,000 years ago) */
        const active = D && D.active(sp);
        if ((phase === 'active' && !active) || (phase === 'legacy' && active)) continue;
        const mineL = S.filter(st => st.sp === sp.id), mine = mineL.length,
          want = clamp(Math.round(sp.share * 30 * (0.5 + 0.5 * sp.social)), 1, 9);
        /* build 65: no quota. A people founds its first town where staying pays (it can store or grow food, or the land gives the same every year),
           and another only when the towns it has are full (near what their ground can feed), near one of them: daughter towns, as households branch
           off. The planet holds at most 150 towns, a limit of the phone, not of history. (Planet.OFF_TOWNS: the old quota of 9 a kind, 40 in all.) */
        const storage = !!(sp.skills.farming || sp.skills.herding || sp.skills.seafarm || sp.skills.pottery);
        const full = Planet.OFF_TOWNS ? null : mineL.filter(st => st.target && st.size >= 0.85 * st.target);
        if (Planet.OFF_TOWNS ? mine >= want || S.length >= 40 : (mine && !full.length) || S.length >= 150) continue;
        const donor = active && mine ? [...full].sort((a, b) => b.size / b.target - a.size / a.target || a.id - b.id)[0] : null;
        if (active && (donor ? !(donor.dem?.res >= 2 * party) : sp.dem.U < party)) {
          sp.dem.refused = (sp.dem.refused || 0) + 1;
          ledger().add(this, 'founding-refused', { text: 'The lineage could not fund a land founding party', p: sp.id, t: donor?.id });
          continue;
        }
        let best = -1,
          bv = 0.12; // the best free spot: thickly lived in, by a river or the shore, well away from the next settlement
        for (let k = 0; k < this.N; k++) {
          const c = sp.cover[k];
          if (c < 0.12 || this.elev[k] > 0 !== sp.land || this.elev[k] < -300) continue;
          /* sea peoples settle the shallows */ const i = k % W,
            j = (k / W) | 0;
          if (!Planet.OFF_TOWNS) {
            const rel = this.nppM && this.nppM[k] > 0 ? 1 - Math.sqrt(Math.max(0, this.nppV[k])) / this.nppM[k] : 0.5;
            if (!storage && rel < 0.8) continue; /* a band without stores or fields stays only where the land gives the same every year */
            if (full && full.length) { let close = false; for (const st of donor ? [donor] : full) { const di = Math.abs(i - (st.k % W)); if (Math.min(di, W - di) <= 10 && Math.abs(j - ((st.k / W) | 0)) <= 7) { close = true; break; } } if (!close) continue; }
          }
          let v =
            c *
            (this.flow[k] > 1000 ? 1.5 : 1) *
            (this.elev[j * W + ((i + 1) % W)] <= 0 ||
            this.elev[j * W + ((i + W - 1) % W)] <= 0 ||
            (j > 0 && this.elev[k - W] <= 0) ||
            (j < H - 1 && this.elev[k + W] <= 0)
              ? 1.2
              : 1) *
            (0.9 + 0.2 * this.rand());
          if (v <= bv) continue;
          let near = false;
          for (const st of S) {
            const di = Math.abs(i - (st.k % W)),
              dj = Math.abs(j - ((st.k / W) | 0));
            if (Math.min(di, W - di) < 5 && dj < 4) {
              near = true;
              break;
            }
          }
          if (!near) {
            bv = v;
            best = k;
          }
        }
        if (best < 0) continue;
        let nm =
          SYL[(this.rand() * SYL.length) | 0] + SYL[(this.rand() * SYL.length) | 0] + ['', 'a', 'en', 'ford', 'holm', 'mar'][(this.rand() * 6) | 0];
        nm = nm[0].toUpperCase() + nm.slice(1);
        const founded = { k: best, sp: sp.id, lineage: sp.name, name: nm, born: this.year, geo: this.geoYears || 0, tier: 0, size: 0 };
        if (active && !D.fund(sp.dem, donor, founded, !donor, party)) throw new Error('Founding affordability changed during site search');
        S.push(founded);
        {
          const st = S[S.length - 1], Lg = ledger(),
            lang = Lg.last(this, e => e.k === 'learned' && e.p === sp.id && e.d && e.d.skill === 'language'),
            shel = Lg.last(this, e => e.k === 'learned' && e.p === sp.id && e.d && e.d.skill === 'shelter');
          if (!st.id) st.id = this._stId = (this._stId || 0) + 1; /* the same number the town would be given later in the year (society.js ensure) */
          {
            Lg.add(this, 'founded', {
              text: `The ${sp.name} founded ${nm}`,
              p: sp.id, pn: sp.name, t: st.id, tn: nm,
              c: [
                Lg.F('cover', sp.cover[best], `how thickly the ${sp.name} lived here (0 to 1)`),
                this.flow[best] > 1000 ? Lg.W('by a great river') : null,
                Lg.W(`the ${sp.name} had Language and Shelter, and room for another town`),
                lang ? Lg.E(lang.id, lang.text) : null,
                shel ? Lg.E(shel.id, shel.text) : null
              ]
            });
          }
        }
        {
          const old = buildings().settleOn(this, S[S.length - 1]);
          this.log_(
            sp,
            'settled at ' +
              nm +
              (old ? ', on the ruins of ' + old.name + (old.people && old.people !== sp.name ? ', a town of the ' + old.people : '') : '')
          );
        }
      }
    }
    /** Brains improve by selection: in every lineage, variants arise, and those that live better replace the old.
     *  A few are tried each year (more when a step is thousands of years); bigger brains have more cells to work with. */
    /** Build 105: the lineage's real home, for its brain's trials. From the tiles it lives on: how often a hunter is about (the hunters there, by
     *  how thickly they overlap it and how fast they run against it), how thick the cover is (food hidden, stalkers unseen), how lean the ground is
     *  (hungry days, long walks to good ground), how many kin are near; and for a hunter, how plentiful and how fast its prey. */
    homeEnv(sp) {
      if (Planet.OFF_HOME || !sp.cover) return null;
      const N = this.N, carn = sp.diet === 'carn', others = this.animals.filter(a => a !== sp && a.cover && a.land === sp.land),
        spd = a => { const v = a.speed && typeof a.speed === 'object' ? a.speed[a.land ? 'land' : 'water'] : a.speed; return Number.isFinite(v) && v > 0 ? v : 1; }; /* speed in its own medium */
      let w = 0, thr = 0, thrV = 0, prey = 0, preyV = 0, tall = 0, npp = 0, kin = 0;
      for (let k = 0; k < N; k += 2) {
        const c = sp.cover[k]; if (!(c > 0.05)) continue;
        w += c; kin += c * c;
        let t = 0; for (const pl of this.species) if (pl.g && pl.g.h > 0.35) t += pl.cover[k] || 0; tall += c * Math.min(1, t);
        npp += c * (this.npp ? this.npp[k] || 0 : 0.5);
        for (const o of others) { const oc = o.cover[k]; if (!(oc > 0.02)) continue;
          if (!carn && o.diet === 'carn') { thr += c * oc; thrV += c * oc * spd(o) / Math.max(0.2, spd(sp)); }
          if (carn && o.diet !== 'carn') { prey += c * oc; preyV += c * oc * spd(o) / Math.max(0.2, spd(sp)); } }
      }
      if (!(w > 0)) return null;
      const T = thr / w, Tv = thr > 0 ? thrV / thr : 1, Pr = prey / w, Pv = prey > 0 ? preyV / prey : 1, tl = tall / w, lean = Math.max(0, 1 - (npp / w) / 0.6), K = kin / w, soc = sp.social || 0;
      const r2 = x => Math.round(x * 100) / 100;
      const mix = carn
        ? [1, 1 + 2 * Math.min(1, Pv - 0.5), 0.6 + lean, 0.4 * soc, 0.3 + 1.5 * tl, 0.3 + soc * tl, 0.3 + 2 * lean * (1 - Math.min(1, Pr * 4))]
        : [1, 0.2 + 3 * Math.min(1, T * 1.5), 0.6 + lean, 3 * Math.min(1, T * 1.5) * soc * Math.min(1, K * 6), 0.3 + 1.5 * tl, 0.1 + 2 * Math.min(1, T * 1.5) * tl, 0.3 + 2 * lean];
      return { mix: mix.map(r2), threat: r2(Math.max(0.6, Math.min(1.5, Tv))), prey: r2(Math.max(0.6, Math.min(1.5, Pv))), key: mix.map(r2).join(',') + '|' + r2(Tv) + '|' + r2(Pv) };
    }
    /** Build 101: how many years the calendar moves in a step: 1 at the normal pace, the pace itself at the history paces (2 to 30), 1 in deep time. */
    yearStep() { const g = this.p.geo || 0; return g > 1 && g <= 30 ? Math.round(g) : 1; }
    /** Build 101: a counter that moves by one each step (for schedules that take turns: "every 20 steps this lineage's turn"). */
    stepIndex() { return Math.floor(this.year / this.yearStep()); }
    /** Build 92: how much faster a people's ideas (writing, healing, philosophy, science, medicine...) come than its crafts. Crafts need hands to
     *  try things over generations; ideas need people talking: towns, cities, roads and money. Up to about 8.5×: philosophy in decades, not millennia. */
    ideaK(sp) {
      let towns = 0, cities = 0, roads = 0, money = 0, schools = 0, books = 0;
      for (const st of this.settlements || []) if (st.sp === sp.id) { if (st.tier >= 2) towns++; if (st.tier >= 3) cities++; roads += st.routeN || 0; if (st.money) money = 1; const lv = st.works && st.works.learning; if (lv) { schools++; if (lv >= 2) books++; } }
      return 1 + 3 * Math.min(1, towns / 4) + 2 * Math.min(1, cities / 2) + 1.5 * Math.min(1, roads / 12) + money + Math.min(1.5, 0.5 * schools) + (books ? 1 : 0); /* build 93: schools and a library */
    }
    growMinds(part, parts) {
      const { NI, NH, NW } = BRAIN,
        tries = this.p.geo >= 100 ? 3 : 1,
        sd = 0.07 * Math.sqrt(this.p.mutRate || 1);
      const yrs = Math.max(1, this.p.geo || 0);
      for (const [idx, sp] of this.animals.entries()) {
        if (parts && idx % parts !== part) continue; /* on a page, a few lineages a frame */
        if (!sp.brain) continue;
        /* a brain is shaped over generations, not years: in history time (a year a step) a lineage's brain is put to the test about once in
           twenty years, which is still far faster than real brains change; in deep time, every step as before. This is most of a year's cost. */
        if (yrs < 20 && (this.stepIndex() + sp.id) % Math.round(20 / yrs) !== 0) continue;
        const carn = sp.diet === 'carn',
          nh = sp.nh || 3;
        const day = 7919 * (this.year + 1) + 31 * sp.id;
        const soc = sp.social;
        /* build 102: each lineage's variants come from its own stream (the planet's seed, the lineage, the year), so the order lineages are tried in
           (a few a frame on the page, all at once off it) cannot change which variants arise */
        const R = lineRand(((this.p.seed | 0) * 2654435761) ^ Math.imul(sp.id | 0, 0x9e3779b1) ^ Math.imul((this.year | 0) + 1, 0x85ebca77)), G = () => (R() + R() + R() + R() - 2) * 0.87;
        const env = this.homeEnv(sp); /* build 105: the days of its own home */
        const fixed = sp._b777 && sp._b777.b === sp.brain && (sp._b777.e || '') === (env ? env.key : '') ? sp._b777.v : brainTrial(sp.brain, nh, carn, 777, soc, env); /* the fixed day's trial of an unchanged brain in an unchanged home is the same every year */
        sp._b777 = env ? { b: sp.brain, v: fixed, e: env.key } : { b: sp.brain, v: fixed };
        let cur = brainTrial(sp.brain, nh, carn, day, soc, env) + fixed; /* each year's trials are different days, so a brain must be good at living, not at one set of days */
        for (let t = 0; t < tries; t++) {
          const c = Float32Array.from(sp.brain);
          for (let h = 0; h < nh; h++) {
            for (let i = 0; i < NI; i++) if (R() < 0.3) c[h * NI + i] += G() * sd;
            if (R() < 0.3) c[NI * NH + h] += G() * sd;
            if (R() < 0.3) c[NI * NH + NH + h] += G() * sd;
            if (R() < 0.3) c[NI * NH + NH + NH + h] += G() * sd;
          }
          if (R() < 0.3) c[NW - 2] += G() * sd * 0.3; /* the outputs' own leanings change as rarely as the rest (build 102) */
          if (R() < 0.3) c[NW - 1] += G() * sd * 0.3;
          const v = brainTrial(c, nh, carn, day, soc, env) + brainTrial(c, nh, carn, 777, soc, env);
          if (v > cur + 0.3) {
            cur = v;
            sp.brain = c;
          }
        }
        const m = brainMind(sp.brain, nh, carn, soc, env);
        if (sp.mind0 === undefined) sp.mind0 = m;
        sp.mind = m;
        if (env) sp.home = { mix: env.mix, threat: env.threat, prey: env.prey }; /* what its days are like, for the card and the voice */
      }
      let a = 0,
        n = 0,
        h = 0,
        hn = 0;
      for (const sp of this.animals)
        if (sp.mind) {
          a += sp.mind;
          n++;
          if (sp.diet !== 'herb') {
            h += sp.mind;
            hn++;
          }
        }
      this.mindMean = n ? a / n : 1;
      this.hunterMind = hn ? h / hn : this.mindMean;
    }
    /** How well an animal does in each cell of its habitat: climate, oxygen, and how much of its food is there. */
    animalSuit(sp) {
      const N = this.N,
        su = sp.suit,
        g = sp.g,
        u = sp.upkeep,
        o2f = sstep(
          sp.o2 * 0.6,
          sp.o2,
          this.p.o2 * Math.max(0.003, this.p.pressure)
        ) /* thin air or thin oxygen: it is the partial pressure that counts */,
        k0 = sp.vigor * o2f,
        mind = Math.max(0.4, Math.min(1.8, (sp.mind || 1) / (this.mindMean || 1))),
        dodge = Math.max(
          0.4,
          Math.min(1.5, 1 + (0.6 * ((this.hunterMind || 1) - (sp.mind || 1))) / (this.mindMean || 1))
        ); /* what counts is being cleverer than the others: than rivals for the same food, and than the hunters */
      if (!sp.viable) {
        su.fill(0);
        sp.cover.fill(0);
        return;
      }
      const elev = this.elev, Tmax = this.Tmax, Tmean = this.Tmean, npp = this.npp, plank = this.plank, aGraze = this.aGraze, aPred = this.aPred, cover = sp.cover; /* build 73: read once */
      for (let k = 0; k < N; k++) {
        const land = elev[k] > 0;
        if (land !== sp.land || Tmax[k] < (land ? 1 : -2)) {
          su[k] = 0;
          cover[k] = 0;
          continue;
        }
        const d = Tmean[k] - g.tOpt,
          dT = d / (d < 0 ? sp.tC + sp.cCold : sp.tH),
          plantFood = land ? Math.min(1, npp[k] / 0.5) : plank[k],
          prey = Math.min(1, aGraze[k] * 1.5);
        let food =
          sp.diet === 'herb'
            ? plantFood * (0.8 + 0.2 * sp.sight)
            : sp.diet === 'carn'
              ? prey * (0.5 + 0.5 * sp.sight)
              : Math.min(1, 0.6 * plantFood + 0.5 * prey);
        if (sp.diet !== 'carn') food *= 1 - (OFF.herds ? 0.3 : 1.2) * aPred[k] * (1 - sp.defence) * dodge; // hunters keep plant eaters down; defence helps (build 63: much more strongly, so removing them lets herds boom)
        food *= (0.88 + 0.27 * sp.wits) * (0.75 + 0.25 * mind) * sp.cFood; // a better brain finds a little more of what is there
        let e = Math.exp(-dT * dT) * food;
        e = e > u ? (e - u) / (1 - u) : 0;
        su[k] = Math.min(1, e * k0);
        if (sp.diet === 'carn') su[k] = Math.min(su[k], 0.4 * aGraze[k]); // there are always fewer hunters than prey
      }
    }
    foundAnimals() {
      if (!this._retireAnimals(this.animals, 'cleared')) return;
      this.animals = A_FOUNDERS.map(f => this.makeAnimal(f.g, f.L, f.diet, null, f.name));
      for (const sp of this.animals) sp.log.push({ year: this.year, geo: this.geoYears, text: 'One of the first animals of this world' });
      this._needSeedA = true;
    }
    /** One year of animal life. Plant eaters settle first; hunters then live off them. Density is how full a cell is, 0..1. */
    growAnimals(still, mindsDone) {
      const it = this.growAnimalsGen(still, mindsDone);
      while (!it.next().done);
    }
    *growAnimalsGen(still, mindsDone, resume) {
      if (OFF.predators && !resume) {
        const predators = this.animals.filter(a => a.diet === 'carn');
        if (this._retireAnimals(predators, 'cleared')) this.animals = this.animals.filter(a => a.diet !== 'carn');
      }
      /* resume = { y: segments already done, mature } when a save made part-way through is carried on (build 53) */
      if (mindsDone || resume);
      else if (!still) this.growMinds();
      else {
        for (const sp of this.animals) if (sp.brain && !sp.mind) sp.mind = brainMind(sp.brain, sp.nh || 3, sp.diet === 'carn', sp.social);
        if (!this.mindMean) {
          let a = 0,
            n = 0;
          for (const sp of this.animals)
            if (sp.mind) {
              a += sp.mind;
              n++;
            }
          this.mindMean = n ? a / n : 1;
          this.hunterMind = this.mindMean;
        }
      }
      const { W, H, N, p } = this,
        tmp = this._tmp,
        space = this._space || (this._space = new Float32Array(N));
      if (!this.life && this._retireAnimals(this.animals, 'cleared')) this.animals = [];
      const mature = resume ? !!resume.mature : this._needSeedA && this.life;
      this._needSeedA = false;
      if (this._jd) this._jd.mature = mature;
      const iters = !this.life ? 0 : mature ? 1 : p.geo >= 1000 ? 8 : 1;
      const grow = list => {
        const elev = this.elev, artRep = this.artRep, repRate = p.repRate, hcap = OFF.herds ? 1 : 1.25, dec = OFF.herds ? 0.3 : 0.2; /* build 73: read once */
        for (let it = 0; it < iters; it++) {
          space.fill(1);
          for (const sp of list) {
            const c = sp.cover,
              su = sp.suit;
            tmp.set(c);
            for (let j = 0; j < H; j++)
              for (let i = 0; i < W; i++) {
                const k = j * W + i;
                if (elev[k] > 0 !== sp.land) {
                  c[k] = 0;
                  continue;
                }
                const K = space[k] * su[k];
                let v = tmp[k];
                if (mature) v = K;
                else if (K > v) {
                  const nb =
                    (tmp[j * W + ((i + 1) % W)] + tmp[j * W + ((i + W - 1) % W)] + (j > 0 ? tmp[k - W] : 0) + (j < H - 1 ? tmp[k + W] : 0)) / 4;
                  /* build 63: a herd can outgrow its food by up to a quarter before hunger catches up with it, and then dwindles more slowly than it grew:
                     numbers boom, strip the ground and crash, instead of always sitting exactly at what the land can carry */
                  v += Math.min(Math.min(1, hcap * K) - v, (0.5 * v * sp.rep + 3 * sp.spread * nb * su[k]) * repRate * artRep[k]);
                } else v += dec * (K - v);
                if (v < 1e-4) v = 0;
                c[k] = v;
                space[k] = Math.max(0, space[k] - v);
                if (!mature && v > 0.2 && this.rand() < 0.03 * sp.spread) {
                  const j2 = j + Math.round((this.rand() * 2 - 1) * 6),
                    k2 = j2 * W + ((i + Math.round((this.rand() * 2 - 1) * 10) + W * 2) % W);
                  if (j2 >= 0 && j2 < H && elev[k2] > 0 === sp.land && c[k2] === 0 && tmp[k2] === 0 && su[k2] > 0.15) c[k2] = 0.01;
                } // wanderers found new herds
              }
          }
        }
      };
      const mm = this.mindMean || 1,
        rank = a =>
          a.vigor *
          (1 + 0.3 * a.L.size) *
          (0.5 + 0.5 * Math.max(0.4, Math.min(1.8, (a.mind || 1) / mm))) *
          (0.85 + 0.35 * a.wits) *
          (a.skills && a.skills.tools ? 1.25 : 1) /* a bigger brain copes with more, and a tool-user holds its ground */,
        comp = (a, b) => rank(b) - rank(a); /* where two kinds want the same ground, the stronger, larger and cleverer takes it first */
      const grazers = this.animals.filter(a => a.diet !== 'carn').sort(comp),
        hunters = this.animals.filter(a => a.diet === 'carn').sort(comp);
      /* The work as segments, each ending where the page may draw a frame. A save records how many are done (_jd.gy), so it can carry on from there. */
      const seg = [];
      for (const sp of grazers) seg.push(() => this.animalSuit(sp)); /* on a page, a lineage at a time */
      seg.push(() => grow(grazers));
      const graze = () => {
        this.aGraze.fill(0);
        for (const sp of grazers) for (let k = 0; k < N; k++) this.aGraze[k] = Math.min(1, this.aGraze[k] + sp.cover[k]);
        /* build 63: how far grazers stand above what the ground can feed them (their own suitability): the overgrazing that strips plants next year */
        if (!OFF.herds) {
          const ov = this.aOver && this.aOver.length === N ? this.aOver : (this.aOver = new Float32Array(N));
          ov.fill(0);
          for (const sp of grazers) for (let k = 0; k < N; k++) { const x = sp.cover[k] - sp.suit[k]; if (x > 0) ov[k] = Math.min(1, ov[k] + x); }
        }
      };
      hunters.forEach((sp, i) => seg.push(i ? () => this.animalSuit(sp) : () => { graze(); this.animalSuit(sp); }));
      seg.push(hunters.length ? () => grow(hunters) : () => { graze(); grow(hunters); });
      seg.push(() => {
        this.aPred.fill(0);
        for (const sp of hunters) for (let k = 0; k < N; k++) this.aPred[k] = Math.min(1, this.aPred[k] + sp.cover[k]);
        let landA = 0,
          seaA = 0;
        for (const sp of this.animals) {
          sp.share = 0;
          sp.pop = 0;
        }
        for (let j = 0; j < H; j++) {
          const cw = this.cosLat[j];
          for (let i = 0; i < W; i++) {
            const k = j * W + i,
              land = this.elev[k] > 0;
            if (land) landA += cw;
            else seaA += cw;
            this.animTot[k] = Math.min(1, this.aGraze[k] + this.aPred[k]);
            for (const sp of this.animals)
              if (sp.cover[k]) {
                sp.share += sp.cover[k] * cw;
                sp.pop += sp.cover[k] * cw * [40, 12, 4][sp.L.size];
              }
          }
        }
        for (const sp of this.animals) {
          const A = sp.land ? landA : seaA;
          sp.share = A ? sp.share / A : 0;
          sp.pop = Math.round(sp.pop);
          for (const m of [0.01, 0.05, 0.1, 0.2, 0.4])
            if (sp.share >= m && sp.ms < m) {
              sp.ms = m;
              sp.log.unshift({ year: this.year, geo: this.geoYears, text: `Spread through ${m * 100}% of the ${sp.land ? 'land' : 'sea'}` });
            }
        }
      });
      for (let u = resume ? resume.y : 0; u < seg.length; u++) {
        seg[u]();
        if (this._jd) this._jd.gy = u + 1;
        yield;
      }
      if (this.life && !mature && !still) this.evolveAnimals();
    }
    evolveAnimals() {
      const { W, H, N, p } = this,
        A = this.animals;
      for (let n = A.length - 1; n >= 0; n--) {
        const sp = A[n];
        sp.low = sp.share < 1e-4 ? sp.low + 1 : 0;
        if (sp.low >= 4) {
          this._retireAnimals([sp], 'extinct');
          {
            const Lg = ledger();
            Lg.add(this, 'extinct', {
              text: `${sp.name} died out`,
              p: sp.id, pn: sp.name,
              c: [Lg.W('fewer than 1 in 10,000 of the planet for four years running'), Lg.F('share', sp.share, 'its share of the planet at the end')]
            });
          }
          this.recordDeath(sp, 'animal');
          this.passOn(sp);
          A.splice(n, 1);
          this.aExtinct++;
        }
      }
      const tries = p.geo >= 1e6 ? 5 : p.geo >= 1000 ? 2 : 1,
        chance = p.geo >= 1000 ? 0.9 : 0.08;
      for (let a = 0; a < tries; a++) {
        if (A.length === 0) {
          // the first animal: a drifting plankton eater, once the sea has food and a little oxygen
          /* single cells take a very long time to become animals: on Earth, well over a billion years of complex cells came first. Here the wait averages about 100 million years once the sea is fed and has oxygen, so it is deep time that brings them */
          if (!(this.nppSea > 1) || p.o2 * Math.max(0.003, p.pressure) < 3 || this.rand() > (Math.max(1, p.geo) / 1e8 / tries) * p.mutRate) continue;
          let best = -1,
            bs = 0;
          for (let n = 0; n < 300; n++) {
            const k = (this.rand() * N) | 0;
            if (this.elev[k] <= 0 && this.plank[k] > bs) {
              bs = this.plank[k];
              best = k;
            }
          }
          if (best < 0) continue;
          const sp = this.makeAnimal({ tOpt: this.Tmean[best], tW: 14 }, A0(), 'herb', null);
          sp.parentName = 'single-celled swimmers';
          this.animalSuit(sp);
          if (sp.suit[best] < 0.02) {
            this._spId--;
            continue;
          }
          sp.cover[best] = 0.1;
          A.push(sp);
          this.log_(sp, 'became the first animal, grazing on plankton');
          continue;
        }
        let k = -1;
        for (let n = 0; n < 40; n++) {
          const c = (this.rand() * N) | 0;
          if (this.animTot[c] > 0.05) {
            k = c;
            break;
          }
        }
        if (k < 0) continue;
        const mloc = p.mutRate * this.artMut[k];
        if (this.rand() > chance * mloc) continue;
        let tot = 0;
        for (const sp of A) tot += sp.cover[k];
        if (!(tot > 0)) continue;
        let r = this.rand() * tot,
          par = A[0];
        for (const sp of A) {
          r -= sp.cover[k];
          if (r <= 0) {
            par = sp;
            break;
          }
        }
        const ms = clamp(Math.sqrt(mloc), 0.3, 2.5),
          g = { tOpt: par.g.tOpt + gauss(this) * 3 * ms, tW: par.g.tW * Math.exp(gauss(this) * 0.15 * ms) },
          L = Object.assign({}, par.L);
        let diet = par.diet,
          gained = null;
        if (this.rand() < 0.45) {
          const hunted = diet !== 'carn' && L.social < 1 && A.some(o => o.diet === 'carn' && o.cover[k] > 0.02) /* prey with a hunter on its ground */,
            sb =
              (L.brain >= 2 && L.social < 2 && this.rand() < 0.3) /* the social brain: large brains pay where there are others to read, and big-brained lines drift toward living in groups (Dunbar 1998) */ ||
              (hunted && this.rand() < 0.15) /* safety in numbers: predation is the oldest reason animals band together (Alexander 1974; Hamilton's selfish herd, 1971) */,
            ln = sb ? ALINES.find(l => l.id === 'social') : ALINES[(this.rand() * ALINES.length) | 0],
            isE = ln.id === 'ends' || ln.id === 'reach',
            nv0 = isE ? (this.rand() * 4) | 0 : -1,
            up = sb || (isE ? nv0 > 0 : this.rand() < 0.8),
            nv = isE ? nv0 : L[ln.id] + (up ? 1 : -1);
          if (nv >= 0 && nv < ln.levels.length && nv !== L[ln.id] && !(ln.id === 'ends' && L.limbs !== 2)) {
            L[ln.id] = nv;
            if (L.limbs !== 2) L.ends = 0;
            gained = (up ? 'evolved ' : 'fell back to ') + ln.levels[nv].name.toLowerCase();
            if (ln.id === 'limbs' && nv === 2 && L.breath < 1 && this.rand() < 0.5) L.breath = 1;
          }
        } else if (this.rand() < 0.15) {
          const ks = Object.keys(ADIETS).filter(t => t !== diet);
          diet = ks[(this.rand() * ks.length) | 0];
          gained = 'evolved a ' + ADIETS[diet].name.toLowerCase();
        }
        if (animalCheck(L, diet)) continue;
        const d = this.makeAnimal(g, L, diet, par);
        this.animalSuit(d);
        if (d.land && !par.land) gained = 'walked out of the sea';
        let placed = 0;
        const kj = (k / W) | 0,
          ki = k % W,
          same = d.diet === par.diet && d.land === par.land;
        const far = d.land !== par.land ? 3 : 1; // a change of habitat may have to look further for a shore
        for (let n = 0; n < 120 * far && placed < 6; n++) {
          const j2 = kj + Math.round((this.rand() * 2 - 1) * 5 * far),
            k2 = j2 * W + ((ki + Math.round((this.rand() * 2 - 1) * 6 * far) + W * 2) % W);
          if (j2 < 0 || j2 >= H || this.elev[k2] > 0 !== d.land) continue;
          if (!same ? d.suit[k2] > (far > 1 ? 0.05 : 0.12) : par.cover[k2] >= 0.05 ? d.suit[k2] > par.suit[k2] * 1.05 : d.suit[k2] > 0.25) {
            d.cover[k2] = 0.03;
            placed++;
          }
        }
        if (!placed) {
          this._spId--;
          continue;
        }
        if (A.length >= MAX_ANIMALS) {
          let w = null;
          const nl = A.filter(x => x.land).length,
            crowded = nl * 2 > A.length ? true : nl * 2 < A.length ? false : null; // room is made in the more crowded of land and sea, so neither can squeeze the other out entirely
          const settled = new Set(this.settlements.map(st => st.sp)); // a people with settlements is not pushed aside by a newcomer; it can still die out on its own
          for (const sp of A)
            if (
              sp !== par &&
              !settled.has(sp.id) &&
              !(sp.wits >= 1 && sp.grasp >= 0.3) &&
              /* nor is a kind that could build a culture (a large brain and something to hold with). Like a settled people it can still dwindle and die out on its own. Before, such kinds holding up to 16% of the animals were lost to newcomers before they learned anything */ this
                .year -
                sp.born >=
                (sp.designed !== undefined ? 60 : 10) &&
              /* a lineage the player set down gets 60 steps to prove itself before it can be pushed aside */ (crowded === null ||
                sp.land === crowded) &&
              (!w || sp.share < w.share)
            )
              w = sp;
          if (!w || (!(gained && !gained.startsWith('fell')) && w.share > 0.01)) {
            this._spId--;
            continue;
          }
          if (!this._retireAnimals([w], 'displaced')) {
            this._spId--;
            continue;
          }
          this.noteExtinction(w, 'animal', 'cap', { by: d, cap: MAX_ANIMALS });
          this.recordDeath(w, 'animal');
          this.passOn(w);
          A.splice(A.indexOf(w), 1);
          this.aExtinct++;
        }
        A.push(d);
        this.log_(d, gained || 'split from ' + par.name);
      }
    }
    designAnimalAt(k, parentId, L, diet) {
      if (!(k >= 0 && k < this.N)) return { ok: false, why: 'Pick a spot on the map.' };
      L = Object.assign(A0(), L);
      diet = ADIETS[diet] ? diet : 'herb';
      const why = animalCheck(L, diet);
      if (why) return { ok: false, why };
      const par = this.animals.find(s => s.id === parentId) || null,
        d = this.makeAnimal(par ? par.g : { tOpt: this.Tmean[k], tW: 14 }, L, diet, par);
      if (!par) d.parentName = 'single-celled swimmers';
      if (this.elev[k] > 0 !== d.land) {
        this._spId--;
        return {
          ok: false,
          why: d.land
            ? 'This animal lives on land. Pick a spot on land.'
            : 'This animal lives in water (it needs lungs and legs or wings to leave it). Pick a spot in the sea.'
        };
      }
      const D = this._demog();
      if (!D) { this.life = true; this.animalSuit(d); }
      if (this.animals.length >= MAX_ANIMALS) {
        let w = null;
        const nl = this.animals.filter(x => x.land).length,
          crowded = nl * 2 > this.animals.length ? true : nl * 2 < this.animals.length ? false : null;
        for (const sp of this.animals) if (sp !== par && !sp.peopleOf && (crowded === null || sp.land === crowded) && (!w || sp.share < w.share)) w = sp; /* (build 62) a people that split off is not crowded out by animals */
        if (w) {
          if (!this._retireAnimals([w], 'displaced')) {
            this._spId--;
            return { ok: false, why: 'This lineage still has residents in other towns.' };
          }
          this.noteExtinction(w, 'animal', 'design', { by: d, cap: MAX_ANIMALS });
          this.recordDeath(w, 'animal');
          this.passOn(w);
          this.animals.splice(this.animals.indexOf(w), 1);
          this.aExtinct++;
        } else if (D) {
          this._spId--;
          return { ok: false, why: 'No lineage at the population cap can be displaced.' };
        }
      }
      if (D) { this.life = true; this.animalSuit(d); }
      d.cover[k] = 0.15;
      d.designed = this.year;
      this.animals.push(d);
      this.log_(d, 'was designed and set down');
      return { ok: true, name: d.name, kind: d.kind, suit: d.suit[k], cost: d.cost, cap: d.cap };
    }

    // ----- fungi -----
    makeFungus(g, L, mode, parent, name) {
      const N = this.N,
        sp = {
          id: ++this._spId,
          fungus: true,
          parent: parent ? parent.id : 0,
          parentName: parent ? parent.name : '',
          born: this.year,
          low: 0,
          share: 0,
          log: [],
          ms: 0
        };
      L = sp.L = Object.assign(F0(), L);
      mode = sp.mode = FMODES[mode] ? mode : 'rot';
      const en = fungusEnergy(L, mode),
        tW = clamp(g.tW, 5, 20);
      sp.g = { tOpt: clamp(g.tOpt, -15, 45), tW };
      sp.rNeed = FLINES[0].levels[L.roots].rain;
      sp.cost = en.cost;
      sp.cap = en.cap;
      sp.viable = !fungusCheck(L, mode);
      sp.upkeep = (0.2 * en.cost) / Math.max(1, en.cap);
      sp.vigor = clamp(Math.sqrt(9 / tW), 0.55, 1) * clamp(0.72 + (en.cap - en.cost) / 150, 0.5, 1.25);
      sp.rep = FLINES[2].levels[L.cap].rep;
      sp.spread = 0.5 * FLINES[1].levels[L.stalk].spread * Math.sqrt(sp.rep);
      sp.kind =
        FMODES[mode].name.toLowerCase() +
        ' ' +
        (L.cap >= 1 && L.stalk >= 1 ? 'mushroom' : L.cap >= 1 ? 'bracket' : L.stalk >= 1 ? 'club' : 'thread mat');
      sp.nParts = L.roots + L.stalk + L.cap + L.digest + (mode !== 'rot' ? 1 : 0);
      sp.color = hsl(FMODES[mode].hue + (parent ? ((sp.id * 37) % 30) - 15 : 0), 0.5, clamp(0.5 + (((sp.id * 29) % 13) - 6) * 0.015, 0.35, 0.65));
      sp.name =
        name ||
        (!Planet.OFF_NAMES && '?') /* build 102: names.js names it just below, so no draws are spent on a name thrown away */ ||
        (() => {
          /* build 108: the fallback name (names switched off) draws from its own stream of the world's seed and the lineage's id,
             never the planet's, so turning naming off cannot change the future of the world (found by the independent audit) */
          const R = (() => { let h = ((this.p.seed | 0) ^ Math.imul(sp.id | 0, 0x9e3779b1)) >>> 0; return () => { h = (Math.imul(h ^ (h >>> 15), 2246822519) + 0x6d2b79f5) >>> 0; h = (h ^ (h >>> 13)) >>> 0; return h / 4294967296; }; })(),
            a = SYL[(R() * SYL.length) | 0],
            b = SYL[(R() * SYL.length) | 0];
          return a[0].toUpperCase() + a.slice(1) + b + (R() < 0.5 ? 'um' : 'es');
        })();
      const NM = names(); if (!Planet.OFF_NAMES && NM) { const nm = NM.name('fungus', this.p.seed | 0, sp, parent); sp.name = nm.name; sp.latin = nm.latin; sp.genus = nm.genus; sp.gender = nm.gender; } /* build 75b: a name of its own, and a Latin one (names.js; draws from its own stream) */
      sp.cover = new Float32Array(N);
      sp.suit = new Float32Array(N);
      return sp;
    }
    /** How well a fungus does in each land cell: climate, moisture, and how much of its kind of food is there. */
    fungusSuit(sp) {
      const N = this.N,
        su = sp.suit,
        g = sp.g,
        u = sp.upkeep,
        r0 = sp.rNeed,
        r1 = r0 * 2.2 + 100;
      if (!sp.viable) {
        su.fill(0);
        sp.cover.fill(0);
        return;
      }
      for (let k = 0; k < N; k++) {
        if (this.elev[k] <= 0 || this.Tmax[k] < 1) {
          su[k] = 0;
          sp.cover[k] = 0;
          continue;
        }
        const dT = (this.Tmean[k] - g.tOpt) / g.tW;
        const food =
          sp.mode === 'rot'
            ? Math.min(1, this.biomass[k] / 1.5 + this.npp[k] * 4 + this.plantTot[k] * 0.5)
            : sp.mode === 'myco'
              ? Math.min(1, this._rooted[k] * 1.3)
              : this.plantTot[k];
        let e = Math.exp(-dT * dT) * sstep(2, 10, this.Tmax[k]) * sstep(r0, r1, this.rain[k]) * food;
        e = e > u ? (e - u) / (1 - u) : 0;
        su[k] = Math.min(1, e * sp.vigor);
      }
    }
    foundFungi() {
      this.fungi = F_FOUNDERS.map(f => this.makeFungus(f.g, f.L, f.mode, null, f.name));
      for (const sp of this.fungi) sp.log.push({ year: this.year, geo: this.geoYears, text: 'One of the first fungi of this world' });
      this._needSeedF = true;
    }
    /** One year of fungal life. Fungi of the same feeding mode share the same food; different modes live side by side. */
    growFungi(still) {
      const ctx = this._fungiHead(null);
      for (let it = 0; it < ctx.iters; it++) for (const mode of ['rot', 'myco', 'para']) this._fungiGrow(ctx, mode);
      this._fungiTail(ctx, still);
    }
    /** The start of a year's fungus work (resume: a save made part-way, build 57). */
    _fungiHead(resume) {
      const { W, H, N, p } = this,
        tmp = this._tmp,
        space = this._space || (this._space = new Float32Array(N));
      if (resume) return { mature: !!resume.mature, iters: resume.iters, space };
      if (!this.life || OFF.fungi) this.fungi = [];
      if (OFF.fungi) this._needSeedF = false;
      const rooted = this._rooted || (this._rooted = new Float32Array(N));
      rooted.fill(0);
      for (const sp of this.species) if (sp.parts.roots) for (let k = 0; k < N; k++) rooted[k] += sp.cover[k];
      for (const sp of this.fungi) this.fungusSuit(sp);
      const mature = this._needSeedF && this.life;
      this._needSeedF = false;
      const iters = !this.life ? 0 : mature ? 1 : p.geo >= 1000 ? 8 : 1;
      return { mature, iters, space };
    }
    /** One kind of fungus (rot, root partners or parasites) fills the ground in turn. */
    _fungiGrow(ctx, mode) {
      const { W, H, p } = this, tmp = this._tmp, { mature, space } = ctx;
      space.fill(1);
          for (const sp of this.fungi.filter(f => f.mode === mode).sort((a, b) => b.vigor - a.vigor)) {
            const c = sp.cover,
              su = sp.suit;
            tmp.set(c);
            for (let j = 0; j < H; j++)
              for (let i = 0; i < W; i++) {
                const k = j * W + i;
                if (this.elev[k] <= 0) continue;
                const K = space[k] * su[k];
                let v = tmp[k];
                if (mature) v = K;
                else if (K > v) {
                  const nb =
                    (tmp[j * W + ((i + 1) % W)] + tmp[j * W + ((i + W - 1) % W)] + (j > 0 ? tmp[k - W] : 0) + (j < H - 1 ? tmp[k + W] : 0)) / 4;
                  v += Math.min(K - v, ((0.6 * v * sp.rep) / 2 + 3 * sp.spread * nb * su[k]) * p.repRate * this.artRep[k]);
                } else v += 0.3 * (K - v);
                if (v < 1e-4) v = 0;
                c[k] = v;
                space[k] = Math.max(0, space[k] - v);
                if (!mature && v > 0.2 && this.rand() < 0.03) {
                  const j2 = j + Math.round((this.rand() * 2 - 1) * 6),
                    k2 = j2 * W + ((i + Math.round((this.rand() * 2 - 1) * 10) + W * 2) % W);
                  if (j2 >= 0 && j2 < H && this.elev[k2] > 0 && c[k2] === 0 && tmp[k2] === 0 && su[k2] > 0.15) c[k2] = 0.01;
                } // spores on the wind
              }
          }
    }
    _fungiTail(ctx, still, later) {
      const { W, H, N, p } = this, mature = ctx.mature;
      let landA = 0,
        fc = 0;
      this.fRot.fill(0);
      this.fMyco.fill(0);
      this.fPara.fill(0);
      for (const sp of this.fungi) {
        sp.share = 0;
        const f = sp.mode === 'rot' ? this.fRot : sp.mode === 'myco' ? this.fMyco : this.fPara;
        for (let k = 0; k < N; k++) f[k] = Math.min(1, f[k] + sp.cover[k]);
      }
      for (let j = 0; j < H; j++) {
        const cw = this.cosLat[j];
        for (let i = 0; i < W; i++) {
          const k = j * W + i;
          if (this.elev[k] <= 0) {
            this.fungTot[k] = 0;
            continue;
          }
          landA += cw;
          this.fungTot[k] = Math.min(1, this.fRot[k] + this.fMyco[k] + this.fPara[k]);
          fc += (this.fungTot[k] > 0.05 ? 1 : 0) * cw;
          for (const sp of this.fungi) sp.share += sp.cover[k] * cw;
        }
      }
      this.fungiCover = landA ? fc / landA : 0;
      for (const sp of this.fungi) {
        sp.share = landA ? sp.share / landA : 0;
        for (const m of [0.01, 0.05, 0.1, 0.2, 0.4])
          if (sp.share >= m && sp.ms < m) {
            sp.ms = m;
            sp.log.unshift({ year: this.year, geo: this.geoYears, text: `Spread through ${m * 100}% of the land` });
          }
      }
      if (this.life && !mature && !still && !later) this.evolveFungi(); /* build 72: on a page, evolution is a step of its own (later) */
    }
    /** On a page: the year's fungus work in segments, one kind at a time (or one round of all three in deep time), so a frame can be drawn between. */
    *growFungiGen(resume) {
      const ctx = this._fungiHead(resume);
      if (this._jd) { this._jd.mature = ctx.mature; this._jd.iters = ctx.iters; }
      const seg = [], modes = ['rot', 'myco', 'para'];
      for (let it = 0; it < ctx.iters; it++) { if (ctx.iters > 1) seg.push(() => { for (const m of modes) this._fungiGrow(ctx, m); }); else for (const m of modes) seg.push(() => this._fungiGrow(ctx, m)); }
      seg.push(() => this._fungiTail(ctx, false, true));
      seg.push(() => { if (this.life && !ctx.mature) this.evolveFungi(); }); /* build 72: the same order as off the page, one step later */
      for (let u = resume ? resume.y : 0; u < seg.length; u++) { seg[u](); if (u < seg.length - 1) { if (this._jd) this._jd.gy = u + 1; yield; } }
    }
    evolveFungi() {
      const { W, H, N, p } = this,
        F = this.fungi;
      for (let n = F.length - 1; n >= 0; n--) {
        const sp = F[n];
        sp.low = sp.share < 1e-4 ? sp.low + 1 : 0;
        if (sp.low >= 4) {
          this.noteExtinction(sp, 'fungus', 'wither');
          this.recordDeath(sp, 'fungus');
          F.splice(n, 1);
          this.fExtinct++;
        }
      }
      const tries = p.geo >= 1e6 ? 4 : p.geo >= 1000 ? 2 : 1,
        chance = p.geo >= 1000 ? 0.9 : 0.08;
      for (let a = 0; a < tries; a++) {
        if (F.length === 0) {
          // the first fungus: threads rotting the first dead plants
          if (!(this.plantCover > 0.01) || this.rand() > chance * p.mutRate) continue;
          let best = -1,
            bs = 0;
          for (let n = 0; n < 300; n++) {
            const k = (this.rand() * N) | 0;
            if (this.elev[k] > 0 && this.plantTot[k] * this.rain[k] > bs) {
              bs = this.plantTot[k] * this.rain[k];
              best = k;
            }
          }
          if (best < 0) continue;
          const sp = this.makeFungus({ tOpt: this.Tmean[best], tW: 13 }, F0(), 'rot', null);
          sp.parentName = 'water moulds';
          this.fungusSuit(sp);
          if (sp.suit[best] < 0.02) {
            this._spId--;
            continue;
          }
          sp.cover[best] = 0.1;
          F.push(sp);
          this.log_(sp, 'began rotting dead plants on land');
          continue;
        }
        let k = -1;
        for (let n = 0; n < 40; n++) {
          const c = (this.rand() * N) | 0;
          if (this.fungTot[c] > 0.05) {
            k = c;
            break;
          }
        }
        if (k < 0) continue;
        const mloc = p.mutRate * this.artMut[k];
        if (this.rand() > chance * mloc) continue;
        let tot = 0;
        for (const sp of F) tot += sp.cover[k];
        if (!(tot > 0)) continue;
        let r = this.rand() * tot,
          par = F[0];
        for (const sp of F) {
          r -= sp.cover[k];
          if (r <= 0) {
            par = sp;
            break;
          }
        }
        const ms = clamp(Math.sqrt(mloc), 0.3, 2.5),
          g = { tOpt: par.g.tOpt + gauss(this) * 3 * ms, tW: par.g.tW * Math.exp(gauss(this) * 0.15 * ms) },
          L = Object.assign({}, par.L);
        let mode = par.mode,
          gained = null;
        if (this.rand() < 0.4) {
          const ln = FLINES[(this.rand() * FLINES.length) | 0],
            up = this.rand() < 0.8,
            nv = L[ln.id] + (up ? 1 : -1);
          if (nv >= 0 && nv < ln.levels.length) {
            L[ln.id] = nv;
            gained = (up ? 'evolved ' : 'fell back to ') + ln.levels[nv].name.toLowerCase();
          }
        } else if (this.rand() < 0.15) {
          const ks = Object.keys(FMODES).filter(t => t !== mode);
          mode = ks[(this.rand() * ks.length) | 0];
          gained =
            mode === 'myco'
              ? 'evolved a partnership with plant roots'
              : mode === 'para'
                ? 'evolved to feed on living plants'
                : 'went back to rotting dead matter';
        }
        if (fungusCheck(L, mode)) continue;
        const d = this.makeFungus(g, L, mode, par);
        this.fungusSuit(d);
        let placed = 0;
        const kj = (k / W) | 0,
          ki = k % W,
          same = d.mode === par.mode;
        for (let n = 0; n < 80 && placed < 6; n++) {
          const j2 = kj + Math.round((this.rand() * 2 - 1) * 4),
            k2 = j2 * W + ((ki + Math.round((this.rand() * 2 - 1) * 5) + W) % W);
          if (j2 < 0 || j2 >= H || this.elev[k2] <= 0) continue;
          if (!same ? d.suit[k2] > 0.15 : par.cover[k2] >= 0.05 ? d.suit[k2] > par.suit[k2] * 1.05 : d.suit[k2] > 0.25) {
            d.cover[k2] = 0.03;
            placed++;
          }
        }
        if (!placed) {
          this._spId--;
          continue;
        }
        if (F.length >= MAX_FUNGI) {
          let w = null;
          for (const sp of F) if (sp !== par && this.year - sp.born >= 10 && (!w || sp.share < w.share)) w = sp;
          if (!w || (!(gained && gained.startsWith('evolved')) && w.share > 0.01)) {
            this._spId--;
            continue;
          }
          this.noteExtinction(w, 'fungus', 'cap', { by: d, cap: MAX_FUNGI, why: gained && gained.startsWith('evolved') ? 'and a newcomer with a new form took the rarest place' : 'and a newcomer took the place of the rarest, which held less than 1% of the land' });
          this.recordDeath(w, 'fungus');
          F.splice(F.indexOf(w), 1);
          this.fExtinct++;
        }
        F.push(d);
        this.log_(d, gained || 'split from ' + par.name);
      }
    }
    designFungusAt(k, parentId, L, mode) {
      if (!(k >= 0 && k < this.N) || this.elev[k] <= 0) return { ok: false, why: 'Pick a spot on land.' };
      L = Object.assign(F0(), L);
      mode = FMODES[mode] ? mode : 'rot';
      const why = fungusCheck(L, mode);
      if (why) return { ok: false, why };
      const par = this.fungi.find(s => s.id === parentId) || null,
        d = this.makeFungus(par ? par.g : { tOpt: this.Tmean[k], tW: 13 }, L, mode, par);
      if (!par) d.parentName = 'water moulds';
      this.life = true;
      if (!this._rooted) this.growFungi(true);
      this.fungusSuit(d);
      if (this.fungi.length >= MAX_FUNGI) {
        let w = null;
        for (const sp of this.fungi) if (sp !== par && (!w || sp.share < w.share)) w = sp;
        if (w) {
          this.noteExtinction(w, 'fungus', 'design', { by: d, cap: MAX_FUNGI });
          this.recordDeath(w, 'fungus');
          this.fungi.splice(this.fungi.indexOf(w), 1);
          this.fExtinct++;
        }
      }
      d.cover[k] = 0.15;
      this.fungi.push(d);
      this.log_(d, 'was designed and set down');
      return { ok: true, name: d.name, kind: d.kind, suit: d.suit[k], cost: d.cost, cap: d.cap };
    }

    /** Evolution: lineages that vanish go extinct; sea algae can come ashore; successful lineages bud off changed daughters,
     *  which may carry a new body part. Faster on the deep time clock. */
    evolvePlants() {
      const { W, H, N, p } = this,
        spp = this.species;
      for (let n = spp.length - 1; n >= 0; n--) {
        const sp = spp[n];
        sp.low = sp.share < 1e-4 ? sp.low + 1 : 0;
        if (sp.low >= 4) {
          this.noteExtinction(sp, 'plant', 'wither');
          this.recordDeath(sp, 'plant');
          spp.splice(n, 1);
          this.extinct++;
        }
      }
      const tries = p.geo >= 1e6 ? 5 : p.geo >= 1000 ? 2 : 1,
        chance = p.geo >= 1000 ? 0.9 : 0.08;
      for (let a = 0; a < tries; a++) {
        if (spp.length === 0) {
          if (this.rand() > chance * p.mutRate) continue; // first step onto land: a shore mat grows where tides and rain keep it wet
          let best = -1,
            bs = 0;
          for (let n = 0; n < 300; n++) {
            const k = (this.rand() * N) | 0;
            if (!this._wet[k] || this.Tmax[k] < 6) continue;
            const sc = this.rain[k] * (1 + this._coastTide(k));
            if (sc > bs) {
              bs = sc;
              best = k;
            }
          }
          if (best < 0 || this.rain[best] < 500) continue;
          const sp = this.makeSpecies({ tOpt: this.Tmean[best], tW: 12 }, L0(), 'broad', null);
          sp.parentName = 'sea algae';
          this.computeSuit(sp);
          if (sp.suit[best] < 0.1) continue;
          sp.cover[best] = 0.1;
          spp.push(sp);
          this.log_(sp, 'came ashore');
          continue;
        }
        // pick a place where plants grow, then a lineage growing there; local conditions set how likely a change is
        let k = -1;
        for (let n = 0; n < 40; n++) {
          const c = (this.rand() * N) | 0;
          if (this.plantTot[c] > 0.05) {
            k = c;
            break;
          }
        }
        if (k < 0) continue;
        const mloc = p.mutRate * this.artMut[k];
        if (this.rand() > chance * mloc) continue;
        let tot = 0;
        for (const sp of spp) tot += sp.cover[k] * (sp.parts.flowers ? 2 : 1);
        if (!(tot > 0)) continue;
        let r = this.rand() * tot,
          par = spp[0];
        for (const sp of spp) {
          r -= sp.cover[k] * (sp.parts.flowers ? 2 : 1);
          if (r <= 0) {
            par = sp;
            break;
          }
        }
        if (par.share < 2e-4) continue;
        const ms = clamp(Math.sqrt(mloc), 0.3, 2.5);
        const g = { tOpt: par.g.tOpt + gauss(this) * 3 * ms, tW: par.g.tW * Math.exp(gauss(this) * 0.15 * ms) };
        const L = Object.assign({}, par.L);
        let type = par.leafType,
          gained = null;
        if (this.rand() < 0.4) {
          // one line steps up a level, or now and then back down
          const ln = LINES[(this.rand() * LINES.length) | 0],
            up = this.rand() < 0.8,
            nv = L[ln.id] + (up ? 1 : -1);
          if (nv >= 0 && nv < ln.levels.length) {
            L[ln.id] = nv;
            gained = (up ? 'evolved ' : 'fell back to ') + ln.levels[nv].name.toLowerCase();
          }
        } else if (L.leaves >= 2 && this.rand() < 0.15) {
          const ks = Object.keys(LEAF_TYPES).filter(t => t !== type);
          type = ks[(this.rand() * ks.length) | 0];
          gained = 'evolved ' + LEAF_TYPES[type].name.toLowerCase() + ' leaves';
        }
        if (L.leaves < 2) type = 'broad';
        if (plantCheck(L, type)) continue; // combinations that cannot pay their way never appear
        const up_ = gained && gained.startsWith('evolved');
        // open ground draws life in: about one new lineage in three arises already fitted to the warmth of some bare, growable land (spores and seeds travel),
        // instead of beside its parent. Without this, lineages pile up in the same places and much of the land stays empty.
        let open = -1;
        if (this.rand() < 0.35) {
          let bs = 0.3;
          for (let n = 0; n < 120; n++) {
            const c = (this.rand() * N) | 0;
            if (this.elev[c] <= 0 || this.Tmax[c] < 6 || this.rain[c] < 120) continue;
            const sc = (1 - Math.min(1, this.plantTot[c])) * (0.5 + this.rand());
            if (sc > bs) {
              bs = sc;
              open = c;
            }
          }
          if (open >= 0) g.tOpt = this.Tmean[open] + gauss(this) * 2;
        }
        const d = this.makeSpecies(g, L, type, par);
        this.computeSuit(d);
        // it takes hold nearby, where it does better than its parent or just beyond the parent's range
        let placed = 0;
        const kj = (k / W) | 0,
          ki = k % W;
        for (let n = 0; n < 80 && placed < 6; n++) {
          const j2 = kj + Math.round((this.rand() * 2 - 1) * 4),
            k2 = j2 * W + ((ki + Math.round((this.rand() * 2 - 1) * 5) + W) % W);
          if (j2 < 0 || j2 >= H || this.elev[k2] <= 0) continue;
          if (par.cover[k2] >= 0.05 ? d.suit[k2] > par.suit[k2] * 1.05 : d.suit[k2] > 0.25) {
            d.cover[k2] = 0.03;
            placed++;
          }
        }
        if (open >= 0 && d.suit[open] > 0.2) {
          d.cover[open] = 0.05;
          placed++;
        }
        if (!placed) {
          this._spId--;
          continue;
        }
        if (spp.length >= MAX_SPECIES) {
          // room is limited: a newcomer displaces the rarest lineage, and only a real innovation can displace an established one
          let w = null;
          for (const sp of spp) if (sp !== par && this.year - sp.born >= 10 && (!w || sp.share < w.share)) w = sp; // a young lineage gets ten years to prove itself
          if (!w || (!up_ && w.share > 0.01)) {
            this._spId--;
            continue;
          }
          this.noteExtinction(w, 'plant', 'cap', { by: d, cap: MAX_SPECIES, why: up_ ? 'and a newcomer with a new part took the rarest place' : 'and a newcomer took the place of the rarest, which held less than 1% of the land' });
          this.recordDeath(w, 'plant');
          spp.splice(spp.indexOf(w), 1);
          this.extinct++;
        }
        spp.push(d);
        this.log_(d, gained || 'split from ' + par.name);
      }
    }
    _coastTide(k) {
      const { W, H } = this,
        j = (k / W) | 0,
        i = k % W;
      return Math.max(
        this.tide[j * W + ((i + 1) % W)],
        this.tide[j * W + ((i + W - 1) % W)],
        j > 0 ? this.tide[k - W] : 0,
        j < H - 1 ? this.tide[k + W] : 0
      );
    }
    log_(sp, what) {
      sp.log.unshift({ year: this.year, geo: this.geoYears, text: what[0].toUpperCase() + what.slice(1) });
      if (sp.log.length > 12) sp.log.pop();
      (this.events || (this.events = [])).unshift({ year: this.year, geo: this.geoYears, text: `${sp.name} (${sp.kind}) ${what}` });
      if (this.events.length > 12) this.events.pop();
    }

    // ----- player powers: the player is a catalyst; selection does the rest -----

    /** Raise or lower the land around a cell. The sea stays at its level, so the ocean share changes instead. */
    terraform(k, amt) {
      const { W, H, N } = this,
        kj = (k / W) | 0,
        ki = k % W;
      for (let dj = -5; dj <= 5; dj++) {
        const j = kj + dj;
        if (j < 0 || j >= H) continue;
        for (let di = -5; di <= 5; di++) {
          const c = j * W + ((ki + di + W) % W);
          this.edit[c] += amt * Math.exp(-(di * di + dj * dj) / 6);
          this.raw[c] = this.rawBase[c] + this.edit[c];
        }
      }
      this.keepSea();
    }
    keepSea() {
      const { W, H } = this;
      let a = 0,
        o = 0;
      for (let j = 0; j < H; j++) {
        const w = this.cosLat[j];
        for (let i = 0; i < W; i++) {
          a += w;
          if (this.raw[j * W + i] <= this._level) o += w;
        }
      }
      this.p.ocean = o / a;
      this.setSeaLevel();
    }
    /** An impact. The crater's width and depth follow the impactor's size and speed; only icy comets bring water.
     *  size: 0.5 small, 1 medium, 2 large. speed: 1 slow, 2 fast. */
    impact(k, o) {
      o = Object.assign({ size: 1, speed: 1, icy: true }, o || {});
      const { W, H } = this,
        kj = (k / W) | 0,
        ki = k % W;
      const R = 1.5 * o.size * Math.pow(o.speed, 0.6),
        depth = Math.min(0.6, 0.16 * Math.sqrt(o.size) * o.speed),
        reach = Math.ceil(R * 2.2) + 1;
      for (let dj = -reach; dj <= reach; dj++) {
        const j = kj + dj;
        if (j < 0 || j >= H) continue;
        for (let di = -reach; di <= reach; di++) {
          const c = j * W + ((ki + di + W * 3) % W),
            d = Math.sqrt(di * di + dj * dj) / R;
          this.edit[c] += -depth * Math.exp(-d * d * 1.6) + 0.3 * depth * Math.exp(-Math.pow((d - 1.05) / 0.3, 2)); // bowl plus raised rim
          this.raw[c] = this.rawBase[c] + this.edit[c];
          for (const sp of this.species) sp.cover[c] *= 1 - Math.exp((-d * d) / 3); // blast kills plants nearby
        }
      }
      const water = o.icy ? 0.05 * Math.pow(o.size, 1.3) : 0;
      if (water > 0) {
        this.p.ocean = Math.min(1, this.p.ocean + water);
        this.setSeaLevel();
      } else this.keepSea();
      this.dust = Math.min(1, this.dust + 0.15 * Math.pow(o.size, 1.5) * o.speed);
      this.note(
        `A ${o.size >= 2 ? 'large' : o.size >= 1 ? 'medium' : 'small'} ${o.icy ? 'comet' : 'meteor'} struck` + (o.icy ? ', bringing water' : '')
      );
      return { radiusKm: Math.round(R * 275), water, dust: this.dust };
    }
    comet(k) {
      return this.impact(k, { size: 1, speed: 1, icy: true });
    }
    /** Over geologic time, meteors arrive on their own unless a shield artifact is in place. */
    naturalImpacts() {
      if (!(this.p.geo >= 1000) || this.rand() > (this.p.geo >= 1e6 ? 0.06 : 0.03)) return;
      if (this.artifacts.some(a => a.type === 'shield')) {
        this.shielded = (this.shielded || 0) + 1;
        this.note('The meteor shield stopped a meteor');
        return;
      }
      this.impact((this.rand() * this.N) | 0, { size: this.rand() < 0.8 ? 0.5 : 1, speed: 1 + this.rand(), icy: false });
    }
    /** An earthquake: jolts the land up and down, shakes plants loose, and jumps to nearby ground a few times. */
    quake(k) {
      const { W, H } = this;
      let c = k;
      for (let n = 0; n < 3; n++) {
        const cj = (c / W) | 0,
          ci = c % W;
        for (let dj = -3; dj <= 3; dj++) {
          const j = cj + dj;
          if (j < 0 || j >= H) continue;
          for (let di = -3; di <= 3; di++) {
            const x = j * W + ((ci + di + W) % W),
              g = Math.exp(-(di * di + dj * dj) / 5);
            this.edit[x] += (this.rand() * 2 - 1) * 0.08 * g;
            this.raw[x] = this.rawBase[x] + this.edit[x];
            for (const sp of this.species) sp.cover[x] *= 1 - 0.35 * g;
          }
        }
        c = clamp(cj + Math.round((this.rand() * 2 - 1) * 4), 0, H - 1) * W + ((ci + Math.round((this.rand() * 2 - 1) * 4) + W) % W);
      }
      this.keepSea();
      this.note('An earthquake shook the land');
    }
    /** Sweep impact dust out of the sky. Returns how much sunlight it was blocking, in percent. */
    clearDust() {
      const was = this.dust * 25;
      this.dust *= 0.2;
      return was;
    }
    /** Lift most of the plants off a spot and its neighbours, to be set down elsewhere. */
    grabPlants(k) {
      const { W, H } = this,
        kj = (k / W) | 0,
        ki = k % W,
        out = [];
      for (const sp of this.species) {
        let amt = 0;
        for (let dj = -1; dj <= 1; dj++) {
          const j = kj + dj;
          if (j < 0 || j >= H) continue;
          for (let di = -1; di <= 1; di++) {
            const x = j * W + ((ki + di + W) % W);
            amt += sp.cover[x] * 0.8;
            sp.cover[x] *= 0.2;
          }
        }
        if (amt > 0.01) out.push({ id: sp.id, name: sp.name, amt });
      }
      return out;
    }
    dropPlants(k, list) {
      if (this.elev[k] <= 0) return 0;
      let n = 0;
      for (const it of list) {
        const sp = this.species.find(s => s.id === it.id);
        if (sp) {
          sp.cover[k] = Math.min(1, sp.cover[k] + Math.min(0.3, it.amt));
          n++;
        }
      }
      return n;
    }
    /** Wipe out the main lineage growing at a spot, together with every lineage descended from it. */
    killLineageAt(k) {
      let top = null;
      for (const sp of this.species) if (sp.cover[k] > 0.02 && (!top || sp.cover[k] > top.cover[k])) top = sp;
      if (!top) return [];
      const ids = new Set([top.id]);
      for (let n = 0; n < 20; n++) for (const sp of this.species) if (ids.has(sp.parent)) ids.add(sp.id);
      const gone = this.species.filter(sp => ids.has(sp.id));
      this.noteExtinction(top, 'plant', 'wipe', { group: top.id, lineages: gone.length });
      for (const sp of gone) this.recordDeath(sp, 'plant', top.id);
      this.species = this.species.filter(sp => !ids.has(sp.id));
      this.extinct += gone.length;
      this.note(`${top.name} and its descendants were wiped out (${gone.length} lineage${gone.length === 1 ? '' : 's'})`);
      return gone.map(sp => sp.name);
    }
    /** Artifacts change conditions around where they sit (heat, mutation, growth) or slowly change the air (CO2, oxygen). */
    /** Help one realm in its wars for a while (about 50 model years): its people fight harder. It cannot stop a war; it only picks a side. */
    /** Gifts the player can give a settlement. Each is something nature does anyway, and none acts inside a fight:
     *  a fallen star (iron any people can beat cold into blades, as with Tutankhamun's dagger and the Cape York iron, but it teaches no smelting);
     *  a landslide that bares a vein of what its people lack most (tin if it has copper, else copper) in a hill tile of its lands;
     *  a run of good years that fills its stores. Returns { ok, text }. */
    gift(stId, kind) {
      const st = (this.settlements || []).find(s => s.id === stId);
      if (!st) return { ok: false, text: 'That settlement is gone.' };
      const sp = this.animals.find(a => a.id === st.sp);
      if (!sp) return { ok: false, text: 'Its people are gone.' };
      const note = t => {
        (st.events || (st.events = [])).unshift({ year: this.year, geo: this.geoYears || 0, text: t });
        if (st.events.length > 12) st.events.length = 12;
        this.log_(sp, t.charAt(0).toLowerCase() + t.slice(1) + ' at ' + st.name);
      };
      if (kind === 'star') {
        st.stock = st.stock || {};
        st.stock.iron = (st.stock.iron || 0) + 1.5;
        st.starIron = (st.starIron || 0) + 1.5;
        this.gifts = (this.gifts || 0) + 1;
        note('A star fell nearby: its iron can be beaten cold into blades');
        return {
          ok: true,
          text: `A star fell near ${st.name}. Its people have iron they can beat cold into blades, even without knowing how to smelt it. It will not teach them smelting, and it will run out.`
        };
      }
      if (kind === 'vein') {
        const want = this.hasRes(sp, 'ore') && !this.hasRes(sp, 'tin') ? 'tin' : !this.hasRes(sp, 'ore') ? 'copper' : 'iron',
          own = this.owner,
          n = this.settlements.indexOf(st) + 1;
        let best = -1,
          be = -1;
        for (let q = 0; q < this.N; q++)
          if (own && own[q] === n && this.elev[q] > 150 && !(this.veins && this.veins[q])) {
            const d = this.depositsAt(q);
            if (d[want]) continue;
            if (this.elev[q] > be) {
              be = this.elev[q];
              best = q;
            }
          }
        if (best < 0) return { ok: false, text: `${st.name} has no hill ground in its lands where a landslide could bare a vein.` };
        (this.veins || (this.veins = {}))[best] = want;
        this._depKey = null; /* the rock has changed */
        this.dug && (this.dug[best] = 0);
        this.gifts = (this.gifts || 0) + 1;
        note(`A landslide in its hills bared a vein of ${want}`);
        return {
          ok: true,
          text: `A landslide in the hills of ${st.name} bared a rich vein of ${want}. Its people will find it as they work their lands.`
        };
      }
      if (kind === 'harvest') {
        st.food = Math.max(st.food || 0, 1.5);
        st.vigor = Math.min(1.05, (st.vigor || 1) + 0.05);
        this.gifts = (this.gifts || 0) + 1;
        note('A run of good years filled the stores');
        return { ok: true, text: `A run of good weather filled the stores of ${st.name}. What it does with the plenty is up to its people.` };
      }
      return { ok: false, text: 'Unknown gift.' };
    }
    addArtifact(type, k) {
      if (!ARTIFACTS[type] || this.artifacts.length >= (this.maxArtifacts || 12)) return false;
      this.artifacts.push({ type, k });
      this.rebuildArtifacts();
      return true;
    }
    removeArtifactNear(k) {
      const { W } = this;
      let best = -1,
        bd = 30;
      this.artifacts.forEach((a, n) => {
        let di = Math.abs((a.k % W) - (k % W));
        di = Math.min(di, W - di);
        const dj = ((a.k / W) | 0) - ((k / W) | 0),
          d = di * di + dj * dj;
        if (d < bd) {
          bd = d;
          best = n;
        }
      });
      if (best < 0) return false;
      this.artifacts.splice(best, 1);
      this.rebuildArtifacts();
      return true;
    }
    rebuildArtifacts() {
      const { W, H } = this;
      this.artHeat.fill(0);
      this.artMut.fill(1);
      this.artRep.fill(1);
      for (const a of this.artifacts) {
        const kj = (a.k / W) | 0,
          ki = a.k % W;
        for (let dj = -9; dj <= 9; dj++) {
          const j = kj + dj;
          if (j < 0 || j >= H) continue;
          for (let di = -9; di <= 9; di++) {
            const c = j * W + ((ki + di + W) % W),
              g = Math.exp(-(di * di + dj * dj) / 14);
            if (a.type === 'heat') this.artHeat[c] += 12 * g;
            else if (a.type === 'cool') this.artHeat[c] -= 12 * g;
            else if (a.type === 'mutup') this.artMut[c] *= 1 + 4 * g;
            else if (a.type === 'mutdn') this.artMut[c] *= 1 - 0.9 * g;
            else if (a.type === 'repup') this.artRep[c] *= 1 + 1.5 * g;
            else if (a.type === 'repdn') this.artRep[c] *= 1 - 0.8 * g;
          }
        }
      }
    }
    artifactsYear() {
      const p = this.p;
      for (const a of this.artifacts) {
        if (a.type === 'co2up') p.co2 = Math.min(500000, p.co2 * 1.04 + 2);
        else if (a.type === 'co2dn') p.co2 = Math.max(1, p.co2 * 0.96);
        else if (a.type === 'o2up') p.o2 = Math.min(40, p.o2 + 0.2);
        else if (a.type === 'o2dn') p.o2 = Math.max(0, p.o2 - 0.2);
      }
    }
    /** Give one organism a chosen set of parts and set it down. Whether it survives and spreads is up to the place. */
    designAt(k, parentId, L, type) {
      if (!(k >= 0 && k < this.N) || this.elev[k] <= 0) return { ok: false, why: 'Pick a spot on land.' };
      L = Object.assign(L0(), L);
      type = L.leaves >= 2 && LEAF_TYPES[type] ? type : 'broad';
      const why = plantCheck(L, type);
      if (why) return { ok: false, why };
      const par = this.species.find(s => s.id === parentId) || null;
      const d = this.makeSpecies(par ? { tOpt: par.g.tOpt, tW: par.g.tW } : { tOpt: this.Tmean[k], tW: 12 }, L, type, par);
      if (!par) d.parentName = 'sea algae';
      this.life = true;
      if (!this._wet) this.growPlants(true);
      this.computeSuit(d);
      if (this.species.length >= MAX_SPECIES) {
        let w = null;
        for (const sp of this.species) if (sp !== par && (!w || sp.share < w.share)) w = sp;
        if (w) {
          this.noteExtinction(w, 'plant', 'design', { by: d, cap: MAX_SPECIES });
          this.recordDeath(w, 'plant');
          this.species.splice(this.species.indexOf(w), 1);
          this.extinct++;
        }
      }
      d.cover[k] = 0.15;
      this.species.push(d);
      this.log_(d, 'was designed and set down');
      return { ok: true, name: d.name, kind: d.kind, suit: d.suit[k], cost: d.cost, cap: d.cap };
    }
    note(text) {
      (this.events || (this.events = [])).unshift({ year: this.year, geo: this.geoYears, text });
      if (this.events.length > 12) this.events.pop();
    }

    /** Cover the world with a ready-made Earth-like flora. */
    seedAll() {
      if (!this._canRetireAnimals(this.animals, 'cleared')) return;
      this.foundFlora();
      this.foundFungi();
      this.foundAnimals();
      this.growPlants(true);
      this.growFungi(true);
      this.growAnimals(true);
      this.classify();
      this.computeStats();
    }
    /** Remove all life, plankton included. */
    wipePlants() {
      if (!this._canRetireAnimals(this.animals, 'cleared')) return;
      this.life = false;
      this._needSeed = false;
      this._needSeedF = false;
      this._needSeedA = false;
      this.growPlants(true);
      this.growFungi(true);
      this.growAnimals(true);
      this.classify();
      this.computeStats();
    }
    /** Leave only single cells in the sea, and let land plants evolve from scratch. */
    primordial() {
      if (this._demog()) delete this.dem;
      this.settlements = [];
      this.species = [];
      this.fungi = [];
      this.animals = [];
      this.life = true;
      this._needSeed = false;
      this._needSeedF = false;
      this._needSeedA = false;
      this.growPlants(true);
      this.growFungi(true);
      this.growAnimals(true);
      this.classify();
      this.computeStats();
    }
    /** Drop seeds of every living lineage on one land cell. */
    seedAt(k) {
      if (this.elev[k] <= 0 || !this.species.length) return false;
      for (const sp of this.species) sp.cover[k] = Math.max(sp.cover[k], 0.05);
      return true;
    }

    /** Wind-driven ocean circulation. Water drifts with the wind belt; where a coast blocks it, it turns.
     *  Result: warm currents up the western side of each ocean, cold currents and upwelling down the eastern side. */
    routeCurrents() {
      const { W, H } = this,
        hc = clamp(30 * Math.sqrt(this.p.day / 24), 8, 90),
        D = 5;
      for (let j = 0; j < H; j++) {
        const band = Math.floor(Math.min(Math.abs(this.lat[j]), 89.9) / hc),
          u = band % 2 === 0 ? -1 : 1;
        this.curU[j] = u;
        for (let i = 0; i < W; i++) {
          const k = j * W + i;
          this.curV[k] = 0;
          this.upwell[k] = 0;
          if (this.elev[k] > 0 || band > 1) continue;
          let dDown = 99,
            dUp = 99;
          for (let n = 1; n <= D; n++) {
            if (dDown > D && this.elev[j * W + ((i + u * n + W * 2) % W)] > 0) dDown = n;
            if (dUp > D && this.elev[j * W + ((i - u * n + W * 2) % W)] > 0) dUp = n;
          }
          const sD = dDown <= D ? 1 - (dDown - 1) / D : 0,
            sU = dUp <= D ? 1 - (dUp - 1) / D : 0;
          this.curV[k] = band === 0 ? sD - sU : sU - sD;
          if (band === 0 && dUp <= 2) this.upwell[k] = dUp === 1 ? 1 : 0.5;
        }
      }
    }

    /** Pull of the moon (and sun) on the sea. */
    tideStrength() {
      const p = this.p;
      return p.moonMass / Math.pow(Math.max(0.2, p.moonDist), 3) + (p.extraTide || 0) + 0.46;
    }
    computeTides() {
      const { W, H } = this,
        st = this.tideStrength();
      let sum = 0,
        n = 0,
        mx = 0;
      for (let j = 0; j < H; j++)
        for (let i = 0; i < W; i++) {
          const k = j * W + i;
          this.tide[k] = 0;
          if (this.elev[k] > 0) continue;
          let land = 0;
          for (let dj = -1; dj <= 1; dj++) {
            const jj = j + dj;
            if (jj < 0 || jj >= H) continue;
            for (let di = -1; di <= 1; di++) if (this.elev[jj * W + ((i + di + W) % W)] > 0) land++;
          }
          if (!land) continue;
          const t = 0.55 * st * (1 + 0.6 * land) * (this.elev[k] > -900 ? 1.6 : 1); // bays and shallow shelves pile the water up
          this.tide[k] = t;
          sum += t;
          n++;
          if (t > mx) mx = t;
        }
      this.tideMean = n ? sum / n : 0;
      this.tideMax = mx;
      this.coastCells = n;
    }

    /** Slow changes on the geologic clock: tides lengthen the day, and without a big moon the tilt wanders. */
    orbitDrift() {
      const p = this.p;
      if (!(p.geo > 0)) return;
      const moon = p.moonMass / Math.pow(Math.max(0.2, p.moonDist), 3),
        stab = clamp(moon / 0.6, 0, 1),
        g = p.geo / 10000;
      if (stab < 1) p.tilt = clamp(p.tilt + (this.rand() * 2 - 1) * 2 * (1 - stab) * Math.min(3, Math.sqrt(g)), 0, 85);
      const d = 6.4e-5 * g * moon * moon;
      if (d > 0) {
        p.day = Math.min(400, p.day + d);
        this.routeCurrents();
      }
    }

    /** Drainage directions by priority flood from the sea, so every land cell reaches the coast. */
    routeRivers() {
      const { W, H, N } = this,
        down = this.down,
        seen = new Uint8Array(N);
      const hk = new Float32Array(N),
        hi = new Int32Array(N);
      let hn = 0;
      const push = (key, id) => {
        let c = hn++;
        while (c > 0) {
          const pa = (c - 1) >> 1;
          if (hk[pa] <= key) break;
          hk[c] = hk[pa];
          hi[c] = hi[pa];
          c = pa;
        }
        hk[c] = key;
        hi[c] = id;
      };
      const pop = () => {
        const top = hi[0],
          key = hk[--hn],
          id = hi[hn];
        let c = 0;
        for (;;) {
          let ch = 2 * c + 1;
          if (ch >= hn) break;
          if (ch + 1 < hn && hk[ch + 1] < hk[ch]) ch++;
          if (hk[ch] >= key) break;
          hk[c] = hk[ch];
          hi[c] = hi[ch];
          c = ch;
        }
        hk[c] = key;
        hi[c] = id;
        return top;
      };
      down.fill(-1);
      const order = this._order || (this._order = new Int32Array(N));
      let no = 0,
        lowest = 0;
      for (let k = 0; k < N; k++) {
        if (this.elev[k] <= 0) {
          seen[k] = 1;
          push(0, k);
        }
        if (this.elev[k] < this.elev[lowest]) lowest = k;
      }
      if (hn === 0) {
        seen[lowest] = 1;
        push(this.elev[lowest], lowest);
      }
      while (hn > 0) {
        const lvl = hk[0],
          c = pop(),
          ci = c % W,
          cj = (c / W) | 0;
        if (this.elev[c] > 0) order[no++] = c;
        for (let dj = -1; dj <= 1; dj++) {
          const j = cj + dj;
          if (j < 0 || j >= H) continue;
          for (let di = -1; di <= 1; di++) {
            const n = j * W + ((ci + di + W) % W);
            if (seen[n]) continue;
            seen[n] = 1;
            down[n] = c;
            push(Math.max(lvl, this.elev[n]), n);
          }
        }
      }
      this._no = no;
    }

    /** Yearly river discharge from runoff, accumulated downstream. */
    rivers() {
      const { W } = this,
        flow = this.flow,
        order = this._order;
      flow.fill(0);
      let big = 0;
      for (let n = this._no - 1; n >= 0; n--) {
        const c = order[n],
          r = this.rain[c];
        const runoff = ((r * r) / (r + 1500)) * (this.Tmean[c] < -10 ? 0.1 : 1); // mm/yr that isn't evaporated
        flow[c] += runoff * 77000 * this.cosLat[(c / W) | 0] * 3.17e-5; // -> m3/s
        const d = this.down[c];
        if (d >= 0 && this.elev[d] > 0) flow[d] += flow[c];
        if (flow[c] > big) big = flow[c];
      }
      this.bigRiver = big;
    }

    /** Carbonate-silicate cycle: volcanoes add CO2, rain on warm rock removes it. */
    weathering() {
      const { W, H } = this;
      let a = 0,
        w = 0;
      for (let j = 0; j < H; j++)
        for (let i = 0; i < W; i++) {
          const k = j * W + i,
            cw = this.cosLat[j];
          a += cw;
          if (this.elev[k] > 0 && this.biome[k] !== 3) {
            const r = this.rain[k];
            w +=
              ((cw * (0.4 + 0.6 * Math.min(1, this.veg[k] * 1.4)) * ((r * r) / (r + 1500))) / 250) *
              Math.exp((clamp(this.Tmean[k], -40, 60) - 15) / 13.7);
          }
        }
      return (w / a / W0) * Math.pow(Math.max(1, this.p.co2) / 280, 0.3);
    }
    carbon() {
      this.weatherRate = this.weathering();
      if (!(this.p.geo > 0)) return;
      if (this.p.geo >= 1e5)
        this.p.co2 = clamp(this.p.co2 * clamp(Math.pow(this.p.volcanism / Math.max(0.02, this.weatherRate), 0.5), 0.8, 1.25), 1, 500000); // long steps: ease toward balance
      else {
        const d = this.p.geo * (280 / 300000) * (this.p.volcanism - this.weatherRate);
        this.p.co2 = clamp(this.p.co2 + clamp(d, -0.15 * this.p.co2, 0.15 * this.p.co2 + 5), 1, 500000);
      }
      // oxygen: made when plant carbon gets buried, used up by rock and volcanic gases
      const src = ((this.nppLand || 0) + (this.nppSea || 0)) / NPP0,
        sink = (this.p.o2 / 21) * (0.6 + 0.4 * this.p.volcanism);
      this.p.o2 = clamp(this.p.o2 + clamp(((src - sink) * 21 * this.p.geo) / 4e6, -1.5, 1.5), 0, 40);
      this.geoYears += this.p.geo;
    }

    classify() {
      for (let k = 0; k < this.N; k++) {
        const e = this.elev[k],
          tm = this.Tmean[k],
          tx = this.Tmax[k],
          r = this.rain[k];
        let b;
        if (e <= 0) b = this.Tmax[k] < -2 || this.Tmean[k] < -6 ? 2 : e > -900 ? 1 : 0;
        else if (tm > 48) b = 14;
        else if (tx < 1) b = r > 60 ? 3 : 6;
        else if (tx < 10) b = 4;
        else if (tm < 4) b = r > 220 ? 5 : 6;
        else if (tm < 19) b = r < 230 ? 6 : r < 520 ? 7 : r < 1500 ? 8 : 9;
        else b = r < 250 ? 10 : r < 800 ? 11 : r < 1800 ? 12 : 13;
        if (e > 0 && b !== 3 && b !== 14 && this.year >= 1 && this.plantTot[k] < 0.05) b = 15;
        this.biome[k] = b;
      }
    }

    computeStats() {
      const { W, H } = this;
      let a = 0,
        t = 0,
        tl = 0,
        la = 0,
        oc = 0,
        ic = 0,
        r = 0,
        rl = 0,
        cl = 0,
        hab = 0,
        mn = 1e9,
        mx = -1e9;
      for (let j = 0; j < H; j++)
        for (let i = 0; i < W; i++) {
          const k = j * W + i,
            w = this.cosLat[j],
            land = this.elev[k] > 0;
          a += w;
          t += w * this.Tmean[k];
          r += w * this.rain[k];
          cl += w * this.cloud[k];
          if (this.Tmin[k] < mn) mn = this.Tmin[k];
          if (this.Tmax[k] > mx) mx = this.Tmax[k];
          if (land) {
            la += w;
            tl += w * this.Tmean[k];
            rl += w * this.rain[k];
            if (this.Tmean[k] > 0 && this.Tmean[k] < 32 && this.rain[k] > 250) hab += w;
          } else oc += w;
          if (this.biome[k] === 2 || this.biome[k] === 3) ic += w;
        }
      const p = this.p;
      this.stats = {
        year: this.year,
        meanT: t / a,
        landT: la ? tl / la : NaN,
        minT: mn,
        maxT: mx,
        ocean: oc / a,
        ice: ic / a,
        rain: r / a,
        landRain: la ? rl / la : NaN,
        cloud: cl / a,
        albedo: this.planetAlbedo,
        habitable: la ? hab / la : 0,
        pO2: (p.pressure * p.o2) / 100,
        greenhouse: this.greenhouse(),
        tide: this.tideMean || 0,
        tideMax: this.tideMax || 0,
        month: 27.3 * Math.pow(Math.max(0.2, p.moonDist), 1.5),
        tiltStable: p.moonMass / Math.pow(Math.max(0.2, p.moonDist), 3) >= 0.6,
        nSpecies: this.species.length,
        extinct: this.extinct,
        nAnimals: this.animals.length,
        nCultures: this.animals.filter(a => Object.keys(a.skills).length).length,
        nSettlements: this.settlements.length,
        unseen: { visits: this.unseenVisits || 0, ideas: this.unseenIdeas || 0, shared: this.unseenShared || 0, took: this.unseenTook || 0 },
        nLanguages: this.animals.filter(a => a.lang && a.skills.language).length,
        nFamilies: new Set(this.animals.filter(a => a.lang && a.skills.language).map(a => a.lang.family)).size,
        emitRate: this.emitRate || 0,
        burned: this.burned || 0,
        fossil: this.fossil,
        nRoutes: (this.routes || []).length,
        sacked: this.sacked || 0,
        topSettlement: this.settlements.reduce((m, st) => Math.max(m, st.tier), -1),
        aExtinct: this.aExtinct,
        animalPop: this.animals.reduce((a, x) => a + (x.pop || 0), 0),
        nFungi: this.fungi.length,
        fExtinct: this.fExtinct,
        fungiCover: this.fungiCover || 0,
        plantCover: this.plantCover || 0,
        nppLand: this.nppLand || 0,
        nppSea: this.nppSea || 0,
        bioTotal: this.bioTotal || 0,
        life: this.life,
        balanced: oc / a > 0.05 && t / a > -10 && t / a < 45 && p.pressure >= 0.2 && p.pressure <= 6, // fit for life: liquid water, bearable temperature, workable air
        core: this.p.core,
        magnetic: this.p.core > 0.45 && p.day < 150,
        bigRiver: this.bigRiver || 0,
        weathering: this.weatherRate || 0,
        geoYears: this.geoYears,
        society: this.society || null,
        forgotten: this.forgotten || 0
      };
      return this.stats;
    }

    runYears(n) {
      for (let s = 0; s < n * STEPS_PER_YEAR; ) if (this.step() !== false) s++; /* whole steps (build 81) */
      this.flushYear();
    }
  }

  const api = {
    seedState,
    nextRand,
    Planet,
    DEFAULTS,
    BIOMES,
    LINES,
    LEAF_TYPES,
    plantEnergy,
    plantCheck,
    FLINES,
    FMODES,
    fungusEnergy,
    fungusCheck,
    ALINES,
    ADIETS,
    animalEnergy,
    animalCheck,
    BRAIN,
    SENSES,
    senseMask,
    traceSpan,
    brainLevel,
    widenBrain,
    brainTemplate,
    brainTrial,
    brainMind,
    SETTLE,
    CUSTOMS,
    animalTraits,
    BIOME_LIST: BIOMES,
    ARTIFACTS,
    STEPS_PER_YEAR,
    OFF
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.PlanetSim = api;
})(typeof window !== 'undefined' ? window : globalThis);
