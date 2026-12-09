// LS-AUTHORITY-SCOPE — DIR-D273 (LS-HARN-03) as amended by DIR-D275 (LS-H03): every in-page export of the shared
// oracle must RUN THROUGH page.evaluate IN A REAL CHROMIUM PAGE, with Playwright itself under Node.
//
// Playwright sends a function to the page as its own source text: '(' + fn.toString() + ')('. A function that names a
// module binding therefore throws ReferenceError in the page, however well it runs in the test process. The shared
// oracle's SNAP did name VERSION, and every S-12 and R2 reading threw under Node 22 and 24. Bun hid it: bun's transpiler
// folds a module const into the function body, so bun's SNAP.toString() carries the value and looks self-contained —
// which is why the bun-only runs of DIR-D269 saw nothing.
//
// So the acceptance here is the page, not a sandbox: SNAP, RESUME, NODE_SAMPLE and NODE_COMPARE are each handed to
// page.evaluate and must come back, with a caught rejection reported as the failure. The plant is a copy of SNAP that
// names a module-scope constant, through the same page.evaluate call, and it must be rejected with ReferenceError naming
// that variable; the real SNAP then runs again and must pass, so the rejection is the plant's and not the page's.
// A vm-context run of the same source is kept beside it (DIR-D273 item 2) as a second, cheaper net, not as the claim.
//
//   node tests/serve.js tests/ls_authority_scope.js      (the acceptance runtime; also runs under bun)
//   node tests/ls_scope_probe.js [path]                  the evidence probe: the version lines of SNAP's own source
const vm = require('vm');
const path = require('path');
const A = require(path.join(__dirname, '..', 'AI-COLLABORATION', 'preflight', 'layout-shell-001', 'ls-authority.js'));

/* module bindings this file owns: a serialized function that names one of them cannot run in a page */
const MODULE_NAMES = /\b(VERSION|SETTINGS_PRESENTATION|prereq|compare|module|require|exports)\b/;

/* a page with nothing on it but what these functions touch — the sandbox path only, never the acceptance */
function fakePage() {
  let pressed = false;
  const el = (id, cls, parent, kids) => ({ id, className: cls, dataset: {}, isConnected: true, parentElement: parent,
    children: kids || [], getAttribute: n => (n === 'aria-pressed' ? (pressed ? 'true' : 'false') : null),
    click: () => { pressed = !pressed; }, closest: () => null, querySelector: sel => (sel ? {} : null) });
  const tools = el('tools', 'row', null);
  const toolsParent = el('', 'panel', null, [tools, el('', 'row', null)]);
  tools.parentElement = toolsParent;
  const danger = el('', 'fr-danger', null);
  const dangerParent = el('', 'dangerwrap', null, [danger]);
  danger.parentElement = dangerParent;
  const play = el('play', 'play', null);
  const planet = { year: 12.4, seed: 99, rs: [1, 2, 3, 4], species: [1], animals: [2], fungi: [3], settlements: [{ id: 'a' }] };
  const Saves = {
    snapshot: () => ({ bank: 10, cur: 0, settings: { player: 'local viewer', speed: 1, goals: 0 },
      system: { bodies: [{ planet: planet }] } }),
    hash: o => 'h' + JSON.stringify(o).length + ':' + Object.keys(o).join(',')
  };
  const document = {
    getElementById: id => (id === 'play' ? play : id === 'tools' ? tools : null),
    querySelectorAll: sel => (sel === '#tools' ? [tools] : sel === '.fr-danger' ? [danger] : [])
  };
  const sandbox = { window: null, document: document, Saves: Saves, setTimeout: setTimeout, console: console,
    innerWidth: 430, innerHeight: 932 };
  sandbox.window = sandbox;
  return sandbox;
}

async function exercise(ctx, src, call) {
  try {
    const f = vm.runInContext('(' + src + ')', ctx, { timeout: 5000 });
    const value = await call(f);
    return { ok: true, value: value };
  } catch (e) {
    return { ok: false, name: (e && e.name) || 'Error', message: String((e && e.message) || e) };
  }
}

module.exports = async (page, log) => {
  const s = ms => new Promise(r => setTimeout(r, ms));
  let pass = 0, fail = 0;
  const check = (n, ok, x) => { ok ? pass++ : fail++; log((ok ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? ' — ' + x : '')); };
  const runtime = typeof Bun !== 'undefined' ? 'bun ' + Bun.version : 'node ' + process.versions.node;

  /* does this runtime fold a module const into a function's source? Bun does, Node does not — the reason this defect was
     invisible in a bun-only run, reported here so a green log never claims more than the runtime can show. */
  const folds = (() => { const FOLDED = 'fold-probe-7'; const f = () => FOLDED; return !/\bFOLDED\b/.test(f.toString()); })();
  log('runtime: ' + runtime + ' (Playwright ' + require('playwright/package.json').version
    + '), folds module consts into source: ' + folds);

  /* A02: the version and the shape of the reading are unchanged by this fix */
  check('LS-SCOPE-00 the oracle is still ' + A.VERSION + ', one version, and SNAP still excludes only the named setting',
    A.VERSION === 'ls-authority/2' && A.SETTINGS_PRESENTATION.length === 1 && A.SETTINGS_PRESENTATION[0][0] === 'player'
      && A.SETTINGS_PRESENTATION[0][1].length > 20,
    JSON.stringify({ version: A.VERSION, excluded: A.SETTINGS_PRESENTATION.map(p => p[0]) }));

  await s(1500);
  await page.evaluate(() => { const w = document.getElementById('welcomeok'); if (w && !document.getElementById('welcome').hidden) w.click(); });
  /* the hosted nodes are sampled on the real page, so open the tray that holds them first */
  await page.evaluate(() => { try { window.__lsShell && window.__lsShell.setTray && window.__lsShell.setTray('experiment'); } catch (e) {} });
  await s(900);

  /* A03: THE ACCEPTANCE — each in-page export executes through page.evaluate in this real Chromium page */
  const runExport = async (name, fn, params, accept) => {
    let value = null, threw = null;
    try { value = await page.evaluate(fn, params); } catch (e) { threw = String((e && e.message) || e); }
    const ok = !threw && accept(value);
    return { name: name, ok: ok, threw: threw, value: value };
  };

  const vp = await page.evaluate(() => [innerWidth, innerHeight]);
  const snap = await runExport('SNAP', A.SNAP, {},
    v => !!v && v.version === A.VERSION && (v.ok === true
      ? (typeof v.world === 'string' && v.world.length > 0 && typeof v.settings === 'string' && v.settings.length > 0
        && Array.isArray(v.excluded) && v.excluded.join() === 'player' && Number.isFinite(v.bank))
      : typeof v.why === 'string'));
  check('LS-SCOPE-01 SNAP executes through page.evaluate in Chromium and carries the version', snap.ok,
    JSON.stringify({ threw: snap.threw, version: snap.value && snap.value.version, ok: snap.value && snap.value.ok,
      why: snap.value && snap.value.why, vp: vp }));

  const resume = await runExport('RESUME', A.RESUME, false,
    v => !!v && v.wanted === false && v.ok === true && v.playing === false);
  check('LS-SCOPE-02 RESUME executes through page.evaluate in Chromium and reports the restored state', resume.ok,
    JSON.stringify(resume));

  const ns1 = await runExport('NODE_SAMPLE', A.NODE_SAMPLE, 'scope1',
    v => !!v && v.phase === 'scope1' && !!v.tools && !!v.danger && typeof v.tools.found === 'number');
  check('LS-SCOPE-03 NODE_SAMPLE executes through page.evaluate in Chromium over both hosted nodes', ns1.ok,
    JSON.stringify(ns1));

  const ns2 = await page.evaluate(A.NODE_SAMPLE, 'scope2');
  const nc = await runExport('NODE_COMPARE', A.NODE_COMPARE, ['scope1', 'scope2', { place: true }],
    v => !!v && v.phases && v.phases[0] === 'scope1' && !!v.keys && !!v.keys.tools && !!v.keys.danger && v.place === true);
  check('LS-SCOPE-04 NODE_COMPARE executes through page.evaluate in Chromium against the two samples', nc.ok && !!ns2,
    JSON.stringify(nc));

  /* the same check over every export, listing what each returned, so a regression names the function that broke */
  const all = { SNAP: snap, RESUME: resume, NODE_SAMPLE: ns1, NODE_COMPARE: nc };
  check('LS-SCOPE-05 all four in-page exports ran in the page with no ReferenceError',
    Object.values(all).every(r => r.ok === true && !r.threw), JSON.stringify(Object.keys(all).map(k => k + ':' + (all[k].ok ? 'ok' : 'FAILED'))));

  /* A04: the plant — a copy of SNAP that names a module-scope constant, through the SAME page.evaluate call.
     Its source is assembled from string parts so no transpiler can fold the name away and hide the defect. */
  const plantSrc = '(async function SNAP_planted(opts) { const o = opts || {};'
    + ' return { version: ' + 'VER' + 'SION' + ', ok: true, wasPlaying: false }; })';
  let plantThrew = null, plantValue = null;
  try { plantValue = await page.evaluate(plantSrc + '()'); } catch (e) { plantThrew = String((e && e.message) || e); }
  check('LS-SCOPE-06 the plant is rejected in the page with ReferenceError naming the variable',
    plantValue === null && /ReferenceError/.test(plantThrew || '') && /VERSION/.test(plantThrew || ''),
    JSON.stringify({ threw: plantThrew, value: plantValue }));

  /* A04, second half: the real SNAP runs again through the same call and passes — the rejection was the plant's */
  const restored = await runExport('SNAP', A.SNAP, {},
    v => !!v && v.version === A.VERSION && (v.ok === true || typeof v.why === 'string'));
  check('LS-SCOPE-07 the restored oracle passes the same page.evaluate check again', restored.ok === true && !restored.threw,
    JSON.stringify({ threw: restored.threw, version: restored.value && restored.value.version, ok: restored.value && restored.value.ok }));

  /* DIR-D273 item 2, kept as a second net: the same source compiled where there is no module scope at all */
  const src = A.SNAP.toString();
  const versionLines = src.split('\n').map(l => l.trim()).filter(l => /version/i.test(l));
  check('LS-SCOPE-08 SNAP carries the version as a literal value inside itself, and names no module binding',
    versionLines.length > 0 && src.includes(A.VERSION) && !MODULE_NAMES.test(src),
    JSON.stringify({ carries: src.includes(A.VERSION), names: (src.match(MODULE_NAMES) || [null])[0], versionLines: versionLines }));

  const RUNS = [
    ['SNAP', A.SNAP, async f => { const r = await f({}); return !!(r && r.version === A.VERSION && r.excluded.join() === 'player'); }],
    ['RESUME', A.RESUME, f => { const r = f(true); return !!(r && r.ok === true && r.playing === true); }],
    ['NODE_SAMPLE', A.NODE_SAMPLE, f => { const r = f('phone'); return !!(r && r.tools && r.danger && r.tools.unique === true); }],
    ['NODE_COMPARE', A.NODE_COMPARE, f => { const r = f(['phone', 'phone2', { place: true }]); return !!(r && r.ok === true); }]
  ];
  const sandboxed = {};
  for (const [name, fn, call] of RUNS) {
    const ctx = vm.createContext(fakePage());
    if (name === 'NODE_COMPARE') { const ns = vm.runInContext('(' + A.NODE_SAMPLE.toString() + ')', ctx); ns('phone'); ns('phone2'); }
    const r = await exercise(ctx, fn.toString(), call);
    sandboxed[name] = r.ok ? 'ok' : r.name + ': ' + r.message;
    check('LS-SCOPE-09 ' + name + ' also runs where there is no module scope at all', r.ok === true && r.value === true,
      JSON.stringify({ name: name, ok: r.ok, threw: r.ok ? null : r.name + ': ' + r.message }));
  }

  await page.evaluate(() => { try { window.__lsShell && window.__lsShell.setTray && window.__lsShell.setTray(null); } catch (e) {} });
  log(pass + ' passed, ' + fail + ' failed');
  return { passed: pass, failed: fail };
};

/* the evidence probe uses the same page and the same runner, so its log and the tier read the same way */
module.exports.fakePage = fakePage;
module.exports.exercise = exercise;
