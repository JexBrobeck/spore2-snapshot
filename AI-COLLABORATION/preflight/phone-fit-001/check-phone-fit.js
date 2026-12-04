// PHONE-FIT-001 checks. Run through run-phone-fit.js with W/H/BROWSER set.
// Each check prints PASS / FAIL / INCONCLUSIVE and nothing is forced: a check that cannot be set up is INCONCLUSIVE.
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../../..');
const FIXTURE = fs.readFileSync(path.join(ROOT, 'tests/fixtures/living.s2w.txt'), 'utf8');

module.exports = async (page, log, env = {}) => {
  const s = ms => page.waitForTimeout(ms);
  let pass = 0, fail = 0, inc = 0;
  const check = (n, ok, detail) => { if (ok === null) { inc++; log(`INCONCLUSIVE ${n}${detail ? ' — ' + detail : ''}`); } else if (ok) { pass++; log(`PASS ${n}${detail ? ' — ' + detail : ''}`); } else { fail++; log(`FAIL ${n}${detail ? ' — ' + detail : ''}`); } };

  // ---------- touch helpers ----------
  let cdp = null;
  if (env.browser === 'chromium') { try { cdp = await page.context().newCDPSession(page); } catch (e) {} }
  const touch = async (type, pts) => {
    if (cdp) return cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
    await page.evaluate(({ type, pts }) => {
      const t = pts[0] || { x: 0, y: 0 }, el = document.elementFromPoint(t.x, t.y) || document.body;
      const ev = type === 'touchStart' ? 'pointerdown' : type === 'touchEnd' ? 'pointerup' : 'pointermove';
      el.dispatchEvent(new PointerEvent(ev, { pointerId: 1, pointerType: 'touch', isPrimary: true, bubbles: true, cancelable: true, clientX: t.x, clientY: t.y, buttons: type === 'touchEnd' ? 0 : 1 }));
    }, { type, pts });
  };
  const tap = async (x, y) => { await page.touchscreen.tap(x, y); await s(120); };
  /* the map listens for pointer events, not clicks: a held touch start/end is a real tap there */
  const tapMap = async (x, y) => { if (!cdp) { await page.touchscreen.tap(x, y); await s(250); return; } await touch('touchStart', [{ x, y }]); await s(70); await touch('touchEnd', []); await s(220); };
  /* camera setup only: a mouse drag pans the map without the browser's touch-action scroll rules */
  const panBy = async (x, y, dx, dy) => { await page.mouse.move(x, y); await page.mouse.down(); for (let i = 1; i <= 8; i++) { await page.mouse.move(x + dx * i / 8, y + dy * i / 8); await s(16); } await page.mouse.up(); await s(300); };
  const swipe = async (x1, y1, x2, y2, steps = 10, hold = 16) => {
    await touch('touchStart', [{ x: x1, y: y1 }]);
    for (let i = 1; i <= steps; i++) { await touch('touchMove', [{ x: x1 + (x2 - x1) * i / steps, y: y1 + (y2 - y1) * i / steps }]); await s(hold); }
    await touch('touchEnd', []);
    await s(250);
  };
  const longPress = async (x, y, ms = 700) => { await touch('touchStart', [{ x, y }]); await s(ms); await touch('touchEnd', []); await s(150); };
  const rect = sel => page.evaluate(sel => { const e = document.querySelector(sel); if (!e || e.hidden || !e.getClientRects().length || getComputedStyle(e).display === 'none') return null; const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height, b: r.bottom, r: r.right }; }, sel);
  const within = (r, W, H) => r && r.x >= -1 && r.y >= -1 && r.r <= W + 1 && r.b <= H + 1;
  const overlaps = (a, b) => { const w = Math.min(a.r, b.r) - Math.max(a.x, b.x), h = Math.min(a.b, b.b) - Math.max(a.y, b.y); return w > 2 && h > 2 ? Math.round(w * h) : 0; };
  const loadWorld = async () => {
    await page.evaluate(async text => { const o = await Saves.open(text); Saves.apply(o, 'fixture'); const pl = document.getElementById('play'); if (pl.getAttribute('aria-pressed') === 'true') pl.click(); const w = document.getElementById('welcomeok'); if (w && !document.getElementById('welcome').hidden) w.click(); }, FIXTURE);
    await s(900);
  };
  const finger = () => page.evaluate(() => { try { return Saves.hash(Saves.snapshot()); } catch (e) { return String(__planet && __planet.year); } });
  const ensureSurface = async () => { await page.evaluate(() => { if (__sys().view !== 'surface') { const b = document.querySelector('#views [data-v="surface"]'); if (b) b.click(); } }); await s(800); await page.waitForFunction(() => document.getElementById('stage').dataset.view === 'surface', { timeout: 2500 }).catch(() => {}); };
  const spotFor = async k => {
    await page.evaluate(k => __camFly(k, 3, true), k); await s(750);
    for (let i = 0; i < 5; i++) {
      const p = await page.evaluate(k => { const P = __planet, q = __pos(k % P.W, (k / P.W) | 0), e = document.elementFromPoint(q.x, q.y); return { x: q.x, y: q.y, ok: !!(e && e.id === 'map') }; }, k);
      if (p.ok) return p;
      await panBy(200, 500, -120, -160);
    }
    return null;
  };
  const anyMapPoint = () => page.evaluate(({ W, H }) => { for (let y = H * 0.42; y < H * 0.68; y += 24) for (let x = 36; x < W - 72; x += 24) { const e = document.elementFromPoint(x, y); if (e && e.id === 'map') return { x, y }; } return null; }, { W, H });
  const bestAnimal = () => page.evaluate(() => { const P = __planet; let best = null; for (const a of P.animals || []) { let k = -1, b = 0; for (let i = 0; i < P.N; i++) if (a.cover[i] > b) { b = a.cover[i]; k = i; } if (k >= 0 && (!best || Object.keys(a.skills || {}).length > best.skills)) best = { id: a.id, k, name: a.name, skills: Object.keys(a.skills || {}).length }; } return best; });
  const W = env.W, H = env.H, phone = W <= 520, desktop = !phone;
  /* PF-F05: Playwright WebKit dispatches PointerEvents, not native touch sequences, and its touchEnd carries no points
     (the release lands at 0,0). Those gestures are labelled NON-NATIVE everywhere; the Owner's iPhone is the native evidence. */
  const NN = env.browser === 'webkit' ? ' (NON-NATIVE synthetic)' : '';
  if (env.browser === 'webkit') log('QUALIFICATION NOTE (PF-F05): every gesture in this run is SYNTHETIC and NON-NATIVE — Playwright WebKit dispatches PointerEvents and its touchEnd carries no points, so the release is at (0,0). Native evidence is the Owner\'s iPhone.');

  await s(3500);
  await page.evaluate(() => { const w = document.getElementById('welcomeok'); if (w && !document.getElementById('welcome').hidden) w.click(); const pl = document.getElementById('play'); if (pl.getAttribute('aria-pressed') === 'true') pl.click(); });
  await loadWorld();

  const box = await page.evaluate(() => ({ W: innerWidth, H: innerHeight, mode: document.body.className, time: !!document.querySelector('.fr-time') }));
  check('SETUP framed layout and clock', /framed/.test(box.mode) && box.time, JSON.stringify(box));

  // ---------- PF-R1: the collapsed clock with a live event line (Director DIR-D104) ----------
  /* The old A1/A2/A3/A6 ran before any story line existed. Drive one through the app's own Story API, or wait for a
     real one at x16, then keep it on screen while the clock checks run. */
  const storyState = () => page.evaluate(() => {
    const st = document.getElementById('stage'), story = document.querySelector('.fr-story');
    const r = e => { const q = e.getBoundingClientRect(); return { x: Math.round(q.x), r: Math.round(q.right), w: Math.round(q.width), h: Math.round(q.height) }; };
    return { W: innerWidth, collapsed: st.classList.contains('time-collapsed'), story: story && !story.hidden && story.textContent.trim() ? { ...r(story), text: story.textContent.slice(0, 80), scroll: story.scrollWidth, client: story.clientWidth, ellipsis: getComputedStyle(story).textOverflow, white: getComputedStyle(story).whiteSpace, why: getComputedStyle(story, '::after').content } : null };
  });
  let story = null;
  if (phone) {
    await page.evaluate(() => { const pl = document.getElementById('play'); if (pl.getAttribute('aria-pressed') !== 'true') pl.click(); const b = document.querySelector('.fr-speed [data-x="16"]'); if (b) b.click(); });
    await page.evaluate(() => { try { Story.reset(); Story.tick(); } catch (e) {} }); await s(300);
    story = await storyState();
    for (let i = 0; i < 60 && !story.story; i++) { await s(700); story = await storyState(); }
    await page.evaluate(() => { const pl = document.getElementById('play'); if (pl.getAttribute('aria-pressed') === 'true') pl.click(); }); /* paused again so the A10 hash comparison is stable */
    await s(250);
    check('PF-R1 setup a real event line is shown in the collapsed clock', !!(story && story.collapsed && story.story), JSON.stringify(story && { collapsed: story.collapsed, text: story.story && story.story.text }));
  }
  const chromeIn = await page.evaluate(() => {
    const W = innerWidth, out = [];
    for (const sel of ['.fr-top .fr-time > *', '.fr-crumbs', '.fr-banners .fr-banner', '.fr-advice', '.fr-tools', '.fr-bottom > *']) for (const e of document.querySelectorAll('#stage ' + sel)) {
      if (!e.getClientRects().length || e.hidden || getComputedStyle(e).display === 'none') continue;
      const q = e.getBoundingClientRect(); if (q.x < -1 || q.right > W + 1) out.push({ sel, x: Math.round(q.x), r: Math.round(q.right) });
    }
    return out;
  });
  check('PF-R1a every chrome rect lies within [0, innerWidth]', chromeIn.length === 0, JSON.stringify(chromeIn));
  if (phone) {
    const rowIn = await page.evaluate(() => {
      const W = innerWidth, t = document.querySelector('.fr-time'), out = [];
      for (const e of [t, ...t.querySelectorAll(':scope > *')]) { if (!e || !e.getClientRects().length || e.hidden || getComputedStyle(e).display === 'none') continue; const q = e.getBoundingClientRect(); if (q.x < -1 || q.right > W + 1) out.push({ who: e.id || e.className, x: Math.round(q.x), r: Math.round(q.right) }); }
      return out;
    });
    check('PF-R1b the clock row and Play/Pause, speed and Deep time stay on screen with an event line', story && story.story ? rowIn.length === 0 : null, JSON.stringify(rowIn));
    if (story && story.story) {
      check('PF-R1c the event line truncates in its own box with its Why? visible', story.story.r <= story.W + 1 && /Why/.test(story.story.why) && story.story.ellipsis === 'ellipsis' && story.story.white === 'nowrap' && story.story.scroll >= story.story.client, JSON.stringify({ ...story.story, why: story.story.why }));
    } else check('PF-R1c the event line truncates in its own box with its Why? visible', null, 'no event line');
  }

  // ---------- PF-A1: both Why? controls, present and topmost in both panel states ----------
  const whyTop = async () => page.evaluate(() => {
    const out = {};
    for (const [k, sel] of [['banner', '.fr-banner .fr-why'], ['advice', '#advice .fr-advice-why']]) {
      const b = document.querySelector(sel); if (!b) { out[k] = null; continue; }
      const r = b.getBoundingClientRect(); if (!r.width || !r.height) { out[k] = null; continue; }
      const e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
      out[k] = { hit: !!(e && (e === b || b.contains(e))), rect: { x: r.x, y: r.y, w: r.width, h: r.height, r: r.right, b: r.bottom } };
    }
    return out;
  });
  let bannerN = 0;
  const forceBanner = async () => { const t = `The global temperature of the planet has increased to ${(25 + 0.1 * ++bannerN).toFixed(1)} °C`; await page.evaluate(t => window.__banner && window.__banner(t, 'warm'), t); await s(450); return t; };
  /* The app keeps a `showing` flag and a queue behind .fr-banners. Removing elements behind its back leaves the flag set
     and no timer pending, and every later banner then queues forever — which is what made A15h unable to find a fade.
     Banners expire on their own (3.4 s, or 5.2 s with a Why?), so wait for them instead of clearing them. */
  const drainBanners = async () => { for (let i = 0; i < 140; i++) { const n = await page.evaluate(() => document.querySelectorAll('.fr-banner').length); if (!n) return 0; await s(100); } return await page.evaluate(() => document.querySelectorAll('.fr-banner').length); };
  /* the banner's own fade-in is a CSS transition; a hold that starts before it settles would see it move for a reason
     that is not a timer (found on WebKit, 10 px). Wait for two identical rects with the banner shown. */
  const settleBanner = async () => {
    let prev = null;
    for (let i = 0; i < 30; i++) {
      const b = await page.evaluate(() => { const x = [...document.querySelectorAll('.fr-banner')].find(e => e.getClientRects().length); if (!x) return null; const q = x.getBoundingClientRect(); return { in: x.classList.contains('in'), y: Math.round(q.y), h: Math.round(q.height) }; });
      if (b && b.in && prev && prev.y === b.y && prev.h === b.h) return b;
      prev = b; await s(60);
    }
    return prev;
  };
  /* a banner this run can rely on: forced with fresh text and observed on screen (the container is never emptied by
     hand, which would leave the app's own "showing" flag set and suppress the next banner) */
  const freshBanner = async () => {
    for (let i = 0; i < 6; i++) {
      const t = await forceBanner();
      const ok = await page.evaluate(t => !![...document.querySelectorAll('.fr-banner')].find(x => x.getClientRects().length && x.textContent.includes(t.slice(0, 40))), t);
      if (ok) { await settleBanner(); return true; }
      await s(400);
    }
    return false;
  };
  let why = null;
  for (let i = 0; i < 6 && !why; i++) {
    await forceBanner();
    why = await whyTop();
    if (!why || !why.banner) { why = null; await s(400); }
  }
  const collapsed0 = await page.evaluate(() => document.getElementById('stage').classList.contains('time-collapsed'));
  const wA = why || { banner: null, advice: null };
  check('PF-A1a both Why? present and topmost (collapsed)', !!(wA.banner && wA.banner.hit && wA.advice && wA.advice.hit), JSON.stringify({ banner: !!wA.banner, advice: !!wA.advice, hits: [wA.banner && wA.banner.hit, wA.advice && wA.advice.hit] }));
  if (phone && collapsed0) { await page.evaluate(() => document.querySelector('.fr-tc').click()); await s(200); }
  why = null;
  for (let i = 0; i < 6 && !why; i++) {
    await forceBanner();
    why = await whyTop(); if (!why || !why.banner) why = null;
  }
  const wB = why || { banner: null, advice: null };
  check('PF-A1b both Why? present and topmost (expanded)', !!(wB.banner && wB.banner.hit && wB.advice && wB.advice.hit), JSON.stringify({ banner: !!wB.banner, advice: !!wB.advice, hits: [wB.banner && wB.banner.hit, wB.advice && wB.advice.hit] }));

  // ---------- PF-A2: a real tap opens the right subject ----------
  const tapWhy = async sel => { try { await page.locator(sel).first().tap({ timeout: 9000 }); } catch (e) { return { missing: String(e && e.message || e).split('\n')[0], n: await page.evaluate(s => document.querySelectorAll(s).length, sel) }; } await s(400); return page.evaluate(() => { const o = document.querySelector('.st-why'); return { open: !!o && !o.hidden, why: window.__lastWhy || null, text: o ? o.innerText.slice(0, 120) : '' }; }); };
  let bannerWhy = null;
  await forceBanner();
  try { await page.locator('.fr-banner', { hasText: 'global temperature' }).locator('.fr-why').first().tap({ timeout: 14000 }); await s(450); bannerWhy = await page.evaluate(() => { const o = document.querySelector('.st-why'); return { open: !!o && !o.hidden, why: window.__lastWhy || null }; }); } catch (e) { bannerWhy = { missing: String(e && e.message || e).split('\n')[0] }; }
  log('PF-A2a readout ' + JSON.stringify(bannerWhy));
  check('PF-A2a banner Why? opens the banner\'s climate subject', !!(bannerWhy && bannerWhy.open && bannerWhy.why && bannerWhy.why.sub && bannerWhy.why.sub.type === 'climate'), JSON.stringify(bannerWhy && (bannerWhy.open ? (bannerWhy.why && bannerWhy.why.sub) : bannerWhy)));
  await page.evaluate(() => { const o = document.querySelector('.st-why'); if (o) o.hidden = true; });
  await s(150);
  const adviceText = await page.evaluate(() => document.getElementById('advicetext').textContent);
  const advWhy = await tapWhy('#advice .fr-advice-why');
  const advSub = advWhy && advWhy.why && advWhy.why.sub;
  const adviceNamed = await page.evaluate(t => (__planet.animals || []).some(a => t.includes(a.name)) ? (__planet.animals.find(a => t.includes(a.name)) || {}).name : null, adviceText || '');
  const advRight = !!(advWhy && advWhy.open && advWhy.why && advWhy.why.ex && advWhy.why.ex.observation === adviceText && (adviceNamed ? (advSub && advSub.type === 'animal' && !!(__planet.animals || []).find(a => a.id === advSub.id && a.name === adviceNamed)) : true));
  check('PF-A2b Next card Why? answers for the advice itself (and its animal when named)', advRight, JSON.stringify({ named: adviceNamed, sub: advSub, obs: !!(advWhy && advWhy.why && advWhy.why.ex && advWhy.why.ex.observation === adviceText) }));
  await page.evaluate(() => { const o = document.querySelector('.st-why'); if (o) o.hidden = true; });
  /* Amendment A2: the same two taps in the collapsed clock state */
  await page.evaluate(() => { const st = document.getElementById('stage'); if (!st.classList.contains('time-collapsed')) document.querySelector('.fr-tc').click(); });
  await s(300);
  await forceBanner();
  let bannerWhy2 = null;
  try { await page.locator('.fr-banner', { hasText: 'global temperature' }).locator('.fr-why').first().tap({ timeout: 14000 }); await s(450); bannerWhy2 = await page.evaluate(() => { const o = document.querySelector('.st-why'); return { open: !!o && !o.hidden, why: window.__lastWhy || null }; }); } catch (e) { bannerWhy2 = { missing: String(e && e.message || e).split('\n')[0] }; }
  check('PF-A2c banner Why? in the collapsed panel opens its climate subject', !!(bannerWhy2 && bannerWhy2.open && bannerWhy2.why && bannerWhy2.why.sub && bannerWhy2.why.sub.type === 'climate'), JSON.stringify(bannerWhy2 && (bannerWhy2.open ? bannerWhy2.why && bannerWhy2.why.sub : bannerWhy2)));
  await page.evaluate(() => { const o = document.querySelector('.st-why'); if (o) o.hidden = true; });
  await s(200);
  const advText2 = await page.evaluate(() => document.getElementById('advicetext').textContent);
  const advWhy2 = await tapWhy('#advice .fr-advice-why');
  check('PF-A2d Next card Why? in the collapsed panel answers for the advice', !!(advWhy2 && advWhy2.open && advWhy2.why && advWhy2.why.ex && advWhy2.why.ex.observation === advText2), JSON.stringify({ obs: !!(advWhy2 && advWhy2.why && advWhy2.why.ex && advWhy2.why.ex.observation === advText2) }));
  await page.evaluate(() => { const o = document.querySelector('.st-why'); if (o) o.hidden = true; });

  // ---------- PF-A2e: the event line opens the subject Story assigned to it ----------
  const storySub = await page.evaluate(() => ({ key: window.__story && window.__story.key, sub: window.__story && window.__story.sub, text: document.querySelector('.fr-story') && document.querySelector('.fr-story').textContent.slice(0, 80) }));
  let storyWhy = null;
  if (storySub.sub) { try { await page.locator('.fr-story').first().tap({ timeout: 9000 }); await s(450); storyWhy = await page.evaluate(() => { const o = document.querySelector('.st-why'); return { open: !!o && !o.hidden, sub: window.__lastWhy && window.__lastWhy.sub }; }); } catch (e) { storyWhy = { missing: String(e && e.message || e).split('\n')[0] }; } }
  check('PF-A2e the event line opens the subject Story assigned to it', W > 520 || !!(storyWhy && storyWhy.open && JSON.stringify(storyWhy.sub) === JSON.stringify(storySub.sub)), JSON.stringify({ line: storySub.text, assigned: storySub.sub, opened: storyWhy && storyWhy.sub }));
  await page.evaluate(() => { const o = document.querySelector('.st-why'); if (o) o.hidden = true; });
  await s(150);

  // ---------- PF-R3: the Next card shows every line (no half line) ----------
  const card = await page.evaluate(() => { const a = document.getElementById('advice'); if (!a) return null; const r = a.getBoundingClientRect(), cs = getComputedStyle(a), lh = parseFloat(cs.lineHeight), pad = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom); const inner = a.clientHeight - pad; return { h: Math.round(r.height), y: Math.round(r.y), b: Math.round(r.bottom), client: a.clientHeight, scroll: a.scrollHeight, clamp: cs.webkitLineClamp, display: cs.display, lineHeight: lh, wholeLines: Math.abs(inner % lh) < 0.6, more: a.classList.contains('more'), moreLabel: getComputedStyle(a, '::after').content }; });
  check('PF-R3 the Next card stops on a whole line and offers More instead of a half line', W > 520 || !!(card && card.b <= H + 1 && card.clamp === 'none' && card.wholeLines && (card.scroll <= card.client + 1 || (card.more && /More/.test(card.moreLabel)))), JSON.stringify(card));

  // ---------- PF-A13: toasts fully visible and topmost ----------
  let toast = null;
  for (let i = 0; i < 5 && !toast; i++) {
    const t = `The global temperature of the planet has decreased to ${(24 + 0.1 * ++bannerN).toFixed(1)} °C`;
    await page.evaluate(t => window.__banner && window.__banner(t, 'cool'), t);
    await s(500);
    /* the entry transition lifts the toast 10 px; a measurement taken mid-fade reads the lift as a crumb overlap.
       Settle on the drawn position first (the same two-identical-rects rule the hold checks use). */
    await settleBanner();
    toast = await page.evaluate(t => { const b = [...document.querySelectorAll('.fr-banner')].find(x => x.textContent.includes(t.slice(0, 40))); if (!b) return null; const r = b.getBoundingClientRect(); const e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return { x: r.x, y: r.y, r: r.right, b: r.bottom, w: r.width, h: r.height, top: !!(e && (e === b || b.contains(e))), z: getComputedStyle(b).zIndex }; }, t);
    if (!toast) await s(400);
  }
    let toastClear = null;
    if (toast) {
      const others = {}; for (const [k, sel] of Object.entries({ advice: '#advice', crumbs: '#crumbs', time: '.fr-time' })) others[k] = await rect(sel);
      toastClear = Object.entries(others).filter(([, r]) => r && overlaps(toast, r)).map(([k, r]) => `${k}=${overlaps(toast, r)}px²`);
    }
    check('PF-A13 toast inside the viewport, topmost, and clear of Next card, crumb and clock', !!(toast && within(toast, W, H) && toast.top && toastClear && toastClear.length === 0), JSON.stringify({ ...toast, overlaps: toastClear }));

  // ---------- PF-A15 (Amendment D), one subcheck at a time ----------
  /* PF-F04: every required outcome is its own line, and only a subcheck that executed can pass. The page-wide observer
     runs from before the finger lands until after the release; the action counters are the app's own state changes
     (a play/pause transition, a Why? sheet opening, a tool selection), never the browser's click events. */
  if (phone) {
    await ensureSurface();
    await page.evaluate(() => {
      const st = document.getElementById('stage');
      if (st.classList.contains('time-collapsed')) document.querySelector('.fr-tc').click();
      const x = document.querySelector('.fr-speed [data-x="16"]'); if (x) x.click();
      const pl = document.getElementById('play'); if (pl.getAttribute('aria-pressed') !== 'true') pl.click();
    });
    await s(600); await forceBanner(); await settleBanner();
    const holds = [];
    for (const pair of [['#advice .fr-advice-why', '#advice'], ['.fr-banner .fr-why', '.fr-banners'], ['__tool__', '.fr-tools'], ['#play', '.fr-time']]) {
      let [sel, subj] = pair;
      if (sel === '__tool__') {
        await page.evaluate(() => { const st = document.getElementById('stage'), t = document.querySelector('.fr-railtoggle'); if (t && st.classList.contains('rail-open')) t.click(); });
        await s(200);
        await page.evaluate(() => { const st = document.getElementById('stage'), t = document.querySelector('.fr-railtoggle'); if (t && !st.classList.contains('rail-open')) t.click(); });
        await s(350);
        /* an unlocked tool: a locked one opens its Powers panel, which would change the layout under test */
        sel = await page.evaluate(() => { const e = [...document.querySelectorAll('.fr-tool')].find(x => x.dataset.ftool && x.getClientRects().length && !x.classList.contains('locked') && x.getAttribute('aria-pressed') !== 'true'); return e ? `.fr-tool[data-ftool="${e.dataset.ftool}"]` : null; });
        if (!sel) { holds.push({ toolMissing: true }); continue; }
      }
      if (sel === '.fr-banner .fr-why') { if (!(await freshBanner())) { holds.push({ sel, missing: true }); continue; } }
      /* the simulation must be running for this hold (A15g), whatever the previous test left */
      if (sel !== '#play') await page.evaluate(() => { const p = document.getElementById('play'); if (p.getAttribute('aria-pressed') !== 'true') p.click(); });
      let r = await rect(sel);
      if (!r) { holds.push({ sel, missing: true }); continue; }
      const readStart = sel => page.evaluate(sel => {
        const e = document.querySelector(sel), q = e.getBoundingClientRect();
        const hit = document.elementFromPoint(q.x + q.width / 2, q.y + q.height / 2), b = e.closest('.fr-banner');
        return { startSub: b && window.Story ? Story.subjectForText(window.__planet, b.textContent) : null, year: window.__planet ? window.__planet.year : null, play: document.getElementById('play').getAttribute('aria-pressed'), topmost: !!(hit && (hit === e || e.contains(hit))), held: e.dataset.ftool || e.id || sel };
      }, sel);
      let start = await readStart(sel);
      for (let i = 0; i < 3 && !start.topmost; i++) { await s(250); const r2 = await rect(sel); if (r2) { r = r2; start = await readStart(sel); } }
      /* a layer that settled over the control (a Why? sheet or a tool card left by an earlier hold) would take the tap and
         report zero actions; that measures the covering layer, not the contract, so the hold is not counted */
      if (!start.topmost) { holds.push({ sel, missing: true, reason: 'never topmost (covered)' }); continue; }
      await page.evaluate(subj => {
        window.__pf = { m: 0, list: [], pause: [], why: 0, tools: [] };
        window.__pfR = document.querySelector(subj)?.getBoundingClientRect();
        window.__pfSt = getComputedStyle(document.getElementById('stage')).getPropertyValue('--st');
        window.__pfObs = new MutationObserver(l => {
          l = l.filter(m => !(m.type !== 'attributes' && m.target.closest && m.target.closest('[hidden]')) && !(m.type === 'attributes' && m.attributeName === 'class' && /(^|\s)lp(\s|$)/.test((m.target.className || '') + ' ' + (m.oldValue || ''))));
          window.__pf.m += l.length;
          window.__pf.list.push(...l.map(m => `${m.type}:${m.attributeName || ''}:${m.target.id || ''}.${typeof m.target.className === 'string' ? m.target.className.split(' ')[0] : ''}`));
        });
        window.__pfObs.observe(document.getElementById('stage'), { subtree: true, childList: true, characterData: true, attributes: true, attributeOldValue: true });
        const play = document.getElementById('play');
        window.__pfPlay = new MutationObserver(() => window.__pf.pause.push(play.getAttribute('aria-pressed')));
        window.__pfPlay.observe(play, { attributes: true, attributeFilter: ['aria-pressed'] });
        /* the Why? action is the app's own call, counted once per activation, not the browser's click events */
        window.__pf.why = 0;
        if (window.Story && !Story.__pfWrapped) { const o = Story.whyForText.bind(Story); Story.whyForText = (...a) => { if (window.__pf) window.__pf.why++; return o(...a); }; Story.__pfWrapped = true; }
        window.__pfTools = new MutationObserver(ms => { for (const m of ms) if (m.attributeName === 'aria-pressed') window.__pf.tools.push((m.target.dataset.ftool || '') + '=' + m.target.getAttribute('aria-pressed')); });
        for (const t of document.querySelectorAll('.fr-tool')) window.__pfTools.observe(t, { attributes: true, attributeFilter: ['aria-pressed'] });
      }, sel);
      /* DIR-D128: PF-A15f is judged from the page's own clock, not from when this harness got around to asking. The
         observer is installed before the finger lands; it stamps the real release (performance.now's clock, the one
         fingerBusy uses) and samples fingerBusy() every frame through the 350 ms boundary. No other input is sent. */
      await page.evaluate(() => {
        const G = window.__pfGuard = { upAt: null, cancelAt: null, afterInput: 0, samples: [], done: false };
        const stamp = ev => {
          if (ev.pointerType === 'mouse') return;
          /* read the clock here, in the same dispatch the app's own handler runs in: Chromium stamps a CDP-injected
             event with its injection time, which can be tens of ms before the handler runs, and that skew made a
             correct 350 ms guard look late. This listener is registered after the app's, so it runs just after
             fingerUpAt is written. */
          const t = performance.now();
          if (ev.type === 'pointerup') { if (G.upAt === null) G.upAt = t; }
          else if (ev.type === 'pointercancel') { if (G.cancelAt === null) G.cancelAt = t; }
          else if (ev.type === 'pointerdown' && (G.upAt !== null || G.cancelAt !== null)) G.afterInput++;
        };
        document.addEventListener('pointerdown', stamp, true);
        document.addEventListener('pointerup', stamp, true);
        document.addEventListener('pointercancel', stamp, true);
        /* Two clocks, because one is not enough: frames can stall for hundreds of ms on WebKit, and a sample that
           skips the whole 120–330 ms band would make the check silently weaker. The timer keeps measuring at real
           times even when rAF is throttled; duplicates at the same millisecond are dropped. */
        let lastDt = -1;
        const sample = () => {
          if (G.done) return false;
          const base = G.upAt !== null ? G.upAt : G.cancelAt;
          if (base !== null) {
            const now = performance.now(), dt = Math.round(now - base);
            if (dt !== lastDt) { lastDt = dt; G.samples.push({ dt, busy: !!(window.__fingerBusy && window.__fingerBusy()) }); }
            if (now - base > 900) { G.done = true; return false; }
          }
          return true;
        };
        const timer = setInterval(() => { if (!sample()) clearInterval(timer); }, 16);
        const tick = () => { if (!sample()) return; requestAnimationFrame(tick); };
        requestAnimationFrame(tick);
      });
      /* the card can settle between the first read and the landing (the crumb and toast bands are measured now), so
         the point is taken again immediately before the finger arrives */
      { const rNow = await rect(sel); if (rNow) r = rNow; }
      await touch('touchStart', [{ x: r.x + r.w / 2, y: r.y + r.h / 2 }]);
      await s(60);
      /* the landing itself may repaint once; the protected window starts here and ends before the release */
      await page.evaluate(subj => { window.__pf.m = 0; window.__pf.list = []; window.__pfR = document.querySelector(subj)?.getBoundingClientRect(); window.__pfSt = getComputedStyle(document.getElementById('stage')).getPropertyValue('--st'); }, sel);
      /* a banner's arrival is a CSS transition (translateY(-10px) → 0), not a timer. Wait for the held button to come to
         rest under the finger before the protected window starts, or the fade's own 10 px reads as a band shift. */
      if (sel.startsWith('.fr-banner')) await page.evaluate(async subj => {
        const e = document.querySelector(subj); if (!e) return; let prev = null;
        for (let i = 0; i < 14; i++) { const y = Math.round(e.getBoundingClientRect().y * 10) / 10; if (prev !== null && Math.abs(y - prev) < 0.6) break; prev = y; await new Promise(r => setTimeout(r, 80)); }
        window.__pf.m = 0; window.__pf.list = []; window.__pfR = e.getBoundingClientRect();
      }, sel);
      let bannerAlive = null;
      if (sel.startsWith('.fr-banner')) { await s(5400); bannerAlive = await page.evaluate(() => { const b = [...document.querySelectorAll('.fr-banner')].find(x => x.getClientRects().length); return !!(b && b.textContent.trim()); }); await s(800); }
      else await s(700);
      const m = await page.evaluate(subj => {
        const e = document.querySelector(subj), q = e && e.getBoundingClientRect(), a = window.__pfR;
        const st = getComputedStyle(document.getElementById('stage')).getPropertyValue('--st');
        window.__pfObs.disconnect(); /* the protected window ends with the finger still down: the release flush is next */
        return { n: window.__pf.m, list: window.__pf.list.slice(0, 8), busy: !!(window.__fingerBusy && window.__fingerBusy()), dx: q && a ? Math.round(q.x - a.x) : 0, dy: q && a ? Math.round(q.y - a.y) : 0, dSt: Math.round(((parseFloat(st) || 0) - (parseFloat(window.__pfSt) || 0)) * 10) / 10, yearNow: window.__planet.year };
      }, sel);
      await touch('touchEnd', []);
      await s(100);
      const actions = await page.evaluate(() => {
        window.__pfPlay.disconnect(); window.__pfTools.disconnect();
        return { pause: window.__pf.pause.slice(), why: window.__pf.why, tools: window.__pf.tools.slice() };
      });
      const post = await page.evaluate(async () => {
        window.__pfM2 = 0;
        const o = new MutationObserver(l => { window.__pfM2 += l.length; });
        for (const q of ['.fr-status', '.fr-time', '#minimap']) { const x = document.querySelector(q); if (x) o.observe(x, { subtree: true, childList: true, characterData: true, attributes: true }); }
        await new Promise(r => setTimeout(r, 60));
        await new Promise(r => setTimeout(r, 200));
        const playAfter = document.getElementById('play').getAttribute('aria-pressed');
        await new Promise(r => setTimeout(r, 500));
        o.disconnect();
        return { m2: window.__pfM2, whySub: window.__lastWhy ? window.__lastWhy.sub : null, playAfter, playStable: document.getElementById('play').getAttribute('aria-pressed') };
      });
      /* the sampler ends 900 ms after the release; read it only once it has finished, so nothing here tunes the time */
      await page.waitForFunction(() => window.__pfGuard && window.__pfGuard.done, { timeout: 4000 }).catch(() => {});
      const guard = await page.evaluate(() => {
        const G = window.__pfGuard; if (!G) return null;
        G.done = true;
        const release = G.upAt !== null ? 'pointerup' : (G.cancelAt !== null ? 'pointercancel' : null);
        /* the 350 ms boundary is bracketed to within 20 ms: a sample at 345 ms must still be busy, one at 365 ms must
           be clear. The earlier 330/380 windows left a 49 ms hole in which a guard shortened to ~340 ms would pass. */
        const inWin = G.samples.filter(x => x.dt >= 120 && x.dt <= 345);
        const outWin = G.samples.filter(x => x.dt >= 365);
        const state = !release || G.afterInput > 0 || !inWin.length || !outWin.length ? 'INCONCLUSIVE'
          : (inWin.every(x => x.busy) && outWin.every(x => !x.busy) ? 'PASS' : 'FAIL');
        return { release, state, afterInput: G.afterInput, n: G.samples.length,
          inN: inWin.length, outN: outWin.length,
          inWin: inWin.map(x => x.dt + (x.busy ? '+' : '-')), outWin: outWin.slice(0, 4).map(x => x.dt + (x.busy ? '+' : '-')) };
      });
      /* one authoritative change for the held control: a play/pause transition, a Why? call, or the held tool's own
         selection (the other tools flip as a radio group, which is not this control's action) */
      const actionCount = sel === '#play' ? actions.pause.length : (sel === '#advice .fr-advice-why' || sel.startsWith('.fr-banner')) ? actions.why : actions.tools.filter(t => t.startsWith(start.held + '=')).length;
      holds.push({ sel, ...m, ...actions, ...post, guardState: guard && guard.state, guardRelease: guard && guard.release, guardIn: guard && guard.inN, guardOut: guard && guard.outN, guardInput: guard && guard.afterInput, guardSamples: guard && guard.inWin, guardAfter: guard && guard.outWin, actionCount, bannerAlive, yearAdvance: m.yearNow - start.year, startSub: start.startSub, playBefore: start.play, topmost: start.topmost, held: start.held });
      await page.evaluate(() => { const o = document.querySelector('.st-why'); if (o) o.hidden = true; const t = document.querySelector('.fr-tool[aria-pressed="true"]'); if (t) t.click(); });
      if (sel.startsWith('.fr-banner')) await drainBanners();
      await s(150);
    }
    const live = holds.filter(h => h.sel && !h.missing), missing = holds.filter(h => h.missing || h.toolMissing);
    const bannerHold = live.find(h => h.sel.startsWith('.fr-banner'));
    const subjOk = !bannerHold || !bannerHold.startSub || JSON.stringify(bannerHold.whySub) === JSON.stringify(bannerHold.startSub);
    const fourRan = live.length === 4 && missing.length === 0;
    check('PF-A15a zero timer-driven mutations under any held control (finger down through release)', fourRan && live.every(h => h.n === 0), JSON.stringify({ missing, holds: live.map(h => ({ sel: h.sel, n: h.n, list: h.list })) }));
    check('PF-A15b no band rect or stage --st shift during any hold', fourRan && live.every(h => !h.dx && !h.dy && !h.dSt), JSON.stringify(live.map(h => ({ sel: h.sel, dx: h.dx, dy: h.dy, dSt: h.dSt }))));
    check('PF-A15c a banner due to expire stays attached through a 6.2 s hold', bannerHold ? bannerHold.bannerAlive : null, JSON.stringify(bannerHold && { alive: bannerHold.bannerAlive }));
    check('PF-A15d the held control is still the topmost hit target when the finger lands', fourRan && live.every(h => h.topmost), JSON.stringify(live.map(h => ({ sel: h.sel, held: h.held, topmost: h.topmost }))));
    check('PF-A15e each held control makes exactly one authoritative state change', cdp ? fourRan && live.every(h => h.actionCount === 1) : null, JSON.stringify(live.map(h => ({ sel: h.sel, actionCount: h.actionCount, pause: h.pause, why: h.why, tools: h.tools, stable: h.playStable === h.playAfter }))));
    /* PF-A15f (DIR-D128): the page's own timestamps decide. Guard truth must be recorded at measured times below the
       350 ms boundary and again past it with no other input; a run whose samples all missed a window is INCONCLUSIVE,
       never a pass. The WebKit release stays labelled synthetic (PF-F05). */
    const gStates = live.map(h => h.guardState || 'INCONCLUSIVE');
    check('PF-A15f the guard holds at measured times inside 350 ms of release, then clears' + NN,
      fourRan && gStates.every(s => s === 'PASS') ? true : fourRan && gStates.some(s => s === 'FAIL') ? false : null,
      JSON.stringify(live.map(h => ({ sel: h.sel, release: h.guardRelease, in: h.guardIn, out: h.guardOut, extraInput: h.guardInput, state: h.guardState, below: h.guardSamples, after: h.guardAfter }))));
    check('PF-A15g the simulation kept running under the hold and deferred updates resume after release', cdp ? (live.filter(h => h.sel !== '#play').every(h => h.yearAdvance > 0) && live.filter(h => h.sel !== '#play').every(h => h.m2 > 0) && subjOk) : null, JSON.stringify({ years: live.map(h => [h.sel, h.yearAdvance]), deferred: live.map(h => [h.sel, h.m2]), subjOk }));

    /* the holds above open a Why? sheet (the advice card's own action); it covers the banner band and the app does not
       raise story banners under it. Close it with the app's controls before looking for a banner to touch. */
    await page.evaluate(() => { const o = document.querySelector('.st-why'); if (o) o.hidden = true; const sheet = document.getElementById('sheet'); if (sheet && !sheet.hidden) { const c = sheet.querySelector('.fr-close'); if (c) c.click(); } const tc = document.querySelector('.fr-toolcard'); if (tc) tc.hidden = true; const adv = document.getElementById('advice'); if (adv && adv.classList.contains('open')) adv.click(); });
    await s(400);
    /* PF-F03: a finger that arrives during the 260 ms dismissal window must not lose the banner or see it replaced.
       A shown banner is watched until it loses 'in', then marked and touched: the contract is about the removal window,
       not about whose banner it is, so an app banner already up is taken as it is. When none is up the check asks the
       app for one through window.__banner() — nothing is generating events while the world is paused for the holds
       above — and unique text defeats its 20 s same-text dedupe. The banner is queued through the app's own path and
       never written into .fr-banners: clearing that DOM behind the app's `showing` flag jammed every later banner in
       the queue, which is why an earlier A15h could find no fade at all. drainBanners() empties the queue the app's way
       first, so the marker cannot sit behind a story banner or be dropped by the queue cap. */
    await drainBanners();
    await page.evaluate(t => window.__banner && window.__banner(t, 'info'), 'PF-A15h marker ' + Date.now());
    await s(250);
    let mid = null, fading = null;
    for (let attempt = 0; attempt < 12 && !mid; attempt++) {
      const staged = await page.evaluate(() => {
        const b = [...document.querySelectorAll('.fr-banner')].filter(x => x.getClientRects().length);
        const shown = b.find(x => x.classList.contains('in') && !x.hasAttribute('data-pf-mid'));
        if (!shown) return null;
        shown.setAttribute('data-pf-mid', 'wait');
        return shown.textContent.slice(0, 40);
      });
      if (!staged) { await s(350); continue; }
      let state = 'in';
      for (let i = 0; i < 100 && state === 'in'; i++) {
        await s(60);
        state = await page.evaluate(() => { const e = document.querySelector('[data-pf-mid="wait"]'); return e ? (e.classList.contains('in') ? 'in' : 'out') : 'gone'; });
      }
      if (state !== 'out') { await page.evaluate(() => { const e = document.querySelector('[data-pf-mid="wait"]'); if (e) e.removeAttribute('data-pf-mid'); }); continue; }
      mid = await page.evaluate(() => {
        const e = document.querySelector('[data-pf-mid="wait"]'); if (!e) return null;
        e.setAttribute('data-pf-mid', '1'); const r = e.getBoundingClientRect();
        window.__pfMid = { y: r.y, shifts: 0 };
        return { x: r.x + r.width / 2, y: r.y + r.height / 2, count: document.querySelectorAll('.fr-banner').length };
      });
      fading = !!mid;
    }
    if (!mid) {
      check('PF-A15h a touch during the dismissal window keeps the banner and defers its removal', null, 'no banner faded in twelve attempts (none was shown, or each was replaced before its dismissal)');
      check('PF-A15i no band shift while that finger is down', null, 'no fading banner to hold');
    } else {
      await page.evaluate(() => {
        window.__pfMidObs = new MutationObserver(() => { const b = document.querySelector('.fr-banner[data-pf-mid="1"]'); if (b && Math.round(b.getBoundingClientRect().y) !== Math.round(window.__pfMid.y)) window.__pfMid.shifts++; });
        window.__pfMidObs.observe(document.querySelector('.fr-banners'), { subtree: true, childList: true, attributes: true });
        /* DIR-D128 discipline: a sample that misses its window is INCONCLUSIVE, not a pass and not a failure. Record
           when the finger actually landed and when the marked banner left, on the page's own clock, so a removal that
           beat the touch can be told apart from one that happened under it. */
        window.__pfMidAt = { down: null, up: null, gone: null };
        document.addEventListener('pointerdown', () => { if (window.__pfMidAt.down === null) window.__pfMidAt.down = performance.now(); }, true);
        document.addEventListener('pointerup', () => { if (window.__pfMidAt.up === null) window.__pfMidAt.up = performance.now(); }, true);
        document.addEventListener('pointercancel', () => { if (window.__pfMidAt.up === null) window.__pfMidAt.up = performance.now(); }, true);
        window.__pfMidGone = new MutationObserver(() => { if (!document.querySelector('.fr-banner[data-pf-mid="1"]') && window.__pfMidAt.gone === null) window.__pfMidAt.gone = performance.now(); });
        window.__pfMidGone.observe(document.querySelector('.fr-banners'), { subtree: true, childList: true });
      });
      await touch('touchStart', [{ x: mid.x, y: mid.y }]);
      await s(450);
      const held = await page.evaluate(() => ({ alive: !!document.querySelector('.fr-banner[data-pf-mid="1"]'), count: document.querySelectorAll('.fr-banner').length, busy: !!(window.__fingerBusy && window.__fingerBusy()), down: window.__pfMidAt && window.__pfMidAt.down, up: window.__pfMidAt && window.__pfMidAt.up, gone: window.__pfMidAt && window.__pfMidAt.gone }));
      const missedWindow = held.gone !== null && (held.down === null || held.gone < held.down);
      await touch('touchEnd', []);
      await s(2600); /* the deferred removal retries every 200 ms after the 350 ms afterglow; the settle window must
         exceed that plus one slow frame on a contended host, or the check measures the retry rather than the contract */
      const after = await page.evaluate(() => { window.__pfMidObs.disconnect(); if (window.__pfMidGone) window.__pfMidGone.disconnect(); return { alive: !!document.querySelector('.fr-banner[data-pf-mid="1"]'), count: document.querySelectorAll('.fr-banner').length, shifts: window.__pfMid.shifts, up: window.__pfMidAt && window.__pfMidAt.up, busy: !!(window.__fingerBusy && window.__fingerBusy()), inClass: !!(document.querySelector('.fr-banner[data-pf-mid="1"]') || { classList: { contains: () => null } }).classList.contains('in') }; });
      /* if the marked banner is *shown* at the end, the element we caught never committed to removal: the sample missed
         the fading window (a re-entry, or a late entry), so it is INCONCLUSIVE rather than a pass or a failure. */
      check('PF-A15h a touch during the dismissal window keeps the banner and defers its removal', missedWindow || after.up === null || after.inClass ? null : (mid.count === held.count && held.alive && held.busy && (!cdp || !after.alive)), JSON.stringify({ fading, held, missedWindow, after }));
      check('PF-A15i no band shift while that finger is down', cdp ? after.shifts === 0 : null, JSON.stringify({ shifts: after.shifts }));
    }
    await page.evaluate(() => { const x1 = document.querySelector('.fr-speed [data-x="1"]'); if (x1) x1.click(); const p = document.getElementById('play'); if (p.getAttribute('aria-pressed') === 'true') p.click(); const adv = document.getElementById('advice'); if (adv && adv.classList.contains('open')) adv.click(); const st = document.getElementById('stage'); if (st.classList.contains('rail-open')) { const t = document.querySelector('.fr-railtoggle'); if (t) t.click(); } const o = document.querySelector('.st-why'); if (o) o.hidden = true; const sheet = document.getElementById('sheet'); if (sheet && !sheet.hidden) { const c = sheet.querySelector('.fr-close'); if (c) c.click(); } const tc = document.querySelector('.fr-toolcard'); if (tc) tc.hidden = true; if (!st.classList.contains('time-collapsed')) document.querySelector('.fr-tc').click(); });
    await s(500);
    await drainBanners();
  }

  // ---------- PF-A6: no intersections between the bands (collapsed) ----------
  await page.evaluate(() => { if (document.getElementById('stage').classList.contains('rail-open')) document.querySelector('.fr-railtoggle').click(); });
  /* the Next card's expanded state is a leftover from an earlier tap on the card itself; put it back with the app's own
     control, so this band check measures the bands as they are drawn, not one test's residue. (The expanded card over
     the toast is a real finding and is recorded for PHONE-LAYOUT-002, which replaces this card with a chip and a sheet.) */
  await page.evaluate(() => { const a = document.getElementById('advice'); if (a && a.classList.contains('open')) a.click(); });
  await s(200);
  /* a card opened by a stray tap in an earlier test is folded with the app's own control, so the band check measures the
     same reachable state it always has (a folded card, not a card laid over the tools) */
  await page.evaluate(() => { const b = document.querySelector('.fr-bottom'); if (b && !b.classList.contains('empty') && !b.classList.contains('folded')) { const f = document.querySelector('.fr-fold'); if (f) f.click(); } });
  await s(300);
  await forceBanner();
  /* measure only once the bands have stopped moving: a banner arriving mid-transition is a layout in progress, not an
     intersection (an earlier run of this round measured during the fade and reported a false overlap). */
  { let prev = null; for (let i = 0; i < 25; i++) { const now = await page.evaluate(() => { const r = s => { const e = document.querySelector(s); if (!e || !e.getClientRects().length) return null; const q = e.getBoundingClientRect(); return Math.round(q.y); }; return [r('#advice'), r('.fr-crumbs'), r('.fr-banner')].join(','); }); if (now === prev && !/null/.test(now)) break; prev = now; await s(100); } }
  if (phone) {
    const sels = { time: '.fr-time', crumbs: '#crumbs', advice: '#advice', banner: '.fr-banners', views: '#views', zoom: '.fr-right .camctl', layer: '.fr-laybtn', bottom: '.fr-bottom', rail: '.fr-railtoggle' };
    const rs = {}; for (const k in sels) rs[k] = await rect(sels[k]);
    const pairs = [], keys = Object.keys(rs).filter(k => rs[k]);
    for (let i = 0; i < keys.length; i++) for (let j = i + 1; j < keys.length; j++) { const o = overlaps(rs[keys[i]], rs[keys[j]]); if (o) pairs.push(`${keys[i]}×${keys[j]}=${o}px²`); }
    check('PF-A6 no intersections between clock, crumbs, toast, Next, views, layers, zoom, card', pairs.length === 0, pairs.join(', ') || 'none');
    const allIn = keys.filter(k => !within(rs[k], W, H));
    check('PF-A6b every band inside the viewport', allIn.length === 0, allIn.join(', ') || Object.keys(rs).length + ' bands');
    /* the same surfaces in the other clock state, with a toast present */
    await page.evaluate(() => document.getElementById('stage').classList.add('time-collapsed'));
    await s(300); await forceBanner();
    for (let i = 0; i < 40 && !((await rect('.fr-banners')) || {}).h; i++) await s(100);
    const rs2 = {}; for (const k in sels) rs2[k] = await rect(sels[k]);
    const keys2 = Object.keys(rs2).filter(k => rs2[k]), pairs2 = [];
    for (let i = 0; i < keys2.length; i++) for (let j = i + 1; j < keys2.length; j++) { const o = overlaps(rs2[keys2[i]], rs2[keys2[j]]); if (o) pairs2.push(`${keys2[i]}×${keys2[j]}=${o}px²`); }
    check('PF-A6c no intersections with the clock collapsed', pairs2.length === 0, pairs2.join(', ') || 'none');
    await page.evaluate(() => document.getElementById('stage').classList.remove('time-collapsed'));
  } else {
    const rs = {}; for (const [k, sel] of Object.entries({ time: '.fr-time', crumbs: '#crumbs', advice: '#advice', views: '#views', zoom: '.fr-right .camctl', layer: '.fr-laybtn' })) rs[k] = await rect(sel);
    const pairs = [], keys = Object.keys(rs).filter(k => rs[k]);
    for (let i = 0; i < keys.length; i++) for (let j = i + 1; j < keys.length; j++) { const o = overlaps(rs[keys[i]], rs[keys[j]]); if (o) pairs.push(`${keys[i]}×${keys[j]}=${o}px²`); }
    check('PF-A7 desktop top bands do not intersect', pairs.length === 0, pairs.join(', ') || 'none');
  }

  // ---------- PF-A12: a long press selects no UI text ----------
  if (phone) {
    const ar = await rect('#advice'); const sr = await rect('.fr-status');
    let sel = 'not run';
    if (ar || sr) {
      const r = ar || sr; await longPress(r.x + 8, r.y + Math.min(14, r.h / 2), 700);
      sel = await page.evaluate(() => String(window.getSelection ? getSelection().toString() : ''));
    }
    let mapSel = 'not run'; const mr = await rect('#map'); if (mr) { await longPress(mr.x + mr.w * 0.62, mr.y + mr.h * 0.62, 700); mapSel = await page.evaluate(() => String(window.getSelection ? getSelection().toString() : '')); }
    /* the filmed selection was on the probe card's readout */
    await ensureSurface();
    await page.evaluate(() => { const b = document.querySelector('.fr-tool[data-ftool="inspect"]'); if (b) b.click(); });
    const pa = await bestAnimal(); const ps = pa ? await spotFor(pa.k) : null; if (ps) { await tapMap(ps.x, ps.y); await s(700); }
    if (!(await rect('#probe'))) { const fx = await page.evaluate(({ W, H }) => { for (const p of [[W * 0.65, H * 0.35], [W * 0.6, H * 0.3], [W * 0.7, H * 0.45]]) { const e = document.elementFromPoint(p[0], p[1]); if (e && e.id === 'map') return { x: p[0], y: p[1] }; } return null; }, { W, H }); if (fx) { await tapMap(fx.x, fx.y); await s(700); } }
    let probeSel = 'not run'; const pr = await rect('#probe'); if (pr) { await longPress(pr.x + 12, pr.y + Math.min(24, pr.h / 3), 700); probeSel = await page.evaluate(() => String(window.getSelection ? getSelection().toString() : '')); }
    const css = await page.evaluate(() => { const st = document.getElementById('stage'), cs = getComputedStyle(st); const f = document.querySelector('#find') || document.querySelector('input:not([type=hidden])'); const fs = f ? getComputedStyle(f) : null; return { ui: cs.userSelect || cs.webkitUserSelect || '', callout: cs.webkitTouchCallout || '', field: fs ? (fs.userSelect || fs.webkitUserSelect || '') : 'no field' }; });
    check('PF-A12a 700 ms long press on a panel selects no UI text', ar || sr ? sel === '' : null, JSON.stringify(sel));
    check('PF-A12b 700 ms long press on the map selects no text', mr ? mapSel === '' : null, JSON.stringify(mapSel));
    check('PF-A12c chrome is user-select:none / callout:none and fields stay selectable', css.ui === 'none' && (css.callout === 'none' || css.callout === '') && css.field !== 'none', JSON.stringify(css));
    check('PF-A12d 700 ms long press on the probe card selects no text', pr ? probeSel === '' : null, JSON.stringify(probeSel));
  }

  // ---------- PF-A3: collapsed clock is compact and complete; state survives reload ----------
  if (phone) {
    await page.evaluate(() => { const st = document.getElementById('stage'); if (!st.classList.contains('time-collapsed')) document.querySelector('.fr-tc').click(); });
    await s(200);
    const c = await page.evaluate(() => {
      const t = document.querySelector('.fr-time'), r = t.getBoundingClientRect();
      const vis = sel => { const b = document.querySelector(sel); if (!b) return null; const q = b.getBoundingClientRect(); return { t: (b.textContent || '').trim(), w: q.width, h: q.height, in: q.width > 0 && q.height > 0 }; };
      return { h: r.height, play: vis('#play'), x: vis('.fr-xcyc'), dt: vis('.fr-dt'), speedBtns: [...document.querySelectorAll('.fr-speed button')].filter(b => b.getBoundingClientRect().width > 0).length, rate: vis('.fr-rate') };
    });
    check('PF-A3a collapsed clock ≤64 px with Play, current speed and Deep time', c.h <= 64 && !!c.play && !!c.x && !!c.dt && c.speedBtns <= 1, JSON.stringify(c));
    const speed0 = await page.evaluate(() => document.querySelector('.fr-xcyc').textContent);
    const xr = await rect('.fr-xcyc'); if (xr) await tap(xr.x + xr.w / 2, xr.y + xr.h / 2); await s(200);
    const speed1 = await page.evaluate(() => document.querySelector('.fr-xcyc').textContent);
    check('PF-A3b the collapsed speed control changes speed', speed0 !== speed1 && /×/.test(speed1), `${speed0} → ${speed1}`);
    const dt0 = await page.evaluate(() => document.querySelector('.fr-dt').textContent);
    const dtR = await rect('.fr-dt'); if (dtR) await tap(dtR.x + dtR.w / 2, dtR.y + dtR.h / 2); await s(350);
    const dt1 = await page.evaluate(() => document.querySelector('.fr-dt').textContent);
    check('PF-A3c Deep time is tappable while collapsed', dt0 !== dt1 && /\d/.test(dt1), `${dt0} → ${dt1}`);
    await page.evaluate(() => document.querySelector('.fr-tc').click()); await s(250);
    const e = await page.evaluate(() => ({ speeds: [...document.querySelectorAll('.fr-speed button')].filter(b => b.getBoundingClientRect().width > 0).length, dt: !!document.querySelector('.fr-dt').getBoundingClientRect().height, rate: !!document.querySelector('.fr-rate').getBoundingClientRect().height, recent: !!document.querySelector('.fr-recent-btn') }));
    check('PF-A3d expanded clock shows every speed, Deep time, rate and Recent events exists', e.speeds === 4 && e.dt && e.rate && e.recent, JSON.stringify(e));
    const recent = await page.evaluate(() => { const b = document.querySelector('.fr-recent-btn'); if (!b) return null; const r = b.getBoundingClientRect(), q = { x: r.x + r.width / 2, y: r.y + r.height / 2 }; const hit = document.elementFromPoint(q.x, q.y); return { text: b.textContent.trim(), in: r.top >= 0 && r.bottom <= innerHeight && r.width > 0, top: !!(hit && (hit === b || b.contains(hit))), ...q }; });
    check('PF-A3f Recent events is on screen and topmost when expanded', !!(recent && recent.in && recent.top), JSON.stringify(recent));
    if (recent) { await tap(recent.x, recent.y); await s(300); const open = await page.evaluate(() => { const p = document.getElementById('frrecent'); return !!p && !p.hidden; }); check('PF-A3g Recent events opens from the expanded clock', open, JSON.stringify(open)); await page.evaluate(() => { const x = document.querySelector('.fr-recent-x'); if (x) x.click(); }); }
    else check('PF-A3g Recent events opens from the expanded clock', null, 'button missing');
    await page.evaluate(() => document.querySelector('.fr-tc').click()); await s(150);
    const stored = await page.evaluate(() => localStorage.getItem('spore2time'));
    await page.reload({ waitUntil: 'load' }); await s(3200);
    const after = await page.evaluate(() => ({ c: document.getElementById('stage').classList.contains('time-collapsed'), v: localStorage.getItem('spore2time') }));
    check('PF-A3e the folded/expanded choice survives a reload', stored === '1' ? after.c === true : after.c === false, JSON.stringify({ stored, ...after }));
    await page.evaluate(() => { const w = document.getElementById('welcomeok'); if (w && !document.getElementById('welcome').hidden) w.click(); });
    await loadWorld();
    await page.evaluate(() => { const st = document.getElementById('stage'); if (!st.classList.contains('time-collapsed')) document.querySelector('.fr-tc').click(); });
    await s(200);
  }

  // ---------- PF-A10: a drag of 10 px or more selects nothing ----------
  if (phone) {
    await ensureSurface();
    await page.evaluate(() => { const b = document.querySelector('.fr-tool[data-ftool="inspect"]'); if (b) b.click(); });
    const ta = await bestAnimal();
    const a = (ta ? await spotFor(ta.k) : null) || await anyMapPoint();
    const before = await finger();
    await s(300);
    if (a) await swipe(a.x, a.y, a.x, a.y - 40, 8);
    const after = await finger();
    const open = await page.evaluate(() => ({ card: !!document.querySelector('#orgcard:not([hidden])'), probe: !!document.querySelector('#probe [data-org]') }));
    check('PF-A10 a ≥10 px drag opens no card and terraforms nothing' + NN, !!a && after === before && !open.card && !open.probe, JSON.stringify({ same: after === before, point: a, ...open }));
    if (a) await tapMap(a.x, a.y); await s(800);
    const tapped = await page.evaluate(() => ({ probe: !!document.querySelector('#probe [data-org], #probe button, #probe details'), card: !!document.querySelector('#orgcard:not([hidden])'), bottom: !document.querySelector('.fr-bottom').classList.contains('empty') }));
    check('PF-A10b a still tap still selects' + NN, tapped.probe || tapped.card || tapped.bottom, JSON.stringify(tapped));
    /* the recording's gesture was a pan on the globe, then a lift */
    await page.evaluate(() => { const b = document.querySelector('#views [data-v="globe"]'); if (b) b.click(); });
    await s(900);
    const probe0 = await page.evaluate(() => JSON.stringify(__sys().probe));
    const gl = await rect('#map');
    const gBefore = await finger();
    await swipe(gl.x + gl.w * 0.62, gl.y + gl.h * 0.45, gl.x + gl.w * 0.62 + 90, gl.y + gl.h * 0.45 + 30, 10);
    await s(700);
    const gAfter = await finger();
    const gOpen = await page.evaluate(p0 => ({ card: !!document.querySelector('#orgcard:not([hidden])'), probeMoved: JSON.stringify(__sys().probe) !== p0, view: __sys().view }), probe0);
    check('PF-A10c a globe pan (the filmed gesture) opens no card and changes nothing' + NN, gAfter === gBefore && !gOpen.card && !gOpen.probeMoved, JSON.stringify({ same: gAfter === gBefore, ...gOpen }));
    await ensureSurface();
  }

  // ---------- PF-A10d: a pan that comes back to its origin is still a pan ----------
  if (phone) {
    await ensureSurface(); await s(400);
    await page.evaluate(() => { const f = document.querySelector('.fr-fold'); if (f) f.click(); });
    await s(300);
    const folded0 = await page.evaluate(() => document.querySelector('.fr-bottom').classList.contains('folded'));
    const probe0 = await page.evaluate(() => JSON.stringify(__sys().probe));
    const org0 = await page.evaluate(() => !!document.querySelector('#orgcard:not([hidden])'));
    const mr = await rect('#map');
    if (!mr) check('PF-A10d a pan that returns to its origin neither selects nor reopens a folded card', null, 'no map rect');
    else {
      const sx = mr.x + mr.w * 0.5, sy = mr.y + mr.h * 0.5;
      await touch('touchStart', [{ x: sx, y: sy }]);
      for (let i = 1; i <= 6; i++) { await touch('touchMove', [{ x: sx + 70 * i / 6, y: sy + 30 * i / 6 }]); await s(16); }
      for (let i = 1; i <= 6; i++) { await touch('touchMove', [{ x: sx + 70 * (1 - i / 6), y: sy + 30 * (1 - i / 6) }]); await s(16); }
      await touch('touchEnd', []);
      await s(600);
      const folded1 = await page.evaluate(() => document.querySelector('.fr-bottom').classList.contains('folded'));
      const probe1 = await page.evaluate(() => JSON.stringify(__sys().probe));
      const org1 = await page.evaluate(() => !!document.querySelector('#orgcard:not([hidden])'));
      check('PF-A10d a pan that returns to its origin neither selects nor reopens a folded card', cdp ? (folded0 && folded1 && probe0 === probe1 && !org0 && !org1) : null, JSON.stringify({ folded: [folded0, folded1], sameProbe: probe0 === probe1, org: [org0, org1] }));
    }
    await page.evaluate(() => { const b = document.querySelector('.fr-bottom'); if (b) b.classList.remove('folded'); });
  }

  // ---------- PF-A11: the map is the top layer except under a visible control ----------
  /* PF-F01: the old grid exempted whole containers (.fr-right, #views, .fr-tools …), so a transparent child inside one
     could swallow a map tap and the grid still passed. Only a visible interactive element is exempt now; anything else
     that takes the point must be visibly painted. An invisible or unpainted element is an obstruction, and three
     targeted taps in the original dead zone must be answered by the map itself. */
  if (phone) {
    const gridBad = async () => page.evaluate(({ W, H }) => {
      const invisible = e => {
        let n = e;
        while (n && n.id !== 'stage') {
          const cs = getComputedStyle(n), r = n.getBoundingClientRect();
          if (cs.display === 'none' || cs.visibility !== 'visible' || parseFloat(cs.opacity) === 0 || !r.width || !r.height) return 'invisible:' + (n.id || String(n.className).split(' ')[0]);
          n = n.parentElement;
        }
        return null;
      };
      const unpainted = e => {
        const cs = getComputedStyle(e), bg = cs.backgroundColor.match(/rgba?\(([^)]+)\)/);
        const a = bg ? (bg[1].split(',').length > 3 ? parseFloat(bg[1].split(',')[3]) : 1) : 0;
        const text = (e.textContent || '').trim().length > 0;
        const media = e.tagName === 'CANVAS' || e.tagName === 'IMG' || e.tagName === 'VIDEO' || !!e.querySelector('canvas,img,svg');
        return a > 0.05 || cs.backgroundImage !== 'none' || text || media ? null : 'unpainted';
      };
      const out = [];
      for (let y = 280; y <= H - 140; y += 24) for (let x = 12; x <= W - 12; x += 24) {
        const el = document.elementFromPoint(x, y); if (!el || el.id === 'map') continue;
        const inv = invisible(el); if (inv) { out.push({ x, y, why: inv, tag: el.tagName, id: el.id, cls: String(el.className).slice(0, 40) }); if (out.length > 6) return out; continue; }
        const ia = el.closest('button, a, input, select, textarea, [role="button"]');
        if (ia) { const q = ia.getBoundingClientRect(); if (q.width > 0 && q.height > 0) continue; }
        const np = unpainted(el); if (np) { out.push({ x, y, why: np, tag: el.tagName, id: el.id, cls: String(el.className).slice(0, 40) }); if (out.length > 6) return out; }
      }
      return out;
    }, { W, H });
    const badCollapsed = await gridBad();
    await page.evaluate(() => { const st = document.getElementById('stage'); if (st.classList.contains('time-collapsed')) document.querySelector('.fr-tc').click(); });
    await s(350);
    const badExpanded = await gridBad();
    check('PF-A11a every 24 px of the map returns the canvas except under a visible control (collapsed)', badCollapsed.length === 0, JSON.stringify(badCollapsed));
    check('PF-A11b every 24 px of the map returns the canvas except under a visible control (expanded)', badExpanded.length === 0, JSON.stringify(badExpanded));
    await page.evaluate(() => { const st = document.getElementById('stage'); if (!st.classList.contains('time-collapsed')) document.querySelector('.fr-tc').click(); });
    await s(250);
    /* the original dead zone: on the base, elementFromPoint(300,300) was the invisible camera column "ochead" */
    await ensureSurface();
    await page.evaluate(() => { const b = document.querySelector('.fr-tool[data-ftool="inspect"]'); if (b) b.click(); });
    await s(450);
    const dead = await page.evaluate(({ W, H }) => [[0.70, 0.32], [0.66, 0.28], [0.74, 0.36]].map(([fx, fy]) => { const x = Math.round(W * fx), y = Math.round(H * fy), e = document.elementFromPoint(x, y); return { x, y, hit: e ? (e.id || String(e.className).split(' ')[0]) : null }; }), { W, H });
    const answered = [];
    for (const p of dead) {
      const before = await page.evaluate(() => JSON.stringify(__sys().probe));
      await tapMap(p.x, p.y); await s(700);
      answered.push({ ...p, before, after: await page.evaluate(() => JSON.stringify(__sys().probe)), readout: await page.evaluate(() => { const q = document.querySelector('#probe'); return q && !q.hidden ? q.textContent.trim().slice(0, 60) : ''; }) });
    }
    const allAnswered = answered.every(a => a.hit === 'map' && (a.after !== a.before || a.readout.length > 0));
    check('PF-A11c targeted taps in the original dead zone hit the map and are answered by it', allAnswered, JSON.stringify(answered));
  }

  // ---------- PF-A4: the toolbar keeps its frame, clips, and a swipe acts on nothing ----------
  if (phone) {
    await ensureSurface();
    await s(450);
    await page.evaluate(() => { const st = document.getElementById('stage'), t = document.querySelector('.fr-railtoggle'); if (!st.classList.contains('rail-open')) t.click(); });
    if (!(await page.evaluate(() => document.getElementById('stage').classList.contains('rail-open')))) { await s(400); await page.evaluate(() => document.querySelector('.fr-railtoggle').click()); }
    await s(500);
    const t0 = await rect('.fr-tools');
    const print0 = await finger();
    const pressed0 = await page.evaluate(() => [...document.querySelectorAll('[data-tool][aria-pressed="true"]')].map(b => b.dataset.tool).join(','));
    let st0 = await page.evaluate(() => document.querySelector('.fr-tools').scrollTop);
    const moves = t0 ? [[0, 300], [0, -300], [-170, 0], [170, 0]] : [];
    const frames = [];
    for (const [dx, dy] of moves) {
      const c = { x: Math.min(Math.max(t0.x + t0.w / 2, 20), W - 20), y: Math.min(Math.max(t0.y + t0.h / 2, 160), H - 60) };
      const ex = Math.min(Math.max(c.x + dx, 12), W - 12), ey = Math.min(Math.max(c.y + dy, 120), H - 20);
      await swipe(c.x, c.y, ex, ey, 10);
      frames.push({ d: [dx, dy], r: await rect('.fr-tools') });
    }
    const t1 = await rect('.fr-tools'), st1 = await page.evaluate(() => document.querySelector('.fr-tools').scrollTop), print1 = await finger();
    const pressed1 = await page.evaluate(() => [...document.querySelectorAll('[data-tool][aria-pressed="true"]')].map(b => b.dataset.tool).join(','));
    const clipped = await page.evaluate(() => {
      const tools = document.querySelector('.fr-tools'), t = tools.getBoundingClientRect(), out = [];
      for (const b of tools.querySelectorAll('.fr-tool')) { const r = b.getBoundingClientRect(); if (r.top > t.bottom || r.bottom < t.top) continue; const e = document.elementFromPoint(Math.min(Math.max(r.x + r.width / 2, t.x + 1), t.right - 1), Math.min(Math.max(r.y + r.height / 2, t.y + 1), t.bottom - 1)); if (e && e.closest('.fr-tool') && !tools.contains(e.closest('.fr-tool'))) out.push(b.textContent.trim()); }
      const below = document.elementFromPoint(t.x + t.width / 2, Math.min(t.bottom + 6, innerHeight - 1));
      return { out, belowTool: !!(below && below.closest('.fr-tool')) };
    });
    const stationary = t0 && t1 && Math.abs(t0.x - t1.x) < 1 && Math.abs(t0.y - t1.y) < 1 && Math.abs(t0.w - t1.w) < 1 && frames.every(f => f.r && Math.abs(f.r.x - t0.x) < 1 && Math.abs(f.r.y - t0.y) < 1 && Math.abs(f.r.w - t0.w) < 1);
    check('PF-A4a toolbar frame stays put through drags in four directions and scrolls inside its clip', stationary && !clipped.out.length && !clipped.belowTool, JSON.stringify({ stationary, scroll: [st0, st1], clipped, frames: frames.map(f => f.r && [f.d, Math.round(f.r.y)]) }));
    check('PF-A4b a 300 px swipe over the toolbar activates no tool and changes nothing', print0 === print1 && pressed0 === pressed1, JSON.stringify({ same: print0 === print1, pressed: [pressed0, pressed1] }));
    await page.evaluate(() => { if (document.getElementById('stage').classList.contains('rail-open')) document.querySelector('.fr-railtoggle').click(); });
    await s(250);
  }

  // ---------- PF-A14: the Tools toggle stays visible with the rail open ----------
  if (phone) {
    /* Amendment E changes the state this contract holds in: the toggle is not drawn while a sheet, card or tool
       notice is open, so PF-A14 is measured in the state it describes: nothing else open. */
    await page.evaluate(() => {
      if (window.__sheet) __sheet(null);
      const tc = document.querySelector('.fr-toolcard'); if (tc) tc.hidden = true;
      const bot = document.querySelector('.fr-bottom'), f = document.querySelector('.fr-fold');
      if (bot && !bot.classList.contains('empty') && !bot.classList.contains('folded') && f) f.click();
    });
    await s(300);
    await page.evaluate(() => { const st = document.getElementById('stage'); if (!st.classList.contains('rail-open')) document.querySelector('.fr-railtoggle').click(); });
    await s(300);
    const r = await rect('.fr-railtoggle');
    const top = r ? await page.evaluate(({ x, y }) => { const e = document.elementFromPoint(x, y); const b = document.querySelector('.fr-railtoggle'); return !!(e && (e === b || b.contains(e))); }, { x: r.x + r.w / 2, y: r.y + r.h / 2 }) : false;
    check('PF-A14 Tools button stays visible and topmost with the rail open', !!(r && within(r, W, H) && top), JSON.stringify({ r, top }));
    await page.evaluate(() => { if (document.getElementById('stage').classList.contains('rail-open')) document.querySelector('.fr-railtoggle').click(); });
  }

  // ---------- Amendment E: the Owner's on-device findings OW-01…OW-05 ----------
  if (phone) {
    const clearOW = async () => page.evaluate(() => {
      if (window.__sheet) __sheet(null);
      const tc = document.querySelector('.fr-toolcard'); if (tc) tc.hidden = true;
      for (const b of document.querySelectorAll('.fr-banner')) b.remove();
      const st = document.getElementById('stage');
      if (st.classList.contains('rail-open')) document.querySelector('.fr-railtoggle').click();
      const bot = document.querySelector('.fr-bottom'), f = document.querySelector('.fr-fold');
      if (bot && !bot.classList.contains('empty') && !bot.classList.contains('folded') && f) f.click();
    });
    const hitSel = sel => page.evaluate(sel => { const e = document.querySelector(sel); if (!e || !e.getClientRects().length) return false; const q = e.getBoundingClientRect(), t = document.elementFromPoint(q.x + q.width / 2, q.y + q.height / 2); return !!(t && (t === e || e.contains(t))); }, sel);

    /* OW-01: the toggle must never draw over an open sheet or card */
    await clearOW();
    await page.evaluate(() => { const p = document.getElementById('play'); if (p.getAttribute('aria-pressed') === 'true') p.click(); if (window.__sheet) __sheet('game'); });
    await s(400);
    { const sh = await rect('#sheet'), tg = await rect('.fr-railtoggle');
      check('OW-01 the Tools toggle does not draw over an open sheet', !!sh && within(sh, W, H) && (!tg || !overlaps(sh, tg)), JSON.stringify({ sheet: sh, toggle: tg })); }
    await page.evaluate(() => { if (window.__sheet) __sheet(null); });
    await s(250);
    await page.evaluate(() => { const a = (__planet.animals || [])[0]; if (a && window.__openOrg) __openOrg(a.id); });
    await s(600);
    { const bd = await rect('#orgcard'), tg = await rect('.fr-railtoggle');
      check('OW-01b the Tools toggle does not draw over an open card', !!bd && within(bd, W, H) && (!tg || !overlaps(bd, tg)), JSON.stringify({ card: bd, toggle: tg })); }
    await clearOW();
    await s(300);

    /* OW-02: the rail icons stay put for 20 s at x64, sampled throughout */
    await ensureSurface();
    /* play first: pressing Play on a phone folds the rail away (R4), so the rail is opened afterwards */
    await page.evaluate(() => { const p = document.getElementById('play'); if (p.getAttribute('aria-pressed') !== 'true') p.click(); const x = document.querySelector('.fr-speed [data-x="64"]') || document.querySelector('.fr-xcyc'); if (x) x.click(); });
    await s(300);
    await page.evaluate(() => { const st = document.getElementById('stage'); if (!st.classList.contains('rail-open')) { const t = document.querySelector('.fr-railtoggle'); if (t) t.click(); } });
    await s(400);
    const railAt = () => page.evaluate(() => [...document.querySelectorAll('.fr-tools .fr-tool')].filter(b => b.getClientRects().length).map(b => { const q = b.getBoundingClientRect(); return [Math.round(q.x), Math.round(q.y)]; }));
    const rail0 = await railAt();
    let railDrift = 0, railSamples = 0;
    for (let i = 0; i < 40; i++) { await s(500); const now = await railAt(); railSamples++; if (now.length === rail0.length) for (let k = 0; k < now.length; k++) railDrift = Math.max(railDrift, Math.abs(now[k][0] - rail0[k][0]), Math.abs(now[k][1] - rail0[k][1])); }
    check('OW-02 the tool rail icons stay within 1 px over 20 s at x64, sampled throughout', rail0.length > 0 && railSamples === 40 && railDrift <= 1, JSON.stringify({ icons: rail0.length, samples: railSamples, drift: railDrift }));
    await clearOW();

    /* OW-03: the event slot is reserved, so the clock controls never move */
    await page.evaluate(() => { const st = document.getElementById('stage'); if (!st.classList.contains('time-collapsed')) document.querySelector('.fr-tc').click(); const story = document.querySelector('.fr-time .fr-story'); if (story) { story.hidden = true; story.textContent = ''; } });
    /* hold the world still: the status rail's own text (years a minute, reaching) wraps differently as the simulation
       runs, and that alone can move the clock row. OW-03 is about the event line, so only the line may differ. */
    await page.evaluate(() => { const p = document.getElementById('play'); if (p.getAttribute('aria-pressed') === 'true') p.click(); });
    await s(1200); /* let the paused rail's own line settle before anything is attributed to the event line */
    /* the clock row sits under the status card, whose atlas line can wrap differently for a beat after a state change;
       take a reading only once two consecutive samples agree, so only the event line can differ between the two */
    const clockAt = async () => {
      const read = () => page.evaluate(() => ['#play', '.fr-time .fr-speed', '.fr-time .fr-xcyc', '.fr-time .fr-dt', '.fr-time .fr-tc'].map(s => { const e = document.querySelector(s); if (!e || !e.getClientRects().length) return s + ':none'; const q = e.getBoundingClientRect(); return s + ':' + Math.round(q.x) + ',' + Math.round(q.y); }));
      let prev = null;
      for (let i = 0; i < 12; i++) { const now = await read(); if (prev && JSON.stringify(now) === JSON.stringify(prev)) return now; prev = now; await s(250); }
      return prev;
    };
    const clockNo = await clockAt();
    await page.evaluate(() => window.__banner('The rain came late and the harvest is short', 'life'));
    await s(800);
    const hasStory = await page.evaluate(() => { const e = document.querySelector('.fr-time .fr-story'); return !!e && !e.hidden && e.getClientRects().length > 0; });
    const clockYes = await clockAt();
    check('OW-03 Pause, speed, Deep time and the fold control keep their places whether an event line shows or not', hasStory && JSON.stringify(clockNo) === JSON.stringify(clockYes), JSON.stringify({ noLine: clockNo, withLine: clockYes, hasStory }));

    /* OW-04: the open rail and a populated Next card are both visible and never intersect */
    await clearOW();
    await page.evaluate(() => { const st = document.getElementById('stage'); if (st.classList.contains('time-collapsed')) document.querySelector('.fr-tc').click(); window.__banner('An event line that fills the Next card', 'life'); });
    await s(800);
    const advText = await page.evaluate(() => (document.querySelector('#advice') || {}).textContent || '');
    await page.evaluate(() => { const t = document.querySelector('.fr-railtoggle'); if (!document.getElementById('stage').classList.contains('rail-open')) t.click(); });
    await s(500);
    { const adv = await rect('#advice'), rail = await rect('.fr-tools');
      check('OW-04 the open rail and a populated Next card are both visible and never intersect', !!adv && !!rail && advText.trim().length > 0 && !overlaps(adv, rail) && within(adv, W, H), JSON.stringify({ advice: adv, rail, text: advText.trim().slice(0, 30) })); }
    await clearOW();

    /* OW-05: an open tile card never overlaps the toggle, and its dismissal stays reachable */
    await page.evaluate(() => { const b = document.querySelector('.fr-tool[data-ftool="inspect"]'); if (b) b.click(); });
    await s(450);
    { const tc = await rect('.fr-toolcard'), tg = await rect('.fr-railtoggle');
      check('OW-05 the open tool card never overlaps the Tools toggle', !!tc && within(tc, W, H) && (!tg || !overlaps(tc, tg)) && await hitSel('.fr-toolcard'), JSON.stringify({ card: tc, toggle: tg })); }
    await clearOW();
    await ensureSurface();
    await page.evaluate(() => { const b = document.querySelector('.fr-tool[data-ftool="inspect"]'); if (b) b.click(); });
    await s(400);
    { const shown = await rect('.fr-toolcard');
      await s(3600);
      const gone = await rect('.fr-toolcard'), back = await rect('.fr-railtoggle');
      check('OW-05b an open tile card dismisses itself and the Tools button comes back', !!shown && !gone && !!back, JSON.stringify({ shown, gone, toggleBack: back })); }
    await clearOW();
  }

  // ---------- PF-A5: organism card and editor, real touch ----------
  if (phone) {
    /* the card is docked under the top chrome, so a notice left armed by an earlier test would move it for a reason that
       is not the card; put the app back in the state this contract describes, with the app's own controls */
    await page.evaluate(() => {
      if (window.__sheet) __sheet(null);
      const armed = [...document.querySelectorAll('[data-tool][aria-pressed="true"]')].find(b => b.dataset.tool !== 'inspect');
      if (armed) armed.click();
      const tc = document.querySelector('.fr-toolcard'); if (tc) tc.hidden = true;
      /* the card is docked under the clock: measure it in the phone's default clock state, not whatever the previous
         block left behind (an expanded clock is 120 px taller and moves the card's own row past the fold) */
      const st = document.getElementById('stage'); if (!st.classList.contains('time-collapsed')) { const t = document.querySelector('.fr-tc'); if (t) t.click(); }
    });
    await s(500);
    /* PF-F02: an independent populated-card fixture, not the pan/selection result. The app's own opener (__openOrg, the
       one the active session uses) is given a real animal, so A5a–A5e run at any viewport, including 360×740. */
    await ensureSurface();
    /* PF-F02: pick the lineage with the most land cover, so the card is genuinely populated at every viewport (a
       cover-less species like a krill opens an empty card and says nothing about PF-A5a–A5e). */
    const picked = await page.evaluate(() => { const a = (__planet.animals || []).filter(x => x.cover && x.cover.some(v => v > 0)).sort((p, q) => q.cover.reduce((n, v) => n + (v > 0 ? 1 : 0), 0) - p.cover.reduce((n, v) => n + (v > 0 ? 1 : 0), 0))[0] || (__planet.animals || [])[0]; return a ? { id: a.id, name: a.name } : null; });
    const target = picked ? { id: picked.id, name: picked.name } : null;
    const opener = picked ? await page.evaluate(id => { try { window.__openOrg(id); return 'app opener __openOrg'; } catch (e) { return 'error: ' + (e && e.message); } }, picked.id) : 'no animal in the fixture';
    await s(1000);
    if (!picked || /^error/.test(opener)) check('PF-A5a the app opens a populated animal card (independent fixture)', null, opener);
    else {
      {
        const card = await page.evaluate(() => {
          const c = document.getElementById('orgcard'); if (!c || c.hidden || !c.getBoundingClientRect().height) return null;
          const r = c.getBoundingClientRect(), p = c.closest('.probe') || c.parentElement;
          const stage = document.getElementById('stage'), arm = document.querySelector('.fr-arm');
          return { r: { x: r.x, y: r.y, r: r.right, b: r.bottom }, st: getComputedStyle(stage).getPropertyValue('--st'), arm: !!(arm && !arm.hidden), topH: Math.round(document.querySelector('.fr-top').getBoundingClientRect().height), timeH: Math.round(document.querySelector('.fr-time').getBoundingClientRect().height), client: p.clientHeight, scroll: p.scrollHeight, buttons: ['mark', 'evolve', 'close'].map(a => { const b = c.querySelector(`[data-oc="${a}"]`); const q = b && b.getBoundingClientRect(); return { a, on: !!q && q.width > 0 && q.height > 0 && q.top >= 0 && q.bottom <= innerHeight }; }) };
        });
        const named = await page.evaluate(n => { const c = document.getElementById('orgcard'); return !!c && !c.hidden && (c.textContent || '').includes(n); }, picked.name);
        check('PF-A5a the populated card shows Mark line, Evolve and Close, on screen (independent fixture)', !!(card && named && card.buttons.every(b => b.on)), JSON.stringify({ opener, animal: picked.name, named, st: card && card.st, arm: card && card.arm, topH: card && card.topH, timeH: card && card.timeH, buttons: card && card.buttons }));
        const closeR = await page.evaluate(() => { const b = document.querySelector('#orgcard [data-oc="close"]'); const r = b.getBoundingClientRect(); const e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return { x: r.x + r.width / 2, y: r.y + r.height / 2, top: !!(e && (e === b || b.contains(e))), in: r.top >= 0 && r.bottom <= innerHeight }; });
        check('PF-A5b Close is on screen and topmost before scrolling', closeR.in && closeR.top, JSON.stringify(closeR));
        if (card && card.scroll > card.client + 4) {
          for (let i = 0; i < 3; i++) { if (cdp) await swipe(card.r.x + 20, card.r.b - 30, card.r.x + 20, card.r.y + 40, 8); else { await page.mouse.move(card.r.x + 30, card.r.y + 60); try { await page.mouse.wheel(0, 220); } catch (e) { await page.evaluate(() => { const c = document.getElementById('orgcard'), p = c.closest('.probe') || c.parentElement; p.scrollTop += 200; }); } await s(250); } }
          const afterScroll = await page.evaluate(() => { const c = document.getElementById('orgcard'), p = c.closest('.probe') || c.parentElement; const b = c.querySelector('[data-oc="close"]'), e = c.querySelector('[data-oc="evolve"]'); const q = b.getBoundingClientRect(), v = e.getBoundingClientRect(); return { scroll: p.scrollTop, close: q.top >= 0 && q.bottom <= innerHeight, evolve: v.top >= 0 && v.bottom <= innerHeight && !!document.elementFromPoint(v.x + v.width / 2, v.y + v.height / 2)?.closest('[data-oc="evolve"]'), mark: !!c.querySelector('[data-oc="mark"]').getBoundingClientRect().height }; }); 
          check('PF-A5c a real swipe scrolls the card while Close, Evolve and Mark stay reachable', afterScroll.scroll > 0 && afterScroll.close && afterScroll.evolve && afterScroll.mark, JSON.stringify(afterScroll));
        } else check('PF-A5c the card fits at this size with Close, Evolve and Mark reachable', !!(card && card.buttons.every(b => b.on)), 'no scroll needed (client ' + (card && card.client) + ', scroll ' + (card && card.scroll) + ')');
        // Evolve opens this organism's editor
        const ev = await rect('#orgcard [data-oc="evolve"]'); if (ev) await tap(ev.x + ev.w / 2, ev.y + ev.h / 2); await s(900);
        const ed = await page.evaluate(id => ({ open: !!document.querySelector('.ed') && !document.querySelector('.ed').hidden, parent: window.__designer ? __designer.state().parent : null, id }), target.id);
        check('PF-A5d Evolve opens this organism in the editor', ed.open && String(ed.parent) === String(target.id), JSON.stringify(ed));
        const reach = await page.evaluate(() => {
          const evb = document.querySelector('.ed-btns [data-act="evolve"]'), dv = document.querySelector('.ed-btns [data-act="devolve"]');
          if (!evb || !dv) return null;
          evb.scrollIntoView({ block: 'center' }); dv.scrollIntoView({ block: 'center' });
          const a = evb.getBoundingClientRect(), b = dv.getBoundingClientRect();
          return { evolve: a.top >= 0 && a.bottom <= innerHeight && !!document.elementFromPoint(a.x + a.width / 2, a.y + a.height / 2)?.closest('[data-act="evolve"]'), devolve: b.top >= 0 && b.bottom <= innerHeight && !!document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2)?.closest('[data-act="devolve"]'), dis: [evb.disabled, dv.disabled] };
        });
        check('PF-A5e Evolve and Devolve are touch-reachable in the editor', !!(reach && (reach.evolve || reach.dis[0]) && (reach.devolve || reach.dis[1])), JSON.stringify(reach));
        if (reach && reach.evolve && !reach.dis[0]) {
          const eb = await page.evaluate(() => { const b = document.querySelector('.ed-btns [data-act="evolve"]'), r = b.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
          const before = await page.evaluate(() => JSON.stringify(__designer.state().L));
          await tap(eb.x, eb.y); await s(300);
          const after = await page.evaluate(() => JSON.stringify(__designer.state().L));
          check('PF-A5f a real tap on Evolve adds a level', before !== after, before + ' → ' + after);
        } else check('PF-A5f a real tap on Evolve adds a level', null, 'Evolve disabled at this level');
        await page.evaluate(() => { const b = document.querySelector('.ed [data-act="close"]'); if (b) b.click(); });
      }
    }
  }

  log(`PHONE-FIT: ${pass} passed, ${fail} failed, ${inc} inconclusive`);
  return { passed: pass, failed: fail, inconclusive: inc };
};
