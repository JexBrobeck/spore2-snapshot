// WHY-SUBJECT-001 checks. Run: NODE_PATH=... bun tests/serve.js AI-COLLABORATION/preflight/why-subject-001/check-why-subject.js
// CAPTURE=1 prints the candidate-key baseline instead of judging it.
const fs = require('fs'), path = require('path'), cp = require('child_process');
const ROOT = path.resolve(__dirname, '../../..');
const FX = ['living', 'ancient', 'wartorn'].map(n => fs.readFileSync(path.join(ROOT, `tests/fixtures/${n}.s2w.txt`), 'utf8'));
const BASELINE = path.join(__dirname, 'keys-base.json');
const CAPTURE = process.env.CAPTURE === '1';

module.exports = async (page, log) => {
  const s = ms => page.waitForTimeout(ms);
  let pass = 0, fail = 0;
  const check = (n, ok, detail) => { if (ok) pass++; else fail++; log(`${ok ? 'PASS' : 'FAIL'} ${n}${detail ? ' — ' + detail : ''}`); };
  await s(3200);
  await page.evaluate(() => { const w = document.getElementById('welcomeok'); if (w && !document.getElementById('welcome').hidden) w.click(); const p = document.getElementById('play'); if (p.getAttribute('aria-pressed') === 'true') p.click(); });

  /* one probe: build a controlled two-record history on top of the live planet, explain a subject, and (optionally) open its
     Why sheet, reporting what actually reached the page. Nothing is swallowed: a throw is reported and fails the check. */
  const probe = (before, after, sub, open) => page.evaluate(({ before, after, sub, open }) => {
    const P = window.__planet, h = P.hist || [], base = h.length ? h[h.length - 1] : { y: P.year };
    const Q = Object.create(Object.getPrototypeOf(P)); Object.assign(Q, P);
    Q.hist = [Object.assign({}, base, { y: P.year - 1 }, before || {}), Object.assign({}, base, { y: P.year }, after || {})];
    const ex = Story.explain(Q, sub);
    const out = {
      title: ex.title, observation: ex.observation || '', none: ex.none || null,
      steps: (ex.steps || []).map(st => ({ role: st.role, text: st.text, ev: (st.ev || []).map(e => (e && e.path ? e.path[0] : e && e.label) || e) }))
    };
    if (open) {
      const old = window.__planet; window.__planet = Q;
      let thrown = null;
      try { Story.show(sub); } catch (e) { thrown = String((e && e.message) || e); }
      const ov = document.querySelector('.st-why'), card = ov && ov.querySelector('.st-card');
      out.sheet = { thrown, visible: !!(ov && !ov.hidden), title: card && card.querySelector('h3') ? card.querySelector('h3').textContent : '', text: card ? card.textContent.slice(0, 600) : '' };
      window.__planet = old;
    }
    return out;
  }, { before, after, sub, open: !!open });

  /* the line the story strip would show for this measure, and the subject the app assigned to it */
  const lineFor = (before, after, re) => page.evaluate(({ before, after, re }) => {
    const P = window.__planet, h = P.hist || [], base = h.length ? h[h.length - 1] : { y: P.year };
    const Q = Object.create(Object.getPrototypeOf(P)); Object.assign(Q, P);
    Q.hist = [Object.assign({}, base, { y: P.year - 1 }, before || {}), Object.assign({}, base, { y: P.year }, after || {})];
    const rx = new RegExp(re);
    const c = Story.candidates(Q).find(x => rx.test(x.text));
    return c ? { text: c.text, sub: c.sub } : null;
  }, { before, after, re });

  const all = [], keys = {};
  for (const [i, text] of FX.entries()) {
    await page.evaluate(async t => { const o = await Saves.open(t); Saves.apply(o, 'fixture'); }, text);
    await s(250);
    const list = await page.evaluate(() => Story.candidates(__planet).map(c => ({ kind: c.kind, key: c.key, text: c.text, sub: c.sub })));
    keys[['living', 'ancient', 'wartorn'][i]] = list.map(c => c.key);
    all.push(...list);
  }
  // a fresh world after 30 s at x16
  await page.reload();
  await s(3200);
  await page.evaluate(() => { const w = document.getElementById('welcomeok'); if (w && !document.getElementById('welcome').hidden) w.click(); const pl = document.getElementById('play'); if (pl.getAttribute('aria-pressed') !== 'true') pl.click(); const b = document.querySelector('.fr-speed [data-x="16"]'); if (b) b.click(); });
  await s(30000);
  await page.evaluate(() => { const pl = document.getElementById('play'); if (pl.getAttribute('aria-pressed') === 'true') pl.click(); });
  await s(300);
  const fresh = await page.evaluate(() => Story.candidates(__planet).map(c => ({ kind: c.kind, key: c.key, text: c.text, sub: c.sub })));
  keys.fresh = fresh.map(c => c.key);
  all.push(...fresh);

  // the one-year rain/plant scenario: valid fractions (WS-F02 — the model stores plant cover as a share, shown as a percent)
  const RAIN = { before: { landRain: 1000, plants: 0.6 }, after: { landRain: 700, plants: 0.4 } };
  const synthList = await page.evaluate(({ before, after }) => {
    const P = window.__planet, h = P.hist || [], base = h.length ? h[h.length - 1] : { y: P.year };
    const Q = Object.create(Object.getPrototypeOf(P)); Object.assign(Q, P);
    Q.hist = [Object.assign({}, base, { y: P.year - 1 }, before), Object.assign({}, base, { y: P.year }, after)];
    return Story.candidates(Q).map(c => ({ kind: c.kind, key: c.key, text: c.text, sub: c.sub }));
  }, RAIN);
  keys.synth = synthList.map(c => c.key);
  all.push(...synthList);

  if (CAPTURE) { log('KEYS ' + JSON.stringify(keys)); return { passed: 1, failed: 0 }; }

  const rainLine = synthList.find(c => /^Rain on land/.test(c.text)), plantLine = synthList.find(c => /^Plant cover/.test(c.text));

  // WS-01: each climate line names the measure its subject opens
  const want = t => /Rain on land/.test(t) ? ['climate', 'rain'] : /Plant cover/.test(t) ? ['climate', 'plants'] : /Global mean temperature|world is (warming|cooling)/.test(t) ? ['climate', 'T'] : /Ice (cover|is)/.test(t) ? ['climate', 'ice'] : /sea/i.test(t) ? ['climate', 'sea'] : null;
  const mis = all.filter(c => { const w = want(c.text); return w && !(c.sub && c.sub.type === w[0] && c.sub.what === w[1]); }).map(c => ({ text: c.text, sub: c.sub }));
  const climateN = all.filter(c => want(c.text)).length;
  check('WS-01 every climate line opens its own measure', climateN > 0 && mis.length === 0, JSON.stringify({ climateN, mis }));

  // WS-02: rain line's What happened is the rain series with the line's start/end, and its sheet opens
  const rain = rainLine ? await probe(RAIN.before, RAIN.after, rainLine.sub, true) : null;
  const rnums = rain && rainLine ? (rainLine.text.replace(/,/g, '').match(/[\d.]+/g) || []) : [];
  check('WS-02 rain line: What happened cites the rain series, same start/end, and the sheet opens',
    !!rain && /^Rain on land/.test(rain.title) && rnums.length >= 2 && rain.observation.replace(/,/g, '').includes(rnums[0]) && rain.observation.replace(/,/g, '').includes(rnums[1]) && rain.sheet.visible && !rain.sheet.thrown && rain.sheet.title === rain.title,
    JSON.stringify({ line: rainLine && rainLine.text, title: rain && rain.title, observation: rain && rain.observation, sheet: rain && rain.sheet }));

  // WS-03: plant-cover line opens the existing plants explanation, shows the share as a percent, and its sheet opens (WS-F02)
  const plant = plantLine ? await probe(RAIN.before, RAIN.after, plantLine.sub, true) : null;
  check('WS-03 plant-cover line opens the plants explanation with 60% → 40%, and the sheet opens',
    !!plant && /^Plant cover on land/.test(plant.title) && !/^Global mean temperature/.test(plant.title) && (plant.steps || []).length > 0 && /60%/.test(plant.observation) && /40%/.test(plant.observation) && !/6000%|4000%/.test(plant.observation) && plant.sheet.visible && !plant.sheet.thrown,
    JSON.stringify({ line: plantLine && plantLine.text, title: plant && plant.title, observation: plant && plant.observation, none: plant && plant.none, steps: plant && plant.steps, sheet: plant && plant.sheet }));

  // WS-04: singular/plural year grammar in every candidate line
  const bad = all.filter(c => { const m = c.text.match(/ in (\d+) years?\.$/); return m && ((+m[1] === 1 && !/ in 1 year\.$/.test(c.text)) || (+m[1] !== 1 && / in \d+ year\.$/.test(c.text))); }).map(c => c.text);
  check('WS-04 "in 1 year" singular and "in N years" plural', bad.length === 0, JSON.stringify({ bad }));

  // WS-05: the same scenarios produce the identical key sequences as the pre-fix build (all captured fixtures, not one line)
  let baseKeys = null;
  try { baseKeys = JSON.parse(fs.readFileSync(BASELINE, 'utf8')); } catch (e) {}
  const keyDiff = baseKeys ? Object.keys(baseKeys).filter(k => JSON.stringify(baseKeys[k]) !== JSON.stringify(keys[k])).map(k => ({ scenario: k, base: baseKeys[k], now: keys[k] })) : null;
  check('WS-05 candidate keys and order unchanged for every scenario', !!baseKeys && keyDiff.length === 0, JSON.stringify({ baseline: !!baseKeys, diff: keyDiff, keys: baseKeys ? undefined : keys }));

  // WS-06: protected files byte-identical, and every sheet the check opens actually opens without changing the world
  /* the candidate's own delta: this branch is stacked, so the base is the commit it sits on (BASE_SHA, default HEAD~1),
     not the older 61b09cd the isolated candidate was cut from — PHONE-FIT's accepted saves.js line is not this diff */
  const BASE = process.env.BASE_SHA || cp.execSync('git rev-parse HEAD~1', { cwd: ROOT, encoding: 'utf8' }).trim();
  const protectedDiff = cp.execSync(`git diff --name-only ${BASE} -- sim.js culture.js saves.js speech.js tests references`, { cwd: ROOT, encoding: 'utf8' }).trim();
  const before = await page.evaluate(() => Saves.hash(Saves.snapshot()));
  const subs = all.filter((c, i) => all.findIndex(x => x.key === c.key) === i).slice(0, 15).map(c => c.sub);
  const opened = await page.evaluate(subs => {
    const out = []; const old = window.__planet;
    for (const sub of subs) {
      let thrown = null;
      try { Story.show(sub); } catch (e) { thrown = String((e && e.message) || e); }
      const ov = document.querySelector('.st-why'), card = ov && ov.querySelector('.st-card');
      out.push({ open: !!(card && ov && !ov.hidden), thrown, title: card && card.querySelector('h3') ? card.querySelector('h3').textContent : '' });
    }
    window.__planet = old;
    const closed = document.querySelector('.st-why'); if (closed) closed.hidden = true;
    return out;
  }, subs);
  const notOpened = opened.filter(o => !o.open || o.thrown).map(o => o);
  const after = await page.evaluate(() => Saves.hash(Saves.snapshot()));
  check('WS-06 protected files identical and every opened sheet opens without changing the world', protectedDiff === '' && before === after && notOpened.length === 0, JSON.stringify({ protectedDiff, before, after, sheets: subs.length, notOpened }));

  /* ---------- WS-F01: the rainfall answer cannot contradict itself ---------- */
  const STEADY = { T: 14, sea: 0, ice: 0.1, co2: 280, dust: 0.1, burned: 100 };
  const co2Only = await probe(Object.assign({}, STEADY, { landRain: 1000 }), Object.assign({}, STEADY, { landRain: 700, co2: 380 }), { type: 'climate', what: 'rain' }, true);
  const co2Claim = co2Only.steps.filter(st => /CO2|CO₂|carbon/i.test(st.text));
  check('WS-F01a a CO₂-only history gives rainfall no CO₂ cause and no contradictory "nothing recorded"',
    co2Claim.length === 0 && !!co2Only.none && co2Only.sheet.visible && !co2Only.sheet.thrown && !/CO2|CO₂|carbon/i.test(co2Only.sheet.text),
    JSON.stringify({ steps: co2Only.steps, none: co2Only.none, sheet: co2Only.sheet }));

  const iceOnly = await probe(Object.assign({}, STEADY, { landRain: 1000, ice: 0.1 }), Object.assign({}, STEADY, { landRain: 700, ice: 0.2 }), { type: 'climate', what: 'rain' }, true);
  const evPaths = iceOnly.steps.flatMap(st => st.ev);
  const dupes = evPaths.filter((p, i) => evPaths.indexOf(p) !== i);
  check('WS-F01b an ice-only history is not cited as both immediate and underlying, and nothing contradicts',
    iceOnly.steps.length > 0 && dupes.length === 0 && !iceOnly.none && iceOnly.sheet.visible && !iceOnly.sheet.thrown,
    JSON.stringify({ steps: iceOnly.steps, dupes, none: iceOnly.none, sheet: iceOnly.sheet }));

  /* ---------- WS-F03: every climate measure answers for itself, and its sheet opens ---------- */
  const MEASURES = [
    { what: 'T', label: 'Global mean temperature', before: { T: 14 }, after: { T: 15.2 } },
    { what: 'sea', label: 'Sea level', before: { sea: 0 }, after: { sea: 20 } },
    { what: 'ice', label: 'Ice cover', before: { ice: 0.1 }, after: { ice: 0.2 } },
    { what: 'rain', label: 'Rain on land', before: { landRain: 1000 }, after: { landRain: 700 } },
    { what: 'plants', label: 'Plant cover on land', before: { plants: 0.6 }, after: { plants: 0.4 } }
  ];
  const matrix = [];
  for (const m of MEASURES) {
    const before = Object.assign({}, STEADY, m.before, { co2: 280 });
    const after = Object.assign({}, STEADY, m.after, { co2: 300 });
    const r = await probe(before, after, { type: 'climate', what: m.what }, true);
    const consistent = !((r.steps || []).length && r.none) && r.sheet.visible && !r.sheet.thrown && r.sheet.title === r.title;
    const named = new RegExp('^' + m.label).test(r.title || '');
    matrix.push({ what: m.what, title: r.title, named, consistent, steps: r.steps.length, none: !!r.none, sheet: r.sheet.title });
  }
  const mBad = matrix.filter(m => !m.named || !m.consistent);
  check('WS-07 every climate measure names its own subject and opens its sheet consistently', mBad.length === 0, JSON.stringify({ matrix }));

  return { passed: pass, failed: fail };
};
