// build 108 (independent audit, F-01): text that came in with a world is drawn as text, never as markup.
//  1. a world whose text carries markup opens with every angle bracket made inert at the door — refused nothing, so a player who typed < in a
//     question or a name is never locked out of their own save, and no string the game then holds can close a tag;
//  2. a world that is sound is still accepted;
//  3. every lineage given markup is drawn as text by the panels that list names (ui.js and the designer dropdown);
//  4. nothing in the page creates an element from it or runs its handler.
// Verified by hand in a real browser on 28 November 2026; this file is that check, kept.
module.exports = async (page, log) => {
  const s = ms => new Promise(r => setTimeout(r, ms));
  await s(6000);
  let pass = 0, fail = 0;
  const check = (n, ok, x) => { ok ? pass++ : fail++; log((ok ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? ' — ' + x : '')); };

  const door = await page.evaluate(() => {
    const mk = () => { const g = window.__save.snapshotGame(); g.format = window.Saves.FORMAT; g.v = window.Saves.SAVE_VERSION; return g; };
    const clean = mk(), dirty = mk();
    dirty.system.bodies[dirty.cur].name = '<img src=x onerror="window.__xss=1">';
    const why = g => { try { return { msg: 'ACCEPTED', n: window.Saves.checkGame(g) }; } catch (e) { return { msg: 'refused: ' + e.message, n: 0 }; } };
    const r = { clean: why(clean).msg, dirty: why(dirty), name: dirty.system.bodies[dirty.cur].name };
    let left = 0; const seen = new Set();
    (function w(v) { if (!v || typeof v !== 'object' || seen.has(v) || ArrayBuffer.isView(v)) return; seen.add(v);
      if (Array.isArray(v)) return v.forEach(w); if (v instanceof Map) { for (const [k, x] of v) { w(k); w(x); } return; } if (v instanceof Set) return [...v].forEach(w);
      for (const k of Object.keys(v)) { const x = v[k]; if (typeof x === 'string') { if (/[<>]/.test(x)) left++; } else w(x); } })(dirty);
    r.left = left; return r;
  });
  check('A world that is sound still opens', door.clean === 'ACCEPTED', door.clean.slice(0, 60));
  check('A name that carries markup opens, made inert — a player is never locked out of their own world', door.dirty.msg === 'ACCEPTED' && door.dirty.n >= 1 && !/[<>]/.test(door.name), `${door.dirty.msg}, ${door.dirty.n} piece(s) changed, name now ${door.name}`);
  check('After the door no string in the world holds < or >', door.left === 0, door.left + ' left');

  // 3 and 4: markup in every lineage name, then let the panels redraw
  const panels = await page.evaluate(async () => {
    const s = ms => new Promise(r => setTimeout(r, ms));
    const p = window.__planet, bomb = '<img src=x onerror="window.__xss=(window.__xss||0)+1; window.__xssAt=(this.closest(\'[id]\')||{id:\'?\'}).id">';
    p.p.geo = 1000;
    for (let i = 0; i < 8 && p.species.length === 0; i++) { window.__test.runSteps(40); await s(60); }
    window.__xss = 0; window.__xssAt = '';
    for (const x of p.species) x.name = bomb;
    for (const x of p.animals) x.name = bomb;
    for (const x of p.fungi) x.name = bomb;
    p.year = -1; try { document.getElementById('dking').dispatchEvent(new Event('change')); } catch (e) {}
    await s(3500);
    const el = id => document.getElementById(id);
    return { fired: window.__xss, at: window.__xssAt, imgs: document.querySelectorAll('img[src="x"]').length,
      lin: el('lin') ? el('lin').innerHTML.includes('&lt;img') : null, dparent: el('dparent') ? el('dparent').innerHTML.includes('&lt;img') : null };
  });
  check('The lineage list draws such a name as text, not as an element', panels.imgs === 0 && panels.lin === true, `${panels.imgs} elements built, escaped: ${panels.lin}`);
  check('The designer dropdown draws such a name as text too', panels.dparent === true, `escaped: ${panels.dparent}`);
  check('Nothing in the page runs it', !panels.fired, panels.fired ? `a handler ran in #${panels.at}` : 'no handler ran');

  const esc = await page.evaluate(() => window.Saves.esc('<b>"x" & \'y\'</b>'));
  check('The shared escaping helper escapes every dangerous character', esc === '&lt;b&gt;&quot;x&quot; &amp; &#39;y&#39;&lt;/b&gt;', esc);

  log(pass + ' passed, ' + fail + ' failed');
};
