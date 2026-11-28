/* Spore 2 — schools of thought (build 94).
 *
 * A people that has Philosophy takes up a school of thought, the one that best fits what it has lived through and how it lives:
 *  - "all things are numbers": a people that trades by road and counts in money;
 *  - "the world is made of a few elements": one that has healers, or remembers a sickness;
 *  - "law stands above rulers": one ruled by councils;
 *  - "the middle way": one that remembers lost wars or towns;
 *  - "the good of all": one whose towns are deeply unequal.
 * (Its own taste tips a close choice, design.js.) A school changes how fast related ideas come (learning pace, sim.js), is recorded (ledger
 * 'thought') and travels: a writing people in contact with thinkers may take it up. Chances come from a private stream. Thought.OFF.all.
 */
(function (root) {
  'use strict';
  const node = typeof module !== 'undefined' && module.exports;
  const G = (n, f) => (typeof globalThis[n] !== 'undefined' ? globalThis[n] : node ? require(f) : null);
  const OFF = { all: false };
  const SCHOOLS = {
    numbers: { name: 'all things are numbers', pace: { science: 1.3, germs: 1.2, medicine: 1.1 } },
    elements: { name: 'the world is made of a few elements', pace: { healers: 1.3, sanitation: 1.3, medicine: 1.3, inoculation: 1.2 } },
    law: { name: 'law stands above rulers', pace: { writing: 1.2, science: 1.1 } },
    middle: { name: 'the middle way', pace: { healers: 1.1, philosophy: 1.1 } },
    good: { name: 'the good of all', pace: { sanitation: 1.3, inoculation: 1.2, vaccines: 1.2 } }
  };
  const mix = x => { x = (x ^ (x >>> 16)) >>> 0; x = Math.imul(x, 0x7feb352d) >>> 0; x = (x ^ (x >>> 15)) >>> 0; x = Math.imul(x, 0x846ca68b) >>> 0; return (x ^ (x >>> 16)) >>> 0; };
  const chance = (seed, y, id) => mix((seed ^ mix(Math.imul(y | 0, 0x9e3779b9) ^ Math.imul(id | 0, 0x85ebca6b))) >>> 0) / 4294967296;
  /** How much a school speeds the learning of a skill (sim.js). */
  const pace = (sp, id) => (OFF.all || !sp || !sp.thought ? 1 : (SCHOOLS[sp.thought.id] && SCHOOLS[sp.thought.id].pace[id]) || 1);
  function fit(P, sp, S) {
    const mine = S.filter(s => s.sp === sp.id), mem = sp.memory || [], R = (P.realms || []).filter(r => r.sp === sp.id), D = G('Design', './design.js');
    const t = k => (D && D.taste ? 0.3 * D.taste(sp, 'thought:' + k) : 0);
    return {
      numbers: (mine.some(s => s.money) ? 0.8 : 0) + Math.min(0.6, mine.reduce((a, s) => a + (s.routeN || 0), 0) / 20) + t('numbers'),
      elements: (sp.skills.healers ? 0.6 : 0) + (mem.some(m => m.kind === 'plague') ? 0.6 : 0) + t('elements'),
      law: (R.some(r => /council|elders|republic/i.test(r.form || r.name || '')) ? 0.9 : 0) + t('law'),
      middle: (mem.some(m => m.kind === 'defeat' || m.kind === 'lost') ? 0.8 : 0) + t('middle'),
      good: (mine.some(s => (s.gini || 0) > 0.42) ? 0.8 : 0) + t('good')
    };
  }
  /** Once a year (society.js). */
  function year(P, S, yrs, byId) {
    if (OFF.all) return;
    const Lg = G('Ledger', './ledger.js'), seed = (P.p && P.p.seed) | 0;
    for (const sp of P.animals || []) {
      if (!sp.skills || !sp.skills.writing || sp.thought) continue;
      if (sp.skills.philosophy) {
        const f = fit(P, sp, S), id = Object.keys(f).sort((a, b) => f[b] - f[a])[0];
        sp.thought = { id, year: P.year, own: true };
        const why = { numbers: 'they trade by road and count in money', elements: 'they have healers and remember sickness', law: 'councils rule them', middle: 'they remember wars lost', good: 'their towns are deeply unequal' }[id];
        Lg && Lg.add(P, 'thought', { text: `Thinkers among the ${sp.name} taught that ${SCHOOLS[id].name}`, p: sp.id, pn: sp.name, c: [Lg.W('they had learned philosophy'), f[id] > 0.4 ? Lg.W(why) : Lg.W('it suited their temper'), Lg.F('fit', f[id], 'how well it fit how they live')] });
        continue;
      }
      /* a writing people in contact with thinkers may take up their teaching */
      if (!sp.contact || !sp.contact.size) continue;
      const src = (P.animals || []).find(o => o !== sp && sp.contact.has(o.id) && o.thought);
      if (!src || chance(seed, P.year, sp.id) >= 1 - Math.pow(0.98, Math.min(30, Math.max(1, yrs)))) continue;
      sp.thought = { id: src.thought.id, year: P.year, from: src.name };
      Lg && Lg.add(P, 'thought', { text: `The ${sp.name} took up the teaching that ${SCHOOLS[src.thought.id].name}, from the ${src.name}`, p: sp.id, pn: sp.name, q: src.id, qn: src.name, c: [Lg.W(`they were in contact with the ${src.name}`), Lg.W('they could read what the thinkers wrote')] });
    }
  }
  const name = sp => (sp && sp.thought && SCHOOLS[sp.thought.id] ? SCHOOLS[sp.thought.id].name : '');
  const api = { year, pace, fit, name, SCHOOLS, OFF };
  if (node) module.exports = api;
  else root.Thought = api;
})(typeof window !== 'undefined' ? window : globalThis);
