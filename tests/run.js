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
const { spawnSync, execFileSync } = require('child_process'), fs = require('fs'), path = require('path'), os = require('os');
const A = process.argv.slice(2), has = f => A.includes(f), arg = f => { const i = A.indexOf(f); return i >= 0 ? A[i + 1] : null; };
const TIER = has('--stress') ? 'stress' : has('--full') ? 'full' : 'quick', ROOT = path.resolve(__dirname, '..'), BUILD = arg('--build'), ONLY = (arg('--only') || '').split(',').filter(Boolean), SKIP = (arg('--skip') || '').split(',').filter(Boolean);
const MODEL = {
  quick: ['t_loadorder', 't_runner_gate', 't_rendered_frame', 't_saves_model', 't_determinism', 't_health', 't_climate', 'ref_planets', 'knockouts', 't_slices', 't_ledger', 't_peoples', 't_herds', 't_knowhow', 't_succession', 't_towns', 't_shape', 't_spread', 't_wars', 't_tellings', 't_tongues', 't_folk', 't_diplomacy2', 't_names', 't_beliefs2', 't_halfsteps', 't_victory', 't_talk', 't_pace_wars', 't_mind', 't_lineage', 't_lineage_fate', 't_lost_lines', 't_extinct_cause', 't_tomb', 't_vis3d', 't_vis3d_surface', 't_vis3d_surface_render'],
  full: ['t_loadorder', 't_runner_gate', 't_rendered_frame', 't_saves_model', 't_determinism', 't_health', 't_climate', 't_icesea', 'ref_planets', 'knockouts', 't_slices', 't_ledger', 't_peoples', 't_herds', 't_knowhow', 't_succession', 't_towns', 't_shape', 't_spread', 't_wars', 't_tellings', 't_tongues', 't_folk', 't_diplomacy2', 't_names', 't_beliefs2', 't_halfsteps', 't_victory', 't_talk', 't_pace_wars', 't_mind', 't_lineage', 't_lineage_fate', 't_lost_lines', 't_extinct_cause', 't_tomb', 't_env', 't_vis3d', 't_vis3d_surface', 't_vis3d_surface_render'],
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
const selected = (file) => (!ONLY.length || ONLY.some(o => file.includes(o))) && !SKIP.includes(file);
const available = [...MODEL, ...(has('--pages') ? PAGES.map(([name])=>name) : [])];
const failPlan = reason => { console.error('INVALID TEST PLAN: ' + reason); process.exit(2); };
for (const flag of ['--only','--skip','--build']) {
  if (has(flag) && (!arg(flag) || arg(flag).startsWith('--'))) failPlan('missing value for ' + flag);
}
if (has('--only') && !ONLY.length) failPlan('empty --only selection');
for (const token of ONLY) if (!available.some(name => name.includes(token))) failPlan('unmatched --only token: ' + token);
for (const token of SKIP) if (!available.includes(token)) failPlan('unmatched --skip token: ' + token);
if (!available.some(selected)) failPlan('no suites selected after skips');
if (BUILD && !/^\d+$/.test(BUILD)) failPlan('invalid build number');
const resultPath = BUILD && path.join(__dirname,'results',`${BUILD}${TIER === 'quick' ? '' : '-' + TIER}.json`);
if (resultPath && fs.existsSync(resultPath)) failPlan('result already exists: ' + resultPath);
const git = args => execFileSync('git',['-C',ROOT,...args],{encoding:'utf8'}).trim();
const identity = () => ({
  sha:git(['rev-parse','HEAD']),
  status:git(['status','--porcelain','--untracked-files=all']),
  trackedDiffSha256:require('node:crypto').createHash('sha256').update(git(['diff','--no-ext-diff','--binary','HEAD','--'])).digest('hex')
});
const source = identity();
const planned = [
  ...MODEL.filter(selected).map(file=>({kind:'model',file})),
  ...(has('--pages') ? PAGES.filter(([file])=>selected(file)).map(([file,env])=>({kind:'page',file,env})) : [])
];
const coverage = ONLY.length || SKIP.length ? 'selective' : has('--pages') ? 'model-and-page-tier' : 'model-tier';
console.log('TEST_PLAN '+JSON.stringify({tier:TIER,coverage,source,planned,planted:has('--planted')}));

function runOne(kind, file, env, gameDir) {
  const name = file + (env && env.W ? ' (desktop)' : env && env.CPU ? ` (CPU ÷${env.CPU})` : '');
  const t0 = Date.now(), script = kind === 'model' ? [path.join(__dirname, file + '.js')] : [path.join(__dirname, 'serve.js'), path.join(__dirname, file + '.js')];
  if (!fs.existsSync(script[script.length - 1])) { const r = { kind, file, name, executed:false, ok: false, passed: 0, failed: 1, ms: 0, note: 'missing file' }; rows.push(r); return r; }
  const r = spawnSync(process.execPath, script, { cwd: gameDir || ROOT, env: Object.assign({}, process.env, { TIER, GAME: gameDir || ROOT }, env || {}), encoding: 'utf8', timeout: TIER === 'stress' ? 7200e3 : 3000e3, maxBuffer: 64e6 });
  const out = (r.stdout || '') + (r.stderr || '');
  const m = kind === 'page'
    ? [...out.matchAll(/^runner: (\d+) passed, (\d+) failed .+$/gm)].at(-1)
    : [...out.matchAll(/^(\d+) passed, (\d+) failed\r?$/gm)].at(-1);
  const nums = (out.match(/^NUMBERS (.*)$/m) || [])[1];
  const environment = (out.match(/^PAGE_ENV (.*)$/m) || [])[1];
  const pageErr = (out.match(/^page errors: (.*)/m) || [])[1]?.trim();
  const passed = m ? +m[1] : 0, failed = m ? +m[2] : 1;
  const res = {kind,file,name,executed:r.pid>0,passed,failed,ms:Date.now()-t0,
    ok:r.status===0 && !r.error && Number.isSafeInteger(passed) && passed>0 && failed===0 &&
       (kind!=='page' || pageErr==='none'),
    exit:r.status, signal:r.signal, infrastructure:r.error?.code || null,
    fails:out.split('\n').filter(l=>/^FAIL|TEST ERROR/.test(l)).slice(0,8),pageErr};
  try {
    if (nums) res.numbers=JSON.parse(nums);
    if (environment) res.environment=JSON.parse(environment);
  } catch(error) {
    res.ok=false;
    res.fails.push('Malformed structured runner output: '+error.message);
  }
  if (!m) res.fails.push('no result line' + (r.error ? ' (' + r.error.message + ')' : ''), ...out.trim().split('\n').slice(-3));
  if (!gameDir) { rows.push(res); console.log(`${res.ok ? 'ok  ' : 'FAIL'} ${kind.padEnd(5)} ${name.padEnd(26)} ${String(passed).padStart(3)} passed ${String(failed).padStart(2)} failed  ${(res.ms / 1000).toFixed(1)} s`); for (const f of res.fails) console.log('       ' + f); }
  return res;
}
console.log(`Spore 2 tests — ${TIER}${has('--pages') ? ' + pages' : ''}${has('--planted') ? ' + planted defects' : ''}`);
for (const {kind,file,env} of planned) runOne(kind,file,env);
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
    if (!src.includes(d.from)) { rows.push({ kind: 'plant', name: d.name, ok: false, passed: 0, failed: 1, fails: ['the line to break was not found'] }); console.log('FAIL plant ' + d.name + ': the line to break was not found'); continue; }
    fs.writeFileSync(path.join(tmp, d.file), src.split(d.from).join(d.to)); /* every copy of the line */
    const caught = [], infrastructure = [];
    try {
      for (const t of MODEL) {
        const r = spawnSync(process.execPath, [path.join(tmp, 'tests', t + '.js')], { cwd: tmp, env: Object.assign({}, process.env, { TIER: 'quick', GAME: tmp }), encoding: 'utf8', timeout: 900e3 });
        const out = (r.stdout || '') + (r.stderr || '');
        const verdict = [...out.matchAll(/^(\d+) passed, (\d+) failed\r?$/gm)].at(-1);
        if (!r.error && r.status === 1 && verdict && Number(verdict[2]) > 0 && /^FAIL/m.test(out)) caught.push(t);
        else if (r.error || r.status !== 0 || !verdict || !Number(verdict[1]) || Number(verdict[2])) infrastructure.push({suite:t,exit:r.status,signal:r.signal,error:r.error?.message,tail:out.trim().split('\n').slice(-5)});
      }
      const ok = caught.length > 0 && infrastructure.length === 0;
      const fails = [...(caught.length ? [] : ['no test noticed']), ...infrastructure.map(e=>e.suite+': non-verdict child result')];
      rows.push({kind:'plant',name:d.name,ok,passed:ok?1:0,failed:ok?0:1,fails,caught,infrastructure});
      console.log('PLANT_RESULT '+JSON.stringify(rows.at(-1)));
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  }
}
// ---- table, results file, comparison ----
const total = rows.reduce((a, r) => ({ p: a.p + (r.passed || 0), f: a.f + (r.failed || 0) }), { p: 0, f: 0 }), bad = rows.filter(r => !r.ok);
console.log('\n' + 'Test'.padEnd(34) + 'Result  Passed Failed  Time');
for (const r of rows) console.log(`${(r.kind + ' ' + r.name).padEnd(34)}${(r.ok ? 'ok' : 'FAIL').padEnd(8)}${String(r.passed || 0).padStart(6)} ${String(r.failed || 0).padStart(6)}  ${r.ms ? (r.ms / 1000).toFixed(1) + ' s' : ''}`);
const after = identity();
const sourceStable = source.sha===after.sha && source.status===after.status && source.trackedDiffSha256===after.trackedDiffSha256;
const executed = rows.filter(r=>r.executed).length;
const complete = executed===planned.length && sourceStable;
console.log('TEST_COVERAGE '+JSON.stringify({coverage,planned:planned.length,executed,complete,sourceStable,after}));
console.log(`\n${bad.length || !complete ? 'FAILED' : coverage==='selective' ? 'SELECTION GREEN' : 'ALL GREEN'}: ${rows.length - bad.length} of ${rows.length} tests, ${total.p} checks passed, ${total.f} failed.`);
if (BUILD) {
  const dir = path.join(__dirname, 'results'); fs.mkdirSync(dir, { recursive: true });
  const prev = fs.readdirSync(dir).filter(f => /^\d+(-\w+)?\.json$/.test(f) && parseInt(f) < +BUILD).sort((a, b) => parseInt(b) - parseInt(a))[0];
  const res = { sha:source.sha, source, after, sourceStable, coverage, planned, executed, complete, selection:{only:ONLY,skip:SKIP}, build: +BUILD, tier: TIER, pages: has('--pages'), when: new Date().toISOString(), green: !bad.length && complete, tests: rows };
  const file = path.join(dir, `${BUILD}${TIER === 'quick' ? '' : '-' + TIER}.json`); fs.writeFileSync(file, JSON.stringify(res, null, 1), {flag:'wx'}); console.log('Results written to ' + path.relative(ROOT, file));
  if (prev) { const old = JSON.parse(fs.readFileSync(path.join(dir, prev), 'utf8')), moved = [];
    for (const r of rows) { const o = (old.tests || []).find(x => x.name === r.name && x.kind === r.kind); if (!o || !o.numbers || !r.numbers) continue;
      for (const k of Object.keys(r.numbers)) { const a = o.numbers[k], b = r.numbers[k]; if (a === undefined) continue;
        if (typeof a === 'number' && typeof b === 'number') { if (Math.abs(b - a) > 0.1 * Math.max(1, Math.abs(a))) moved.push(`${r.name} ${k}: ${a} → ${b}`); }
        else if (JSON.stringify(a) !== JSON.stringify(b)) moved.push(`${r.name} ${k}: changed`); } }
    console.log(`Compared with ${prev}: ${moved.length ? moved.length + ' numbers moved more than 10%:\n  ' + moved.join('\n  ') : 'nothing moved more than its tolerance.'}`); }
}
process.exitCode = bad.length || !complete ? 1 : 0;
