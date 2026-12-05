// TEST-CHANGED-001: the --changed selector (tests/changed-select.js) and the dependency tracker (tests/dep-tracker.js).
// 1. Decision rules, fail-closed cases first (CHG-03): no/unreadable manifest, format, tier, runtime, stale commit,
//    deleted or renamed files, gate machinery, missing entry, non-pass entry, untracked child.
// 2. Selection: a change to a recorded file, a copied tree or a listed directory selects; an unrelated change skips.
// 3. The tracker on a real child: records require, readFileSync, copyFileSync and readdirSync inside the repository,
//    ignores files outside it, and marks a child it cannot follow.
// 4. Planted changes (CHG-05): for each planted defect in run.js, a change to its file selects its suite under the
//    committed manifest, if one exists for this tier and runtime.
const { check, done, GAME, Runtime } = require('./lib.js');
const fs = require('fs'), path = require('path'), os = require('os'), { spawnSync } = require('child_process');
const C = require(path.join(GAME, 'tests', 'changed-select.js'));
const id = Runtime.identity(), runtime = Object.fromEntries(C.ID_FIELDS.map(k => [k, id[k]]));
const suites = ['t_a', 't_b', 't_c', 't_d'];
const base = () => ({ format: C.FORMAT, commit: 'abc', tier: 'full', runtime: { ...runtime }, suites: {
  t_a: { status: 'pass', files: ['tests/t_a.js', 'tests/lib.js', 'sim.js'], dirs: [], untracked: [] },
  t_b: { status: 'pass', files: ['tests/t_b.js', 'saves.js', 'tests/fixtures/**'], dirs: ['tests/fixtures'], untracked: [] },
  t_c: { status: 'pass', files: ['tests/t_c.js', 'index.html'], dirs: [''], untracked: [] },
  t_d: { status: 'pass', files: ['tests/t_d.js', 'ui.js'], dirs: [], untracked: [] } } });
const sel = (over, changed) => C.select(Object.assign({ manifest: base(), suites, changed, runtime, ancestor: true, tier: 'full' }, over));
const runs = r => r.run.map(x => x.name).join(','), M = p => ({ status: 'M', path: p });

/* 1. fail closed */
const fullCase = (name, r, re) => check(name, r.full && r.run.length === suites.length && r.skip.length === 0 && re.test(r.reason), 'full run: ' + re, r.reason);
fullCase('no manifest → full run', sel({ manifest: null }, [M('ui.js')]), /no dependency manifest/);
fullCase('unreadable manifest → full run', sel({ manifest: null, manifestError: 'manifest unreadable: x' }, [M('ui.js')]), /unreadable/);
fullCase('other format → full run', sel({ manifest: { ...base(), format: 99 } }, [M('ui.js')]), /format/);
fullCase('other tier → full run', sel({ tier: 'quick' }, [M('ui.js')]), /tier/);
for (const k of C.ID_FIELDS) fullCase(`runtime ${k} differs → full run`, sel({ runtime: { ...runtime, [k]: 'other' } }, [M('ui.js')]), new RegExp('runtime ' + k));
fullCase('manifest commit not an ancestor → full run', sel({ ancestor: false }, [M('ui.js')]), /not an ancestor/);
fullCase('deleted file → full run', sel({}, [{ status: 'D', path: 'notes.txt' }]), /deleted or renamed/);
fullCase('renamed file → full run', sel({}, C.parseNameStatus('R100\told.js\tnew.js')), /deleted or renamed/);
for (const f of C.INFRA) fullCase('gate machinery ' + f + ' → full run', sel({}, [M(f)]), /gate machinery/);
{ const m = base(); delete m.suites.t_d; const r = sel({ manifest: m }, [M('README.md')]);
  check('suite missing from the manifest runs', runs(r) === 't_d' && /no manifest entry/.test(r.run[0].reason), 't_d (no manifest entry)', runs(r) + ' ' + (r.run[0] || {}).reason); }
for (const st of ['fail', 'incomplete', 'untracked']) { const m = base(); m.suites.t_d.status = st; const r = sel({ manifest: m }, [M('README.md')]);
  check(`suite recorded as ${st} runs`, runs(r) === 't_d', 't_d', runs(r)); }
{ const m = base(); m.suites.t_d.untracked = ['spawnSync git']; const r = sel({ manifest: m }, [M('README.md')]);
  check('suite with an untracked child runs', runs(r) === 't_d' && /cannot follow/.test(r.run[0].reason), 't_d', runs(r)); }
{ const m = base(); m.suites.t_d.files = []; const r = sel({ manifest: m }, [M('README.md')]);
  check('suite with no recorded files runs', runs(r) === 't_d', 't_d', runs(r)); }

/* 2. selection */
{ const r = sel({}, [M('sim.js')]); check('sim.js change selects only t_a', runs(r) === 't_a' && r.skip.length === 3 && !r.full, 't_a; 3 skipped', runs(r) + '; ' + r.skip.length + ' skipped'); }
{ const r = sel({}, [M('tests/t_d.js')]); check('suite file change selects that suite', runs(r) === 't_d', 't_d', runs(r)); }
{ const r = sel({}, [{ status: 'A', path: 'tests/fixtures/new.s2w.txt' }]); check('new fixture selects the suite that copies/lists fixtures', runs(r) === 't_b', 't_b', runs(r)); }
{ const r = sel({}, [{ status: '?', path: 'newscript.js' }]); check('new root file selects the suite that lists the root', runs(r) === 't_c', 't_c', runs(r)); }
{ const r = sel({}, [M('README.md')]); check('editing an existing root file does not select a suite that only lists the root', runs(r) === '', 'none', runs(r) || 'none'); }
{ const r = sel({}, [M('AI-COLLABORATION/notes.md')]); check('unrelated change skips every suite, each with a reason', r.run.length === 0 && r.skip.length === 4 && r.skip.every(s => s.reason), '0 run, 4 skipped', r.run.length + ' run, ' + r.skip.length + ' skipped'); }
{ const r = sel({}, [M('sim.js'), M('ui.js')]); check('two changes select the union', runs(r) === 't_a,t_d', 't_a,t_d', runs(r)); }
check('name-status parsing keeps both sides of a rename', JSON.stringify(C.parseNameStatus('R090\ta.js\tb.js\nM\tc.js').map(c => c.status[0] + c.path)) === JSON.stringify(['Rb.js', 'Da.js', 'Mc.js']), 'Rb.js,Da.js,Mc.js', C.parseNameStatus('R090\ta.js\tb.js\nM\tc.js').map(c => c.status[0] + c.path).join(','));

/* 3. the tracker on a real child process */
{
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'spore2-tchanged-')), out = path.join(tmp, 'rec.jsonl'), outside = path.join(tmp, 'outside.txt');
  fs.writeFileSync(outside, 'x');
  const kid = path.join(tmp, 'kid.js');
  fs.writeFileSync(kid, `const fs=require('fs'),path=require('path'),G=${JSON.stringify(GAME)};
require(path.join(G,'saves.js'));fs.readFileSync(path.join(G,'index.html'));fs.readdirSync(path.join(G,'tests','fixtures'));
fs.copyFileSync(path.join(G,'ui.js'),path.join(${JSON.stringify(tmp)},'ui-copy.js'));fs.readFileSync(${JSON.stringify(outside)});
require('child_process').spawnSync('git',['--version']);`);
  const tracker = path.join(GAME, 'tests', 'dep-tracker.js');
  const r = spawnSync(process.execPath, [kid], { env: Object.assign({}, process.env, { NODE_OPTIONS: '--require ' + JSON.stringify(tracker), DEPS_ROOT: GAME, DEPS_OUT: out }), encoding: 'utf8' });
  let rec = { files: [], dirs: [], untracked: [], processes: 0 };
  try { rec = C.mergeRecords(fs.readFileSync(out, 'utf8').split('\n')); } catch (e) {}
  check('tracked child exited cleanly', r.status === 0, 0, r.status + ' ' + (r.stderr || '').slice(0, 120));
  check('tracker records require()', rec.files.includes('saves.js'), 'saves.js', rec.files.join(','));
  check('tracker records readFileSync', rec.files.includes('index.html'), 'index.html', rec.files.join(','));
  check('tracker records copyFileSync source', rec.files.includes('ui.js'), 'ui.js', rec.files.join(','));
  check('tracker records directory listings', rec.dirs.includes('tests/fixtures'), 'tests/fixtures', rec.dirs.join(','));
  check('tracker ignores files outside the repository', !rec.files.some(f => f.includes('outside') || f.startsWith('..')), 'none outside', rec.files.filter(f => f.includes('outside')).join(',') || 'none');
  check('tracker marks a child it cannot follow', rec.untracked.some(u => /spawnSync git/.test(u)), 'spawnSync git', rec.untracked.join(','));
  fs.rmSync(tmp, { recursive: true, force: true });
}

/* 4. planted changes against the committed manifest (CHG-05) */
{
  const { manifest } = C.loadManifest(GAME), runSrc = fs.readFileSync(path.join(GAME, 'tests', 'run.js'), 'utf8');
  const defects = [...runSrc.matchAll(/suite: '([\w]+)'[^}]*?file: '([\w.]+)'/g)].map(m => ({ suite: m[1], file: m[2] }));
  check('planted defects found in run.js', defects.length >= 4, '≥ 4', defects.length);
  const usable = manifest && manifest.format === C.FORMAT && C.ID_FIELDS.every(k => String(manifest.runtime[k]) === String(runtime[k]));
  if (!usable) console.log('NOTE planted-change selection against the committed manifest not checked: ' + (manifest ? 'manifest runtime differs from this runtime' : 'no manifest yet'));
  else for (const d of defects) {
    const r = C.select({ manifest, suites: Object.keys(manifest.suites), changed: [M(d.file)], runtime, ancestor: true, tier: manifest.tier });
    check(`planted change to ${d.file} selects ${d.suite}`, r.run.some(x => x.name === d.suite), d.suite + ' selected', runs(r) || 'none');
  }
  if (usable) for (const [name, e] of Object.entries(manifest.suites)) if (e.status === 'pass' && !e.untracked.length)
    check(`manifest: ${name} recorded its own file`, e.files.includes('tests/' + name + '.js'), 'tests/' + name + '.js', e.files.length + ' files');
}
done();
