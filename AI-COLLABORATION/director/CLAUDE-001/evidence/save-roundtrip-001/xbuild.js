// SAVE-ROUNDTRIP-001 qualification (Director, DIR-D150). Usage:
//   node xbuild.js write <repoRoot> <fixture> <out.json> [inject]
//   node xbuild.js read  <repoRoot> <in.json> <out.json>
// write: open a fixture with that build, optionally add optional fields a later build may write
//        (lineage `origin`, game `stage`), save its tree text, record the current planet's fingerprint.
// read:  open that text with another build: migrate, checkGame, scratch; record fingerprint or refusal.
const path = require('path'), fs = require('fs');
const [mode, root, a, b, inject] = process.argv.slice(2);
const T = require(path.resolve(root, 'tests/lib.js')), { Saves } = T;
const fpOf = g => { const ps = Saves.scratch(g); return Saves.hash({ x: ps[g.cur].snapshot() }); };
if (mode === 'write') {
  const o = T.openFixture(a), g = o.g;
  if (inject) {
    g.system.bodies[g.cur].planet.animals[0].origin = { stage: 'cell', traits: { size: 0.4, motility: 0.7 }, born: 12 };
    g.stage = { played: 'cell', handoff: 1 };
  }
  const text = JSON.stringify(Saves.toTree(g));
  fs.writeFileSync(b, JSON.stringify({ build: root, fixture: a, inject: !!inject, text, fp: fpOf(g) }));
  console.log('wrote', a, inject ? '(with optional fields)' : '', 'fp', fpOf(g));
} else {
  const w = JSON.parse(fs.readFileSync(a, 'utf8')); let out;
  try {
    const raw = Saves.fromTree(JSON.parse(w.text), []), { g } = Saves.migrate(raw); Saves.checkGame(g);
    const fp = fpOf(g), keep = w.inject ? !!(g.system.bodies[g.cur].planet.animals[0].origin && g.stage) : null;
    const back = JSON.stringify(Saves.toTree(g));
    out = { ok: true, fp, fpMatch: fp === w.fp, optionalKept: keep, resaveIdentical: back === w.text };
  } catch (e) { out = { ok: false, refused: e.message }; }
  out.reader = root; out.writer = w.build; out.fixture = w.fixture; out.inject = w.inject;
  fs.writeFileSync(b, JSON.stringify(out)); console.log(JSON.stringify(out));
}
