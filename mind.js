/* Spore 2 — mind: reading an individual's temperament from its evolved brain.
 * Engine-agnostic, no DOM. gains() measures how strongly each sense drives each action in a brain; temperament() compares one
 * individual's brain with its lineage's (warier, bolder, hungrier, more social than most of its kind). The communication AI
 * (speech.js) uses both. The first, fixed-line voice that lived here was retired when speech.js replaced it.
 */
(function (root) {
  'use strict';
  const SimB = (typeof globalThis.PlanetSim !== 'undefined' ? globalThis.PlanetSim : require('./sim.js')).BRAIN,
    NI = SimB.NI,
    NH = SimB.NH,
    NO = SimB.NO,
    NW = SimB.NW;
  /** How strongly each sense pushes each action, read straight off the weights (small-signal reading of the network). */
  function gains(w, nh) {
    const g = [new Float64Array(NI), new Float64Array(NI)];
    for (let o = 0; o < NO; o++)
      for (let h = 0; h < nh; h++) {
        const wo = w[NI * NH + NH + o * NH + h];
        if (wo) for (let i = 0; i < NI; i++) g[o][i] += wo * w[h * NI + i];
      }
    return g;
  }
  /** Temperament: five leanings read from the brain, each also compared with the lineage's usual brain. */
  function temperament(brain, lineageBrain, nh) {
    const g = gains(brain, nh),
      l = gains(lineageBrain, nh),
      tr = (a, b) => ({ self: a, kind: b, diff: a - b });
    const t = {
      foodSeeking: tr(g[0][1] + g[1][0], l[0][1] + l[1][0]),
      caution: tr(-g[0][3] - g[1][2], -l[0][3] - l[1][2]),
      kinSeeking: tr(g[0][6] + g[1][5], l[0][6] + l[1][5]),
      hungerDriven: tr(-g[1][4], -l[1][4]),
      restless: tr(brain[NW - 1], lineageBrain[NW - 1])
    };
    const words = {
      foodSeeking: ['keener on food', 'less driven by food'],
      caution: ['warier', 'bolder'],
      kinSeeking: ['fonder of company', 'more of a loner'],
      hungerDriven: ['more stirred by hunger', 'calmer when hungry'],
      restless: ['more restless', 'more settled']
    };
    let top = null;
    for (const k in t) if (!top || Math.abs(t[k].diff) > Math.abs(t[top].diff)) top = k;
    return {
      traits: t,
      standout:
        top && Math.abs(t[top].diff) > 0.1
          ? { trait: top, diff: t[top].diff, phrase: words[top][t[top].diff > 0 ? 0 : 1] + ' than most of its kind' }
          : null
    };
  }
  const api = { temperament, gains };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Mind = api;
})(typeof window !== 'undefined' ? window : globalThis);
