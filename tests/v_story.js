const { artifactPath } = require('./browser-artifacts');
// Build 58: the game explains itself. The Story names a real change; every number shown in a Why? matches the planet's record; ground taps open the right card;
// two lineages with the same parts look different; banners, cards and readouts carry Why?.
const fs = require('fs'), path = require('path');
module.exports = async (page, log) => {
  const s = ms => new Promise(r => setTimeout(r, ms)); let pass = 0, fail = 0; const check = (n, ok, x) => { ok ? pass++ : fail++; log((ok ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? ' — ' + String(x).slice(0, 400) : '')); };
  await s(6000); await page.evaluate(() => { const w = document.getElementById('welcomeok'); if (w && !document.getElementById('welcome').hidden) w.click(); });
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  const text = fs.readFileSync(path.join(__dirname, 'fixtures', 'mature.s2w.txt'), 'utf8');
  await page.evaluate(async t => { const o = await Saves.open(t); Saves.apply(o, 'fixture'); __runSteps(12 * 48); }, text);
  await s(400);
  // 1. the record
  const rec = await page.evaluate(() => { const H = __planet.hist || []; return { n: H.length, keys: H.length ? Object.keys(H[H.length - 1]) : [], diet: Object.keys(__planet.histDiet || {}).length }; });
  check('The planet keeps a yearly record (12 years run → 12 entries or more)', rec.n >= 12, JSON.stringify(rec));
  // 2. candidates name real changes, checked against the record
  const cand = await page.evaluate(() => { Story.reset(); const cs = Story.candidates(__planet), H = __planet.hist, last = H[H.length - 1], out = [];
    for (const c of cs) { let ok = true; const sub = c.sub;
      if (c.kind === 'extinction') ok = !((sub.type === 'animal' ? last.a : sub.type === 'plant' ? last.pl : last.f) || {})[sub.id];
      if (c.kind === 'leap') ok = !!last.a[sub.id];
      if (c.kind === 'settlement') ok = !!last.t[sub.id];
      if (c.kind === 'war') ok = (__planet.wars || []).some(w => w.id === sub.id && !w.ended);
      out.push({ kind: c.kind, text: c.text, ok }); }
    return out; });
  check('The Story has something to say about a mature world', cand.length > 0, cand.length);
  check('Every Story line names a change the record shows', cand.every(c => c.ok), JSON.stringify(cand.filter(c => !c.ok)));
  const orderOk = cand.every((c, i) => !i || ['extinction', 'collapse', 'climate', 'war', 'leap', 'settlement', 'discovery', 'ordinary'].indexOf(cand[i - 1].kind) <= ['extinction', 'collapse', 'climate', 'war', 'leap', 'settlement', 'discovery', 'ordinary'].indexOf(c.kind));
  check('Story candidates are in the fixed order of importance', orderOk, cand.map(c => c.kind).join(','));
  log('  Story lines: ' + cand.slice(0, 6).map(c => `[${c.kind}] ${c.text}`).join(' | '));
  // 3. the strip shows, holds for 30 s, never repeats
  const strip = await page.evaluate(() => { Story.reset(); Story.tick(); const el = document.querySelector('.fr-story'); const a = el && el.textContent, k1 = window.__story && window.__story.key; Story.pick(__planet); const k2 = window.__story && Story.pick(__planet).key;
    return { shown: !!el && !el.hidden, text: a, same: k1 === k2, inTime: !!(el && el.closest('.fr-time')) }; });
  check('The Story strip shows one line under the time row', strip.shown && strip.inTime && !!strip.text, JSON.stringify(strip));
  check('The Story holds a subject (no change within 30 s)', strip.same);
  const norep = await page.evaluate(() => { Story.reset(); const seen = []; for (let i = 0; i < 8; i++) { const c = Story.pick(__planet, true); if (!c || c.key === seen[seen.length - 1]) break; seen.push(c.key); } return { seen, uniq: new Set(seen).size }; });
  check('Forced picks never repeat a subject', norep.uniq === norep.seen.length, JSON.stringify(norep));
  // 4. every evidence number matches the record
  const ev = await page.evaluate(() => { const P = __planet, H = P.hist, bad = [], subs = [];
    for (const id of Object.keys(H[H.length - 1].a)) subs.push({ type: 'animal', id: +id });
    for (const id of Object.keys(H[H.length - 1].t)) subs.push({ type: 'town', id: +id });
    for (const id of Object.keys(H[H.length - 1].pl)) subs.push({ type: 'plant', id: +id });
    for (const id of Object.keys(H[H.length - 1].f)) subs.push({ type: 'fungus', id: +id });
    for (const w of ['T', 'sea', 'ice']) subs.push({ type: 'climate', what: w });
    let n = 0, chains = 0, none = 0;
    const at = y => H.find(e => e.y === y);
    const verify = e => { n++;
      if (e.kind === 'hist') { const a = Story.get(at(e.y0), e.path), b = Story.get(at(e.y1), e.path); if (a !== e.v0 || b !== e.v1) bad.push([e.label, e.v0, a, e.v1, b]); }
      else if (e.kind === 'sumA') { const sum = r => e.ids.reduce((t, id) => t + ((r.a[id] && r.a[id][0]) || 0), 0); if (sum(at(e.y0)) !== e.v0 || sum(at(e.y1)) !== e.v1) bad.push([e.label]); } };
    for (const sub of subs) { const ex = Story.explain(P, sub); if (ex.obs) verify(ex.obs); for (const st of ex.steps || []) for (const e of st.ev || []) verify(e); if ((ex.steps || []).length) chains++; else none++; }
    return { subjects: subs.length, n, bad, chains, none }; });
  check('Every evidence number in every Why? matches the yearly record', ev.n > 0 && !ev.bad.length, JSON.stringify(ev).slice(0, 400));
  log(`  ${ev.subjects} subjects: ${ev.chains} with a cause chain, ${ev.none} saying no clear cause / no change; ${ev.n} numbers checked`);
  // 5. nothing recorded → says so
  const nonce = await page.evaluate(() => { const ex = Story.whyForText('Something nobody recorded happened'); document.querySelector('.st-why').hidden = true; return ex.none; });
  check('With nothing recorded it says "No clear cause recorded"', /No clear cause recorded/.test(nonce || ''), nonce);
  // 6. the sheet opens from the strip
  const sheet = await page.evaluate(async () => { Story.reset(); Story.tick(); document.querySelector('.fr-story').click(); await new Promise(r => setTimeout(r, 200)); const o = document.querySelector('.st-why'); const r = { open: !!o && !o.hidden, steps: o ? o.querySelectorAll('.st-step').length : 0, txt: o ? o.innerText.slice(0, 300) : '' }; return r; });
  check('Tapping the Story opens a Why? sheet with what happened', sheet.open && sheet.steps >= 1, sheet.txt);
  await page.screenshot({ path: artifactPath('story_sheet.png') });
  await page.evaluate(() => document.querySelector('.st-close').click());
  // 7. banner Why?
  const ban = await page.evaluate(async () => { const P = __planet, a = P.animals[0]; __banner(`${a.name} died out`, 'loss'); await new Promise(r => setTimeout(r, 300)); for (let i = 0; i < 100 && ![...document.querySelectorAll('.fr-banner')].some(d => d.textContent.includes(a.name + ' died out')); i++) await new Promise(r => setTimeout(r, 250)); const b = [...document.querySelectorAll('.fr-banner')].filter(d => d.textContent.includes(a.name + ' died out')).map(d => d.querySelector('.fr-why'))[0]; if (!b) return { btn: false }; b.click(); await new Promise(r => setTimeout(r, 150)); const o = document.querySelector('.st-why'); const res = { btn: true, open: !o.hidden, sub: window.__lastWhy && window.__lastWhy.sub, name: a.name, towns: P.settlements.map(x => x.name).join(',') }; o.hidden = true; return res; });
  check('Banners carry a Why? that opens the matching explanation', ban.btn && ban.open && ban.sub && ban.sub.type === 'animal', JSON.stringify(ban));
  // 8. readouts
  await page.click('.fr-icon[data-tab="planet"]'); await s(1200);
  const rd = await page.evaluate(async () => { const el = document.querySelector('[data-why="temp"]'); if (!el) return { el: false }; el.click(); await new Promise(r => setTimeout(r, 150)); const o = document.querySelector('.st-why'); const r = { el: true, open: !o.hidden, what: window.__lastWhy.sub && window.__lastWhy.sub.what }; o.hidden = true; return r; });
  check('The temperature readout opens a Why?', rd.el && rd.open && rd.what === 'T', JSON.stringify(rd));
  await page.click('.fr-icon[data-tab="planet"]').catch(() => {}); await s(400);
  // 9. organism card Why?
  const oc = await page.evaluate(async () => { const id = __planet.animals[0].id; __openOrg(id); await new Promise(r => setTimeout(r, 500)); const b = document.querySelector('#ochead .st-wb'); if (!b) return { btn: false }; b.click(); await new Promise(r => setTimeout(r, 150)); const o = document.querySelector('.st-why'); const r = { btn: true, open: !o.hidden, sub: window.__lastWhy.sub, id }; o.hidden = true; return r; });
  check('The organism card has a Why? for that lineage', oc.btn && oc.open && oc.sub.id === oc.id && oc.sub.type === 'animal', JSON.stringify(oc));
  await s(500); await page.evaluate(() => { const c = document.querySelector('#orgcard [data-oc="close"]'); if (c) c.click(); }); await s(300);
  // 10. town card Why?
  const tc = await page.evaluate(async () => { const st = __planet.settlements[0]; if (!st) return { none: true }; __openTown(st.id); await new Promise(r => setTimeout(r, 600)); const b = document.querySelector('#legend .st-wb'); if (!b) return { btn: false }; b.click(); await new Promise(r => setTimeout(r, 150)); const o = document.querySelector('.st-why'); const r = { btn: true, open: !o.hidden, sub: window.__lastWhy.sub, id: st.id }; o.hidden = true; return r; });
  check('The town card has a Why? for that town', tc.none || (tc.btn && tc.open && tc.sub.id === tc.id), JSON.stringify(tc));
  // 11. ground taps open the right card
  await page.evaluate(() => { const c = document.querySelector('#orgcard [data-oc="close"]'); if (c) c.click(); });
  const gk = await page.evaluate(() => { const P = __planet; let best = -1, bs = -1; for (let k = 0; k < P.N; k++) { if (!(P.elev[k] > 0)) continue; let n = 0; for (const a of P.animals) if (a.land && a.cover[k] > 0.02) n++; for (const p of P.species) if ((p.cover && p.cover[k]) > 0.05) n++; if (n > bs) { bs = n; best = k; } } __ground(best); return best; });
  await s(1500);
  const tap = await page.evaluate(() => { const H = Ground.hits ? Ground.hits() : []; return H.map(h => ({ kind: h.kind, id: h.id, x: h.x, y: h.y })).slice(0, 40); });
  let tapped = 0, right = 0, info = [];
  const verifiedKinds = new Set();
  for (const kind of ['animal', 'plant', 'town']) {
    const h = tap.find(x => x.kind === kind); if (!h) continue;
    const pt = await page.evaluate(h => { const cv = document.getElementById('map'), r = cv.getBoundingClientRect(); return { x: r.left + h.x * r.width / cv.width, y: r.top + h.y * r.height / cv.height }; }, h);
    // animals move: read their hit fresh right before the tap
    const fresh = kind === 'animal' ? await page.evaluate(id => { const q = Ground.hits().find(x => x.kind === 'animal' && x.id === id); if (!q) return null; const cv = document.getElementById('map'), r = cv.getBoundingClientRect(); return { x: r.left + q.x * r.width / cv.width, y: r.top + q.y * r.height / cv.height }; }, h.id) : pt;
    await page.evaluate(() => { window.__lastGroundTap = undefined; });
    let p = fresh || pt;
    if (kind === 'animal') {
      // The ground renderer keeps hit records for animals walking offscreen.
      // Tap a visible animal only when its current hit resolves to that animal.
      for (let attempt = 0; attempt < 30; attempt++) {
        const point = await page.evaluate(() => {
          const canvas = document.getElementById('map'), rect = canvas.getBoundingClientRect();
          for (const hit of Ground.hits()) {
            if (hit.kind !== 'animal' || Ground.hit(hit.x, hit.y) !== hit) continue;
            const x = rect.left + hit.x * rect.width / canvas.width;
            const y = rect.top + hit.y * rect.height / canvas.height;
            if (document.elementFromPoint(x, y) === canvas) return { x, y };
          }
          return null;
        });
        if (point) {
          await page.mouse.click(point.x, point.y);
          await s(300);
          if (await page.evaluate(() => !!window.__lastGroundTap)) break;
        } else await s(300);
      }
    }
    else await page.mouse.click(p.x, p.y);
    await s(500); tapped++;
    const got = await page.evaluate(() => ({ dummy: 0, tap: window.__lastGroundTap && { kind: __lastGroundTap.kind, id: __lastGroundTap.id }, org: __sys().orgId, view: __sys().view, town: __sys().townId }));
    const ok = got.tap?.kind === kind && (kind === 'town' ? got.view === 'town' && got.town === got.tap.id : got.org === got.tap.id);
    if (ok) { right++; verifiedKinds.add(kind); } info.push(kind + ':' + JSON.stringify(got));
    if (got.view !== 'ground') { await page.evaluate(k => __ground(k), gk); await s(1200); }
    await s(500); await page.evaluate(() => { const c = document.querySelector('#orgcard [data-oc="close"]'); if (c) c.click(); }); await s(300);
  }
  check('Ground taps open the card of what was tapped', verifiedKinds.has('animal') && verifiedKinds.has('plant') && right === tapped,
    `${right}/${tapped} required animal and plant; verified ${[...verifiedKinds].join(', ')} ${info.join(' ')}`);
  await page.screenshot({ path: artifactPath('story_ground.png') });
  // 12. two lineages with the same parts look different
  const vary = await page.evaluate(() => { const a = Ground.vary(11), b = Ground.vary(12); const L = { limbs: 4, ends: 1, tail: 1, eyes: 2, skin: 1 };
    const pic = v => { const c = document.createElement('canvas'); c.width = c.height = 120; const g = c.getContext('2d'); g.translate(60, 80); Ground.sideCreature(g, L, [130, 170, 100], 40, 0, { vary: v }); return c.toDataURL(); };
    return { diff: JSON.stringify(a) !== JSON.stringify(b), pics: pic(11) !== pic(12) }; });
  check('Two lineages with the same parts look different', vary.diff && vary.pics, JSON.stringify(vary));
  check('No page errors', !errs.length, errs.slice(0, 3).join(' | '));
  log(pass + ' passed, ' + fail + ' failed');
};
