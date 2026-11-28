/* Spore 2 — omens and dreams: how a god speaks to a people it has watched.
 *
 * Two powers, both gentle. An OMEN is a sign shown to a whole town's people: a blessing (a rich sign: they remember it with pride, and fear eases), a
 * warning (they take it as a sign of danger, and grow warier), a solace (a sign of rest after loss: grief fades) or a stirring (a sign for the bold:
 * pride and boldness rise, which in a people with grudges makes war likelier). The sign is received through the people's memory (memory.js): a blessing or
 * a warning is a memory like any other, weighs on them the way a famine or a victory does, and fades with the people's own span of memory.
 * A DREAM goes to one person, the leader of the town: it may set their goal (to keep the people safe, keep the old ways, grow rich, find out how
 * things work, see that no one goes hungry), and whether it takes hold depends on how much standing that person has and how firmly they hold their
 * present goal; a leader may also wake and forget. What a leader wants changes what the realm builds and begins (persons.js, works.js, wonders.js).
 *
 * Nothing here pretends to be a miracle the people can check: a people only has what it remembers and what its leader decides. Engine-agnostic, no DOM.
 */
(function (root) {
  'use strict';
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const OFF = { all: false };
  const Mem = () => (typeof globalThis.Memory !== 'undefined' ? globalThis.Memory : require('./memory.js'));
  const Pz = () => (typeof globalThis.Persons !== 'undefined' ? globalThis.Persons : require('./persons.js'));
  const OMENS = [
    { id: 'blessing', name: 'A blessing', cost: 40, text: 'a sign of plenty', gives: 'pride rises and old fears ease' },
    { id: 'warning', name: 'A warning', cost: 40, text: 'a sign of danger', gives: 'the people grow warier, and take a lesson from it' },
    { id: 'solace', name: 'A solace', cost: 40, text: 'a sign of rest', gives: 'grief and the wish for vengeance fade' },
    { id: 'stirring', name: 'A stirring', cost: 40, text: 'a sign for the bold', gives: 'pride and boldness rise (and with them the readiness to fight)' }
  ];
  const DREAMS = [
    { id: 'secure', name: 'of safety' }, { id: 'keep', name: 'of the old ways' }, { id: 'enrich', name: 'of wealth' }, { id: 'discover', name: 'of finding out' }, { id: 'share', name: 'of no one hungry' }
  ];
  const peopleOf = (P, st) => P.animals.find(a => a.id === st.sp);
  /** Show a town's people an omen. Returns { ok, text } and records it in their memory and story. */
  function omen(P, st, id) {
    if (OFF.all) return { ok: false, text: 'Omens are switched off.' };
    const sp = peopleOf(P, st), O = OMENS.find(o => o.id === id);
    if (!sp || !O) return { ok: false, text: 'No people there to see it.' };
    if (!(sp.skills && (sp.skills.language || sp.lore || sp.skills.fire))) return { ok: false, text: `The ${sp.name} cannot take a sign for a sign: they have no speech, stories or fire to read it by.` };
    const M = Mem(), t = P.clock || 0;
    for (const m of sp.memory || []) { /* the sign works on what they already carry */
      const K = M.KINDS[m.kind] || {};
      if (id === 'blessing' && K.fear) m.w0 *= 0.75;
      if (id === 'solace' && K.grief) m.w0 *= 0.6;
    }
    if (id === 'blessing') M.remember(P, sp, 'blessing', `${O.text} seen at ${st.name}`, 0.9);
    else if (id === 'warning') M.remember(P, sp, 'warning', `${O.text} seen at ${st.name}`, 0.9);
    else if (id === 'solace') { M.remember(P, sp, 'blessing', `${O.text} seen at ${st.name}`, 0.3); sp.grievance = Math.max(0, (sp.grievance || 0) * 0.5); }
    else M.remember(P, sp, 'victory', `${O.text} seen at ${st.name}`, 0.7);
    if (globalThis.Memory && Memory.touch) Memory.touch(sp); else if (typeof require !== 'undefined') require('./memory.js').touch(sp); void t; /* build 104 */
    const text = `${O.text[0].toUpperCase() + O.text.slice(1)} was seen over ${st.name}; the ${sp.name} took it as theirs: ${O.gives}.`;
    (st.events || (st.events = [])).unshift({ year: P.year, geo: P.geoYears || 0, text: `${O.text[0].toUpperCase() + O.text.slice(1)} was seen in the sky` }); if (st.events.length > 12) st.events.length = 12;
    if (P.log_) P.log_(sp, `saw ${O.text} over ${st.name}`);
    return { ok: true, text };
  }
  /** A dream sent to the leader of a town. */
  function dream(P, st, goal) {
    if (OFF.all) return { ok: false, text: 'Dreams are switched off.' };
    const sp = peopleOf(P, st), D = DREAMS.find(d => d.id === goal);
    if (!sp || !D) return { ok: false, text: 'No people there to dream it.' };
    const p = Pz().leaderOf(P, st);
    if (!p) return { ok: false, text: `The ${sp.name} of ${st.name} have no leader yet to dream it.` };
    if (p.goal === goal) return { ok: true, text: `${p.nm} already holds that goal; the dream only strengthens it.`, same: true, who: p.nm };
    const hold = 0.35 + 0.35 * (p.standing || 0.5), take = clamp(0.75 - 0.45 * hold + 0.25 * (sp.skills && sp.skills.language ? 1 : 0), 0.15, 0.9);
    if (!(P.rand() < take)) return { ok: true, text: `${p.nm} woke from a dream ${D.name} and let it go.`, took: false, who: p.nm };
    const was = p.goal; p.goal = goal; p.dreamt = P.year;
    if (P.log_) P.log_(sp, `${p.nm} woke from a dream ${D.name}, and set their mind to it`);
    (st.events || (st.events = [])).unshift({ year: P.year, geo: P.geoYears || 0, text: `${p.nm} woke from a dream ${D.name}` }); if (st.events.length > 12) st.events.length = 12;
    return { ok: true, text: `${p.nm} woke from a dream ${D.name}, and set their mind to it${was ? ' (before, they had wanted to ' + (Pz().GOALS[was] || was) + ')' : ''}.`, took: true, who: p.nm };
  }
  const api = { OFF, OMENS, DREAMS, omen, dream };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Omens = api;
})(typeof window !== 'undefined' ? window : globalThis);
