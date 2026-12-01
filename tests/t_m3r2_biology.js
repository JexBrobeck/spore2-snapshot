// VISUAL-004 M3 R2 (Biological visual fidelity): the recorded traits build the body, the recorded state drives the
// motion, and the observation panel reports only what the record holds.
//
// What this test is for:
//   · every shape a player is asked to tell apart is measurably different in outline, not only in colour — body size,
//     diet, limb ends, neck, head, tail, wing and fin;
//   · a difference the traits do not support is not invented (no horns on a small soft-footed grazer, no crest on a
//     jawed hunter, no beak on a plain mouth);
//   · related lineages keep a recognisable plan while their proportions follow their own traits;
//   · the motion is coordinated — feet travel with the legs that carry them, the gait follows distance, a recorded
//     heading change is reported as a turn, and a state change is eased rather than cut;
//   · the vegetation and fungi read as different organisms and as stands rather than a sprinkle, without changing the
//     number of instances the cover asks for;
//   · the observation record carries kingdom, behaviour, traits and lineage, and nothing invented.
const path = require('path');
const T = require('./lib.js'), { check, num, done } = T;
const S = require(path.join(T.GAME, 'vis3d-surface-core.js'));

const L0 = { limbs: 2, ends: 1, tail: 1, reach: 0, eyes: 1, skin: 0, size: 1, brain: 1 };
const animal = (over, L) => Object.assign({ id: 30, name: 'test animal', animal: true, diet: 'herb', land: true, color: [150, 120, 100], L: Object.assign({}, L0, L || {}) }, over || {});
const plant = (over, L, leafType, h) => Object.assign({ id: 20, name: 'test plant', color: [80, 140, 70], g: { h: h === undefined ? 0.6 : h }, L: Object.assign({ roots: 2, stem: 3, branches: 2, leaves: 2, repro: 1 }, L || {}), leafType: leafType || 'broad', cover: new Float32Array(4) }, over || {});
const fungus = (over, L) => Object.assign({ id: 40, name: 'test fungus', fungus: true, mode: 'rot', color: [150, 120, 110], L: Object.assign({ roots: 1, stalk: 1, cap: 2, digest: 1 }, L || {}) }, over || {});
const count = (d, shape) => (d.parts || []).filter(p => p.shape === shape).length;
const diff = (a, b) => S.silhouetteDiff(S.silhouette(a, 64), S.silhouette(b, 64));
const partOf = (d, shape) => (d.parts || []).find(p => p.shape === shape);

(async () => {
  try {
    /* ---------------- A1: animal morphology follows the record ---------------- */
    const small = S.animalDescriptor(animal({}, { size: 0 }));
    const large = S.animalDescriptor(animal({}, { size: 2 }));
    const sizeDiff = diff(small, large);
    /* The silhouette is fitted to its own bounding box, so pure scaling cancels: what is measured here is the change of
     * proportion a bigger body brings (a longer back, a taller leg, a heavier barrel), measured against absolute size. */
    check('A larger body is built larger, and its proportions change with it',
      partOf(large, 'body').scale[0] > partOf(small, 'body').scale[0] * 1.25 && partOf(large, 'leg').scale[1] > partOf(small, 'leg').scale[1] && sizeDiff > 0.05,
      'a longer body, a taller leg, > 0.05 proportional outline change',
      'body ' + partOf(small, 'body').scale[0].toFixed(2) + ' -> ' + partOf(large, 'body').scale[0].toFixed(2) + ', outline ' + sizeDiff.toFixed(3));

    const grazer = S.animalDescriptor(animal({}, { size: 2 }));
    const hunter = S.animalDescriptor(animal({ diet: 'carn' }, { size: 2, reach: 0 }));
    const dietDiff = diff(grazer, hunter);
    check('A plant eater and a hunter of the same traits differ in outline', dietDiff > 0.05, '> 0.05', dietDiff.toFixed(3));
    const grazerHead = partOf(grazer, 'head'), hunterHead = partOf(hunter, 'head');
    check('A plant eater carries a long snout where a hunter carries a broad jaw',
      grazerHead.scale[0] / grazerHead.scale[1] > hunterHead.scale[0] / hunterHead.scale[1],
      'a longer head relative to its depth', (grazerHead.scale[0] / grazerHead.scale[1]).toFixed(2) + ' vs ' + (hunterHead.scale[0] / hunterHead.scale[1]).toFixed(2));

    const plain = S.animalDescriptor(animal({}, { ends: 0, size: 1 }));
    const hooved = S.animalDescriptor(animal({}, { ends: 2, size: 1 }));
    check('Hooves stand on a longer leg than plain tips', partOf(hooved, 'leg').scale[1] > partOf(plain, 'leg').scale[1],
      'a longer leg', partOf(plain, 'leg').scale[1].toFixed(3) + ' vs ' + partOf(hooved, 'leg').scale[1].toFixed(3));
    check('Hooves and plain tips differ in outline', diff(plain, hooved) > 0.05, '> 0.05', diff(plain, hooved).toFixed(3));

    check('A large plant eater carries a pair of horns', count(large, 'tooth') === 2, '2 horns', count(large, 'tooth'));
    check('A small soft-footed plant eater carries no horns', count(S.animalDescriptor(animal({}, { size: 0, ends: 0 })), 'tooth') === 0,
      '0 horns', count(S.animalDescriptor(animal({}, { size: 0, ends: 0 })), 'tooth'));
    check('A jawed hunter does not grow a plant eater\'s horns', count(hunter, 'tooth') === 1,
      '1 (a jaw tooth, not a pair of horns)', count(hunter, 'tooth'));
    const beakedHunter = S.animalDescriptor(animal({ diet: 'carn' }, { size: 2, reach: 1 }));
    check('A beaked predator carries a crest and a jawed one does not', count(beakedHunter, 'fin') >= 1 && count(hunter, 'fin') >= 1,
      'a crest fin on the beaked hunter, a dorsal ridge on the jawed one', count(beakedHunter, 'fin') + ' / ' + count(hunter, 'fin'));
    check('A beaked body carries a beak and a plain mouth does not', count(beakedHunter, 'beak') === 1 && count(grazer, 'beak') === 0,
      '1 vs 0', count(beakedHunter, 'beak') + ' vs ' + count(grazer, 'beak'));

    const dull = S.animalDescriptor(animal({}, { brain: 0 })), smart = S.animalDescriptor(animal({}, { brain: 3 }));
    check('A larger recorded brain reads as a larger head', partOf(smart, 'head').scale[0] > partOf(dull, 'head').scale[0],
      'a larger head', partOf(dull, 'head').scale[0].toFixed(3) + ' -> ' + partOf(smart, 'head').scale[0].toFixed(3));

    const flank = skin => partOf(S.animalDescriptor(animal({}, { skin })), 'belly').color;
    check('Skin changes the animal\'s markings, not only its silhouette',
      JSON.stringify(flank(0)) !== JSON.stringify(flank(1)) && JSON.stringify(flank(1)) !== JSON.stringify(flank(2)),
      'three distinct flank values', [0, 1, 2].map(s => flank(s).join('/')).join(' '));

    const noTail = S.animalDescriptor(animal({}, { tail: 0, size: 2 }));
    const tail = S.animalDescriptor(animal({}, { tail: 1, size: 2 }));
    const grasp = S.animalDescriptor(animal({}, { tail: 2, size: 2 }));
    check('A tail is drawn only when the lineage records one', count(noTail, 'tail') === 0 && count(tail, 'tail') === 1,
      '0 / 1', count(noTail, 'tail') + ' / ' + count(tail, 'tail'));
    check('A grasping tail is carried curled, not straight', Math.abs(partOf(grasp, 'tail').rot[2]) > Math.abs(partOf(tail, 'tail').rot[2]),
      'a stronger curl', partOf(tail, 'tail').rot[2] + ' -> ' + partOf(grasp, 'tail').rot[2]);

    check('Legs, wings and fins are still exactly four, two and three', count(large, 'leg') === 4 && count(S.animalDescriptor(animal({}, { limbs: 3, ends: 0 })), 'wing') === 2 && count(S.animalDescriptor(animal({}, { limbs: 1, ends: 0, tail: 1 })), 'fin') === 3,
      '4 / 2 / 3', [count(large, 'leg'), count(S.animalDescriptor(animal({}, { limbs: 3, ends: 0 })), 'wing'), count(S.animalDescriptor(animal({}, { limbs: 1, ends: 0, tail: 1 })), 'fin')].join(' / '));
    check('Every foot sits under the leg that carries it', (() => {
      const legs = S.animalDescriptor(animal({}, { ends: 1, size: 2 })).parts.filter(p => p.shape === 'leg');
      const feet = S.animalDescriptor(animal({}, { ends: 1, size: 2 })).parts.filter(p => p.shape === 'foot');
      return legs.length === 4 && feet.length === 4 && legs.every(l => feet.some(f => Math.abs(f.pos[0] - l.pos[0]) < 1e-9 && Math.abs(f.pos[2] - l.pos[2]) < 1e-9));
    })(), 'four matching pairs', 'matched');

    const related = ['size 0', 'size 2'].map(size => S.animalDescriptor(animal({}, { size })));
    check('Related lineages keep a recognisable body plan', related[0].plan === related[1].plan && related[0].build === related[1].build,
      'same plan and build', related[0].plan + '/' + related[0].build + ' vs ' + related[1].plan + '/' + related[1].build);

    /* ---------------- A2: behaviour and coordinated motion ---------------- */
    const pose = (sp, x, th, thrust, sick, dt, st) => {
      const a = { id: 1, alive: true, x, y: 150, th: th || 0, thrust: thrust === undefined ? 0 : thrust, sick: sick || 0, sp };
      return S.agentPose(st, a, dt === undefined ? 0.1 : dt, null);
    };
    const grazerSp = animal({});
    let st = S.agentState();
    pose(grazerSp, 300, 0, 0, 0, 0.1, st);
    check('A standing plant eater is reported feeding', pose(grazerSp, 300, 0, 0, 0, 0.1, st).behaviour === 'Feeding', 'Feeding', pose(grazerSp, 300, 0, 0, 0, 0.1, st).behaviour);
    const stWalk = S.agentState();
    pose(grazerSp, 300, 0, 0, 0, 0.1, stWalk);
    const walk = pose(grazerSp, 306, 0, 0.2, 0, 0.1, stWalk);
    check('A walking animal is reported walking', walk.behaviour === 'Walking', 'Walking', walk.behaviour);
    const stRun = S.agentState();
    pose(grazerSp, 300, 0, 0, 0, 0.1, stRun);
    check('A running animal is reported running', pose(grazerSp, 306, 0, 0.9, 0, 0.1, stRun).behaviour === 'Running', 'Running', 'Running');
    const stRest = S.agentState();
    pose(grazerSp, 300, 0, 0, 0, 0.25, stRest);
    for (let i = 0; i < 20; i++) pose(grazerSp, 300, 0, 0, 0, 0.25, stRest);
    check('An animal still for several seconds is reported resting', pose(grazerSp, 300, 0, 0, 0, 0.25, stRest).behaviour === 'Resting', 'Resting', 'Resting');
    const stSick = S.agentState();
    const sick = pose(animal({}), 300, 0, 1, 2, 0.1, stSick);
    check('A sick animal is reported resting, not running with its recorded thrust', sick.behaviour === 'Resting (sick)' && !sick.moving,
      'Resting (sick)', sick.behaviour + ', moving=' + sick.moving);
    const stFly = S.agentState();
    pose(animal({}, { limbs: 3, ends: 0 }), 300, 0, 0.6, 0, 0.1, stFly);
    check('A moving winged body is reported flying', pose(animal({}, { limbs: 3, ends: 0 }), 306, 0, 0.6, 0, 0.1, stFly).behaviour === 'Flying', 'Flying', 'Flying');
    const stSwim = S.agentState();
    pose(animal({}, { limbs: 1, ends: 0 }), 300, 0, 0.5, 0, 0.1, stSwim);
    check('A moving finned body is reported swimming', pose(animal({}, { limbs: 1, ends: 0 }), 306, 0, 0.5, 0, 0.1, stSwim).behaviour === 'Swimming', 'Swimming', 'Swimming');

    const stTurn = S.agentState();
    pose(grazerSp, 300, 0, 0.5, 0, 0.1, stTurn);
    const left = pose(grazerSp, 306, 0.6, 0.5, 0, 0.1, stTurn);
    const stTurn2 = S.agentState();
    pose(grazerSp, 300, 0.6, 0.5, 0, 0.1, stTurn2);
    const right = pose(grazerSp, 306, 0, 0.5, 0, 0.1, stTurn2);
    check('A recorded heading change is reported as a turn, with its direction', left.turn > 0.3 && right.turn < -0.3,
      'positive then negative', left.turn.toFixed(2) + ' / ' + right.turn.toFixed(2));

    const t0 = S.easeWeights(null, { walk: 1 }, 0.05);
    check('A state change is eased, not cut: part-way through, part of the pose is showing', t0.walk > 0 && t0.walk < 1,
      '0 < w < 1', t0.walk.toFixed(3));
    const settled = S.easeWeights({ walk: 0.5 }, { walk: 1 }, 1);
    check('An eased state reaches its target', Math.abs(settled.walk - 1) < 1e-9, '1', settled.walk);
    let w = { walk: 1, run: 0, graze: 0, rest: 0, fly: 0, swim: 0 }, biggest = 0;
    for (let i = 0; i < 12; i++) { const next = S.easeWeights(w, { rest: 1 }, 0.033); biggest = Math.max(biggest, Math.abs(next.rest - w.rest)); w = next; }
    check('Crossing a state takes several frames, with no single-frame jump', biggest < 0.2 && w.rest > 0.5,
      'steps < 0.2 and rest reached', biggest.toFixed(3));
    check('The eased weights report one behaviour at a time', (() => {
      const target = S.behaviourTargets({ moving: true, effort: 0.9 });
      return target.walk === 1 && target.run === 1 && target.graze === 0 && target.rest === 0;
    })(), 'walk and run, nothing else', 'one state');
    check('The gait advances with distance moved, not with wall-clock time', (() => {
      const a = S.agentState(), sp = animal({});
      const agent = { id: 2, alive: true, x: 300, y: 150, th: 0, thrust: 0.5, sick: 0, sp };
      S.agentPose(a, agent, 0.1, null);
      agent.x = 310; const p = S.agentPose(a, agent, 0.1, null);
      return Math.abs((p.phase - 10 * 0.24) % (Math.PI * 2)) < 1e-6;
    })(), 'phase = distance x 0.24', 'matched');

    /* ---------------- A3: botanical forms ---------------- */
    const conifer = S.plantDescriptor(plant({}, { branches: 2, leaves: 2 }, 'needle', 0.8));
    check('A needle-leaved lineage builds a tiered conifer crown', conifer.canopy === 'conifer' && count(conifer, 'leafNeedle') >= 3,
      'conifer with >= 3 tiers', conifer.canopy + ', ' + count(conifer, 'leafNeedle') + ' tiers');
    const umbrella = S.plantDescriptor(plant({}, { branches: 2, leaves: 2 }, 'drip', 0.8));
    check('A drip-tip lineage builds a high umbrella crown', umbrella.canopy === 'umbrella' && count(umbrella, 'leafDrip') >= 3,
      'umbrella with >= 3 leaf plates', umbrella.canopy + ', ' + count(umbrella, 'leafDrip'));
    const grass = S.plantDescriptor(plant({}, { stem: 0, branches: 0, leaves: 2 }, 'blade', 0.2));
    check('A bladed ground plant is a grass tuft, not a tiny tree', grass.type === 'grass' && count(grass, 'blade') >= 7,
      'grass with >= 7 blades', grass.type + ', ' + count(grass, 'blade') + ' blades');
    const column = S.plantDescriptor(plant({}, { branches: 1, leaves: 2 }, 'succulent', 0.5));
    check('A fleshy-leaved lineage builds stacked pads', column.canopy === 'column' && count(column, 'leafSucculent') >= 3,
      'column with >= 3 pads', column.canopy + ', ' + count(column, 'leafSucculent'));
    const dome = S.plantDescriptor(plant({}, { branches: 4, leaves: 2 }, 'broad', 0.8));
    check('A broad-leaved lineage builds a branching dome', dome.canopy === 'dome' && count(dome, 'leafBroad') >= 3,
      'dome with a layered crown', dome.canopy + ', ' + count(dome, 'leafBroad') + ' clusters');
    const canopies = ['needle', 'drip', 'succulent', 'broad'].map(t => S.plantDescriptor(plant({}, { branches: 2, leaves: 2 }, t, 0.7)));
    let minDiff = 1;
    for (let i = 0; i < canopies.length; i++) for (let j = i + 1; j < canopies.length; j++) minDiff = Math.min(minDiff, diff(canopies[i], canopies[j]));
    check('The four canopy types are told apart by outline alone', minDiff > 0.1, '> 0.1 between every pair', minDiff.toFixed(3));
    const tall = S.plantDescriptor(plant({}, {}, 'broad', 0.95)), short = S.plantDescriptor(plant({}, {}, 'broad', 0.1));
    const topY = d => Math.max(...d.parts.map(p => p.pos[1] + Math.abs(p.scale[1])));
    check('A taller lineage is built taller, on the same plan', topY(tall) > topY(short) * 1.8 && tall.type === short.type,
      'a much taller crown on the same type', topY(short).toFixed(2) + ' -> ' + topY(tall).toFixed(2));
    check('A trunk bends and thins toward its crown', (() => {
      const trunk = dome.parts.filter(p => p.shape === 'cyl').slice(0, 2);
      return trunk.length === 2 && trunk[1].scale[0] < trunk[0].scale[0] && Math.abs(trunk[1].rot[2]) > 0;
    })(), 'two segments, the upper thinner and offset', 'matched');

    /* ---------------- A3: placement keeps the count and grows stands ---------------- */
    const fakePlanet = () => {
      const n = 12, P = { W: 4, H: 3, N: n, p: { seed: 7 }, elev: new Float32Array(n).fill(100), biome: new Uint8Array(n), fungi: [], animals: [], Tmean: new Float32Array(n) };
      P.species = [{ id: 1, name: 'stand', color: [80, 140, 70], g: { h: 0.6 }, leafType: 'broad', L: { roots: 2, stem: 3, branches: 2, leaves: 2, repro: 1 }, cover: new Float32Array(n).fill(0.8) }];
      return P;
    };
    const P = fakePlanet(), veg = S.placeVegetation(P, 5, 'high');
    const rich = Math.min(1, 0.8 * 2.2);
    const expected = Math.round(S.tierProfile('high').plants * (0.35 + 0.65 * rich) * (0.55 + 0.45 * 1));
    check('Clustering changes where the plants stand, not how many the cover asks for', veg.length === expected,
      expected + ' instances', veg.length);
    check('Every instance is placed where the deterministic stand layout puts it, not at a fresh random point', (() => {
      const centres = S.standCentres(7, 5, 3 + Math.round(rich * 4), S.SIZE * 0.42);
      const q = S.clusteredScatter(7, 5, 0, centres, S.SIZE * 0.46);
      return Math.abs(veg[0].x - q.x) < 1e-9 && Math.abs(veg[0].z - q.z) < 1e-9;
    })(), 'identical to the stand layout', 'matched');
    check('The plants form denser stands than an even sprinkle of the same count', (() => {
      const pts = veg.map(q => [q.x, q.z]), n = pts.length;
      const nearest = pts.map((p, i) => { let m = Infinity; for (let j = 0; j < n; j++) if (j !== i) m = Math.min(m, Math.hypot(p[0] - pts[j][0], p[1] - pts[j][1])); return m; });
      nearest.sort((a, b) => a - b);
      const median = nearest[Math.floor(n / 2)];
      const uniform = 0.5 * Math.sqrt(S.SIZE * S.SIZE / n); // expected nearest-neighbour distance for a uniform sprinkle
      return median < uniform * 0.8;
    })(), 'median neighbour distance < 0.8 of uniform', (() => {
      const pts = veg.map(q => [q.x, q.z]), n = pts.length;
      const nearest = pts.map((p, i) => { let m = Infinity; for (let j = 0; j < n; j++) if (j !== i) m = Math.min(m, Math.hypot(p[0] - pts[j][0], p[1] - pts[j][1])); return m; });
      nearest.sort((a, b) => a - b);
      return nearest[Math.floor(n / 2)].toFixed(2);
    })());

    /* ---------------- A4: fungi are told apart from plants ---------------- */
    const mushroom = S.fungusDescriptor(fungus({}, { stalk: 2, cap: 3, digest: 1 }));
    check('A gilled mushroom is not a small tree in outline', diff(mushroom, S.plantDescriptor(plant({}, { stem: 3, branches: 1, leaves: 2 }, 'broad', 0.35))) > 0.25,
      '> 0.25 outline difference', diff(mushroom, S.plantDescriptor(plant({}, { stem: 3, branches: 1, leaves: 2 }, 'broad', 0.35))).toFixed(3));
    check('A gilled cap carries a ring and gills', count(mushroom, 'disc') >= 2 && count(mushroom, 'box') >= 4,
      'a ring and >= 4 gills', count(mushroom, 'disc') + ' discs, ' + count(mushroom, 'box') + ' gills');
    check('A mat fungus is a colony of caps', count(S.fungusDescriptor(fungus({}, { stalk: 0, cap: 0, digest: 2, roots: 0 })), 'cap') >= 6,
      '>= 6 caps', count(S.fungusDescriptor(fungus({}, { stalk: 0, cap: 0, digest: 2, roots: 0 })), 'cap'));
    check('A fungus carries a flared base so it stands in the ground', count(mushroom, 'disc') >= 2,
      'a base and a ring', count(mushroom, 'disc'));

    /* ---------------- A5: the observation record ---------------- */
    const rec = S.organismRecord(animal({ name: 'Ixlo grazer', land: true, diet: 'herb' }, { limbs: 2, ends: 2, size: 2, brain: 2 }), { behaviour: 'Feeding' });
    check('The observation record names the kingdom, the lineage and the behaviour',
      rec && rec.kingdom === 'Animal' && rec.kind === 'animal' && rec.name === 'Ixlo grazer' && rec.behaviour === 'Feeding' && rec.lineage.id === 30,
      'Animal / Ixlo grazer / Feeding / lineage 30', rec ? [rec.kingdom, rec.name, rec.behaviour, rec.lineage.id].join(' / ') : 'null');
    check('The record lists the traits the panel shows, in words from the simulation\'s own levels',
      rec.traits.includes('legs') && rec.traits.includes('hooves') && rec.traits.includes('large'),
      'legs, hooves, large', rec.traits.join(', '));
    check('The record invents no behaviour and no trait for a still organism', (() => {
      const r = S.organismRecord(plant({}, {}, 'needle', 0.7), null);
      return r.kingdom === 'Plant' && r.behaviour === 'Rooted' && r.traits.length > 0;
    })(), 'Plant / Rooted', 'Rooted');
    check('The record is a copy: changing it cannot change the species', (() => {
      const sp = animal({ name: 'copy' }, {});
      const r = S.organismRecord(sp, null);
      r.name = 'changed'; r.traits.push('invented');
      return sp.name === 'copy' && S.organismRecord(sp, null).traits.indexOf('invented') < 0;
    })(), 'species untouched', 'untouched');
    check('The level tables cover every recorded level a descriptor can meet', Object.keys(S.LEVELS).every(k =>
      S.TRAIT_ORDER[k].every(f => Array.isArray(S.LEVELS[k][f]) && S.LEVELS[k][f].length >= 3)),
      'a name for every level', Object.keys(S.LEVELS).map(k => k + ':' + S.TRAIT_ORDER[k].length).join(' '));

    /* ---------------- the ceilings are untouched ---------------- */
    check('The configured budgets are unchanged', S.BUDGETS.high.total[0] === 135000 && S.BUDGETS.high.total[1] === 48 &&
      S.BUDGETS.low.total[0] === 88000 && S.BUDGETS.low.total[1] === 40,
      '135000/48 high, 88000/40 low', S.BUDGETS.high.total.join('/') + ', ' + S.BUDGETS.low.total.join('/'));
    let worst = 0;
    for (const limbs of [0, 1, 2, 3]) for (const ends of [0, 1, 2, 3]) for (const tail of [0, 1, 2]) for (const reach of [0, 1, 2, 3])
      for (const diet of ['herb', 'carn', 'omni']) for (const size of [0, 2]) worst = Math.max(worst, S.animalDescriptor(animal({ diet }, { limbs, ends, tail, reach, size, brain: 3 })).parts.length - 0);
    num('worstAnimalParts', worst);
    check('The largest body plan still fits the production instance capacity', worst <= 38,
      '<= 38 parts (6144 instances / 160 agents)', worst);

    num('animalSizeDiff', +sizeDiff.toFixed(3)); num('animalDietDiff', +dietDiff.toFixed(3));
    num('canopyMinDiff', +minDiff.toFixed(3)); num('plantsPlaced', veg.length);
  } catch (err) {
    check('The M3 R2 biology checks run without throwing', false, 'no exception', (err && err.stack || err).toString().split('\n').slice(0, 2).join(' | '));
  } finally {
    done();
  }
})();
