// SIM-FIX-001A: an answer or an idea never wipes research progress (TECH-01).
// The defect: teach() replaced the active project with `{ id, prog: 0 }`, discarding the work already done toward it
// and ignoring progress stored for the project taken up. The fix uses the autonomous switch's bookkeeping: keep the
// project set aside, restore the stored progress of the project chosen, and delete the restored entry.
// SF-A01…A12 are here; SF-A15 is the exact-world suite under the qualified runtime (GATE-RUNTIME-001); SF-A16 is the
// answer → switch → answer back case in t_talk. The scripted trajectory below is what the base/reverted control runs.
const T = require('./lib.js'), { check, num, done, openFixture, fp, GAME } = T;
const C = require(GAME + '/culture.js');
const SKILL_A = 'tools', SKILL_B = 'shelter', SPECIES = 12; /* mature fixture: Shark reaches tools and shelter, and nothing more */
const close = (a, b) => Math.abs(a - b) <= 1e-12 * Math.max(1, Math.abs(a), Math.abs(b));
/* A fresh copy of the same world, with the species' teaching state cleared so a case starts from a known place. */
function prep() {
  const P = openFixture('mature.s2w.txt').cur; P.sliced = false;
  const sp = P.animals.find(a => a.id === SPECIES);
  sp.taught = -999; sp.learning = null; sp.progress = {};
  return { P, sp };
}
const teach = (P, sp, skill, mode, src) => { sp.taught = -999; return P.teach(sp.id, skill, mode, src); };

{ /* SF-A01 */
  const { P, sp } = prep(), a = teach(P, sp, SKILL_A, 'tell'), b = teach(P, sp, SKILL_B, 'tell');
  check("SF-A01 switching from A to B preserves A's accumulated progress", b.ok && sp.learning.id === SKILL_B && a.prog > 0 && close(sp.progress[SKILL_A] || 0, a.prog), `A kept at ${a.prog.toExponential(3)}`, `${(sp.progress[SKILL_A] || 0).toExponential(3)} kept, now on ${sp.learning.id}`);
}
{ /* SF-A02 */
  const { P, sp } = prep();
  sp.learning = { id: SKILL_A, prog: 0.4 }; sp.progress = { [SKILL_B]: 0.2 };
  const r = teach(P, sp, SKILL_B, 'tell');
  check('SF-A02 previously stored B progress is restored before the increment', r.ok && sp.learning.id === SKILL_B && close(sp.learning.prog, 0.2 + r.step), `0.2 + ${r.step.toExponential(3)}`, sp.learning.prog.toExponential(6));
}
{ /* SF-A03 */
  const { P, sp } = prep(), a = teach(P, sp, SKILL_A, 'tell');
  teach(P, sp, SKILL_B, 'tell');
  const back = teach(P, sp, SKILL_A, 'tell');
  check('SF-A03 switching back to A restores the retained A progress', back.ok && sp.learning.id === SKILL_A && close(sp.learning.prog, a.prog + back.step), `${a.prog.toExponential(3)} + step`, sp.learning.prog.toExponential(6));
}
{ /* SF-A04 */
  const { P, sp } = prep();
  sp.learning = { id: SKILL_A, prog: 0.4 }; sp.progress = { [SKILL_B]: 0.2 };
  teach(P, sp, SKILL_B, 'tell');
  check('SF-A04 the restored entry is deleted, so its progress is never counted twice', !(SKILL_B in sp.progress) && close(sp.progress[SKILL_A], 0.4), 'B deleted, A kept at 0.4', JSON.stringify(sp.progress));
}
{ /* SF-A05 */
  const { P, sp } = prep();
  sp.learning = { id: SKILL_A, prog: 0.3 };
  const r = teach(P, sp, SKILL_A, 'tell');
  check('SF-A05 same-project teaching adds exactly the existing increment', close(sp.learning.prog, 0.3 + r.step) && JSON.stringify(sp.progress) === '{}', `0.3 + ${r.step.toExponential(3)}`, sp.learning.prog.toExponential(6));
}
{ /* SF-A06 */
  const { P, sp } = prep(), r = teach(P, sp, SKILL_A, 'tell');
  check('SF-A06 no previous project and no stored progress starts correctly at zero', close(sp.learning.prog, r.step) && JSON.stringify(sp.progress) === '{}', r.step.toExponential(3), sp.learning.prog.toExponential(6));
}
{ /* SF-A07 */
  const { P, sp } = prep();
  sp.learning = { id: SKILL_A, prog: 0.44 }; sp.taught = P.year;
  const sameYear = P.teach(sp.id, SKILL_B, 'tell');
  const krill = P.animals.find(a => a.id === 11), before = JSON.stringify({ learning: krill.learning || null, progress: krill.progress || null });
  const noReach = P.teach(krill.id, SKILL_A, 'tell');
  check('SF-A07 a rejected answer leaves progress unchanged', !sameYear.ok && !noReach.ok && close(sp.learning.prog, 0.44) && JSON.stringify({ learning: krill.learning || null, progress: krill.progress || null }) === before, 'unchanged', `${sameYear.why}; ${noReach.why}`);
}
{ /* SF-A08 */
  const { P, sp } = prep();
  sp.learning = { id: SKILL_A, prog: 0.7 };
  const r = teach(P, sp, 'spear', 'tell'); /* out of reach for this body: the existing fallback to the active project must still hold */
  check('SF-A08 the existing fallback-project selection is unchanged', r.ok && sp.learning.id === SKILL_A && close(sp.learning.prog, 0.7 + r.step), 'stays on the active project', `${sp.learning.id} at ${sp.learning.prog.toExponential(6)}`);
}
{ /* SF-A09 */
  const { P, sp } = prep();
  sp.learning = { id: SKILL_A, prog: 0.9989999 };
  teach(P, sp, SKILL_A, 'tell');
  check('SF-A09 the 0.999 cap still holds, and no skill completes instantly', sp.learning.prog === 0.999 && !sp.skills[SKILL_A], '0.999, no skill', `${sp.learning.prog}, skill ${sp.skills[SKILL_A] ? 'gained' : 'not gained'}`);
}
{ /* SF-A10 */
  const one = (mode, src) => { const { P, sp } = prep(); return teach(P, sp, SKILL_A, mode, src); };
  const tell = one('tell'), ask = one('ask'), story = one('story'), idea = one('tell', 'idea');
  check('SF-A10 tell, ask, story and idea keep their own increments', close(ask.step, tell.step * 0.2) && close(story.step, tell.step * 0.2) && close(idea.step, tell.step * 0.5), 'ask/story 0.2 of tell, idea 0.5', JSON.stringify({ tell: tell.step, ask: ask.step, story: story.step, idea: idea.step }));
}
{ /* SF-A11 — the close-up's local-consensus call is teach(id, skill, 'tell', 'idea') */
  const { P, sp } = prep();
  sp.learning = { id: SKILL_A, prog: 0.3 }; sp.progress = { [SKILL_B]: 0.25 };
  const r = P.teach(sp.id, SKILL_B, 'tell', 'idea');
  check('SF-A11 an idea taking hold preserves the project set aside', r.ok && sp.learning.id === SKILL_B && close(sp.progress[SKILL_A] || 0, 0.3) && close(sp.learning.prog, 0.25 + r.step), 'A kept at 0.3, B restored then advanced', JSON.stringify({ progress: sp.progress, prog: sp.learning.prog }));
}
{ /* SF-A12 */
  const { P, sp } = prep();
  sp.learning = { id: SKILL_A, prog: 0.31 }; sp.progress = { [SKILL_B]: 0.22 };
  const q = T.roundTrip(P), sp2 = q.animals.find(a => a.id === SPECIES);
  check('SF-A12 save and reload keep active and stored progress, without duplication', !!sp2 && close(sp2.learning.prog, 0.31) && close(sp2.progress[SKILL_B], 0.22) && Object.keys(sp2.progress).length === 1, '0.31 active, 0.22 stored', JSON.stringify(sp2 && { learning: sp2.learning, progress: sp2.progress }));
}
{ /* the control scenario: the same three answers and two years, whose state and trajectory the base must reproduce */
  const P = openFixture('mature.s2w.txt').cur; P.sliced = false;
  const sp = P.animals.find(a => a.id === SPECIES); sp.taught = -999; sp.learning = null; sp.progress = {};
  teach(P, sp, SKILL_A, 'tell'); teach(P, sp, SKILL_B, 'tell'); teach(P, sp, SKILL_A, 'tell');
  P.runYears(2);
  num('sf.sequence', JSON.stringify({ learning: sp.learning, progress: sp.progress }));
  num('sf.trajectory', fp(P));
}
done();
