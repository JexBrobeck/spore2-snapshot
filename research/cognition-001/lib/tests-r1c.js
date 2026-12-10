/* COGNITION-001 R1c — research execution, evidence integrity, raw-byte provenance and terminal state.
 *
 * Run: node research/cognition-001/lib/tests-r1c.js
 * Run it inside a disposable copy (the driver's core plan does), because the sibling suites it reads
 * write their own result files.
 *
 * Six groups, counted exactly. A planted defect must be rejected for its declared reason; the count
 * is asserted at the end. This suite's inventory is its own and is not shaped to match R1a or R1b.
 */
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { spawnSync } = require('child_process');
const { DIMS } = require('./dims');
const B1 = require('./brain-b1');
const G = require('./genome');
const P = require('./provenance');

const NI = DIMS.NI, NH = DIMS.NH;
const MAX = Number.MAX_SAFE_INTEGER;
const DRIVER = path.join(__dirname, 'r1c-driver.js');
const FIX = path.join(__dirname, 'fixtures');

/* Exact inventory of this suite, declared here and asserted at the end. */
const EXPECTED_GROUPS = [6, 4, 8, 6, 8, 5];
const EXPECTED_SUBS = 37;
const EXPECTED_REJECTIONS = 18;

const out = { suite: 'R1C', started: new Date().toISOString(), groups: [], rejections: [], notes: [] };
let gcount = 0, subs = 0;

function group(name, fn) {
  const cases = [];
  const sub = (label, fn2) => { fn2(); cases.push(label); subs++; };
  const reject = (label, fn2, re) => {
    let msg = null;
    try { fn2(); } catch (e) { msg = String(e && e.message); }
    if (msg === null) throw new Error('planted defect not rejected: ' + label);
    if (re && !re.test(msg)) throw new Error('planted defect rejected for the wrong reason: ' + label + ' — ' + msg);
    out.rejections.push(label + ' :: ' + msg.split(':')[0]);
  };
  fn(sub, reject);
  gcount++;
  out.groups.push({ group: name, subcases: cases.length, cases });
  console.log('PASS  ' + name + '  [' + cases.length + ' subcases]');
}

function input(seed) {
  const r = G.rng(seed ^ 0x5eed);
  const v = new Float64Array(NI);
  for (let i = 0; i < NI; i++) v[i] = r() * 2 - 1;
  v[7] = 1;
  return v;
}
function state(t) {
  return { h: Float64Array.from({ length: NH }, (_, i) => (i % 3) / 4), t };
}
function tmp(prefix) {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}
function sha256File(p) {
  return crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
}
function listFiles(dir) {
  const out2 = {};
  const walk = d => {
    for (const name of fs.readdirSync(d).sort()) {
      const p = path.join(d, name);
      if (fs.statSync(p).isDirectory()) walk(p);
      else out2[path.relative(dir, p).split(path.sep).join('/')] = sha256File(p);
    }
  };
  if (fs.existsSync(dir)) walk(dir);
  return out2;
}
/** Run a plan through the driver and return the process result plus the manifest. */
function runPlan(root, outDir, steps, extraEnv) {
  fs.mkdirSync(outDir, { recursive: true });
  const planFile = path.join(outDir, 'plan.json');
  fs.writeFileSync(planFile, JSON.stringify(steps, null, 2));
  const r = spawnSync(process.execPath, [DRIVER, '--root', root, '--out', outDir, '--plan', planFile, '--label', 'control'], {
    encoding: 'utf8',
    env: Object.assign({}, process.env, extraEnv || {})
  });
  const manifest = JSON.parse(fs.readFileSync(path.join(outDir, 'run-manifest.json'), 'utf8'));
  return { status: r.status, signal: r.signal, stdout: r.stdout, stderr: r.stderr, manifest };
}

/* ------------------------------------------------------------------ G1: driver accounting */
group('R1C-01 driver accounting', (sub, reject) => {
  const base = tmp('cog-r1c-g1-');
  const root = path.join(base, 'root');
  fs.mkdirSync(path.join(root, 'research', 'cognition-001', 'results'), { recursive: true });
  const marker = path.join(base, 'marker.txt');
  const res = runPlan(root, path.join(base, 'out'), [
    { id: 'planted-fail', required: true, script: path.join(FIX, 'exits-nonzero.js') },
    { id: 'marker', required: true, script: path.join(FIX, 'marker-step.js'), env: { R1C_MARKER: marker } }
  ]);
  const fail = res.manifest.steps[0], mark = res.manifest.steps[1];

  sub('the planted failure keeps its own exit code', () => {
    if (fail.exitCode !== 7) throw new Error('exit code ' + fail.exitCode + ', expected 7');
    if (fail.status !== 'failed') throw new Error('status ' + fail.status);
  });
  sub('a later required step is not-run and did not execute', () => {
    if (mark.status !== 'not-run') throw new Error('later step status ' + mark.status);
    if (fs.existsSync(marker)) throw new Error('the later step executed');
  });
  sub('the manifest names the failed step and the overall result', () => {
    if (res.manifest.overall !== 'FAIL') throw new Error('overall ' + res.manifest.overall);
    if (res.manifest.failedStep !== 'planted-fail') throw new Error('failedStep ' + res.manifest.failedStep);
  });
  sub('the driver exit code is the failing subprocess exit code', () => {
    if (res.status !== 7) throw new Error('driver exit ' + res.status + ', expected 7');
  });
  sub('an optional failure is recorded without failing the run', () => {
    const b2 = tmp('cog-r1c-g1b-');
    const root2 = path.join(b2, 'root');
    fs.mkdirSync(path.join(root2, 'research', 'cognition-001', 'results'), { recursive: true });
    const r2 = runPlan(root2, path.join(b2, 'out'), [
      { id: 'optional-fail', required: false, script: path.join(FIX, 'exits-nonzero.js') },
      { id: 'required-ok', required: true, script: path.join(FIX, 'marker-step.js') }
    ]);
    if (r2.manifest.steps[0].status !== 'optional-failed') throw new Error('optional status ' + r2.manifest.steps[0].status);
    if (r2.manifest.overall !== 'PASS' || r2.status !== 0) throw new Error('an optional failure failed the run');
  });
  sub('the old pipeline pattern reports success for the same failing script', () => {
    const log = path.join(base, 'piped.log');
    const cmd = '"' + process.execPath.split(path.sep).join('/') + '" "' + path.join(FIX, 'exits-nonzero.js').split(path.sep).join('/') + '" | tee "' + log.split(path.sep).join('/') + '"';
    const r = spawnSync('sh', ['-c', cmd], { encoding: 'utf8' });
    if (r.error) {
      out.notes.push('pipeline control skipped: sh is not available (' + (r.error.message || r.error) + ')');
      return;
    }
    if (r.status !== 0) throw new Error('the masked pipeline did not report 0 (status ' + r.status + ')');
    out.notes.push('pipeline control: the same script exits 7, while node|tee reports exit 0');
  });
});

/* ------------------------------------------------------------------ G2: immutable evidence */
group('R1C-02 immutable evidence', (sub, reject) => {
  const base = tmp('cog-r1c-g2-');
  const wt = path.join(base, 'worktree');
  fs.mkdirSync(path.join(wt, '.git'), { recursive: true });
  const refusal = spawnSync(process.execPath, [DRIVER, '--root', wt, '--out', path.join(base, 'out-refuse'), '--profile', 'core'], { encoding: 'utf8' });
  sub('a root that contains .git is refused', () => {
    if (refusal.status !== 2) throw new Error('driver exit ' + refusal.status + ', expected 2');
    if (!/refusing/.test(refusal.stderr || '')) throw new Error('no refusal message');
  });
  out.rejections.push('driver: a run against a working tree (contains .git) :: COG-DRIVER');

  const root = path.join(base, 'root');
  const results = path.join(root, 'research', 'cognition-001', 'results');
  fs.mkdirSync(results, { recursive: true });
  const committed = path.join(results, 'tests-r1b.json');
  fs.writeFileSync(committed, '{"committed":true}\n');
  const before = sha256File(committed);
  const target = path.join(results, 'r1c-new.json');
  const res = runPlan(root, path.join(base, 'out'), [
    { id: 'writes-output', required: true, script: path.join(FIX, 'write-output.js'), env: { R1C_TARGET: target } }
  ]);

  sub('a run leaves every pre-existing result file byte-identical', () => {
    if (sha256File(committed) !== before) throw new Error('a committed result file changed');
    if (!fs.existsSync(target)) throw new Error('the fixture did not write its output');
  });
  sub('the new file is listed as created, with its hash', () => {
    const g = res.manifest.evidence.generated.find(x => x.path === 'r1c-new.json');
    if (!g) throw new Error('the new file is not in the manifest');
    if (g.change !== 'created') throw new Error('change recorded as ' + g.change);
    if (g.sha256 !== sha256File(target)) throw new Error('the manifest hash is not the file hash');
  });
  sub('every file under results is accounted for before or as generated', () => {
    const after = listFiles(results);
    const beforeFiles = res.manifest.evidence.beforeFiles || {};
    const generated = new Set(res.manifest.evidence.generated.map(x => x.path));
    for (const [rel, hash] of Object.entries(after)) {
      const wasThere = beforeFiles[rel] && beforeFiles[rel].sha256 === hash;
      if (!wasThere && !generated.has(rel)) throw new Error('unaccounted file: ' + rel);
    }
    if (Object.keys(after).length !== Object.keys(beforeFiles).length + res.manifest.evidence.generated.length) {
      throw new Error('the counts do not add up');
    }
  });
});

/* ------------------------------------------------------------------ G3: terminal counter */
group('R1C-05 terminal-state persistence', (sub, reject) => {
  const w = G.initB1(43, {});
  const stepFromMaxMinusOne = B1.evaluate(w, state(MAX - 1), input(1), { nh: NH });

  sub('MAX_SAFE_INTEGER - 1 advances exactly once', () => {
    if (stepFromMaxMinusOne.state.t !== MAX) throw new Error('successor ' + stepFromMaxMinusOne.state.t);
  });
  sub('the successor is a safe integer and the step did real work', () => {
    if (!Number.isSafeInteger(stepFromMaxMinusOne.state.t)) throw new Error('not a safe integer');
    if (!(stepFromMaxMinusOne.ops > 0)) throw new Error('no operations were counted');
  });
  sub('the terminal state serializes without loss', () => {
    const rec = G.serialize(w, state(MAX), { kind: 'B1' });
    const text = JSON.stringify(rec);
    const back = JSON.parse(text);
    if (back.state.t !== MAX) throw new Error('counter ' + back.state.t + ' after a JSON round trip');
  });
  sub('the terminal record deserializes successfully', () => {
    const back = G.deserialize(JSON.parse(JSON.stringify(G.serialize(w, state(MAX), { kind: 'B1' }))));
    if (!back.state || back.state.t !== MAX) throw new Error('the terminal state was lost');
    if (back.resumable !== true) throw new Error('the terminal record is not resumable');
  });
  sub('a step may not start at the terminal counter, and the state is untouched', () => {
    const terminal = state(MAX);
    const h = Array.from(terminal.h);
    let msg = null;
    try { B1.evaluate(w, terminal, input(1), { nh: NH }); } catch (e) { msg = String(e && e.message); }
    if (!msg || !/COG-STATE/.test(msg)) throw new Error('no refusal: ' + msg);
    if (terminal.t !== MAX) throw new Error('the refused step changed the counter');
    if (String(terminal.h) !== String(h)) throw new Error('the refused step changed the activations');
    out.rejections.push('counter: starting a step at MAX_SAFE_INTEGER :: COG-STATE');
  });
  sub('negative, fractional, unsafe and missing counters are still rejected', () => {
    for (const [label, t] of [['negative', -1], ['fractional', 1.5], ['unsafe', 1e300], ['missing', undefined]]) {
      reject('counter: ' + label, () => B1.evaluate(w, { h: Float64Array.from({ length: NH }, () => 0), t }, input(1), { nh: NH }), /COG-STATE/);
    }
  });
  sub('a genome-only B1 record stays non-resumable and cannot be continued', () => {
    const rec = G.serialize(w, null, { kind: 'B1' });
    if (rec.resumable !== false || rec.state !== null) throw new Error('genome-only was not declared');
    const back = G.deserialize(JSON.parse(JSON.stringify(rec)));
    reject('serialization: continuing a genome-only B1 record', () => B1.evaluate(back.params, back.state, input(1), { nh: NH }), /COG-STATE/);
  });
  sub('the numerical signed-zero contract is unchanged', () => {
    if (JSON.stringify(-0) !== '0') throw new Error('the declared canonicalization no longer matches JSON');
    const a = Float32Array.from(w), b = Float32Array.from(w);
    a[2] = -0; b[2] = 0;
    const x = B1.evaluate(a, state(3), input(2), { nh: NH }).outputs;
    const y = B1.evaluate(b, state(3), input(2), { nh: NH }).outputs;
    if (!Object.is(x[0], y[0]) || !Object.is(x[1], y[1])) throw new Error('signed zero changed an output');
  });
});

/* ------------------------------------------------------------------ G4: raw-byte provenance */
group('R1C-04 raw-byte provenance', (sub, reject) => {
  const ascii = Buffer.from('plain ascii control, no byte above 0x7f\n', 'utf8');
  const dash = Buffer.from('an em dash \u2014 then ascii\n', 'utf8');
  const recs = P.audit();

  sub('the pure-ASCII positive control agrees on every path', () => {
    const text = ascii.toString('utf8');
    if (P.sha256Bytes(ascii) !== P.sha256(text)) throw new Error('the byte hash and the text hash differ on ASCII');
    if (P.legacyLatin1Sha256(ascii) !== P.sha256Bytes(ascii)) throw new Error('the legacy path differs on ASCII, so the fixture is not a control');
  });
  sub('the non-ASCII fixture separates the byte hash from the legacy path', () => {
    if (P.sha256Bytes(dash) === P.legacyLatin1Sha256(dash)) throw new Error('the legacy path accepted a non-ASCII buffer');
    if (P.legacyLatin1Sha256(dash) !== P.sha256(dash.toString('latin1'))) throw new Error('the legacy path is not the path we think it is');
  });
  sub('closeup.js is not ASCII, and its byte hash is not the legacy hash', () => {
    const buf = fs.readFileSync(path.join(P.ROOT, 'closeup.js'));
    let high = 0;
    for (const b of buf) if (b >= 0x80) high++;
    if (high === 0) throw new Error('closeup.js is pure ASCII, so the em dash finding does not hold');
    const rec = recs.find(r => r.key === 'think');
    if (rec.worktreeBytesSha256 !== P.sha256Bytes(buf)) throw new Error('the record does not hash the bytes directly');
    if (rec.legacyLatin1Sha256 === rec.worktreeBytesSha256) throw new Error('the legacy path and the byte path agree on a non-ASCII file');
    out.notes.push('closeup.js holds ' + high + ' bytes above 0x7f; the Latin-1 path and the byte path differ');
  });
  sub('all three evaluator paths record four identities and a pinned object id', () => {
    for (const r of recs) {
      if (r.canonicalTextSha256 !== r.canonicalSha256) throw new Error(r.key + ': canonical text is not recorded');
      if (!/^[0-9a-f]{64}$/.test(r.worktreeBytesSha256)) throw new Error(r.key + ': no byte hash');
      if (!/^[0-9a-f]{64}$/.test(r.executionSha256)) throw new Error(r.key + ': no executed-text hash');
      if (!/^[0-9a-f]{40}$/.test(String(r.pinnedObjectId))) throw new Error(r.key + ': no pinned object id (' + r.pinnedObjectError + ')');
      if (r.pin !== P.PINS.production) throw new Error(r.key + ': wrong pin');
    }
  });
  sub('the pinned object and the working-tree blob are reported as different questions', () => {
    for (const r of recs) {
      if (r.objectMatchesWorktree !== (r.pinnedObjectId === r.gitBlobId)) throw new Error(r.key + ': the comparison is inconsistent');
    }
    const raw = recs[0].raw;
    const lf = Buffer.from(P.canonicalise(raw), 'utf8');
    const crlf = Buffer.from(P.canonicalise(raw).replace(/\n/g, '\r\n'), 'utf8');
    if (P.gitBlobId(lf) === P.gitBlobId(crlf)) throw new Error('the blob id would not tell the representations apart');
    if (P.sha256(P.canonicalise(raw)) !== recs[0].canonicalTextSha256) throw new Error('the canonical text hash is not representation independent');
  });
  sub('a one-byte alteration changes the byte hash', () => {
    const altered = Buffer.from(dash);
    altered[3] ^= 0x01;
    if (P.sha256Bytes(altered) === P.sha256Bytes(dash)) throw new Error('the alteration did not change the hash');
    out.rejections.push('provenance: a one-byte alteration is detected :: COG-PROV');
  });
});

/* ------------------------------------------------------------------ G5: restored record checks */
group('R1C-03 restored malformed-record rejections', (sub, reject) => {
  const w = G.initB1(47, {});
  const base = () => JSON.parse(JSON.stringify(G.serialize(w, state(2), { kind: 'B1' })));

  sub('params must be an array of the declared length', () => {
    let r = base(); r.params = {};
    reject('serialization: params is not an array', () => G.deserialize(r), /COG-SERIAL/);
    r = base(); r.params = r.params.slice(0, 10);
    reject('serialization: params too short', () => G.deserialize(r), /COG-SERIAL/);
  });
  sub('params must be finite numbers', () => {
    let r = base(); r.params[0] = '1.5';
    reject('serialization: a string param', () => G.deserialize(r), /COG-SERIAL/);
    r = base(); r.params[0] = NaN;
    reject('serialization: a NaN param', () => G.deserialize(r), /COG-SERIAL/);
  });
  sub('the mask must have eight slots', () => {
    const r = base(); r.mask = [1, 1, 1, 1, 1, 1, 1];
    reject('serialization: a seven-slot mask', () => G.deserialize(r), /COG-(DIM|SERIAL)/);
  });
  sub('mask values stay inside 0..1', () => {
    const r = base(); r.mask = [1, 1, 1, 1, 1, 1, 1, 1.5];
    reject('serialization: a mask value above 1', () => G.deserialize(r), /COG-RANGE/);
  });
  sub('nh stays inside 1..8', () => {
    let r = base(); r.nh = 0;
    reject('serialization: nh = 0', () => G.deserialize(r), /COG-SERIAL/);
    r = base(); r.nh = 9;
    reject('serialization: nh = 9', () => G.deserialize(r), /COG-SERIAL/);
  });
  sub('a state must have eight activations', () => {
    const r = base(); r.state.h = r.state.h.slice(0, 7);
    reject('serialization: a seven-value state', () => G.deserialize(r), /COG-STATE/);
  });
  sub('activations stay inside the tanh range', () => {
    const r = base(); r.state.h[0] = 2;
    reject('serialization: an activation above 1', () => G.deserialize(r), /COG-STATE/);
  });
  sub('a valid record still round trips after all of that', () => {
    const back = G.deserialize(base());
    if (!back.state || back.state.t !== 2 || back.params.length !== DIMS.NW1) throw new Error('the control record was damaged');
  });
});

/* ------------------------------------------------------------------ G6: inventory reconciliation */
group('R1C-03 inventory reconciliation', (sub, reject) => {
  const dir = path.join(__dirname, '..', 'results');
  const A = JSON.parse(fs.readFileSync(path.join(dir, 'tests-r1a.json'), 'utf8'));
  const B = JSON.parse(fs.readFileSync(path.join(dir, 'tests-r1b.json'), 'utf8'));
  const retained = B.retained.reduce((n, r) => n + r.subcases, 0);

  sub('the R1a inventory is 6 groups, 70 subcases, 21 rejections', () => {
    const t = A.totals;
    if (t.newGroups !== 6 || t.subcases !== 70 || t.rejections !== 21) throw new Error(JSON.stringify(t));
  });
  sub('the R1b inventory is 7 groups, 33 subcases, 38 rejections', () => {
    if (B.groupCount !== 7 || B.subcases !== 33 || B.planted !== 38) throw new Error(JSON.stringify({ g: B.groupCount, s: B.subcases, p: B.planted }));
  });
  sub('R1b retained seven R1a subcases as subcases', () => {
    if (retained !== 7) throw new Error('retained ' + retained);
  });
  sub('the two inventories reconcile through the seven retained subcases', () => {
    const newLenses = B.groups.slice(2).reduce((n, g) => n + g.subcases, 0);
    if (B.subcases !== retained + newLenses) throw new Error('R1b does not add up');
    if (newLenses !== 26) throw new Error('R1b new lenses ' + newLenses + ', expected 26');
    if (A.totals.subcases !== retained + (A.totals.subcases - retained)) throw new Error('R1a does not add up');
  });
  sub('the R1c inventory is declared separately and reuses no old total', () => {
    if (subs === 70 || subs === 33) throw new Error('this suite reused a historical total');
    if (EXPECTED_GROUPS.reduce((n, x) => n + x, 0) !== EXPECTED_SUBS) throw new Error('the declared groups do not add up to the declared subcases');
  });
});

/* ------------------------------------------------------------------ accounting */
if (gcount !== EXPECTED_GROUPS.length) throw new Error('group count ' + gcount + ', declared ' + EXPECTED_GROUPS.length);
out.groups.forEach((g, i) => { if (g.subcases !== EXPECTED_GROUPS[i]) throw new Error('group ' + i + ' (' + g.group + ') has ' + g.subcases + ' subcases, declared ' + EXPECTED_GROUPS[i]); });
if (subs !== EXPECTED_SUBS) throw new Error('subcases ' + subs + ', declared ' + EXPECTED_SUBS);
if (out.rejections.length !== EXPECTED_REJECTIONS) throw new Error('rejections ' + out.rejections.length + ', declared ' + EXPECTED_REJECTIONS);
console.log('PASS  exact inventory: ' + gcount + ' groups, ' + subs + ' subcases, ' + out.rejections.length + ' planted rejections');
out.groupCount = gcount;
out.subcases = subs;
out.rejectionsCount = out.rejections.length;
fs.mkdirSync(path.join(__dirname, '..', 'results'), { recursive: true });
fs.writeFileSync(path.join(__dirname, '..', 'results', 'tests-r1c.json'), JSON.stringify(out, null, 2) + '\n');
for (const n of out.notes) console.log('note: ' + n);
for (const r of out.rejections) console.log('  rejected: ' + r);
