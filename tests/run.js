// Build 54: one command for every check.
//   node tests/run.js                 Quick model tests (Node, about a minute)
//   node tests/run.js --full          the regression suite (model)
//   node tests/run.js --stress        long runs, every fixture, 300-year determinism
//   add --pages                       also the browser tests (Chromium via Playwright, phone 400×850 and desktop 1400×850)
//   add --planted                     plant known defects in a copy of the game and check that the tests catch every one
//   add --build N                     write tests/results/<N>.json and compare with the last results file
//   add --only name[,name]            run just those tests
//   add --skip name[,name]            leave those out (e.g. --skip knockouts: the full switch-off suite takes about two hours on two cores)
// Prints one line per case (case, expected, measured, verdict), then a table. Exit code 1 if anything failed.
const { spawnSync } = require('child_process'), fs = require('fs'), path = require('path'), os = require('os');
const Runtime = require('./reference-runtime.js');
const A = process.argv.slice(2), has = f => A.includes(f), arg = f => { const i = A.indexOf(f); return i >= 0 ? A[i + 1] : null; };
const TIER = has('--stress') ? 'stress' : has('--full') ? 'full' : 'quick', ROOT = path.resolve(__dirname, '..'), BUILD = arg('--build'), ONLY = (arg('--only') || '').split(',').filter(Boolean), SKIP = (arg('--skip') || '').split(',').filter(Boolean);
const MODEL = {
  quick: ['t_loadorder', 't_runner_gate', 't_rendered_frame', 't_saves_model', 't_determinism', 't_health', 't_climate', 'ref_planets', 'knockouts', 't_slices', 't_ledger', 't_peoples', 't_herds', 't_knowhow', 't_succession', 't_towns', 't_shape', 't_spread', 't_wars', 't_tellings', 't_tongues', 't_folk', 't_diplomacy2', 't_names', 't_beliefs2', 't_halfsteps', 't_victory', 't_talk', 't_pace_wars', 't_mind', 't_lineage', 't_lineage_fate', 't_lost_lines', 't_extinct_cause', 't_tomb', 't_vis3d', 't_vis3d_surface', 't_vis3d_surface_render'],
  full: ['t_loadorder', 't_runner_gate', 't_gate_runtime', 't_rendered_frame', 't_saves_model', 't_determinism', 't_health', 't_climate', 't_icesea', 'ref_planets', 'knockouts', 't_slices', 't_ledger', 't_peoples', 't_herds', 't_knowhow', 't_succession', 't_towns', 't_shape', 't_spread', 't_wars', 't_tellings', 't_tongues', 't_folk', 't_diplomacy2', 't_names', 't_beliefs2', 't_halfsteps', 't_victory', 't_talk', 't_pace_wars', 't_mind', 't_lineage', 't_lineage_fate', 't_lost_lines', 't_extinct_cause', 't_tomb', 't_env', 't_vis3d', 't_vis3d_surface', 't_vis3d_surface_render'],
  stress: ['t_loadorder', 't_saves_model', 't_determinism', 't_health', 't_climate', 't_icesea', 'ref_planets', 'knockouts']
}[TIER];
/* page tests: [file, env]; desktop runs carry W/H */
const D = { W: '1400', H: '850' };
const PAGES = {
  quick: [['v_smoke'], ['v_saves'], ['v_watch'], ['v_frame3'], ['v_story'], ['v_ledger'], ['v_shape'], ['v_tellings'], ['v_advice'], ['v_folk'], ['v_know'], ['v_market'], ['v_units']],
  full: [['v_smoke'], ['v_clock'], ['v_watch'], ['v_saves'], ['v_gate53'], ['v_edio'], ['v_editor'], ['v_frame3'], ['v_panel'], ['v_b47'], ['v_b48', { Q: '' }], ['v_ground'], ['v_startload'], ['v_minimap'], ['v_fixtures'], ['v_lab'], ['v_story'], ['v_goals'], ['v_ledger'], ['v_shape'], ['v_tellings'], ['v_advice'], ['v_folk'], ['v_know'], ['v_market'], ['v_units'],
    ['v_frame3', D], ['v_saves', D], ['v_edio', D], ['v_lab', D], ['v_story', D], ['v_goals', D], ['v_ledger', D], ['v_shape', D], ['v_tellings', D], ['v_xss'], ['v_stepclock'], ['v_3d'], ['v_3d_loss'], ['v_3d', D], ['v_3d_surface'], ['v_3d_surface', D]],
  stress: [['v_soak'], ['v_rate'], ['v_clock', { CPU: '4' }], ['v_bench', { CPU: '4' }], ['v_bench', Object.assign({ CPU: '4' }, D)], ['v_fixtures', { TIER: 'stress' }]]
}[TIER];
const rows = [];
function runOne(kind, file, env, gameDir) {
  const name = file + (env && env.W ? ' (desktop)' : env && env.CPU ? ` (CPU ÷${env.CPU})` : '');
  if (ONLY.length && !ONLY.some(o => file.includes(o))) return null;
  if (SKIP.some(o => file === o)) return null;
  const t0 = Date.now(), script = kind === 'model' ? [path.join(__dirname, file + '.js')] : [path.join(__dirname, 'serve.js'), path.join(__dirname, file + '.js')];
  if (!fs.existsSync(script[script.length - 1])) { const r = { kind, name, ok: false, passed: 0, failed: 1, ms: 0, note: 'missing file' }; rows.push(r); return r; }
  const r = spawnSync(process.execPath, script, { cwd: gameDir || ROOT, env: Object.assign({}, process.env, { TIER, GAME: gameDir || ROOT }, env || {}), encoding: 'utf8', timeout: TIER === 'stress' ? 7200e3 : 3000e3, maxBuffer: 64e6 });
  const out = (r.stdout || '') + (r.stderr || ''), m = out.match(/(\d+) passed, (\d+) failed(?![\s\S]*\d+ passed, \d+ failed)/), nums = (out.match(/^NUMBERS (.*)$/m) || [])[1];
  const pageErr = (out.match(/page errors: (.*)/) || [])[1];
  const passed = m ? +m[1] : 0, failed = m ? +m[2] : 1;
  const skips = out.split('\n').filter(l => /^SKIP /.test(l));
  const envLine = (out.match(/^ENV-MISMATCH .*$/m) || [null])[0];
  const envMismatch = envLine ? Runtime.parseEnvLine(envLine) : null;
  const res = { kind, name, passed, failed, skipped: skips.length, status: r.status, ms: Date.now() - t0, ok: r.status === 0 && !!m && failed === 0 && (!pageErr || pageErr === 'none'), numbers: nums ? JSON.parse(nums) : undefined, environment: (envMismatch && envMismatch.environment) || Runtime.identity(), envMismatch, executed: { passed, failed }, fails: out.split('\n').filter(l => /^FAIL|TEST ERROR|^SKIP /.test(l)).slice(0, 8), pageErr };
  if (!m) res.fails.push('no result line' + (r.error ? ' (' + r.error.message + ')' : ''), ...out.trim().split('\n').slice(-3));
  if (r.status === 2) res.fails.push('INCOMPLETE / ENV-MISMATCH: ' + (envMismatch ? JSON.stringify(envMismatch) : 'exit 2 without an ENV-MISMATCH line'));
  /* GR-F4: a child that executed zero checks is incomplete, never a pass and never a genuine failure. */
  if (m && passed + failed === 0) { res.zero = true; res.ok = false; res.status = 2; res.fails.push('NO CHECKS RAN: the child executed zero checks'); }
  if (!gameDir) { rows.push(res); console.log(`${res.ok ? 'ok  ' : 'FAIL'} ${kind.padEnd(5)} ${name.padEnd(26)} ${String(passed).padStart(3)} passed ${String(failed).padStart(2)} failed  ${(res.ms / 1000).toFixed(1)} s`); for (const f of res.fails) console.log('       ' + f); }
  return res;
}
const RUN_ENV = Runtime.check();
console.log(`Spore 2 tests — ${TIER}${has('--pages') ? ' + pages' : ''}${has('--planted') ? ' + planted defects' : ''}`);
console.log('Environment: ' + JSON.stringify({ node: RUN_ENV.environment.node, v8: RUN_ENV.environment.v8, platform: RUN_ENV.environment.platform, arch: RUN_ENV.environment.arch, acorn: RUN_ENV.environment.acorn, qualified: RUN_ENV.ok, mismatch: RUN_ENV.ok ? null : RUN_ENV.reasons.join('; ') }));
for (const t of MODEL) runOne('model', t);
if (has('--pages')) for (const [f, env] of PAGES) runOne('page', f, env);
// ---- planted defects: each must make at least one model check fail ----
if (has('--planted')) {
  const DEFECTS = [
    { name: 'yearly mean temperature halved', file: 'sim.js', from: 'this.Tmean[k] = this._accT[k] / STEPS_PER_YEAR;', to: 'this.Tmean[k] = this._accT[k] / STEPS_PER_YEAR / 2;' },
    { name: 'a restored planet forgets its waiting year work', file: 'sim.js', from: '      q._resumeJob();\n', to: '      q._job = null; q._jd = null;\n' },
    { name: 'a lineage cover can pass 1', file: 'sim.js', from: '                if (v < 1e-4) v = 0;\n                c[k] = v;', to: '                if (v < 1e-4) v = 0;\n                c[k] = v * 1.6;' },
    { name: 'saves drop typed arrays', file: 'saves.js', from: "if (ArrayBuffer.isView(v)) { const t = TA[v.constructor.name]; if (!t) return { $u: 1 };", to: "if (ArrayBuffer.isView(v)) { const t = TA[v.constructor.name]; if (!t || v.length > 5000) return { $u: 1 };" }
  ];
  for (const d of DEFECTS) {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'spore2-defect-'));
    for (const f of fs.readdirSync(ROOT)) if (/\.(js|html|css)$/.test(f)) fs.copyFileSync(path.join(ROOT, f), path.join(tmp, f));
    fs.mkdirSync(path.join(tmp, 'tests')); for (const f of fs.readdirSync(__dirname)) { const s = path.join(__dirname, f); if (fs.statSync(s).isFile()) fs.copyFileSync(s, path.join(tmp, 'tests', f)); }
    fs.mkdirSync(path.join(tmp, 'tests', 'fixtures')); for (const f of fs.readdirSync(path.join(__dirname, 'fixtures'))) fs.copyFileSync(path.join(__dirname, 'fixtures', f), path.join(tmp, 'tests', 'fixtures', f));
    const src = fs.readFileSync(path.join(tmp, d.file), 'utf8');
    /* the sources are checked out with CRLF on Windows: match the anchor with the file's own line ending */
    const nl = src.includes('\r\n') ? '\r\n' : '\n', from = d.from.replace(/\r?\n/g, nl), to = d.to.replace(/\r?\n/g, nl);
    if (!src.includes(from)) { rows.push({ kind: 'plant', name: d.name, ok: false, passed: 0, failed: 1, fails: ['the line to break was not found'] }); console.log('FAIL plant ' + d.name + ': the line to break was not found'); continue; }
    fs.writeFileSync(path.join(tmp, d.file), src.split(from).join(to)); /* every copy of the line */
    /* GR-F5: credit needs a passing matched control plus an identified assertion failure, never infrastructure. */
    const INFRA = new Set(['t_loadorder', 't_runner_gate', 't_gate_runtime', 't_env']);
    const control = t => {
      const r = spawnSync(process.execPath, [path.join(ROOT, 'tests', t + '.js')], { cwd: ROOT, env: Object.assign({}, process.env, { TIER: 'quick', GAME: ROOT }), encoding: 'utf8', timeout: 900e3 });
      const out = (r.stdout || '') + (r.stderr || ''), m = out.match(/(\d+) passed, (\d+) failed/), failed = m ? +m[2] : 1;
      /* a control on an unqualified host may exit 2 with zero failures: its executed checks still passed */
      return { ok: !!m && failed === 0 && (r.status === 0 || r.status === 2), status: r.status, failed };
    };
    const caught = [], rejected = [];
    for (const t of (ONLY.length ? MODEL.filter(x => ONLY.some(o => x.includes(o))) : MODEL)) {
      if (INFRA.has(t)) { rejected.push(`${t}: infrastructure/containment check — no simulation-mutation credit`); continue; }
      const r = spawnSync(process.execPath, [path.join(tmp, 'tests', t + '.js')], { cwd: tmp, env: Object.assign({}, process.env, { TIER: 'quick', GAME: tmp }), encoding: 'utf8', timeout: 900e3 });
      const out = (r.stdout || '') + (r.stderr || '');
      if (!Runtime.caught(r.status)) continue; /* exit 2 is incomplete/environment, never a caught defect */
      const line = (out.match(/^FAIL .*$/m) || [])[0];
      if (!line) { rejected.push(`${t}: exit 1 without an identifiable FAIL assertion`); continue; }
      caught.push({ t, line: line.slice(0, 140).trim() });
    }
    let credited = null;
    for (const c of caught) { const ctl = control(c.t); if (ctl.ok) { credited = Object.assign({}, c, { ctl }); break; } rejected.push(`${c.t}: the matched control did not pass (exit ${ctl.status}, ${ctl.failed} failed)`); }
    const ok = !!credited; rows.push({ kind: 'plant', name: d.name, ok, passed: ok ? 1 : 0, failed: ok ? 0 : 1, fails: ok ? [] : ['no credited detection' + (rejected.length ? ' — ' + rejected[0] : '')], caught: credited ? [credited.t + ': ' + credited.line] : [] });
    console.log(`${ok ? 'ok  ' : 'FAIL'} plant ${d.name.padEnd(46)} ${ok ? 'caught by ' + credited.t + ' (control passed)' : 'NOT CREDITED'}`);
    if (credited) console.log('       mutant: ' + credited.line);
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}
// ---- table, results file, comparison ----
const total = rows.reduce((a, r) => ({ p: a.p + (r.passed || 0), f: a.f + (r.failed || 0) }), { p: 0, f: 0 });
/* GR-F3/F4: a genuine failure outranks incompleteness, both stay visible, and an empty or zero-check run is never green. */
const bad = rows.filter(r => !r.ok && !r.zero && r.status !== 2), incompleteRows = rows.filter(r => r.zero || r.status === 2), noSelection = !rows.length, zeroExecuted = total.p + total.f === 0, incomplete = incompleteRows.length > 0 || noSelection || zeroExecuted;
console.log('\n' + 'Test'.padEnd(34) + 'Result  Passed Failed  Time');
for (const r of rows) console.log(`${(r.kind + ' ' + r.name).padEnd(34)}${(r.zero || r.status === 2 ? 'INCOMP' : r.ok ? 'ok' : 'FAIL').padEnd(8)}${String(r.passed || 0).padStart(6)} ${String(r.failed || 0).padStart(6)}  ${r.ms ? (r.ms / 1000).toFixed(1) + ' s' : ''}`);
const verdict = Runtime.aggregate({ tests: rows.length, failed: bad.length, incomplete: incompleteRows.length, zeroChecks: zeroExecuted });
console.log(`\n${verdict.label}: ${rows.filter(r => r.ok).length} of ${rows.length} tests, ${total.p} checks passed, ${total.f} failed, ${rows.reduce((a, r) => a + (r.skipped || 0), 0)} skipped, ${incompleteRows.length} incomplete.`);
if (bad.length && incomplete) console.log(`Both conditions hold: ${bad.length} genuine failure(s) and ${incompleteRows.length} incomplete test(s) — FAIL outranks INCOMPLETE.`);
if (noSelection) console.log('NO TESTS RAN: the selection matched nothing. An empty run cannot be all-green.');
if (!noSelection && zeroExecuted) console.log('NO CHECKS RAN: zero executed checks cannot be all-green.');
if (BUILD) {
  const dir = path.join(__dirname, 'results'); fs.mkdirSync(dir, { recursive: true });
  const prev = fs.readdirSync(dir).filter(f => /^\d+(-\w+)?\.json$/.test(f) && parseInt(f) < +BUILD).sort((a, b) => parseInt(b) - parseInt(a))[0];
  const env = Runtime.check({ requireAcorn: true });
  const res = { build: +BUILD, tier: TIER, pages: has('--pages'), when: new Date().toISOString(), green: !bad.length && !incomplete, environment: Runtime.record(env, { passed: total.p, failed: total.f, skipped: rows.reduce((a, r) => a + (r.skipped || 0), 0) }), tests: rows };
  const file = path.join(dir, `${BUILD}${TIER === 'quick' ? '' : '-' + TIER}.json`); fs.writeFileSync(file, JSON.stringify(res, null, 1)); console.log('Results written to ' + path.relative(ROOT, file));
  if (prev) { const old = JSON.parse(fs.readFileSync(path.join(dir, prev), 'utf8')), moved = [];
    for (const r of rows) { const o = (old.tests || []).find(x => x.name === r.name && x.kind === r.kind); if (!o || !o.numbers || !r.numbers) continue;
      for (const k of Object.keys(r.numbers)) { const a = o.numbers[k], b = r.numbers[k]; if (a === undefined) continue;
        if (typeof a === 'number' && typeof b === 'number') { if (Math.abs(b - a) > 0.1 * Math.max(1, Math.abs(a))) moved.push(`${r.name} ${k}: ${a} → ${b}`); }
        else if (JSON.stringify(a) !== JSON.stringify(b)) moved.push(`${r.name} ${k}: changed`); } }
    console.log(`Compared with ${prev}: ${moved.length ? moved.length + ' numbers moved more than 10%:\n  ' + moved.join('\n  ') : 'nothing moved more than its tolerance.'}`); }
}
/* 0 complete pass · 1 genuine assertion failure · 2 incomplete or environment mismatch. Failure outranks incompleteness. */
process.exitCode = verdict.code;
