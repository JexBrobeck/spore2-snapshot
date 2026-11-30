// Diagnostic (untracked): does hunting on the ancient fixture's town tiles bite at all, and when?
const T = require('../lib.js'), { openFixture, S } = T;
const So = require(T.GAME + '/society.js');
const base = openFixture('ancient.s2w.txt').cur;
const tiles = []; for (let k = 0; k < base.N; k++) if (base.owner && base.owner[k]) tiles.push(k);
console.log('town tiles at start:', tiles.length, 'towns:', base.settlements.length);
for (const st of base.settlements) {
  const sp = base.species.find(s => s.id === st.sp);
  console.log(' town', st.name, 'sp', st.sp, sp && sp.name, 'land', sp && sp.land, 'diet', sp && sp.diet, 'tiles', st.tiles ? st.tiles.length : '?');
}
const coverOn = p => { let g = 0; for (const k of tiles) for (const a of p.animals) if (a.land && !p.settlements.some(st => st.sp === a.id)) g += a.cover[k]; return g / tiles.length; };
const allOn = p => { let g = 0; for (const k of tiles) for (const a of p.animals) if (a.land) g += a.cover[k]; return g / tiles.length; };
for (const yrs of [1, 5, 15, 30]) {
  const run = off => { const p = openFixture('ancient.s2w.txt').cur; p.sliced = false; So.OFF.hunt = off; try { p.runYears(yrs); } finally { So.OFF.hunt = false; } return p; };
  const on = run(false), off = run(true);
  console.log(`years ${yrs}: game on ${on.g === undefined ? '' : ''}on=${coverOn(on).toFixed(5)} off=${coverOn(off).toFixed(5)} (all land on=${allOn(on).toFixed(5)} off=${allOn(off).toFixed(5)})`);
  const st0 = on.settlements[0];
  if (st0) console.log('   game0', st0.game0, 'mean cover on its tile', st0.k !== undefined ? st0.k : '?');
}
