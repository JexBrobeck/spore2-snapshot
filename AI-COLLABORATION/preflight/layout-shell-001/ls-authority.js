/* LS-AUTHORITY (DIR-D266 items 2 and 3) — the one authoritative oracle.
 *
 * SNAP is a full snapshot digest of the save picture: Saves.hash() over the whole game object, so every field the
 * product would write to a save is covered — terrain, climate, soils, species, settlements, realms, wars, the ledger,
 * the roaming creatures, the energy bank and the RNG stream. DIR-D262 excluded `hash` because it was believed to carry
 * the camera and the viewport; measured on a paused world (see tests/evidence/layout-shell-002/d266-authority-probe.log,
 * and the probe it records) the snapshot holds NO camera or viewport field at all: with the world paused the hash is
 * byte-identical across a 430×932 → 1400×900 resize and identical on two reads 500 ms apart. So `hash` is KEPT, and the
 * named fields below are normalized only if a build ever puts them in the snapshot:
 *
 *   when    the wall-clock stamp of when the picture was taken: it changes on every call and carries no world state
 *   cam     the camera is a view of the world, not the world: a resize may re-fit it
 *   camera  the same view under the name another build might use
 *   vw      the viewport width is presentation: a resize changes it by definition
 *   vh      the viewport height is presentation: a resize changes it by definition
 *   zoom    the zoom level is presentation: the same world drawn closer
 *
 * The reading also carries the readings an authority claim needs beside the digest: the energy bank, the year, a digest
 * of the planet's own RNG stream, the seed, the species census and the settlement census. A caller asserts the world is
 * populated (species > 0 and settlements > 0) before it starts: an empty world makes every boundary trivially equal.
 *
 * Pausing is part of the oracle, not of the checks: a running world changes year and RNG between two reads, and then no
 * snapshot could ever be compared. SNAP({ pause: true, leave: true }) pauses through the product's real Play control and
 * leaves it paused; the caller restores it once, at the end, with RESUME(reading.wasPlaying).
 *
 * NODE_SAMPLE / NODE_COMPARE are the node-identity oracle (item 3), used for BOTH hosted nodes (#tools and the Danger
 * box). Each sample queries the currently mounted element independently, requires it to be unique and connected, and
 * keeps the element, its parent and its whole sibling list as NODE REFERENCES in the page, so the comparison is between
 * nodes, never between class names.
 */
const VERSION = 'ls-authority/1';

const NORMALIZED = [
  ['when', 'the wall-clock stamp of when the picture was taken: it changes on every call and carries no world state'],
  ['cam', 'the camera is a view of the world, not the world: a resize may re-fit it'],
  ['camera', 'the same view under the name another build might use'],
  ['vw', 'the viewport width is presentation: a resize changes it by definition'],
  ['vh', 'the viewport height is presentation: a resize changes it by definition'],
  ['zoom', 'the zoom level is presentation: the same world drawn closer']
];

/* in-page: pause if asked, read the whole picture, restore unless the caller keeps it paused */
async function SNAP(opts) {
  const o = opts || {};
  const play = document.getElementById('play');
  const was = !!(play && play.getAttribute('aria-pressed') === 'true');
  if (o.pause && was) play.click();
  if (o.pause || o.settleMs) await new Promise(r => setTimeout(r, o.settleMs || 900));
  const read = () => {
    if (!window.__save || !window.Saves) return { version: VERSION, ok: false, why: 'no save host on this page' };
    const g0 = window.__save.snapshotGame();
    const NORM = ['when', 'cam', 'camera', 'vw', 'vh', 'zoom'];
    /* copy, never mutate the product's own picture; a named field is normalized only where it exists */
    const g = Object.assign({}, g0);
    for (const k of NORM) if (k in g) g[k] = 0;
    g.system = Object.assign({}, g0.system, { bodies: (g0.system.bodies || []).map(b => {
      const p = b.planet; if (!p) return b;
      let q = p; for (const k of NORM) if (k in p) { if (q === p) q = Object.assign({}, p); q[k] = 0; }
      return Object.assign({}, b, { planet: q });
    }) });
    g.format = window.Saves.FORMAT; g.v = window.Saves.SAVE_VERSION;
    const P = (g0.system.bodies[g0.cur] || {}).planet || {};
    const rs = P.rs ? Array.from(P.rs) : null;
    const rsh = rs ? rs.reduce((a, v) => (Math.imul(a, 31) + (v | 0)) | 0, 7) : null;
    return { version: VERSION, ok: true, hash: window.Saves.hash(g),
      bank: typeof g0.bank === 'number' ? g0.bank : null, year: typeof P.year === 'number' ? Math.round(P.year) : null,
      rs: rsh, rsLen: rs ? rs.length : null, seed: P.seed === undefined ? null : P.seed, cur: g0.cur,
      species: (P.species || []).length + (P.animals || []).length + (P.fungi || []).length,
      towns: (P.settlements || []).length, bodies: (g0.system.bodies || []).length,
      vp: { w: innerWidth, h: innerHeight }, normalized: NORM.slice() };
  };
  const out = read();
  out.wasPlaying = was;
  out.paused = !!(play && play.getAttribute('aria-pressed') !== 'true');
  if (was && !o.leave) play.click();
  return out;
}

/* in-page: put the play state back exactly as the first SNAP found it */
function RESUME(was) {
  const play = document.getElementById('play');
  if (was && play && play.getAttribute('aria-pressed') !== 'true') play.click();
  return { playing: !!(play && play.getAttribute('aria-pressed') === 'true'), wanted: !!was };
}

/* in-page: sample both hosted nodes at one boundary. The element, its parent and its sibling list are kept as node
   references; nothing here compares a class name. */
function NODE_SAMPLE(phase) {
  const find = key => key === 'tools'
    ? [...document.querySelectorAll('#tools')]
    : [...document.querySelectorAll('.fr-danger')].filter(b => b.querySelector('[data-danger="Wipe out all life"]'));
  const snaps = window.__nodeSnaps || (window.__nodeSnaps = {});
  const take = key => {
    const all = find(key), el = all[0] || null, parent = el ? el.parentElement : null;
    const sibs = parent ? [...parent.children] : [];
    const s = { el, unique: all.length === 1, found: all.length, connected: !!(el && el.isConnected), parent, sibs,
      idx: el && parent ? sibs.indexOf(el) : -1 };
    (snaps[key] = snaps[key] || {})[phase] = s;
    const panel = el && el.closest('[data-tabpanel]') ? el.closest('[data-tabpanel]') : null;
    const tray = el && el.closest('.ls-tray') ? el.closest('.ls-tray') : null;
    return { unique: s.unique, found: s.found, connected: s.connected, idx: s.idx, siblings: sibs.length,
      first: !!el && sibs[0] === el, last: !!el && sibs[sibs.length - 1] === el,
      parent: parent ? (parent.id ? '#' + parent.id : '') + '.' + String(parent.className || parent.tagName).split(' ')[0] : null,
      panel: panel ? panel.dataset.tabpanel : null, tray: tray ? tray.dataset.tray : null };
  };
  const out = { phase, tools: take('tools'), danger: take('danger') };
  window.__nodeSnaps.last = out;
  return out;
}

/* in-page: compare two boundaries by NODE REFERENCE — the element, its parent, and every sibling in order */
function NODE_COMPARE(a, b) {
  if (Array.isArray(a)) { b = a[1]; a = a[0]; } /* page.evaluate passes one argument */
  const snaps = window.__nodeSnaps || {};
  const out = { phases: [a, b], keys: {} };
  for (const key of ['tools', 'danger']) {
    const A = (snaps[key] || {})[a], B = (snaps[key] || {})[b];
    if (!A || !B) { out.keys[key] = { ok: false, why: 'a boundary was not sampled' }; continue; }
    const sameSiblings = A.sibs.length === B.sibs.length && A.sibs.every((e, i) => e === B.sibs[i]);
    out.keys[key] = { ok: !!(A.el && B.el && A.el === B.el && A.unique && B.unique && A.connected && B.connected
      && A.parent === B.parent && A.idx === B.idx && sameSiblings),
      sameNode: A.el === B.el, bothUnique: A.unique && B.unique, bothConnected: A.connected && B.connected,
      sameParent: A.parent === B.parent, sameIndex: A.idx === B.idx, sameSiblings, siblings: A.sibs.length, idx: A.idx };
  }
  out.ok = Object.keys(out.keys).every(k => out.keys[k].ok === true);
  return out;
}

/* node-side: two readings of the same authority */
function compare(a, b) {
  if (!a || !b || a.ok === false || b.ok === false) return { ok: false, diffs: ['a reading is missing'], of: 0 };
  const keys = ['hash', 'bank', 'year', 'rs', 'rsLen', 'seed', 'cur', 'species', 'towns', 'bodies'];
  const diffs = keys.filter(k => JSON.stringify(a[k]) !== JSON.stringify(b[k]));
  return { ok: diffs.length === 0, diffs, of: keys.length, keys };
}

module.exports = { VERSION, NORMALIZED, SNAP, RESUME, NODE_SAMPLE, NODE_COMPARE, compare };
