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
const Gate = require('./aggregate-gate.js');
const Record = require('./gate-record.js');
const A = process.argv.slice(2), has = f => A.includes(f), arg = f => { const i = A.indexOf(f); return i >= 0 ? A[i + 1] : null; };
const TIER = has('--stress') ? 'stress' : has('--full') ? 'full' : 'quick', ROOT = path.resolve(__dirname, '..'), BUILD = arg('--build'), ONLY = (arg('--only') || '').split(',').map(s => s.trim()).filter(Boolean), SKIP = (arg('--skip') || '').split(',').filter(Boolean);
// Keep the existing process boundary and gate for each life assertion suite.
const SHORE = ['shore-geometry', 'region', 'nursery', 'maintenance'];
const LIFE = [...SHORE, 'reservation', 'layer', 'inheritance', 'habitat-check', 'pack', 'skin', 'stream'];
const lifeName = name => 'life-slice-1/' + name;
const lifeFiles = new Map(LIFE.map(name => [lifeName(name), lifeName(name) + (name === 'maintenance' ? '.cjs' : '.mjs')]));
const MODEL = {
  quick: [...SHORE.map(lifeName), 't_loadorder', 't_runner_gate', 't_gate_record', 't_rendered_frame', 't_saves_model', 't_determinism', 't_health', 't_climate', 'ref_planets', 'knockouts', 't_slices', 't_ledger', 't_peoples', 't_herds', 't_knowhow', 't_succession', 't_towns', 't_shape', 't_spread', 't_wars', 't_tellings', 't_tongues', 't_folk', 't_diplomacy2', 't_names', 't_beliefs2', 't_halfsteps', 't_victory', 't_talk', 't_teach_progress', 't_watch_purity', 't_pace_wars', 't_mind', 't_lineage', 't_lineage_fate', 't_lost_lines', 't_extinct_cause', 't_tomb', 't_vis3d', 't_vis3d_globe', 't_vis3d_world', 't_vis3d_surface', 't_t45_plant_growth', 't_t45_plants_layer', 't_rivers_layer', 't_vis3d_surface_render', 't_t41_clock'],
  full: [...lifeFiles.keys(), 't_loadorder', 't_runner_gate', 't_gate_record', 't_gate_runtime', 't_gate_runtime_controls', 't_rendered_frame', 't_saves_model', 't_determinism', 't_health', 't_climate', 't_icesea', 'ref_planets', 'knockouts', 't_slices', 't_ledger', 't_peoples', 't_herds', 't_knowhow', 't_succession', 't_towns', 't_shape', 't_spread', 't_wars', 't_tellings', 't_tongues', 't_folk', 't_diplomacy2', 't_names', 't_beliefs2', 't_halfsteps', 't_victory', 't_talk', 't_teach_progress', 't_watch_purity', 't_pace_wars', 't_mind', 't_lineage', 't_lineage_fate', 't_lost_lines', 't_extinct_cause', 't_tomb', 't_env', 't_vis3d', 't_vis3d_globe', 't_vis3d_world', 't_vis3d_surface', 't_t45_plant_growth', 't_t45_plants_layer', 't_rivers_layer', 't_vis3d_surface_render', 't_t41_clock'],
  stress: ['t_loadorder', 't_saves_model', 't_determinism', 't_health', 't_climate', 't_icesea', 'ref_planets', 'knockouts']
}[TIER];
/* T78: every page test names ?flat in its entry. ?flat keeps the old flat Map start when step 4 flips the default to
   3D; only step 4's v_3d_default runs without ?flat, since it checks the 3D start itself. ?nostart stays beside ?flat
   where the entry used the runner's default query; an entry with Q '' (the production URL) gets ?flat alone. */
const flat = (env = {}) => Object.assign({}, env, { Q: env.Q === '' ? '?flat' : (env.Q ? env.Q + '&flat' : '?flat&nostart') });
/* page tests: [file, env]; desktop runs carry W/H */
const D = { W: '1400', H: '850' };
const PAGES = {
  quick: [['v_smoke', flat()], ['v_saves', flat()], ['v_save_safety', flat()], ['v_save_safety_recovery', flat()], ['v_watch', flat()], ['v_frame3', flat()], ['v_story', flat()], ['v_ledger', flat()], ['v_shape', flat()], ['v_tellings', flat()], ['v_advice', flat()], ['v_folk', flat()], ['v_know', flat()], ['v_market', flat()], ['v_units', flat()]],
  full: [['v_smoke', flat()], ['v_clock', flat()], ['v_watch', flat()], ['v_watch_purity', flat()], ['v_saves', flat()], ['v_save_safety', flat()], ['v_save_safety_recovery', flat()], ['v_recovery_stale', flat()], ['v_gate53', flat()], ['v_edio', flat()], ['v_editor', flat()], ['v_frame3', flat()], ['v_panel', flat()], ['v_b47', flat()], ['v_b48', flat({ Q: '' })], ['v_ground', flat()], ['v_startload', flat()], ['v_minimap', flat()], ['v_fixtures', flat()], ['v_lab', flat()], ['v_story', flat()], ['v_goals', flat()], ['v_ledger', flat()], ['v_shape', flat()], ['v_tellings', flat()], ['v_advice', flat()], ['v_folk', flat()], ['v_know', flat()], ['v_market', flat()], ['v_units', flat()],
    ['v_frame3', flat(D)], ['v_saves', flat(D)], ['v_save_safety', flat(D)], ['v_save_safety_recovery', flat(D)], ['v_recovery_stale', flat(D)], ['v_continue', flat()], ['v_continue', flat(D)], ['v_edio', flat(D)], ['v_lab', flat(D)], ['v_story', flat(D)], ['v_goals', flat(D)], ['v_ledger', flat(D)], ['v_shape', flat(D)], ['v_tellings', flat(D)], ['v_xss', flat()], ['v_danger_guard', flat()], ['v_danger_guard', flat(D)], ['v_battle_watch', flat()], ['v_battle_watch', flat(D)], ['v_stepclock', flat()], ['v_3d', flat()], ['v_3d_loss', flat()], ['v_3d', flat(D)], ['v_3d_globe', flat()], ['v_3d_globe', flat(D)], ['v_3d_world', flat()], ['v_3d_world', flat(D)], ['v_3d_default'], ['v_3d_default', D], ['v_3d_tray_zoom', flat({ W: '390', H: '844' })], ['v_3d_surface', flat()], ['v_3d_surface', flat(D)], ['s1_seam', flat()], ['v_l09', flat()],
    ['v_ssa_guard', flat()], ['v_ssa_guard', flat(D)], ['v_ssa_st', flat()], ['v_ssa_st', flat(D)], ['v_visual005_r3', flat()], ['v_visual005_r3', flat(D)], ['v_t41_w1', flat(D)], ['v_t41_w2', flat()], ['v_t28_journal', flat()], ['ls_journal', flat()], ['ls_journal', flat(D)], ['ls_authority_scope', flat()], ['ls_authority_scope', flat(D)]], /* CLAUDE-R364 part 3: both oracle exports also run at the desktop size, so LIMITATIONS v7 L7-19 can close */ /* DIR-D273: the oracle's in-page exports run with no module scope */ /* SYSTEM-STEP-ATOMICITY-001 qualification (DIR-D225): refusal guard, CAL/ST-13/14/18/19 */
  stress: [['v_soak', flat()], ['v_rate', flat()], ['v_clock', flat({ CPU: '4' })], ['v_bench', flat({ CPU: '4' })], ['v_bench', flat(Object.assign({ CPU: '4' }, D))], ['v_fixtures', flat({ TIER: 'stress' })]]
}[TIER];
const rows = [];
const selected = name => !SKIP.includes(name) && (!ONLY.length || ONLY.some(term => name.includes(term)));
const candidates = [...MODEL, ...(has('--pages') ? PAGES.map(([name]) => name) : [])].filter(name => !SKIP.includes(name));
if (has('--only') && (!ONLY.length || ONLY.some(term => !candidates.some(name => name.includes(term))))) {
  console.log('INCOMPLETE: --only must select suites in this tier after --skip.');
  process.exit(Runtime.EXIT.incomplete);
}
const pages = has('--pages'), gate = Record.gateType(pages);
function suiteInfo(kind, file, env) {
  const options = { ...process.env, TIER, ...env };
  const variant = { tier: options.TIER };
  let name = file;
  if (kind === 'page') {
    Object.assign(variant, { W: +options.W || 400, H: +options.H || 850, CPU: options.CPU || null,
      RAF: options.RAF || null, Q: options.Q ?? '?nostart',
      CHROME_PATH: options.CHROME_PATH || null, CHROME_ARGS: options.CHROME_ARGS || null });
    const modifiers = [variant.W >= 700 ? 'desktop' : '', variant.CPU ? 'CPU ÷' + variant.CPU : ''].filter(Boolean);
    if (modifiers.length) name += ' (' + modifiers.join(', ') + ')';
  }
  return {kind, file, name, variant};
}
const requestedSuites = [
  ...MODEL.filter(selected).map(file => suiteInfo('model', file)),
  ...(pages ? PAGES.filter(([file]) => selected(file)).map(([file, env]) => suiteInfo('page', file, env)) : [])
];
const resultDir = path.join(__dirname, 'results');
if (has('--build') && (!/^[1-9]\d*$/.test(BUILD || '') || !Number.isSafeInteger(+BUILD))) {
  console.log('INCOMPLETE: --build requires a positive integer.');
  process.exit(Runtime.EXIT.incomplete);
}
const resultFile = BUILD && path.join(resultDir, BUILD + (TIER === 'quick' ? '' : '-' + TIER) + '.json');
if (resultFile && fs.existsSync(resultFile)) {
  console.log('INCOMPLETE: result already exists. Use a new build number.');
  process.exit(Runtime.EXIT.incomplete);
}
let origin;
if (BUILD) {
  try { origin = Record.source(ROOT); }
  catch (error) {
    console.log('INCOMPLETE: could not determine source provenance for --build. ' + error.message);
    process.exit(Runtime.EXIT.incomplete);
  }
}
const statusLabel = row => row.ok ? 'ok' : row.status === Runtime.EXIT.incomplete ? 'INCOMPLETE' : 'FAIL';
function runOne(kind, file, env, gameDir) {
  const info = suiteInfo(kind, file, env), { name } = info;
  if (!selected(file)) return null;
  const t0 = Date.now(), script = kind === 'model' && lifeFiles.has(file)
    ? [path.join(__dirname, 'life-slice-1/model.mjs'), path.join(__dirname, lifeFiles.get(file))]
    : kind === 'model' ? [path.join(__dirname, file + '.js')] : [path.join(__dirname, 'serve.js'), path.join(__dirname, file + '.js')];
  if (!fs.existsSync(script[script.length - 1])) {
    const r = { ...info, ok: false, passed: 0, failed: 0, status: Runtime.EXIT.incomplete, ms: 0, fails: ['missing file'] };
    if (!gameDir) rows.push(r);
    return r;
  }
  const r = spawnSync(process.execPath, script, { cwd: gameDir || ROOT, env: Object.assign({}, process.env, { TIER, GAME: gameDir || ROOT }, env || {}), encoding: 'utf8', timeout: TIER === 'stress' ? 7200e3 : 3000e3, maxBuffer: 64e6 });
  const out = (r.stdout || '') + (r.stderr || ''), m = out.match(/(\d+) passed, (\d+) failed(?![\s\S]*\d+ passed, \d+ failed)/), nums = (out.match(/^NUMBERS (.*)$/m) || [])[1];
  const pageErr = (out.match(/page errors: (.*)/) || [])[1];
  const passed = m ? +m[1] : 0, failed = m ? +m[2] : 0;
  const skips = out.split('\n').filter(l => /^SKIP /.test(l));
  const envLine = (out.match(/^ENV-MISMATCH .*$/m) || [null])[0];
  const envMismatch = envLine ? Runtime.parseEnvLine(envLine) : null;
  const status = Gate.childResult(r, out, m ? { passed, failed } : null, pageErr && pageErr !== 'none');
  const lines = out.split(/\r?\n/);
  const res = { ...info, passed, failed, skipped: skips.length, status, ms: Date.now() - t0, ok: status === Runtime.EXIT.pass, numbers: nums ? JSON.parse(nums) : undefined, environment: (envMismatch && envMismatch.environment) || Runtime.identity(), envMismatch, executed: { passed, failed }, fails: lines.filter(l => /^FAIL|TEST ERROR|^SKIP /.test(l)).slice(0, 8), pageErr };
  if (!m) res.fails.push('no result line' + (r.error ? ' (' + r.error.message + ')' : ''), ...out.trim().split('\n').slice(-3));
  if (envMismatch) res.fails.push('ENV-MISMATCH: ' + JSON.stringify(envMismatch));
  else if (status === Runtime.EXIT.incomplete) res.fails.push('INCOMPLETE: child exit ' + r.status);
  if (gameDir) res.lines = lines;
  else { rows.push(res); console.log(`${statusLabel(res)} ${kind.padEnd(5)} ${name.padEnd(26)} ${String(passed).padStart(3)} passed ${String(failed).padStart(2)} failed  ${(res.ms / 1000).toFixed(1)} s`); for (const f of res.fails) console.log('       ' + f); }
  return res;
}
const RUN_ENV = Runtime.check();
console.log(`Spore 2 tests — ${TIER}${has('--pages') ? ' + pages' : ''}${has('--planted') ? ' + planted defects' : ''}`);
console.log('Environment: ' + JSON.stringify({ ...RUN_ENV.environment, qualified: RUN_ENV.ok, mismatch: RUN_ENV.ok ? null : RUN_ENV.reasons.join('; ') }));
for (const t of MODEL) runOne('model', t);
if (has('--pages')) for (const [f, env] of PAGES) runOne('page', f, env);
// ---- planted defects: each must make at least one model check fail ----
if (has('--planted')) {
  const DEFECTS = [
    { name: 'yearly mean temperature halved', suite: 't_climate', assertion: /global mean temperature$/, file: 'sim.js', from: 'this.Tmean[k] = this._accT[k] / STEPS_PER_YEAR;', to: 'this.Tmean[k] = this._accT[k] / STEPS_PER_YEAR / 2;' },
    { name: 'a restored planet forgets its waiting year work', suite: 't_slices', assertion: /load → carry on = straight run$/, file: 'sim.js', from: '      q._resumeJob();\n', to: '      q._job = null; q._jd = null;\n' },
    { name: 'a lineage cover can pass 1', suite: 't_health', assertion: /still healthy after .* years$/, file: 'sim.js', from: '                if (v < 1e-4) v = 0;\n                c[k] = v;', to: '                if (v < 1e-4) v = 0;\n                c[k] = v * 1.6;' },
    { name: 'saves drop typed arrays', suite: 't_saves_model', assertion: /^Large typed arrays survive serialization$/, file: 'saves.js', from: "if (ArrayBuffer.isView(v)) { const t = TA[v.constructor.name]; if (!t) return { $u: 1 };", to: "if (ArrayBuffer.isView(v)) { const t = TA[v.constructor.name]; if (!t || v.length > 5000) return { $u: 1 };" }
  ];
  for (const d of DEFECTS.filter(d => selected(d.suite))) {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'spore2-defect-'));
    for (const f of fs.readdirSync(ROOT)) if (/\.(js|html|css)$/.test(f)) fs.copyFileSync(path.join(ROOT, f), path.join(tmp, f));
    fs.mkdirSync(path.join(tmp, 'tests')); for (const f of fs.readdirSync(__dirname)) { const s = path.join(__dirname, f); if (fs.statSync(s).isFile()) fs.copyFileSync(s, path.join(tmp, 'tests', f)); }
    fs.mkdirSync(path.join(tmp, 'tests', 'fixtures')); for (const f of fs.readdirSync(path.join(__dirname, 'fixtures'))) fs.copyFileSync(path.join(__dirname, 'fixtures', f), path.join(tmp, 'tests', 'fixtures', f));
    try {
      const file = path.join(tmp, d.file);
      const src = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
      if (!src.includes(d.from)) {
        rows.push({ kind: 'plant', name: d.name, ok: false, status: Runtime.EXIT.incomplete });
        console.log('INCOMPLETE plant ' + d.name + ': the line to break was not found');
        continue;
      }
      fs.writeFileSync(file, src);
      const control = runOne('model', d.suite, { TIER: 'quick' }, tmp);
      fs.writeFileSync(file, src.split(d.from).join(d.to));
      const mutant = runOne('model', d.suite, { TIER: 'quick' }, tmp);
      const ok = Gate.mutationCaught(control, mutant, d.assertion);
      const incomplete = control.status !== Runtime.EXIT.pass || mutant.status === Runtime.EXIT.incomplete || mutant.skipped || mutant.envMismatch;
      const status = ok ? Runtime.EXIT.pass : incomplete ? Runtime.EXIT.incomplete : Runtime.EXIT.fail;
      rows.push({ kind: 'plant', name: d.name, ok, status, passed: ok ? 1 : 0, failed: status === Runtime.EXIT.fail ? 1 : 0,
        control: control.status, mutant: mutant.status, fails: mutant.fails });
      console.log(statusLabel({ ok, status }) + ' plant ' + d.name + ': control ' + control.status + ', mutant ' + mutant.status);
      for (const line of mutant.fails) console.log('       ' + line);
    } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
  }
}
// ---- table, results file, comparison ----
const total = rows.reduce((a, r) => ({ p: a.p + (r.passed || 0), f: a.f + (r.failed || 0) }), { p: 0, f: 0 }), bad = rows.filter(r => !r.ok), verdict = Gate.aggregate(rows);
console.log('\n' + 'Test'.padEnd(34) + 'Result  Passed Failed  Time');
for (const r of rows) console.log(`${(r.kind + ' ' + r.name).padEnd(34)}${statusLabel(r).padEnd(12)}${String(r.passed || 0).padStart(6)} ${String(r.failed || 0).padStart(6)}  ${r.ms ? (r.ms / 1000).toFixed(1) + ' s' : ''}`);
console.log(`\n${verdict.label}: ${rows.length - bad.length} of ${rows.length} tests, ${total.p} checks passed, ${total.f} failed, ${rows.reduce((a, r) => a + (r.skipped || 0), 0)} skipped.`);
if (BUILD) {
  fs.mkdirSync(resultDir, { recursive: true });
  const env = Runtime.check();
  const comparison = Record.compareResults(resultDir, +BUILD, TIER, gate, rows);
  const executedSuites = rows.filter(row => row.kind !== 'plant' && (row.passed > 0 || row.failed > 0)).map(row => Record.suite(row, TIER));
  const res = { build: +BUILD, ...origin, gate, tier: TIER, pages, when: new Date().toISOString(), green: verdict.status === Runtime.EXIT.pass,
    requestedSuites, executedSuites, selection: { only: ONLY, skip: SKIP, planted: has('--planted') }, comparison,
    environment: Runtime.record(env, { passed: total.p, failed: total.f, skipped: rows.reduce((a, r) => a + (r.skipped || 0), 0) }), tests: rows };
  try { fs.writeFileSync(resultFile, JSON.stringify(res, null, 1), { flag: 'wx' }); }
  catch (error) {
    if (error.code !== 'EEXIST') throw error;
    console.log('INCOMPLETE: result was created by another run. Use a new build number.');
    process.exit(verdict.failed ? Runtime.EXIT.fail : Runtime.EXIT.incomplete);
  }
  console.log('Results written to ' + path.relative(ROOT, resultFile));
  if (comparison.status === 'compared') {
    console.log(`Compared ${comparison.compared} fields with ${comparison.file}: ${comparison.moved.length
      ? comparison.moved.length + ' moved past tolerance:\n  ' + comparison.moved.join('\n  ') : 'none moved past tolerance.'}`);
  } else if (comparison.file) console.log('Comparison skipped: no overlapping measurement fields in ' + comparison.file);
  else console.log('Comparison skipped: no previous record for this tier and gate.');
}
/* 0 complete pass · 1 genuine assertion failure · 2 incomplete or environment mismatch */
process.exitCode = verdict.status;
