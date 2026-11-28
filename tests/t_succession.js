// Build 64b (Brendan, 26 Nov 2026): life takes hold of a new world in order, each step after the one before has taken hold:
// plankton → land plants (from the shores) → fungi in the sea, then on land → sea grazers → sea hunters → animals walking ashore
// (plant eaters, then omnivores, then hunters). No land animal before the sea has grazers and hunters; none before plants cover the land.
const T = require('./lib.js'), { check, num, done, S, tier } = T;
const seeds = tier === 'quick' ? [4242] : [4242, 7, 12];
for (const seed of seeds) {
  const p = new S.Planet(Object.assign({}, S.DEFAULTS, { seed }));
  p.sliced = false;
  const first = {}, at = k => (first[k] === undefined ? Infinity : first[k]);
  check(`seed ${seed}: a new world starts with no plants, fungi or animals`, !p.species.length && !p.fungi.length && !p.animals.length, 'none', `${p.species.length}/${p.fungi.length}/${p.animals.length}`);
  for (let y = 0; y < 140; y++) {
    p.runYears(1);
    const has = f => p.animals.some(f);
    if (p.species.length && first.plants === undefined) first.plants = p.year;
    if (p.fungi.length && first.fungi === undefined) first.fungi = p.year;
    if (has(a => !a.land && a.diet === 'herb') && first.seaHerb === undefined) first.seaHerb = p.year;
    if (has(a => !a.land && a.diet === 'carn') && first.seaCarn === undefined) first.seaCarn = p.year;
    if (has(a => a.land && a.diet === 'herb') && first.landHerb === undefined) first.landHerb = p.year;
    if (has(a => a.land && a.diet === 'omni') && first.landOmni === undefined) first.landOmni = p.year;
    if (has(a => a.land && a.diet === 'carn') && first.landCarn === undefined) first.landCarn = p.year;
    if (has(a => a.land) && first.landAny === undefined) first.landAny = p.year;
  }
  const order = ['plants', 'fungi', 'seaHerb', 'seaCarn', 'landAny'];
  const ok = order.every((k, i) => i === 0 || at(order[i - 1]) <= at(k)) && at('landHerb') <= at('landOmni') && at('landOmni') <= at('landCarn') && at('landAny') < Infinity;
  check(`seed ${seed}: plants, fungi, sea grazers, sea hunters, then land animals (plant eaters, omnivores, hunters)`, ok, 'in that order, all within 140 years', JSON.stringify(first));
  check(`seed ${seed}: the land animals' first year is also the plant eaters' first year`, at('landAny') === at('landHerb'), 'plant eaters first ashore', `${at('landAny')} vs ${at('landHerb')}`);
  num('succession.' + seed, first);
}
{
  S.Planet.OFF_SUCCESSION = true;
  let p; try { p = new S.Planet(Object.assign({}, S.DEFAULTS, { seed: 4242 })); } finally { S.Planet.OFF_SUCCESSION = false; }
  check('With succession switched off a new world starts with all its founders (the old start)', p.species.length && p.fungi.length && p.animals.length, 'all present', `${p.species.length}/${p.fungi.length}/${p.animals.length}`);
}
done();
