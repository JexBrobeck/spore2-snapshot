'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), {spawnSync} = require('child_process');
const T = require('./lib.js'), Gate = require('./aggregate-gate.js');
const {check, done, Runtime} = T;
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'gr-controls-'));
try {
  const tests = path.join(tmp, 'tests');
  fs.mkdirSync(tests);
  for (const file of ['run.js', 'aggregate-gate.js', 'gate-record.js', 'changed-select.js', 'reference-runtime.js', 'REFERENCE-RUNTIME.json']) fs.copyFileSync(path.join(__dirname, file), path.join(tests, file));
  for (const [file, code] of [
    ['t_climate.js', "console.log('FAIL planted assertion\\n0 passed, 1 failed'); process.exitCode = 1;"],
    ['t_health.js', "console.log('SKIP qualified check\\n0 passed, 0 failed'); process.exitCode = 2;"],
    ['t_saves_model.js', "console.log('0 passed, 0 failed');"]
  ]) fs.writeFileSync(path.join(tests, file), code);
  const run = (...args) => spawnSync(process.execPath, [path.join(tests, 'run.js'), ...args], { cwd: tmp, encoding: 'utf8', timeout: 30000 });
  const mixed = run('--only', 't_climate,t_health');
  check('GR-F3 aggregate shows FAIL and INCOMPLETE and exits 1', mixed.status === 1 && /FAILED \/ INCOMPLETE/.test(mixed.stdout) && /INCOMPLETE model t_health/.test(mixed.stdout));
  for (const args of [['--only'], ['--only',''], ['--only',','], ['--only','unknown-suite'], ['--only','t_climate,unknown-suite'], ['--only','t_climate','--skip','t_climate'], ['--only','t_saves_model']]) {
    const r = run(...args);
    check('GR-F4 rejects ' + JSON.stringify(args), r.status === 2 && /INCOMPLETE/.test(r.stdout) && !/ALL GREEN/.test(r.stdout));
  }
  const control = {status:0, lines:['PASS target'], failed:0};
  const mutant = {status:1, lines:['FAIL target'], failed:1};
  const credit = (a,b) => Gate.mutationCaught(a,b,/^target$/);
  check('GR-F5 credits a matched target failure', credit(control,mutant));
  check('GR-F5 rejects a failing control', !credit({...control,status:1},mutant));
  check('GR-F5 rejects unrelated or containment failure', !credit(control,{...mutant,lines:['FAIL repository containment']}));
  check('GR-F5 rejects a target not executed in control', !credit({...control,lines:['PASS something else']},mutant));
  check('GR-F5 requires the same assertion when a selector matches multiple names',
    !Gate.mutationCaught({...control,lines:['PASS fixture A: target']},{...mutant,lines:['FAIL fixture B: target']},/target$/));
  check('GR-F5 rejects infrastructure exits and crashes', !credit(control,{...mutant,status:2}) && !credit(control,{...mutant,lines:['SyntaxError: broken module']})
    && Gate.childResult({status:1},'SyntaxError',null,false) === 2);
  check('GR-F5 rejects a partial mutant run', !credit(control,{...mutant,skipped:1}));

  const identity = {node:Runtime.REF.node,v8:Runtime.REF.v8,platform:Runtime.REF.platform,arch:Runtime.REF.arch,acorn:null};
  const source = [
    'const T = require(' + JSON.stringify(path.join(__dirname,'lib.js')) + ');',
    'const opts = {identity:' + JSON.stringify(identity) + '};',
    "T.exactWorld('GR-A01 real qualified runtime', () => { throw Error('executed'); }, opts);",
    "T.exactWorld('GR-A04 real qualified runtime', () => { throw Error('executed'); }, opts);",
    "T.check('ordinary check', true); T.done();"
  ].join('\n');
  const r = spawnSync(process.execPath,['-e',source],{encoding:'utf8',timeout:30000});
  check('GR-F8 missing Acorn alone exposes both skipped acceptance checks', r.status === 2 && /SKIP GR-A01/.test(r.stdout)
    && /SKIP GR-A04/.test(r.stdout) && /1 passed, 0 failed/.test(r.stdout) && /"skipped":2/.test(r.stdout));
  const good = {...identity,acorn:Runtime.REF.required_versions.acorn,nodeBinarySha256:'different provenance'};
  check('GR-F7 binary SHA is provenance only', Runtime.check({identity:good}).ok);
  for (const field of ['node','v8','arch','platform','acorn'])
    check('GR-F7 rejects wrong '+field, !Runtime.check({identity:{...good,[field]:'wrong'}}).ok);
} finally { fs.rmSync(tmp, {recursive:true, force:true}); }
done();
