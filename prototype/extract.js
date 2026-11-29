/* UI-001-P1 — extract one world for the lineage lens study.
 *
 * Read-only. Opens a fixture through the same save pipeline the tests use, reads the planet, and writes
 * prototype/lens-data.js (window.LENS = {...}) for lens.html to draw. It simulates nothing: no step, no draw, no RNG,
 * no save. Nothing in the game loads this file.
 *
 *   node prototype/extract.js ancient.s2w.txt
 */
'use strict';
const fs = require('fs'), path = require('path');
const T = require('../tests/lib.js');

const fixture = process.argv[2] || 'ancient.s2w.txt';
const out = path.join(__dirname, 'lens-data.js');
const o = T.openFixture(fixture);
const P = o.cur;
if (!P) throw new Error('no planet in ' + fixture);

const b64 = (arr, Ctor) => Buffer.from(new Ctor(arr).buffer).toString('base64');
const u8 = (n, f) => { const a = new Uint8Array(n); for (let i = 0; i < n; i++) a[i] = Math.max(0, Math.min(255, Math.round(f(i)))); return a; };
const i16 = (n, f) => { const a = new Int16Array(n); for (let i = 0; i < n; i++) a[i] = Math.max(-32768, Math.min(32767, Math.round(f(i)))); return a; };
const u16 = (n, f) => { const a = new Uint16Array(n); for (let i = 0; i < n; i++) a[i] = Math.max(0, Math.min(65535, Math.round(f(i)))); return a; };
const L = P.lat || [];

/* ---- terrain and climate, at the simulation's own resolution (no resampling) ---- */
const fields = {
  elev: b64(i16(P.N, k => P.elev[k]), Int16Array),           // metres
  temp: b64(i16(P.N, k => P.Tmean[k] * 100), Int16Array),    // 0.01 °C
  rain: b64(u16(P.N, k => P.rain[k]), Uint16Array),          // mm a year
  ice: b64(u8(P.N, k => P.ice[k] * 255), Uint8Array),        // 0..1
  biome: b64(u8(P.N, k => P.biome[k]), Uint8Array)
};

/* ---- every lineage, with its own range ---- */
const label = (table, id, fallback) => { try { const r = table && table.find(x => x.id === id); return r && r.levels ? (r.levels[id] || {}).name : fallback; } catch (e) { return fallback; } };
function traits(sp, kind) {
  const t = [];
  try {
    if (kind === 'plant') {
      const S = T.S;
      for (const ln of S.LINES) { const v = sp.L && sp.L[ln.id]; if (v !== undefined && ln.levels[v]) t.push(ln.levels[v].name + ' ' + ln.name.toLowerCase()); }
      if (sp.leafType && S.LEAF_TYPES && S.LEAF_TYPES[sp.leafType]) t.push(S.LEAF_TYPES[sp.leafType].name + ' leaves');
    } else if (kind === 'fungus') {
      if (sp.mode !== undefined && T.S.FMODES && T.S.FMODES[sp.mode]) t.push(T.S.FMODES[sp.mode].name);
      const d = sp.L && sp.L.digest; if (d !== undefined && T.S.FLINES[3].levels[d]) t.push(T.S.FLINES[3].levels[d].name);
    } else {
      const S = T.S, A = S.ALINES;
      if (sp.diet) t.push(sp.diet === 'carn' ? 'eats meat' : sp.diet === 'herb' ? 'eats plants' : 'eats both');
      t.push(sp.land ? 'on land' : 'in the sea');
      if (sp.L) { if (sp.L.limbs !== undefined && A[1].levels[sp.L.limbs]) t.push(A[1].levels[sp.L.limbs].name); if (sp.L.ends && A[2].levels[sp.L.ends]) t.push(A[2].levels[sp.L.ends].name); if (sp.L.size !== undefined && A.find(x => x.id === 'size')) { const z = A.find(x => x.id === 'size').levels[sp.L.size]; if (z) t.push(z.name); } }
    }
  } catch (e) { /* labels are decoration: never fail the extract over them */ }
  return t;
}
const rows = [];
for (const kind of ['plant', 'fungus', 'animal']) {
  const list = kind === 'plant' ? P.species : kind === 'fungus' ? P.fungi : P.animals;
  for (const sp of list || []) rows.push({
    kind, id: sp.id, name: sp.name, latin: sp.latin || '',
    parent: sp.parent || 0, parentName: sp.parentName || '',
    color: (sp.color || [120, 140, 120]).slice(0, 3).map(Math.round),
    share: sp.share || 0, pop: sp.pop || 0,
    cost: sp.cost, cap: sp.cap, tOpt: sp.g ? sp.g.tOpt : undefined,
    traits: traits(sp, kind),
    cover: b64(u8(P.N, k => (sp.cover[k] || 0) * 255), Uint8Array)
  });
}

/* ---- ancestry as the record actually keeps it ---- */
const byId = new Map(rows.map(r => [r.id, r]));
let depthMax = 0, deadStop = 0, rooted = 0, orphan = 0;
for (const r of rows) {
  let n = 0, a = r, guard = 0;
  while (a && a.parent && guard++ < 40) { const p = byId.get(a.parent); if (!p) { if (r.parentName) deadStop++; break; } n++; a = p; }
  if (!r.parent && !r.parentName) rooted++;
  if (r.parent && !byId.has(r.parent) && !r.parentName) orphan++;
  r.depth = n; depthMax = Math.max(depthMax, n);
}

/* ---- recorded history ---- */
const hist = (P.hist || []).map(h => ({ y: h.y, geo: h.geo || 0, a: h.a || {}, pl: h.pl || {}, f: h.f || {} }));
const extinct = (P.ledger && P.ledger.e ? P.ledger.e : []).filter(e => e.k === 'extinct').map(e => ({ y: e.y, id: e.p, name: e.pn || String(e.text || '').replace(/ died out$/, ''), share: e.d ? e.d.share : undefined }));
const extinctKinds = { animal: extinct.length, plant: null, fungus: null }; // plants and fungi record no extinction entry: counted only

const biomes = (T.S.BIOMES || []).map(b => ({ name: b.name, color: (b.color || [120, 120, 120]).slice(0, 3) }));

const body = (o.g && o.g.system && o.g.system.bodies && o.g.system.bodies[o.g.cur]) || {};
const data = {
  meta: {
    fixture, planet: (P.name || body.name || 'this world'), year: P.year, geoYears: P.geoYears || 0, seed: (P.p && P.p.seed) | 0,
    W: P.W, H: P.H, N: P.N, body: body.kind || '', bytes: o.bytes,
    extinctAnimals: P.aExtinct || 0, extinctPlants: P.extinct || 0, extinctFungi: P.fExtinct || 0,
    note: 'Read from the save by node prototype/extract.js. No simulation step, no draw, no random draw.'
  },
  biomes, fields, rows,
  hist, extinct,
  towns: (P.settlements || []).map(s => ({ k: s.k, name: s.name, size: s.size || 0, sp: s.sp, realm: s.realm || 0, tier: s.tier || 0 })),
  series: (P.hist || []).map(h => ({ y: h.y, pop: h.pop, towns: h.towns, realms: h.realms, wars: h.wars })),
  audit: {
    canopy: rows.length, chains: depthMax, deadStops: deadStop, roots: rooted, orphans: orphan,
    histYears: hist.length, extinctRecorded: extinct.length,
    deaths: { animal: P.aExtinct || 0, plant: P.extinct || 0, fungus: P.fExtinct || 0 },
    named: extinct.length,
    extinctKindsNote: 'Animal extinctions are written to the ledger with a name and year, but the ledger is trimmed; plant and fungus extinctions are never written at all.'
  }
};

fs.writeFileSync(out, 'window.LENS = ' + JSON.stringify(data) + ';\n');
const kb = (fs.statSync(out).size / 1024).toFixed(0);
console.log(`${fixture}: ${data.meta.planet}, year ${data.meta.year}${data.meta.geoYears ? ' (' + (data.meta.geoYears / 1e6).toFixed(2) + ' Myr)' : ''}`);
console.log(`  ${rows.length} lineages (${rows.filter(r => r.kind === 'plant').length} plants, ${rows.filter(r => r.kind === 'fungus').length} fungi, ${rows.filter(r => r.kind === 'animal').length} animals), ${data.towns.length} towns`);
console.log(`  ancestry: longest chain ${depthMax}; ${deadStop} stop at a parent the simulation has dropped; ${rooted} roots (no parent at all)`);
console.log(`  recorded history: ${hist.length} yearly records; animal extinctions ${P.aExtinct || 0} counted, ${extinct.length} still named in the ledger; plant/fungus extinctions counted only (${P.extinct || 0}/${P.fExtinct || 0})`);
console.log(`  wrote ${path.relative(process.cwd(), out)} (${kb} KB)`);
