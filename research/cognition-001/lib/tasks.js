/* COGNITION-001 — three bounded tasks, in the manner of the product's own trial days (sim.js brainTrial).
 *
 * All three read the same 14 senses and write the same 2 outputs. The world is a flat 240 x 240
 * field: the animal moves 30 units a second in 0.1 s steps for at most 160 steps, sight reaches 70,
 * and it eats what comes within 4. Nothing here touches the planet, the DOM or the product RNG: the
 * only randomness is the episode seed passed in.
 *
 *   food    one thing to eat, always in sight; score = how many it ate
 *   danger  a hunter closes in; score = the share of the 160 steps survived
 *   memory  food is in sight for 4 steps in every 24 and out of sight otherwise; score = eaten
 */
'use strict';
const { DIMS } = require('./dims');

const NI = DIMS.NI, NH = DIMS.NH;
const R = 70, V = 30, DT = 0.1, STEPS = 160, STRIKE = 4, SPAN = 5;

function episodeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function senses() {
  return new Float64Array(NI);
}

function fillSense(inp, x, y, th, t, st) {
  inp.fill(0);
  const c = Math.cos(th), sn = Math.sin(th);
  /* food */
  const dx = st.fx - x, dy = st.fy - y, fd = Math.hypot(dx, dy) || 1;
  const visible = st.kind !== 'memory' || t % 24 < 4;
  const fw = fd < R && visible ? 1 - fd / R : 0;
  if (fw > 0) {
    inp[0] = (fw * (dx * c + dy * sn)) / fd;
    inp[1] = (fw * (-dx * sn + dy * c)) / fd;
    st.mx = st.fx; st.my = st.fy; st.mt = t;
  }
  /* the food it saw a moment ago, held in mind */
  if (fw === 0 && st.mt > -1e9) {
    const ux = st.mx - x, uy = st.my - y, ud = Math.hypot(ux, uy) || 1;
    const s = Math.exp((-(t - st.mt) * DT) / SPAN) * (ud > 3 ? 1 : 0);
    inp[8] = (s * (ux * c + uy * sn)) / ud;
    inp[9] = (s * (-ux * sn + uy * c)) / ud;
  }
  /* danger */
  if (st.threat) {
    const ux = st.tx - x, uy = st.ty - y, td = Math.hypot(ux, uy) || 1;
    const tw = td < R ? 1 - td / R : 0;
    inp[2] = (tw * (ux * c + uy * sn)) / td;
    inp[3] = (tw * (-ux * sn + uy * c)) / td;
  }
  /* own hunger, always on */
  inp[4] = st.hunger;
  inp[7] = 1;
  /* good ground it remembers */
  if (st.ground) {
    const ux = st.gx - x, uy = st.gy - y, gd = Math.hypot(ux, uy) || 1;
    const gw = gd < 2 * R ? 1 - gd / (2 * R) : 0;
    inp[12] = (gw * (ux * c + uy * sn)) / gd;
    inp[13] = (gw * (-ux * sn + uy * c)) / gd;
  }
  return inp;
}

/** Apply a sense mask (the product's rule: a smaller brain has fewer senses). */
function applySenseMask(inp, mask) {
  if (!mask) return inp;
  for (let i = 0; i < NI; i++) if (!mask[i]) inp[i] = 0;
  return inp;
}

/**
 * Run one episode.
 * @param {{evaluate: Function}} evaluator  B0 or B1
 * @param {ArrayLike<number>} genome
 * @param {{mask?: ArrayLike<number>, state?: object, nh?: number}} cfg
 * @param {{kind: string, seed: number, senseMask?: ArrayLike<number>}} ep
 * @returns {{score: number, steps: number, eaten: number, caught: boolean, state: object, ops: number}}
 */
function runEpisode(evaluator, genome, cfg, ep) {
  const c = cfg || {};
  const rnd = episodeRng(ep.seed);
  const kind = ep.kind;
  const st = {
    kind, threat: kind === 'danger', hunger: 0.5, mx: 0, my: 0, mt: -1e9,
    fx: 0, fy: 0, tx: 0, ty: 0, gx: 0, gy: 0,
    left: kind === 'memory' ? 4 : 1e9
  };
  let x = 0, y = 0, th = rnd() * 6.283;
  const place = () => {
    if (kind === 'memory' && st.left-- <= 0) { st.fx = 1e6; st.fy = 1e6; return; }
    const a = rnd() * 6.283, d = kind === 'memory' ? 60 + rnd() * 30 : 25 + rnd() * 40;
    st.fx = x + Math.cos(a) * d;
    st.fy = y + Math.sin(a) * d;
  };
  place();
  if (st.threat) {
    const a = rnd() * 6.283, d = 55;
    st.tx = Math.cos(a) * d; st.ty = Math.sin(a) * d;
  }
  if (kind === 'memory') {
    const a = rnd() * 6.283, d = 95 + rnd() * 25;
    st.gx = Math.cos(a) * d; st.gy = Math.sin(a) * d;
  }

  let state = c.state || evaluator.freshState();
  let eaten = 0, caught = false, ops = 0, t = 0;
  const inp = senses();
  for (; t < STEPS; t++) {
    fillSense(inp, x, y, th, t, st);
    if (c.nh !== undefined || ep.senseMask) applySenseMask(inp, ep.senseMask || sensePrefixMask(c.nh));
    const out = evaluator.evaluate(genome, state, inp, { nh: c.nh, mask: c.mask });
    state = out.state; ops += out.ops;
    const turn = out.outputs[0], push = out.outputs[1];
    th += turn * 0.25;
    const sp = V * DT * Math.max(0, Math.min(1, push));
    x += Math.cos(th) * sp; y += Math.sin(th) * sp;
    if (kind !== 'danger') {
      if (Math.hypot(st.fx - x, st.fy - y) < STRIKE) { eaten++; place(); st.mt = -1e9; }
    }
    if (st.threat) {
      const ux = st.tx - x, uy = st.ty - y, td = Math.hypot(ux, uy) || 1;
      if (td < STRIKE) { caught = true; break; }
      st.tx -= (ux / td) * V * 0.72 * DT;
      st.ty -= (uy / td) * V * 0.72 * DT;
    }
  }
  const score = kind === 'danger' ? (caught ? t / STEPS : 1) : eaten;
  return { score, steps: t, eaten, caught, state, ops };
}

/** The product's sense rule for nh, with a solitary kind (calls off). */
function sensePrefixMask(nh) {
  const S = require('./dims') && require(require('path').join(__dirname, '..', '..', '..', 'sim.js'));
  return S.senseMask(nh === undefined ? NH : nh, 0);
}

module.exports = { runEpisode, fillSense, sensePrefixMask, STEPS, R, V, DT, STRIKE, SPAN };
