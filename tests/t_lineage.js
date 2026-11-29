// Build 108: the marked line, read from the record (insight.js, lineage).
// Display only: this checks the reading, not any simulation behaviour. A planet is fabricated so the counts are exact;
// no world is grown, so the test is fast and has no seeds.
const Insight = require('../insight.js');
let pass = 0, fail = 0;
function check(name, ok, detail) {
  if (ok) { pass++; console.log('ok   ' + name); } else { fail++; console.log('FAIL ' + name + (detail !== undefined ? ' — ' + detail : '')); }
}
const animal = (id, name, pop, parent) => ({ id, name, pop, parent });
const plant = (id, name, share, parent) => ({ id, name, share, parent });
function planet(o) { return Object.assign({ animals: [], fungi: [], species: [] }, o); }

// 1. a chain of three: the root reaches both of its descendants
{
  const P = planet({ animals: [animal(1, 'A', 100), animal(2, 'B', 50, 1), animal(3, 'C', 10, 2)] });
  const L = Insight.lineage(P, 1);
  check('a chain of three counts all three', L.n === 3 && L.animals === 3, JSON.stringify(L));
  check('its animals are summed, not averaged', L.pop === 160, L.pop);
}

// 2. a branch: two daughters of the root, and a grandchild under one of them
{
  const P = planet({ animals: [animal(1, 'A', 10), animal(2, 'B', 20, 1), animal(3, 'C', 30, 1), animal(4, 'D', 40, 3)] });
  const L = Insight.lineage(P, 1);
  check('a branch counts both sides', L.n === 4 && L.pop === 100, JSON.stringify({ n: L.n, pop: L.pop }));
  check('the largest members are listed, biggest first', L.top.length === 4 && L.top[0].name === 'D', L.top.map(t => t.name).join(','));
}

// 3. a line from another root is not counted
{
  const P = planet({ animals: [animal(1, 'A', 10), animal(2, 'B', 20, 1), animal(9, 'Z', 5)] });
  const L = Insight.lineage(P, 1);
  check('a cousin line is not in the marked line', L.n === 2 && L.pop === 30, JSON.stringify({ n: L.n, pop: L.pop }));
}

// 4. a marked line that has died out, but whose descendants live on
{
  const P = planet({ animals: [animal(2, 'B', 20, 1), animal(3, 'C', 5, 2)], markLine: { id: 1, name: 'A', year: 7 } });
  const L = Insight.lineage(P, 1);
  check('an extinct root is not alive', L.alive === false);
  check('but its living descendants are still counted', L.n === 2 && L.pop === 25, JSON.stringify({ n: L.n, pop: L.pop }));
  check('its name survives in the mark', L.name === 'A', L.name);
}

// 5. nothing left at all
{
  const P = planet({ animals: [animal(9, 'Z', 5)], markLine: { id: 1, name: 'A', year: 7 } });
  const L = Insight.lineage(P, 1);
  check('a line with nothing left is gone', L.gone === true && L.n === 0, JSON.stringify({ gone: L.gone, n: L.n }));
}

// 6. plants and fungi are counted by cover, not population
{
  const P = planet({ species: [plant(10, 'Fern', 0.25)], fungi: [{ id: 11, name: 'Mould', share: 0.05, parent: 10 }] });
  const L = Insight.lineage(P, 10);
  check('one plant line covers its share', L.plants === 1 && Math.abs(L.cover - 0.25) < 1e-9, JSON.stringify({ plants: L.plants, cover: L.cover }));
  check('fungus cover is counted apart from plant cover', Math.abs(L.fungusCover - 0.05) < 1e-9, L.fungusCover);
  check('a fungus descended from a plant is in its line', L.n === 2 && L.fungi === 1, JSON.stringify({ n: L.n, fungi: L.fungi }));
}

// 7. reading is a reading: nothing is added to the planet
{
  const P = planet({ animals: [animal(1, 'A', 10), animal(2, 'B', 5, 1)] });
  const before = JSON.stringify(P);
  Insight.lineage(P, 1);
  check('reading a lineage changes nothing', JSON.stringify(P) === before);
}

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
