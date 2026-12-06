// LS-L09 (DIR-D215) — where focus goes when a panel closes.
//   W=430  H=932  "$FREEBUFF_BUN" tests/serve.js tests/v_l09.js
//   W=1400 H=850  "$FREEBUFF_BUN" tests/serve.js tests/v_l09.js
//
// Rules this file keeps:
//   * the opener is whatever had focus when the sheet opened, set here by focusing the control and then clicking it —
//     the same thing a pointer press does, and the same thing the product records.
//   * the expected target is named exactly (an icon, by data-tab), never "anything that is not the body": the old chain
//     could land on the phone rail's opener, which looks like a pass at 430 and is not the rule.
//   * every case ends by reading document.activeElement — focus is proved, not assumed.
module.exports = async (page, log) => {
  const s = ms => new Promise(r => setTimeout(r, ms));
  let pass = 0, fail = 0;
  const check = (n, ok, x) => { ok ? pass++ : fail++; log((ok ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? ' — ' + x : '')); };

  await s(5600);
  await page.evaluate(() => { const w = document.getElementById('welcomeok'); if (w && !document.getElementById('welcome').hidden) w.click(); });
  await s(700);
  const vp = await page.evaluate(() => [innerWidth, innerHeight]);
  log('L-09 at ' + vp.join('x'));

  const where = () => page.evaluate(() => {
    const a = document.activeElement;
    const name = e => !e ? 'null' : e === document.body ? 'body' : (e.id ? '#' + e.id : '') +
      (e.dataset && e.dataset.tab ? '[tab=' + e.dataset.tab + ']' : '') + '.' + [...e.classList].join('.');
    return { active: name(a), tab: a && a.dataset ? (a.dataset.tab || '') : '', body: a === document.body,
      inSheet: !!(a && a.closest && a.closest('#sheet')),
      isIcon: !!(a && a.classList && a.classList.contains('fr-icon')),
      inStrip: !!(a && a.closest && a.closest('.fr-icons')),
      usable: !!(a && a !== document.body && a.isConnected && a.getClientRects().length > 0 && a.tabIndex >= 0),
      rail: !!document.querySelector('.fr-railtoggle'), railShown: (() => { const r = document.querySelector('.fr-railtoggle'); return !!(r && r.getClientRects().length > 0); })() };
  });

  /* ---------------- L-09-01 a valid opener gets focus back (the case that must not regress) ---------------- */
  {
    const opened = await page.evaluate(async () => {
      const w = ms => new Promise(r => setTimeout(r, ms));
      const ic = document.querySelector('.fr-icon[data-tab="planet"]');
      if (!ic) return { err: 'no planet icon' };
      ic.focus(); ic.click(); await w(140);
      const open = !document.getElementById('sheet').hidden;
      document.querySelector('#sheet .fr-close').click(); await w(140);
      return { open, active: document.activeElement === ic };
    });
    const at = await where();
    check('L-09-01 a panel closed by its own button returns focus to the control that opened it',
      opened.open && opened.active && at.isIcon && at.tab === 'planet' && !at.body, JSON.stringify({ opened, at }));
  }

  /* ---------------- L-09-02 the opener lives inside the panel that closes ---------------- */
  {
    const seen = await page.evaluate(async () => {
      const w = ms => new Promise(r => setTimeout(r, ms));
      const stage = document.getElementById('stage'), icons = document.querySelector('.fr-icons');
      const ic = document.querySelector('.fr-icon[data-tab="planet"]');
      if (!ic) return { err: 'no planet icon' };
      const idx = [...icons.children].indexOf(ic);
      ic.focus(); ic.click(); await w(140);
      /* the panel owns the strip: the recorded opener is now inside the panel that is about to close */
      document.querySelector('#sheet .fr-sheetbody').appendChild(ic);
      ic.focus(); await w(40);
      const inSheetNow = ic.closest('#sheet') === document.getElementById('sheet');
      document.querySelector('#sheet .fr-close').click(); await w(160);
      const a = document.activeElement;
      const snap = { inSheetNow, body: a === document.body, isIcon: !!(a && a.classList && a.classList.contains('fr-icon')),
        inStrip: !!(a && a.closest && a.closest('.fr-icons')), inSheet: !!(a && a.closest && a.closest('#sheet')),
        tab: a && a.dataset ? (a.dataset.tab || '') : '', tag: a && a.tagName };
      icons.insertBefore(ic, icons.children[idx] || null);   /* put the strip back as it was */
      return snap;
    });
    check('L-09-02 an opener that is hidden inside the closing panel is replaced by a control still on screen',
      seen.inSheetNow && !seen.body && seen.isIcon && seen.inStrip && !seen.inSheet, JSON.stringify(seen));
  }

  /* ---------------- L-09-03 the opener is disconnected before the panel closes ---------------- */
  {
    const seen = await page.evaluate(async () => {
      const w = ms => new Promise(r => setTimeout(r, ms));
      const t = document.createElement('button');
      t.type = 'button'; t.id = 'l09temp'; t.textContent = 'temporary';
      t.style.cssText = 'position:fixed;left:10px;top:10px;z-index:99;width:60px;height:30px';
      document.getElementById('stage').appendChild(t);
      t.focus(); window.__sheet('game'); await w(140);
      t.remove();                                          /* the control that opened it is gone */
      document.querySelector('#sheet .fr-close').click(); await w(160);
      const a = document.activeElement;
      return { body: a === document.body, isIcon: !!(a && a.classList && a.classList.contains('fr-icon')),
        tab: a && a.dataset ? (a.dataset.tab || '') : '', tag: a && a.tagName };
    });
    check('L-09-03 a disconnected opener is replaced by the icon of the panel that just closed',
      !seen.body && seen.isIcon && seen.tab === 'game', JSON.stringify(seen));
  }

  /* ---------------- L-09-04 no opener and no icon of its own: the last fallback must be real ---------------- */
  {
    const seen = await page.evaluate(async () => {
      const w = ms => new Promise(r => setTimeout(r, ms));
      const icons = document.querySelector('.fr-icons');
      const ic = icons.querySelector('.fr-icon[data-tab="life"]');
      if (!ic) return { err: 'no life icon' };
      const idx = [...icons.children].indexOf(ic);
      ic.focus(); ic.click(); await w(140);
      ic.remove();                                         /* the panel's own icon is gone too */
      document.querySelector('#sheet .fr-close').click(); await w(160);
      const a = document.activeElement;
      const snap = { body: a === document.body, isIcon: !!(a && a.classList && a.classList.contains('fr-icon')),
        inStrip: !!(a && a.closest && a.closest('.fr-icons')), tag: a && a.tagName,
        rail: !!document.querySelector('.fr-railtoggle'),
        railShown: (() => { const r = document.querySelector('.fr-railtoggle'); return !!(r && r.getClientRects().length > 0); })() };
      icons.insertBefore(ic, icons.children[idx] || null);
      return snap;
    });
    check('L-09-04 with no opener and no icon of its own, focus still lands on a visible icon — the desktop rail is not shown, and is not required',
      !seen.body && seen.isIcon && seen.inStrip && (vp[0] < 700 || seen.railShown === false), JSON.stringify(seen));
  }

  log(pass + ' passed, ' + fail + ' failed');
  return { passed: pass, failed: fail };
};
