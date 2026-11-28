/* Spore 2 — buildings that evolve, decay and are lived in again.
 *
 * Each settled people has an architecture that evolves like a lineage: nine lines (roof, walls, rooms, storeys, hearth, floor, windows, gutters,
 * storage), each choosing among options by what the people knows (skills), what its lands give (timber, stone, clay, grass, fuel) and what its
 * life asks of it (rain, cold, crowding, famines, wealth). A new way spreads over generations; houses take it up as they are rebuilt or renovated.
 *
 * Each settlement keeps its houses as records: the style it was built or last renovated in, whether anyone lives in it, and how far it has decayed.
 * When the people grows, empty houses are repaired and lived in first, ruins are rebuilt next, and only then are new houses built. When it shrinks,
 * houses stand empty and rot by their materials: the roof goes first, then the walls (mud walls decay much faster once the roof is gone: Friesem et
 * al. 2014). Thatch lasts about 15 to 50 years, mud brick a few decades without upkeep in the wet, stone for centuries. A town that is abandoned or
 * sacked leaves ruins on the map, and a people that settles on them later builds on the old footings.
 *
 * Real basis for the order of things: the open hearth heated houses for millennia; chimneys, small rooms and second storeys came together much
 * later; thatch was replaced by shingles, tiles and slate where those could be had; fired brick and dressed stone needed kilns, metal tools and towns.
 * Engine-agnostic: no DOM. Called once a model year from society.js.
 */
(function (root) {
  'use strict';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const MAX_HOUSES = 380,
    BASE_CAP = 40;
  // Each option: q = how good a house it makes (higher is better), life = years it stands empty before failing (roofs and walls),
  // ok(sp, E) = '' when it can be had, else what is missing; fit(E) = how well it suits this place (added to q when choosing).
  const K = sp => sp.skills || {};
  const LINES = {
    // the shape of the shelter: a room needs only a floor, three walls and a roof; a fourth wall and a door come with cold, raiders and a settled life
    form: {
      name: 'Shape',
      adopt: 150,
      opts: [
        { id: 'lean', name: 'a lean-to: a roof over three walls, open to the fire on one side', q: 0, cost: 0, ok: () => '' },
        {
          id: 'hut',
          name: 'a closed hut: four walls and a hide door',
          q: 1,
          cost: 0.3,
          ok: sp => (!K(sp).shelter ? 'Shelter' : ''),
          fit: E => (E.cold ? 0.4 : 0) + (E.raided ? 0.3 : 0),
          why: 'a fourth wall and a door keep out the cold, animals and strangers'
        },
        {
          id: 'framed',
          name: 'a framed house with a door that bars',
          q: 2,
          cost: 0.9,
          ok: (sp, E) =>
            !K(sp).tools ? 'stone tools' : E.tier < 1 ? 'a lasting village' : !(E.timber || E.stone || E.clay) ? 'timber, stone or clay' : '',
          fit: E => (E.raided ? 0.3 : 0),
          why: 'a frame carries a heavier roof, and a barred door keeps out thieves'
        },
        // under the sea: real reef animals shelter in hollows, octopuses wall their dens with shells and stones, and corals can be grown on frames
        { id: 'hollow', sea: true, name: 'a hollow in the reef rock, its mouth half closed with stones', q: 0, cost: 0, ok: () => '' },
        {
          id: 'den',
          sea: true,
          name: 'a closed den of piled shell and stone',
          q: 1,
          cost: 0.3,
          ok: sp => (!K(sp).shelter ? 'Shelter' : ''),
          fit: E => (E.raided ? 0.4 : 0),
          why: 'piled shells close the den on every side, as an octopus walls its own'
        },
        {
          id: 'reefhouse',
          sea: true,
          name: 'a house grown from coral on a frame',
          q: 2,
          cost: 0.9,
          ok: (sp, E) => (!K(sp).reef ? 'Reef building' : E.tier < 1 ? 'a lasting village' : ''),
          why: 'living coral grows over a woven frame and mends its own cracks'
        }
      ]
    },
    roof: {
      name: 'Roof',
      adopt: 120,
      opts: [
        { id: 'brush', cost: 0, name: 'branches, hides and turf', q: 0, life: 8, ok: () => '' },
        {
          id: 'thatch',
          cost: 0.3,
          name: 'thatch',
          q: 1,
          life: 30,
          ok: (sp, E) => (!K(sp).tools ? 'stone tools' : !E.grass ? 'grass or reeds in its lands' : ''),
          fit: E => (E.wet ? -0.2 : 0),
          why: 'bundled straw or reed sheds rain for decades'
        },
        {
          id: 'flat',
          cost: 0.4,
          name: 'a flat roof of beaten earth on beams',
          q: 1.2,
          life: 40,
          ok: (sp, E) => (!K(sp).tools ? 'stone tools' : !E.dry ? 'a dry climate' : ''),
          fit: E => (E.dry ? 0.6 : -1),
          why: 'in a dry land a thick earth roof keeps the heat out and gives a place to sleep on hot nights'
        },
        {
          id: 'shingle',
          cost: 1,
          name: 'wooden shingles',
          q: 2.6,
          life: 40,
          ok: (sp, E) => (!K(sp).metal ? 'Metalworking (to split and nail shingles)' : !E.timber ? 'timber in its lands' : ''),
          fit: E => (E.timber > 0.8 ? 0.5 : -0.3),
          why: 'split wooden shingles are lighter than tiles and outlast thatch'
        },
        {
          id: 'tile',
          cost: 1.6,
          name: 'fired clay tiles',
          q: 3,
          life: 120,
          fit: E => (E.river ? 0.3 : 0),
          ok: (sp, E) =>
            !K(sp).pottery
              ? 'Pottery'
              : !K(sp).metal
                ? 'Metalworking (kilns hot enough for tiles)'
                : !E.clay
                  ? 'clay (river land) in its lands'
                  : !E.fuel
                    ? 'fuel for the kilns'
                    : '',
          why: 'kiln-fired tiles last far longer than thatch and do not burn'
        },
        {
          id: 'slate',
          cost: 1.8,
          name: 'slate',
          q: 3.1,
          life: 200,
          ok: (sp, E) =>
            !K(sp).iron ? 'Ironworking (to split and hang slate)' : !E.slaty ? 'slate country (its own stone, in wet or cold hills)' : '',
          fit: E => (E.wet ? 0.3 : 0),
          why: 'split slate sheds the wettest weather for centuries'
        },
        { id: 'kelpmat', sea: true, cost: 0, name: 'woven kelp weighted with stones', q: 0, life: 4, ok: () => '' },
        {
          id: 'shellvault',
          sea: true,
          cost: 0.4,
          name: 'a vault of shells set in vent-hardened mud',
          q: 1.2,
          life: 60,
          ok: sp => (!K(sp).vents ? 'Vent craft' : ''),
          why: 'mud baked hard in the vent water binds overlapping shells into a dome'
        },
        {
          id: 'coralroof',
          sea: true,
          cost: 1.2,
          name: 'a living coral dome',
          q: 2.8,
          life: 150,
          ok: sp => (!K(sp).reef ? 'Reef building' : ''),
          why: 'a dome of living coral grows thicker every year it is tended'
        }
      ]
    },
    wall: {
      name: 'Walls',
      adopt: 200,
      opts: [
        { id: 'hide', cost: 0, name: 'hides on poles', q: 0, life: 6, ok: () => '' },
        {
          id: 'wattle',
          cost: 0.3,
          name: 'wattle and daub',
          q: 1,
          life: 30,
          ok: (sp, E) => (!K(sp).tools ? 'stone tools' : !E.timber ? 'saplings for the wattle' : ''),
          why: 'woven sticks plastered with mud and dung'
        },
        {
          id: 'turf',
          cost: 0.4,
          name: 'turf and fieldstone',
          q: 1.1,
          life: 50,
          ok: (sp, E) => (!K(sp).tools ? 'stone tools' : !E.cold ? 'a cold, treeless land' : ''),
          fit: E => (E.cold && !E.timber ? 0.8 : -1),
          why: 'thick turf walls hold the heat where there is no wood'
        },
        {
          id: 'mud',
          cost: 0.4,
          name: 'sun-dried mud brick',
          q: 1.6,
          life: 50,
          ok: (sp, E) => (!(K(sp).farming || K(sp).herding) ? 'a settled life (farming or herding)' : !E.clay ? 'clay in its lands' : ''),
          fit: E => (E.dry ? 0.8 : E.wet ? -0.8 : 0),
          why: 'bricks of mud and straw dried in the sun, cheap and cool'
        },
        {
          id: 'timber',
          cost: 1.2,
          name: 'timber frame',
          q: 2.6,
          life: 70,
          ok: (sp, E) => (!K(sp).metal ? 'Metalworking (axes and saws)' : !E.timber ? 'timber in its lands' : ''),
          fit: E => (E.timber > 0.8 ? 0.6 : -0.3),
          why: 'squared timbers make a strong frame for bigger houses'
        },
        {
          id: 'brick',
          cost: 1.6,
          name: 'fired brick',
          q: 3,
          life: 200,
          fit: E => (E.river ? 0.4 : 0) + (E.stoneLocal ? -0.4 : 0),
          ok: (sp, E) =>
            !K(sp).pottery || !K(sp).metal
              ? 'Pottery and Metalworking (kilns)'
              : !E.clay
                ? 'clay in its lands'
                : !E.fuel
                  ? 'fuel for the kilns'
                  : E.tier < 2
                    ? 'a town (brickworks need many hands)'
                    : '',
          why: 'kiln-fired bricks stand for centuries, rain or no rain'
        },
        {
          id: 'stone',
          cost: 2,
          name: 'dressed stone',
          q: 3.1,
          life: 400,
          ok: (sp, E) => (!K(sp).metal ? 'Metalworking (chisels)' : !E.stone ? 'building stone in its lands' : E.tier < 2 ? 'a town (masons)' : ''),
          fit: E => (E.stoneLocal ? 0.4 : -0.6),
          why: 'cut stone outlasts every other wall'
        },
        { id: 'kelpwall', sea: true, cost: 0, name: 'woven kelp on stakes', q: 0, life: 4, ok: () => '' },
        {
          id: 'ventmud',
          sea: true,
          cost: 0.4,
          name: 'mud hardened in the vent water',
          q: 1.4,
          life: 60,
          ok: (sp, E) => (!K(sp).vents ? 'Vent craft' : !K(sp).seafarm ? 'a settled life (sea farming)' : ''),
          why: 'mud packed into moulds and set in hot vent water turns nearly to stone'
        },
        {
          id: 'coral',
          sea: true,
          cost: 1.4,
          name: 'living coral grown on frames',
          q: 3,
          life: 300,
          ok: (sp, E) => (!K(sp).reef ? 'Reef building' : E.tier < 2 ? 'a town (many tenders)' : ''),
          why: 'a wall of living coral outlasts any but stone, and mends itself while it is tended'
        }
      ]
    },
    rooms: {
      name: 'Rooms',
      adopt: 150,
      opts: [
        { id: 'r1', cost: 0, name: 'one room', q: 0, rooms: 1, ok: () => '' },
        {
          id: 'r2',
          cost: 0.5,
          name: 'two rooms',
          keep: true,
          q: 1,
          rooms: 2,
          ok: (sp, E) =>
            E.form === 'lean' || E.form === 'hollow' ? 'four walls (a closed hut or den)' : E.store < 0.6 && !(K(sp).farming || K(sp).herding) ? 'stores or a settled life' : '',
          why: 'a second room keeps the stores and the animals apart from the sleepers'
        },
        {
          id: 'r3',
          cost: 1,
          name: 'three rooms',
          keep: true,
          q: 2,
          rooms: 3,
          ok: (sp, E) => (!E.money && E.tier < 2 ? 'money or a town' : ''),
          why: 'wealth from trade buys space'
        },
        {
          id: 'r4',
          cost: 1.6,
          name: 'four rooms and a yard',
          keep: true,
          q: 3,
          rooms: 4,
          ok: (sp, E) => (E.tier < 3 || !K(sp).writing ? 'a city and Writing' : ''),
          why: 'city households of many generations under one roof'
        }
      ]
    },
    storeys: {
      name: 'Storeys',
      adopt: 200,
      opts: [
        { id: 's1', cost: 0, name: 'one storey', q: 0, storeys: 1, ok: () => '' },
        {
          id: 's2',
          cost: 1,
          name: 'two storeys',
          keep: true,
          q: 1,
          storeys: 2,
          ok: (sp, E) =>
            E.form !== 'framed' && E.form !== 'reefhouse'
              ? 'a framed house'
              : E.tier < 2
                ? 'a town'
                : !E.crowded
                  ? 'crowding (walls around the town)'
                  : !E.strongWalls
                    ? 'timber-frame, brick or stone walls'
                    : '',
          why: 'inside town walls, land runs out before people do'
        },
        {
          id: 's3',
          cost: 1.8,
          name: 'three storeys',
          keep: true,
          q: 2,
          storeys: 3,
          ok: (sp, E) => (E.tier < 3 ? 'a city' : !(K(sp).iron || K(sp).reef) ? 'Ironworking' : !E.strongWalls ? 'brick or stone walls' : ''),
          why: 'a crowded city builds upward'
        }
      ]
    },
    hearth: {
      name: 'Hearth',
      adopt: 150,
      opts: [
        { id: 'none', name: 'no fire inside', q: 0, ok: () => '' },
        {
          id: 'open',
          cost: 0.1,
          name: 'an open hearth in the middle',
          q: 1,
          ok: sp => (!K(sp).fire ? 'Fire' : ''),
          why: 'a fire in the middle of the floor warms everyone around it'
        },
        {
          id: 'hole',
          cost: 0.2,
          name: 'an open hearth with a smoke hole',
          q: 1.5,
          ok: sp => (!K(sp).fire || !K(sp).shelter ? 'Fire and Shelter' : ''),
          why: 'a hole in the roof lets most of the smoke out'
        },
        {
          id: 'chimney',
          cost: 1,
          name: 'a chimney',
          q: 3,
          ok: (sp, E) => (!E.masonry ? 'brick or stone walls' : !(E.cold || E.tall) ? 'cold winters or houses of more than one storey' : ''),
          why: 'a chimney carries the smoke out and lets upper floors and small rooms be warm'
        }
      ]
    },
    floor: {
      name: 'Floor',
      adopt: 100,
      opts: [
        { id: 'earth', cost: 0, name: 'beaten earth', q: 0, ok: () => '' },
        {
          id: 'boards',
          cost: 0.6,
          name: 'raised boards',
          keep: true,
          q: 1,
          ok: (sp, E) => (!K(sp).metal ? 'Metalworking (saws)' : !E.timber ? 'timber' : !E.wet ? 'wet ground' : ''),
          why: 'boards on joists keep the damp out'
        },
        {
          id: 'flags',
          cost: 0.8,
          name: 'flagstones',
          q: 1.5,
          ok: (sp, E) => (!E.stone ? 'building stone' : E.tier < 2 ? 'a town' : ''),
          why: 'stone floors last and are easy to sweep'
        }
      ]
    },
    window: {
      name: 'Windows',
      adopt: 150,
      opts: [
        { id: 'none', name: 'no windows', q: 0, ok: () => '' },
        {
          id: 'shutter',
          cost: 0.4,
          name: 'shuttered windows',
          keep: true,
          q: 1,
          ok: (sp, E) => (!K(sp).metal ? 'Metalworking (hinges)' : !E.timber ? 'timber' : ''),
          why: 'wooden shutters let in light by day and keep out cold at night'
        },
        {
          id: 'glass',
          cost: 1.2,
          name: 'glass windows',
          q: 2,
          ok: sp => (!(K(sp).science || K(sp).industry) ? 'Science (glassmaking)' : ''),
          why: 'glass lets in the light and keeps out the weather'
        }
      ]
    },
    gutter: {
      name: 'Gutters',
      adopt: 80,
      opts: [
        { id: 'none', name: 'no gutters', q: 0, ok: () => '' },
        {
          id: 'gutter',
          cost: 0.5,
          name: 'gutters and drains',
          keep: true,
          q: 1,
          ok: (sp, E) => (!E.rainy ? 'a rainy climate' : !E.hardRoof ? 'a tiled, slate or shingled roof' : !K(sp).metal ? 'Metalworking' : ''),
          why: 'in heavy rain, water led off the roof keeps the walls from rotting'
        }
      ]
    },
    store: {
      name: 'Storage',
      adopt: 60,
      opts: [
        { id: 'none', name: 'no store room', q: 0, ok: () => '' },
        {
          id: 'loft',
          cost: 0.3,
          name: 'a storage loft',
          keep: true,
          q: 1,
          ok: (sp, E) => (E.famines < 2 ? 'hard years remembered (famines)' : ''),
          why: 'after hungry years, every house keeps grain under the roof'
        },
        {
          id: 'cellar',
          cost: 0.8,
          name: 'a cellar',
          keep: true,
          q: 1.5,
          ok: (sp, E) => (E.famines < 4 ? 'many hard years remembered' : !E.masonry ? 'brick or stone walls' : ''),
          why: 'a cool cellar keeps food through a long hunger'
        }
      ]
    }
  };
  for (const l in LINES) for (const o of LINES[l].opts) o.line = l; // each option knows its line
  const ORDER = ['form', 'roof', 'wall', 'rooms', 'storeys', 'hearth', 'floor', 'window', 'gutter', 'store'];
  // Land ways and sea ways: under water there is no hide, thatch or brick, and on land no kelp or living coral. Hearths, glass and gutters
  // need air and rain; rooms, storeys, floors and stores serve both.
  const SEA_LINES = ['form', 'roof', 'wall'],
    DRY = { hearth: ['open', 'hole', 'chimney'], window: ['glass'], gutter: ['gutter'] };
  for (const l of ORDER)
    for (const o of LINES[l].opts) {
      const f = o.ok;
      if (o.sea) o.ok = (sp, E) => (sp.land !== false ? 'the sea' : f(sp, E));
      else if (SEA_LINES.includes(l) || (DRY[l] && DRY[l].includes(o.id))) o.ok = (sp, E) => (sp.land === false ? 'dry land' : f(sp, E));
    }
  /** The first way of a line a people can have: the land default, or the sea's. */
  const baseOpt = (l, sp) => LINES[l].opts.find(o => o.q === 0 && !o.ok(sp, {})) || LINES[l].opts[0];
  const optOf = (line, id) => LINES[line].opts.find(o => o.id === id) || LINES[line].opts[0];

  /** What a people's lands and life offer, from all its settlements. */
  function envOf(P, sp) {
    const S = (P.settlements || []).filter(s => s.sp === sp.id);
    if (!S.length) return null;
    let rain = 0,
      T = 0,
      tall = 0,
      river = 0,
      tier = 0,
      store = 0,
      fam = 0,
      walled = 0,
      money = false,
      fuel = false,
      stone = false,
      stoneLocal = 0,
      hills = 0;
    for (const st of S) {
      rain += P.rain[st.k];
      T += P.Tmean[st.k];
      let tl = 0;
      for (const pl of P.species || []) if (pl.g && pl.g.h > 0.35) tl += pl.cover[st.k];
      tall += Math.min(1, tl) + ((st.stock && st.stock.timber) || 0) / 20;
      river += P.flow && P.flow[st.k] > 800 ? 1 : 0;
      tier = Math.max(tier, st.tier || 0);
      store += st.food !== undefined ? 1 : 0;
      fam += st.famines || 0;
      if ((st.parts || []).some(p => p.kind === 'palisade' || p.kind === 'wall' || p.kind === 'bank' || p.kind === 'ring')) walled++;
      if (st.money) money = true;
      if ((st.stock && (st.stock.timber > 0.5 || st.stock.coal > 0.3)) || (st.res && st.res.coal)) fuel = true;
      if ((st.res && st.res.stone) || (st.stock && st.stock.stone > 1)) stone = true;
      if (st.res && st.res.stone > 0) stoneLocal++;
      if (P.elev[st.k] > 400) hills++;
    }
    const n = S.length;
    rain /= n;
    T /= n;
    const plants = (P.species || []).length > 0,
      cur = sp.arch && sp.arch.cur ? sp.arch.cur : {},
      wall = cur.wall || 'hide',
      roof = cur.roof || 'brush',
      storeys = optOf('storeys', cur.storeys || 's1').storeys;
    return {
      rain,
      T,
      dry: rain < 500,
      wet: rain > 1300,
      rainy: rain > 900,
      cold: T < 8,
      hot: T > 24,
      timber: (tall / n) * 2,
      grass: plants,
      clay: river > 0 || rain < 600,
      /* river mud, or the clay soils of dry lands */ fuel: fuel || tall / n > 0.2,
      stone: stone || (P.hasStone ? P.hasStone(sp) : false),
      tier,
      stoneLocal: stoneLocal / n >= 0.5,
      river: river / n >= 0.4,
      slaty: stoneLocal / n >= 0.5 && hills / n >= 0.4 && (rain > 1000 || T < 8),
      /* most of its towns, not just one */ store: S.reduce((t, s) => t + (s.food || 0), 0) / n,
      famines: fam,
      crowded: walled > 0 || tier >= 3,
      money,
      strongWalls: ['timber', 'brick', 'stone', 'coral'].includes(wall),
      masonry: ['brick', 'stone'].includes(wall),
      hardRoof: ['tile', 'slate', 'shingle'].includes(roof),
      tall: storeys > 1,
      form: cur.form || 'hut',
      raided: S.some(s => (s.raids || 0) > 0),
      thrift: clamp(
        0.55 - 0.12 * tier - (money ? 0.15 : 0) - 0.1 * Math.min(1, S.reduce((t, s) => t + (s.food || 0), 0) / n),
        0.1,
        0.55
      ) /* how much cost weighs: hard for a poor village, little for a rich city */
    };
  }
  /** The option a line would settle on now: the best that can be had, suited to the place. */
  /** A people's own lasting taste for one option: fixed for that people, between -0.5 and 0.5. Builders follow custom as much as need. */
  /* the scoring of options is the Design Engine's (design.js), shared with public works and wonders; each option is keyed by its line, since several lines have an option called 'none' */
  const Design = () => (typeof globalThis.Design !== 'undefined' ? globalThis.Design : require('./design.js'));
  const keyOf = o => o.line + ':' + o.id;
  const score = (sp, o, E, thr) => Design().scoreOption(sp, o, E, thr === undefined ? E.thrift || 0 : thr, keyOf(o));
  function bestOpt(line, sp, E, thr) { return Design().bestOption(sp, LINES[line].opts, E, thr === undefined ? E.thrift || 0 : thr, keyOf, baseOpt(line, sp)); }
  const POOR_THRIFT = 1.3; /* a poor household counts every cost */
  /** Where money divides a people, the poor build cheaper (never better than the common way) and the rich build the best they can reach first. */
  function classStyles(sp, E) {
    const A = sp.arch,
      poor = {},
      rich = {};
    for (const l of ORDER) {
      const cur = optOf(l, A.cur[l]),
        p = bestOpt(l, sp, E, POOR_THRIFT),
        r = bestOpt(l, sp, E, 0);
      if (p.id !== cur.id && (p.cost || 0) < (cur.cost || 0) && p.q <= cur.q) poor[l] = p.id;
      if (r.id !== cur.id && r.q > cur.q) rich[l] = r.id;
    }
    A.poor = poor;
    A.rich = rich;
  }
  /** The style of one house: its people's style when it was built or last renovated, made cheaper for the poor and finer for the rich. */
  function houseStyle(sp, h) {
    const s = h.v === -1 ? null : styleOf(sp, h.v);
    if (!s) return null;
    const A = sp.arch,
      o = Object.assign({}, s);
    if (!o.form) o.form = 'hut'; /* houses from before shapes were kept */
    if (h.c === 0 && A.poor) Object.assign(o, A.poor);
    else if (h.c === 2 && A.rich) Object.assign(o, A.rich);
    return o;
  }
  function snapshot(A) {
    const s = {};
    for (const l of ORDER) s[l] = A.cur[l];
    return s;
  }
  function initArch(P, sp, E) {
    const A = { cur: {}, prog: {}, v: 0, styles: [], hist: [] };
    sp.arch = A;
    for (const l of ORDER) A.cur[l] = baseOpt(l, sp).id;
    A.cur.form = sp.land === false ? 'hollow' : 'lean'; /* the first shelter: a roof over three walls, or a hollow in the reef */
    for (let pass = 0; pass < 2; pass++)
      for (const l of ORDER)
        if (l !== 'form')
          A.cur[l] = bestOpt(
            l,
            sp,
            envOf(P, sp) || E
          ).id; /* the houses it builds when it first settles: twice, since some lines depend on others; the shape starts as a lean-to and grows */
    A.styles.push({ v: 0, ...snapshot(A) });
    return A;
  }
  /** Capacity of a house in people, by its rooms and storeys. */
  const capOf = style =>
    BASE_CAP *
    (1 + 0.15 * (optOf('rooms', style.rooms).rooms - 1)) *
    (1 + 0.35 * (optOf('storeys', style.storeys).storeys - 1)); /* each drawn house stands for several households */
  /** How long a house of this style stands empty before it is a ruin: its roof, then its walls; mud fails fast in the wet, everything lasts in the dry. */
  function lifeOf(style, E) {
    const r = optOf('roof', style.roof).life || 20,
      w = optOf('wall', style.wall).life || 20;
    let L = Math.min(r * 1.5, w) + 0.3 * Math.min(r, w);
    if (style.wall === 'mud' && E && E.wet) L *= 0.4;
    if (E && E.dry) L *= 1.5;
    if (style.gutter === 'gutter') L *= 1.15;
    return Math.max(4, L);
  }
  function styleOf(sp, v) {
    const A = sp && sp.arch;
    if (!A || !A.styles.length) return null;
    if (v === undefined || v < 0) return A.styles[0];
    let s = A.styles[0];
    for (const t of A.styles) if (t.v <= v) s = t;
    return s;
  }

  /** One model year (or a long span) for every settled people and every settlement. */
  function year(P, yrs, long) {
    const S = P.settlements || [];
    if (!S.length) return;
    yrs = Math.max(1, yrs || 1);
    for (const sp of P.animals) {
      const E = envOf(P, sp);
      if (!E) continue;
      const A = sp.arch || initArch(P, sp, E);
      A.prog = A.prog || {};
      if (!A.cur.form) A.cur.form = 'hut'; /* architectures from before shapes were kept */
      for (const l of ORDER) {
        const tgt = bestOpt(l, sp, E),
          cur = optOf(l, A.cur[l]);
        if (tgt.id === cur.id) {
          A.prog[l] = 0;
          continue;
        }
        const better = score(sp, tgt, E) > score(sp, cur, E),
          lost = !cur.keep && !!cur.ok(sp, E);
        /* a habit (more rooms, a loft) stays once taken up; a way that needs a skill or material is lost when they are */ if (!better && !lost) {
          A.prog[l] = 0;
          continue;
        } /* a worse way is only taken when the old one can no longer be had */
        const pace =
          (1 + 0.15 * Math.min(4, sp.contact ? sp.contact.size : 0)) *
          (1 + 0.4 * (sp.talk || 0)) /* word of a better way travels with talk */ *
          (lost ? 2 : 1);
        A.prog[l] = (A.prog[l] || 0) + (yrs * pace) / LINES[l].adopt;
        if (A.prog[l] >= 1) adopt(P, sp, l, tgt, lost ? 'lost' : 'better');
      }
      classStyles(sp, envOf(P, sp));
    }
    if (!long || !(P.year & 1)) for (const st of S) houses(P, st, long ? yrs * 2 : yrs, long); /* in fast deep time, houses are worked out every other step, for twice the span */
    if (P.ruins)
      for (let i = P.ruins.length - 1; i >= 0; i--) {
        const R = P.ruins[i];
        R.d += yrs / Math.max(50, R.life * 3);
        if (R.d >= 1) P.ruins.splice(i, 1);
      }
  }
  function adopt(P, sp, l, opt, how) {
    const A = sp.arch,
      from = optOf(l, A.cur[l]);
    A.cur[l] = opt.id;
    A.prog[l] = 0;
    A.v++;
    A.styles.push({ v: A.v, ...snapshot(A) });
    if (A.styles.length > 40) A.styles.splice(1, 1);
    const text =
      how === 'lost'
        ? `could no longer build with ${from.name}; their houses now have ${opt.name}`
        : how === 'inspired'
          ? `took up ${opt.name} for their houses, an idea that came as if from nowhere`
          : `began to build their houses with ${opt.name}${opt.why ? ': ' + opt.why : ''}`;
    A.hist.unshift({ year: P.year, geo: P.geoYears || 0, line: l, id: opt.id, text });
    if (A.hist.length > 30) A.hist.length = 30;
    if (P.log_) P.log_(sp, text);
  }
  /** The player may spark one way that is already within reach: an idea that could have come anyway. */
  function inspire(P, sp, l, id) {
    const E = envOf(P, sp);
    if (!E || !sp.arch) return { ok: false, text: 'This people has no houses yet.' };
    const cur = optOf(l, sp.arch.cur[l]),
      tgt = id ? LINES[l].opts.find(o => o.id === id) : bestOpt(l, sp, E);
    if (!tgt) return { ok: false, text: 'No such way of building.' };
    if (tgt.id === cur.id) return { ok: false, text: `Their houses already have ${cur.name}.` };
    const miss = tgt.ok(sp, E);
    if (miss) return { ok: false, text: `The ${sp.name} cannot build with ${tgt.name} yet: it needs ${miss}.` };
    const A = sp.arch;
    A.lean = A.lean || {};
    A.lean[l + ':' + tgt.id] = Math.max(
      A.lean[l + ':' + tgt.id] || 0,
      Math.max(0, score(sp, cur, E) - score(sp, tgt, E)) + 0.3
    ); /* the idea takes root: a lasting leaning, enough to keep it */
    adopt(P, sp, l, tgt, 'inspired');
    return {
      ok: true,
      text: `The ${sp.name} took up ${tgt.name}. Their houses will change as they are rebuilt and renovated; the idea has taken root.`
    };
  }
  /** Houses of one settlement: lived in, empty and decaying, ruined; repaired, renovated and built as needed. */
  function houses(P, st, yrs, long) {
    const sp = P.animals.find(a => a.id === st.sp);
    if (!sp || !sp.arch) return;
    const A = sp.arch,
      E = envOf(P, sp),
      H = st.homes || (st.homes = []),
      cur = A.styles[A.styles.length - 1];
    const now = { year: P.year, geo: P.geoYears || 0 },
      need = st.size || 0;
    if (st.hh && st.hh.length) {
      const ids = new Set(st.hh.map(x => x.id));
      for (const h of H)
        if (h.s === 0 && h.o && !ids.has(h.o)) {
          h.s = 1;
          h.d = 0;
          h.e = now.year;
          h.eg = now.geo;
          h.o = 0;
          st.leftEmpty = (st.leftEmpty || 0) + 1;
        }
    } /* a line that has died out leaves its houses empty */
    /* owners are settled once, at the end of the year */
    let cap = 0;
    for (const h of H) if (h.s === 0) cap += capOf(styleOf(sp, h.v) || cur);
    // renovation: lived-in houses take up the newest ways as each generation rebuilds (about a third every 30 years)
    const pRen = 1 - Math.exp(-yrs / 60);
    for (const h of H)
      if (h.s === 0 && h.v !== A.v && P.rand() < pRen * (h.c === 0 ? 0.4 : h.c === 2 ? 2 : 1) /* the poor rebuild least often */) {
        cap -= capOf(styleOf(sp, h.v) || cur);
        h.v = A.v;
        h.y = now.year;
        h.g = now.geo;
        h.ren = true;
        cap += capOf(cur);
      }
    if (cap < need) {
      // more people than room: move back into empty houses (soundest first), then rebuild ruins, then build new
      const empty = H.filter(h => h.s === 1).sort((a, b) => a.d - b.d);
      for (const h of empty) {
        if (cap >= need) break;
        h.s = 0;
        h.d = 0;
        if (P.rand() < 0.5) {
          h.v = A.v;
          h.y = now.year;
          h.g = now.geo;
        }
        cap += capOf(styleOf(sp, h.v) || cur);
        st.reused = (st.reused || 0) + 1;
      }
      for (const h of H) {
        if (cap >= need) break;
        if (h.s !== 2 && h.s !== 3) continue;
        h.s = 0;
        h.d = 0;
        h.v = A.v;
        h.y = now.year;
        h.g = now.geo;
        cap += capOf(cur);
        st.rebuilt = (st.rebuilt || 0) + 1;
      }
      while (cap < need && H.length < MAX_HOUSES) {
        H.push({ v: A.v, s: 0, d: 0, y: now.year, g: now.geo });
        cap += capOf(cur);
      }
      if (H.length < 6) while (H.length < 6) H.push({ v: A.v, s: 0, d: 0, y: now.year, g: now.geo });
    } else {
      // fewer people than room: the outermost houses stand empty
      for (let i = H.length - 1; i >= 0; i--) {
        const h = H[i];
        if (h.s !== 0) continue;
        const c = capOf(styleOf(sp, h.v) || cur);
        if (cap - c < need || H.filter(x => x.s === 0).length <= 3) break;
        h.s = 1;
        h.d = 0;
        h.e = now.year;
        h.eg = now.geo;
        cap -= c;
      }
    }
    // empty houses rot; ruins crumble until only the footings are left
    for (const h of H) {
      if (h.s === 0) continue;
      h.o = 0;
      const L = lifeOf(styleOf(sp, h.v) || cur, E);
      h.d += yrs / L;
      if (h.s === 1 && h.d >= 1) {
        h.s = 2;
        h.d = 0;
      } else if (h.s === 2 && h.d >= 3) {
        h.s = 3;
      }
    }
    owners(st);
    st.homeSum = summary(st);
  }
  /** Every lived-in house belongs to a family line, in proportion to the line's households; a house's class is its owner's (poor under half the
   *  average household's wealth, rich over twice it). Houses keep their owners from year to year; only a line's growth or shrinking moves them. */
  function owners(st) {
    const hh = st.hh,
      H = st.homes || [];
    if (!hh || !hh.length) {
      for (const h of H) if (h.c === undefined) h.c = 1;
      return;
    }
    const L = H.filter(h => h.s === 0);
    if (!L.length) return;
    const K = x => x.k || 1,
      kt = hh.reduce((t, x) => t + K(x), 0),
      q = new Map(hh.map(x => [x.id, (K(x) / kt) * L.length])),
      have = new Map(),
      byId = new Map(hh.map(x => [x.id, x]));
    for (const h of L) {
      if (!q.has(h.o)) {
        h.o = 0;
        continue;
      }
      const n = (have.get(h.o) || 0) + 1;
      if (n > Math.ceil(q.get(h.o))) h.o = 0;
      else have.set(h.o, n);
    }
    for (const h of L.filter(x => !x.o)) {
      let best = hh[0],
        bd = -1e9;
      for (const x of hh) {
        const d = q.get(x.id) - (have.get(x.id) || 0) + 1e-6 * Math.max(0, x.w);
        if (d > bd) {
          bd = d;
          best = x;
        }
      }
      h.o = best.id;
      have.set(best.id, (have.get(best.id) || 0) + 1);
    }
    const mean = hh.reduce((t, x) => t + K(x) * (Math.max(0, x.w) + 0.3), 0) / kt;
    for (const h of L) {
      const x = byId.get(h.o),
        v = Math.max(0, x.w) + 0.3;
      h.c = v < 0.5 * mean ? 0 : v > 2 * mean ? 2 : 1;
    }
  }
  function summary(st) {
    const H = st.homes || [];
    let lived = 0,
      empty = 0,
      ruin = 0,
      poor = 0,
      rich = 0;
    for (const h of H) {
      if (h.s === 0) {
        lived++;
        if (h.c === 0) poor++;
        else if (h.c === 2) rich++;
      } else if (h.s === 1) empty++;
      else if (h.s === 2) ruin++;
    }
    return { lived, empty, ruin, all: H.length, poor, rich };
  }
  /** Shares of poor and rich households: from wealth.js when loaded, else none. */
  function shares(st) {
    if (st.gini === undefined) return { poor: 0, rich: 0 };
    const W =
      typeof globalThis.Wealth !== 'undefined'
        ? globalThis.Wealth
        : typeof require !== 'undefined'
          ? (() => {
              try {
                return require('./wealth.js');
              } catch (e) {
                return null;
              }
            })()
          : null;
    return !W ? { poor: 0, rich: 0 } : st.hh ? W.sharesOf(st) : W.shares(st.gini);
  } /* from the town's own households (wealth.js) */
  /** A settlement is abandoned or sacked: its houses become ruins on the map. */
  function ruin(P, st, why) {
    const sp = P.animals.find(a => a.id === st.sp),
      H = st.homes || [];
    if (!H.length && !(st.size > 0)) return;
    const s = styleOf(sp, sp && sp.arch ? sp.arch.v : 0) || { roof: 'brush', wall: 'hide' };
    const R = P.ruins || (P.ruins = []);
    R.push({
      k: st.k,
      name: st.name,
      people: (sp && sp.name) || st.lineage || '',
      n: Math.min(MAX_HOUSES, Math.max(H.length, Math.round((st.size || 40) / BASE_CAP))),
      wall: s.wall,
      roof: s.roof,
      life: optOf('wall', s.wall).life || 20,
      year: P.year,
      geo: P.geoYears || 0,
      why,
      d: 0
    });
    if (R.length > 60) R.splice(0, R.length - 60);
  }
  /** A new settlement on or next to ruins builds on the old footings. */
  function settleOn(P, st) {
    const R = P.ruins || [],
      W = P.W;
    for (let i = 0; i < R.length; i++) {
      const r = R[i],
        di = Math.abs((r.k % W) - (st.k % W)),
        dj = Math.abs(((r.k / W) | 0) - ((st.k / W) | 0));
      if (Math.min(di, W - di) > 1 || dj > 1) continue;
      st.homes = [];
      for (let j = 0; j < Math.min(MAX_HOUSES, r.n); j++) st.homes.push({ v: -1, s: 2, d: 1 + 2 * r.d, y: r.year, g: r.geo, old: r.people });
      st.onRuins = r.name;
      R.splice(i, 1);
      return r;
    }
    return null;
  }
  /** Plain words for one house. */
  function describeHouse(sp, h, P) {
    const s = houseStyle(sp, h);
    const ago = o => {
      const g = (P.geoYears || 0) - (o.g || 0);
      return g >= 1000 ? `${Math.round(g / 1000).toLocaleString()},000 years ago` : `${Math.max(0, P.year - (o.y || 0))} years ago`;
    };
    if (!s) return `Old footings of the ${h.old || 'people before'}, overgrown`;
    const rooms = optOf('rooms', s.rooms),
      st = optOf('storeys', s.storeys),
      shape =
        s.form === 'lean' ? 'lean-to (three walls, open on one side), ' : s.form === 'framed' ? 'framed house with a barred door, ' : s.form === 'hollow' ? 'hollow in the reef rock, ' : s.form === 'den' ? 'den of piled shell, ' : s.form === 'reefhouse' ? 'house grown from coral, ' : 'closed hut, ',
      body = `${shape}${st.storeys > 1 ? st.name + ', ' : ''}${rooms.name}, walls of ${optOf('wall', s.wall).name}, a roof of ${optOf('roof', s.roof).name}`,
      extra = [
        s.hearth === 'chimney' ? 'a chimney' : s.hearth === 'hole' ? 'a smoke hole' : s.hearth === 'open' ? 'an open hearth' : '',
        s.window !== 'none' ? optOf('window', s.window).name : '',
        s.gutter === 'gutter' ? 'gutters' : '',
        s.store !== 'none' ? optOf('store', s.store).name : '',
        s.floor !== 'earth' ? optOf('floor', s.floor).name + ' underfoot' : ''
      ].filter(Boolean);
    const state =
      h.s === 0
        ? `lived in; ${h.ren ? 'renovated' : 'built'} ${ago(h)}`
        : h.s === 1
          ? `empty${h.d > 0.6 ? ', its roof falling in' : h.d > 0.3 ? ', its roof sagging' : ''}`
          : h.s === 2
            ? 'a ruin: the roof has gone and the walls are crumbling'
            : 'only footings are left';
    const line =
        h.o && P && P.settlements
          ? (() => {
              for (const t of P.settlements) {
                const x = (t.hh || []).find(y => y.id === h.o && (t.homes || []).includes(h));
                if (x) return x;
              }
              return null;
            })()
          : null,
      of = line ? ` of the house of ${line.nm}` : '';
    const who = h.c === 0 ? ` Home to poor households${of}.` : h.c === 2 ? ` Home to rich households${of}.` : line ? ` Home to households${of}.` : '';
    const pz = line && sp && sp.persons ? sp.persons.filter(q => q.alive !== false && q.line === line.id) : [],
      Pr = typeof globalThis.Persons !== 'undefined' ? globalThis.Persons : null,
      folk = pz.length ? ` Their house counts ${pz.map(q => `${q.nm}, the ${Pr && Pr.ROLES[q.role] ? Pr.ROLES[q.role].title : q.role}`).join(', and ')}.` : ''; /* persons.js */
    return `A ${body}${extra.length ? '; ' + extra.join(', ') : ''}. ${state[0].toUpperCase() + state.slice(1)}.${who}${folk}`;
  }
  /** The architecture card: each line, what it has, what it could have next and what that needs. */
  function card(P, sp) {
    const A = sp.arch,
      E = envOf(P, sp);
    if (!A || !E) return null;
    return ORDER.map(l => {
      const cur = optOf(l, A.cur[l]),
        tgt = bestOpt(l, sp, E),
        locked = LINES[l].opts.filter(o => o.q > cur.q && o.ok(sp, E)).sort((a, b) => a.q - b.q)[0];
      return {
        line: l,
        name: LINES[l].name,
        cur: cur.name,
        why: cur.why || '',
        poor: A.poor && A.poor[l] ? optOf(l, A.poor[l]).name : '',
        rich: A.rich && A.rich[l] ? optOf(l, A.rich[l]).name : '',
        dear: (cur.cost || 0) * (E.thrift || 0) > 0.4,
        spreading: tgt.id !== cur.id ? { id: tgt.id, name: tgt.name, prog: A.prog[l] || 0 } : null,
        within: LINES[l].opts.filter(o => o.id !== cur.id && !o.ok(sp, E)).map(o => ({ id: o.id, name: o.name })),
        locked: locked ? { name: locked.name, needs: locked.ok(sp, E) } : null
      };
    });
  }
  const api = {
    owners,
    houseStyle,
    classStyles,
    POOR_THRIFT,
    LINES,
    ORDER,
    year,
    inspire,
    ruin,
    settleOn,
    describeHouse,
    card,
    styleOf,
    optOf,
    capOf,
    lifeOf,
    envOf,
    summary,
    MAX_HOUSES,
    BASE_CAP
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Buildings = api;
})(typeof window !== 'undefined' ? window : globalThis);
