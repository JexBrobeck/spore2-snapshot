/* LS-AUTHORITY (DIR-D266 items 2 and 3, DIR-D269 item 1) — the one authoritative oracle.
 *
 * CAPTURE IDENTITY (DIR-D269 AUTH-R01). The identity is the one the product's own recoverable-save decision already uses
 * (saves.js captureIdentity):
 *
 *     const g = Saves.snapshot();
 *     const world = Saves.hash(g);                              // the whole save picture
 *     const settings = Saves.hash({ captureSettings: g.settings });  // the captured settings, compared separately
 *
 * Both are compared. Nothing here excludes the world hash, and the settings hash is compared over every setting the save
 * carries except the presentation ones named below, each with its one-line justification:
 *
 *   player  the local viewer's name, read from this browser's localStorage (Saves.snapshot() fills it in): whose eyes
 *           these are, not a fact about the world — the same world read in another browser differs here and nowhere else
 *
 * `speed` and `goals` are NOT excluded: they are saved state, and a change in either is a real change in the picture.
 *
 * The reading also carries the world readings an authority claim needs beside the identity: the energy bank, the year,
 * a digest of the planet's own RNG stream, the seed, the current body, the species census and the settlement census.
 *
 * Every one of these is a PREREQUISITE of the verdict, not a report (DIR-D269 AUTH-R01): a reading with no valid world
 * hash, no valid settings hash, no finite bank or no valid RNG stream cannot support a claim, and neither can a reading
 * taken while the world was running — a running world changes year and RNG between two reads. SNAP({ pause: true })
 * pauses through the product's real Play control and verifies the pause in the same reading; RESUME(was) puts the play
 * state back and returns its own verdict (ok = the state is what the first reading found). A caller asserts that verdict
 * too, so "nothing changed" is never claimed over a world that never stopped moving or was left running.
 *
 * NODE_SAMPLE / NODE_COMPARE are the node-identity oracle (DIR-D266 item 3, extended by DIR-D269 S12-R02 to compare the
 * desktop boundary as well), used for BOTH hosted nodes (#tools and the Danger box). Each sample queries the currently
 * mounted element independently, requires it to be unique and connected, and keeps the element, its parent and its whole
 * sibling list as NODE REFERENCES in the page, so the comparison is between nodes, never between class names.
 */
const VERSION = 'ls-authority/2';

/* presentation settings excluded from the settings digest, each with its one-line justification */
const SETTINGS_PRESENTATION = [
  ['player', "the local viewer's name, read from this browser's localStorage: whose eyes these are, not a fact about the world"]
];

/* in-page: pause if asked, read the capture identity, restore unless the caller keeps it paused.
   Playwright serializes this function alone, so the identity is taken inside it; SETTINGS_PRESENTATION above and EXCLUDE
   below must name the same presentation settings (a test asserts the two agree).

   LS-HARN-03 (DIR-D273): "serializes this function alone" means a page receives this function's own SOURCE TEXT, with no
   module scope around it, so it must never name a module binding. It did name VERSION, and every S-12 and R2 reading
   threw ReferenceError in the page under Node 22 and 24. The version is therefore a literal inside this function, and
   the assertion below keeps that literal equal to VERSION. Bun hides this class of defect — its transpiler folds a
   module const into the function body, so bun's SNAP.toString() carries the value and looks self-contained — which is
   why a bun-only run of DIR-D269 saw nothing. tests/ls_authority_scope.js runs every in-page export this way. */
async function SNAP(opts) {
  const o = opts || {};
  const EXCLUDE = ['player'];
  const VERSION_LITERAL = 'ls-authority/2';
  const identity = () => {
    if (!window.Saves || !Saves.snapshot) return { ok: false, why: 'no save host on this page' };
    const g = Saves.snapshot();
    const world = Saves.hash(g);
    const s = g.settings || {};
    const keep = {}; for (const k of Object.keys(s)) keep[k] = s[k];
    for (const k of EXCLUDE) delete keep[k];
    return { ok: true, world: world, settings: Saves.hash({ captureSettings: keep }), settingsKept: Object.keys(keep).sort(), g: g };
  };
  const play = document.getElementById('play');
  const was = !!(play && play.getAttribute('aria-pressed') === 'true');
  if (o.pause && was) play.click();
  if (o.pause || o.settleMs) await new Promise(r => setTimeout(r, o.settleMs || 900));
  const read = () => {
    const id = identity();
    if (!id.ok) return { version: VERSION_LITERAL, ok: false, why: id.why };
    const g0 = id.g;
    const P = (g0.system.bodies[g0.cur] || {}).planet || {};
    const rs = P.rs ? Array.from(P.rs) : null;
    const rsh = rs ? rs.reduce((a, v) => (Math.imul(a, 31) + (v | 0)) | 0, 7) : null;
    const paused = !!(play && play.getAttribute('aria-pressed') !== 'true');
    return { version: VERSION_LITERAL, ok: true, world: id.world, settings: id.settings, hash: id.world,
      bank: typeof g0.bank === 'number' ? g0.bank : null, year: typeof P.year === 'number' ? Math.round(P.year) : null,
      rs: rsh, rsLen: rs ? rs.length : null, seed: P.seed === undefined ? null : P.seed, cur: g0.cur,
      species: (P.species || []).length + (P.animals || []).length + (P.fungi || []).length,
      towns: (P.settlements || []).length, bodies: (g0.system.bodies || []).length,
      settingsKept: id.settingsKept, excluded: EXCLUDE.slice(),
      vp: { w: innerWidth, h: innerHeight }, paused: paused, playPressed: play ? play.getAttribute('aria-pressed') : null };
  };
  const out = read();
  out.wasPlaying = was;
  if (was && !o.leave) play.click();
  return out;
}

/* the same version, twice: SNAP's own literal (the copy a page runs) and VERSION (the copy module callers read). They are
   checked against each other here so the two can never drift, and SNAP is checked for module names so the ReferenceError
   class LS-HARN-03 describes cannot come back unnoticed. */
if (!SNAP.toString().includes(VERSION) || /\bVERSION\b/.test(SNAP.toString())) {
  throw new Error("LS-AUTHORITY: SNAP's own version literal does not equal VERSION (" + VERSION
    + ') — SNAP is serialized alone and must carry the value, not the name');
}

/* in-page: put the play state back exactly as the first SNAP found it; its own verdict is part of the claim */
function RESUME(was) {
  const play = document.getElementById('play');
  if (was && play && play.getAttribute('aria-pressed') !== 'true') play.click();
  const playing = !!(play && play.getAttribute('aria-pressed') === 'true');
  return { ok: playing === !!was, playing: playing, wanted: !!was };
}

/* a reading is only usable when it carries a valid identity, a finite bank, a live RNG stream, and was taken paused */
function prereq(r) {
  const why = [];
  if (!r || r.ok === false) why.push((r && r.why) || 'no reading');
  else {
    if (typeof r.world !== 'string' || !r.world) why.push('no valid world hash');
    if (typeof r.settings !== 'string' || !r.settings) why.push('no valid settings hash');
    if (!Number.isFinite(r.bank)) why.push('no finite bank');
    if (r.rs === null || r.rs === undefined || !Number.isFinite(r.rs) || !r.rsLen) why.push('no valid RNG stream');
    if (r.paused !== true) why.push('the world was not paused at this boundary (play=' + r.playPressed + ')');
  }
  return { ok: why.length === 0, why: why };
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

/* in-page: compare two boundaries by NODE REFERENCE — the element, its parent, and every sibling in order.
   { place: false } compares the ELEMENT only (same node, unique, connected): the cross-layout boundaries deliberately
   re-home the same node into another parent, so their parent and siblings are not expected to match. */
function NODE_COMPARE(a, b) {
  let o = {};
  if (Array.isArray(a)) { o = a[2] || {}; b = a[1]; a = a[0]; } /* page.evaluate passes one argument */
  const place = o.place !== false;
  const snaps = window.__nodeSnaps || {};
  const out = { phases: [a, b], place: place, keys: {} };
  for (const key of ['tools', 'danger']) {
    const A = (snaps[key] || {})[a], B = (snaps[key] || {})[b];
    if (!A || !B) { out.keys[key] = { ok: false, why: 'a boundary was not sampled' }; continue; }
    const sameSiblings = A.sibs.length === B.sibs.length && A.sibs.every((e, i) => e === B.sibs[i]);
    out.keys[key] = { ok: !!(A.el && B.el && A.el === B.el && A.unique && B.unique && A.connected && B.connected
      && (!place || (A.parent === B.parent && A.idx === B.idx && sameSiblings))),
      sameNode: A.el === B.el, bothUnique: A.unique && B.unique, bothConnected: A.connected && B.connected,
      sameParent: A.parent === B.parent, sameIndex: A.idx === B.idx, sameSiblings, place: place,
      siblings: A.sibs.length, idx: A.idx };
  }
  out.ok = Object.keys(out.keys).every(k => out.keys[k].ok === true);
  return out;
}

/* node-side: two readings of the same authority — the verdict, not a report: the prerequisites decide it first */
function compare(a, b) {
  const pa = prereq(a), pb = prereq(b);
  const bad = pa.why.map(w => 'first: ' + w).concat(pb.why.map(w => 'second: ' + w));
  if (bad.length) return { ok: false, diffs: [], why: bad, prereq: { first: pa, second: pb }, of: 0, keys: [] };
  const keys = ['world', 'settings', 'bank', 'year', 'rs', 'rsLen', 'seed', 'cur', 'species', 'towns', 'bodies'];
  const diffs = keys.filter(k => JSON.stringify(a[k]) !== JSON.stringify(b[k]));
  return { ok: diffs.length === 0, diffs, of: keys.length, keys, prereq: { first: pa, second: pb } };
}

module.exports = { VERSION, SETTINGS_PRESENTATION, SNAP, RESUME, prereq, NODE_SAMPLE, NODE_COMPARE, compare };
