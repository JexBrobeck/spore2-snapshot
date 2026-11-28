/* Spore 2 — speech: what an animal says, and what two animals say to each other.
 * Engine-agnostic, no DOM. This is the communication AI. It does not pick from a list of lines. It works in four steps:
 *   1. THOUGHTS. Everything this one animal could have on its mind is gathered as facts: its body, what it remembers (food it saw,
 *      good ground, the last call it heard), what has happened in its life, what its people know, and where it lives.
 *   2. WEIGHT. Each thought is weighed by the animal's own evolved brain: how strongly its network answers to food, to danger, to
 *      kin, to memory and to calls, and which sense is driving it this moment. Two animals with the same life say different things.
 *   3. ACT. The heaviest thoughts become speech acts fitted to what the animal can do: an urge (no language), a statement of what it
 *      knows or a question about what it lacks (language), or a question about why (writing or philosophy).
 *   4. WORDS. Each act is built from parts (who, what, where, how many) into a sentence, with the meaning as a string of concepts
 *      that is spoken in the people's own language.
 * Conversation uses the same machinery from both sides: the asker's question comes from what it lacks, the answer from what the
 * other one actually knows, and when two peoples only half understand each other the answer can be taken wrongly.
 * Nothing here is random: the same animal in the same state says the same thing, so every line can be traced to its cause.
 */
(function (root) {
  'use strict';
  const node = typeof module !== 'undefined' && module.exports;
  const PersS = () => (typeof globalThis.Persons !== 'undefined' ? globalThis.Persons : node ? require('./persons.js') : null);
  const Sim = node ? require('./sim.js') : root.PlanetSim;
  const Mind = node ? require('./mind.js') : root.Mind;
  const Lang = node ? require('./language.js') : root.Language;
  const NAMES = { food: 'food', danger: 'danger', kin: 'company', memory: 'what it just saw', calls: 'a call', ground: 'remembered ground' };
  const LEVELS = ['Cannot speak. What drives it', 'Says', 'Says and wonders'];
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const pct = x => Math.round(x * 100) + '%';
  const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
  /* a stable choice: the same animal always makes the same one, so text does not flicker as the card is redrawn */
  const pick = (list, a, salt) => list[(((a.id * 7 + salt * 13) % list.length) + list.length) % list.length];
  const lastWith = (a, w) => {
    for (let i = a.log.length - 1; i >= 0; i--) if (a.log[i].text.includes(w)) return a.log[i].text;
    return '';
  };

  /** How strongly this brain answers to each kind of thing, read from its weights; and which sense is driving it right now. */
  function leanings(a) {
    const nh = a.nh || a.sp.nh || 3,
      g = Mind.gains(a.brain, nh),
      k = Mind.gains(a.sp.brain, nh);
    const read = G => ({
      food: G[0][1] + G[1][0],
      danger: -G[0][3] - G[1][2],
      kin: G[0][6] + G[1][5],
      memory: Math.abs(G[0][9] || 0) + Math.abs(G[1][8] || 0),
      calls: Math.abs(G[0][11] || 0) + Math.abs(G[1][10] || 0),
      ground: Math.abs(G[0][13] || 0) + Math.abs(G[1][12] || 0)
    });
    const self = read(g),
      kind = read(k),
      w = {};
    for (const t in self) w[t] = 0.6 + 0.5 * clamp(Math.abs(self[t]), 0, 2);
    let now = null;
    if (a.act && a.act.inp) {
      /* the sense contributing most to what it is doing this instant */
      let best = 0,
        bi = -1;
      for (let i = 0; i < a.act.inp.length; i++) {
        if (i === 7 || i === 4) continue;
        const c = Math.abs(a.act.inp[i]) * (Math.abs(g[0][i] || 0) + Math.abs(g[1][i] || 0));
        if (c > best) {
          best = c;
          bi = i;
        }
      }
      if (bi >= 0 && best > 0.02) now = bi < 2 ? 'food' : bi < 4 ? 'danger' : bi < 7 ? 'kin' : bi < 10 ? 'memory' : bi < 12 ? 'calls' : 'ground';
    }
    return { w, self, kind, now };
  }

  /** Step 1 and 2: every thought this animal has, weighed by its own brain. Each: { topic, w, because, about, kind: 'know'|'lack'|'feel', ... } */
  function thoughts(a, d, planet, k) {
    const sp = a.sp,
      sk = sp.skills || {},
      L = leanings(a),
      T = [],
      m = d.memory || {};
    const add = (topic, lean, base, kind, because, about, data) => {
      let w = base * (lean ? L.w[lean] : 1);
      if (lean && L.now === lean) w += 1.2;
      T.push(Object.assign({ topic, w, kind, because, about: about || null, lean: lean || null }, data || {}));
    };
    const hunter = (lastWith(a, 'Escaped').match(/Escaped (\S+)/) || [])[1],
      prey = (lastWith(a, 'Caught').match(/Caught (\S+)/) || [])[1];
    if (d.energy < 0.45)
      add('hunger', 'food', 2.4 + (0.45 - d.energy) * 6, 'lack', 'energy at ' + pct(d.energy), sk.fire ? 'cooking' : 'tools', { e: d.energy });
    if (m.food && m.food.dist > 3)
      add(
        'sawFood',
        'memory',
        2.0,
        'know',
        `saw ${m.food.what === 'food' ? 'food' : 'a ' + m.food.what} ${m.food.ago.toFixed(0)} s ago, ${m.food.dist} paces ${m.food.way}`,
        'hunting',
        { what: m.food.what, way: m.food.way, dist: m.food.dist }
      );
    if (m.ground)
      add(
        'ground',
        'ground',
        1.6 + Math.min(1.4, m.ground.meals * 0.1),
        'know',
        `has eaten ${plural(m.ground.meals, 'time')} at a spot ${m.ground.dist} paces ${m.ground.way}`,
        'farming',
        { way: m.ground.way, dist: m.ground.dist, meals: m.ground.meals }
      );
    if (m.call && m.call.ago < 30)
      add(
        'heard',
        'calls',
        1.7 - m.call.ago * 0.05,
        'know',
        `heard #${m.call.by} call ${m.call.ago.toFixed(0)} s ago about a ${m.call.what}`,
        m.call.danger ? 'shelter' : 'spear',
        { what: m.call.what, by: m.call.by, danger: m.call.danger }
      );
    if (m.letdown)
      add(
        'letdown',
        'ground',
        2.6 - m.letdown.ago * 0.01,
        'lack',
        `went where #${m.letdown.by} said to eat ${m.letdown.ago.toFixed(0)} s ago and found nothing`,
        'language',
        { by: m.letdown.by }
      );
    if (d.escapes > 0 && hunter)
      add('hunter', 'danger', 1.8 + Math.min(2, d.escapes * 0.4), 'lack', `escaped a ${hunter} ${plural(d.escapes, 'time')}`, 'shelter', {
        who: hunter,
        n: d.escapes
      });
    if (d.kills > 0 && prey)
      add('prey', 'food', 1.7 + Math.min(1.5, d.kills * 0.4), 'know', `has caught ${d.kills}, last a ${prey}`, 'spear', { who: prey, n: d.kills });
    if (d.offspring > 0)
      add(
        'young',
        'kin',
        1.5 + Math.min(1.5, d.offspring * 0.3),
        'feel',
        plural(d.offspring, 'offspring').replace('offsprings', 'offspring'),
        'shelter',
        { n: d.offspring }
      );
    if (d.age > 0.7 * d.lifespan) add('old', null, 2.1, 'feel', `age ${Math.round(d.age)} of about ${d.lifespan}`, 'language', {});
    if (d.generation >= 2)
      add('line', 'kin', 1.0 + Math.min(1, d.generation * 0.1), 'feel', 'generation ' + d.generation + ' on this tile', 'writing', {
        n: d.generation
      });
    if (d.insight)
      add('idea', null, 3.0, 'know', 'carries an idea of its own toward ' + d.insight.name, d.insight.id, {
        idea: d.insight.idea,
        name: d.insight.name
      });
    if (d.tricks && d.tricks.length)
      add('craft', null, 1.2 + 0.2 * d.tricks.length, 'know', 'knows ' + d.tricks.map(t => t.name).join(', '), 'language', { tricks: d.tricks });
    if (d.learned > 0) add('taught', 'kin', 1.2, 'feel', `has learned ${plural(d.learned, 'thing')} from others`, 'language', { n: d.learned });
    const tm = Mind.temperament(a.brain, sp.brain, a.nh || sp.nh);
    if (tm.standout)
      add('self', null, 1.5 + Math.min(1.5, Math.abs(tm.standout.diff)), 'feel', 'its brain makes it ' + tm.standout.phrase, null, {
        trait: tm.standout.trait,
        up: tm.standout.diff > 0
      });
    if (sk.language) {
      /* only a speaker has thoughts about what its people know and the world it lives on */
      const P = planet.p || {},
        st = planet.settlements && planet.settlements.find(s => s.k === k),
        hold = sp.gripBy || 'mouth';
      if (sp.customs && sp.customs.length) {
        const cu = sp.customs[a.id % sp.customs.length];
        add('custom', 'kin', 1.7, 'feel', `its kind keeps ${cu.name}: ${cu.what}`, 'philosophy', { name: cu.name, what: cu.what });
      }
      if (sk.tools && sp.grasp < 1) add('grip', null, 1.9, 'lack', `tools work at ${pct(sk.tools.q)}, held in the ${hold}`, 'clothing', { hold });
      if (sk.fire) add('fire', null, 1.3, 'lack', 'its kind keeps fire', 'pottery', {});
      if (sk.farming) add('seed', null, 1.3, 'lack', 'its kind farms', 'herding', {});
      if (sk.seafarm) add('kelp', null, 1.3, 'lack', 'its kind farms the sea', 'writing', {});
      if (sk.vents && !sk.reef) add('vent', null, 1.2, 'lack', 'its kind works the hot vents', 'reef', {});
      if (sk.reef && !sk.currents) add('reef', null, 1.2, 'lack', 'its kind grows its homes from coral', 'currents', {});
      if (st) add('home', 'kin', 1.5, 'feel', `lives at ${st.name}`, 'wheel', { name: st.name });
      {
        /* build 66: what was written down when it happened at its home (the cause ledger), and what its people struggles with now */
        const Lg = typeof globalThis.Ledger !== 'undefined' ? globalThis.Ledger : node ? require('./ledger.js') : null,
          ABOUT = { famine: 'pottery', raid: 'spear', sack: 'spear', conquest: 'writing', overhunt: 'herding', plague: 'healers' };
        const e = Lg && st && planet.ledger ? Lg.last(planet, x => x.t === st.id && ABOUT[x.k], 40) : null;
        if (e) {
          const c = (e.c || []).find(x => x.v !== undefined && x.f !== 'odds');
          add('recorded', 'kin', 2.4 - Math.min(1.4, (planet.year - e.y) / 30), 'feel', `remembers: ${e.text} (year ${e.y}, ledger entry ${e.id})`, ABOUT[e.k], { text: e.text, y: e.y, k: e.k, cause: c ? Lg.causeText(c) : '', entry: e.id });
        }
        if (planet._problems) {
          const pr = planet._problems(sp), top = Object.entries(pr).sort((x, y) => y[1] - x[1])[0],
            NEED = { hunger: 'farming', cold: 'clothing', raids: 'spear', sickness: 'healers', distance: 'wheel', quarrels: 'writing' };
          if (top && top[1] > 0.35) add('need', 'kin', 1.6 + top[1], 'lack', `its people's hardest problem now: ${top[0]} (${pct(top[1])})`, NEED[top[0]], { need: top[0], v: top[1] });
        }
      }
      {
        /* a great dying at its home, or one raging now (disease.js) */
        const Dz = typeof globalThis.Disease !== 'undefined' ? globalThis.Disease : null,
          last = Dz && st ? Dz.lastAt(planet, st) : null;
        if (last && last.f > 0.005) {
          const now = planet.year - last.year < 2;
          add('sick', 'kin', now ? 3 : 2 - Math.min(1.2, (planet.year - last.year) / 40), 'feel', `${now ? 'the ' + last.name + ' is at ' + st.name + ' now' : 'lived through the ' + last.name + ' at ' + st.name}, which took ${pct(last.f)}`, sk.healers ? (sk.germs ? 'vaccines' : 'germs') : 'healers', { name: last.name, f: last.f, at: st.name, now });
        }
      }
      if (sk.industry && !sk.clean && (P.co2 || 0) > 320)
        add('smoke', null, 2.6, 'lack', `its kind burns fossil carbon; CO2 is at ${Math.round(P.co2)} ppm`, 'clean', {});
      if (Math.abs(P.tilt || 0) > 8) add('season', null, 0.9, 'lack', `axial tilt ${Math.round(P.tilt)}°`, 'farming', {});
      if (planet.tide && planet.tide[k] > 0.3) add('tide', null, 1.1, 'lack', `tidal range here ${planet.tide[k].toFixed(1)} m`, 'philosophy', {});
    }
    /* build 95: what a townsperson asks comes from their work, from the idea their people is stuck on, and from what their thinkers teach;
       weighed by how their own brain leans (food, danger, kin, memory) */
    if (a.folk && a.folk.trade !== 'child' && WORK[a.folk.trade]) { const wk = WORK[a.folk.trade]; add('work', wk.lean, 1.9, 'lack', `${a.folk.nm} works as a ${a.folk.tradeName}`, wk.about, { trade: a.folk.trade, tname: a.folk.tradeName }); }
    if (sk.writing && sp.learning && IDEA_Q.has(sp.learning.id) && sp.learning.prog > 0.1) { const sk2 = CultureS() && CultureS().SKILLS.find(x => x.id === sp.learning.id);
      if (sk2) add('stuck', 'memory', (a.folk && (a.folk.trade === 'scribe' || a.folk.trade === 'healer') ? 3.2 : 2.0) + sp.learning.prog, 'lack', `their people is ${pct(sp.learning.prog)} of the way to ${sk2.name}`, sk2.id, { skill: sk2.name.toLowerCase(), prog: sp.learning.prog }); }
    if (sp.thought && ThoughtS()) add('teaching', 'memory', 1.6, 'feel', `their thinkers teach that ${ThoughtS().name(sp)}`, sp.learning ? sp.learning.id : 'philosophy', { what: ThoughtS().name(sp) });
    if (!T.length || d.drive === 'content') add('rest', null, 0.9, 'feel', 'content, energy at ' + pct(d.energy), null, {});
    T.sort((x, y) => y.w - x.w);
    return { list: T, leanings: L, temperament: tm };
  }

  /* Step 4: the words. Each topic gives, for this animal's facts: an urge, what it would say, and what it would wonder.
     Each spoken form is [English, concepts], the concepts being the meaning in the people's own vocabulary. */
  const where = t => `${t.dist} paces ${t.way}`;
  const NEEDTEXT = {
    hunger: ['We keep going short of food. What would feed us better?', ['we', 'not', 'food', 'what', 'food']],
    cold: ['The cold bites us here. How do others keep warm?', ['we', 'cold', 'how', 'warm']],
    raids: ['Raiders keep coming. How can we hold them off?', ['who', 'fight', 'we', 'how']],
    sickness: ['Sickness keeps coming back. What drives it out?', ['sick', 'come', 'what', 'go']],
    distance: ['Our towns are far apart and nothing joins them. How do others travel?', ['we', 'far', 'how', 'go']],
    quarrels: ['We quarrel among ourselves. How do others keep the peace?', ['we', 'fight', 'we', 'how']]
  };
  const CultureS = () => (typeof globalThis.Culture !== 'undefined' ? globalThis.Culture : typeof require !== 'undefined' ? require('./culture.js') : null);
  const ThoughtS = () => (typeof globalThis.Thought !== 'undefined' ? globalThis.Thought : typeof require !== 'undefined' ? require('./thought.js') : null);
  const IDEA_Q = new Set(['writing', 'healers', 'philosophy', 'sanitation', 'inoculation', 'science', 'germs', 'medicine', 'vaccines']);
  /** Build 95: each trade's own question, the brain leaning it answers to, and the skill an answer helps. */
  const WORK = {
    farmer: { lean: 'food', about: 'farming', q: ['The rain comes late some years and the grain withers. Why does the rain fail?', ['why', 'rain', 'not', 'come']] },
    herder: { lean: 'food', about: 'herding', q: ['My beasts sicken in the wet years. What makes them sick?', ['why', 'beast', 'sick']] },
    forager: { lean: 'food', about: 'farming', q: ['The good roots grow back where we leave a few. Could we make them grow?', ['how', 'make', 'grow']] },
    hunter: { lean: 'danger', about: 'spear', q: ['The herds go further every year. Where do they go?', ['where', 'beast', 'go']] },
    fisher: { lean: 'food', about: 'boats', q: ['The fish come with the warm water. What moves the water?', ['what', 'move', 'water']] },
    potter: { lean: 'memory', about: 'metal', q: ['A green stone in my kiln once ran like water. What was it?', ['what', 'stone', 'fire', 'water']] },
    smith: { lean: 'memory', about: 'iron', q: ['The hotter the fire, the harder the metal. How hot can a fire be?', ['how', 'fire', 'hot']] },
    weaver: { lean: 'kin', about: 'wheel', q: ['A turning thing spins faster than hands. What else could turn for us?', ['what', 'turn', 'do']] },
    trader: { lean: 'kin', about: 'writing', q: ['I cannot keep every debt in my head. How do others remember them?', ['how', 'keep', 'know']] },
    scribe: { lean: 'memory', about: 'philosophy', q: ['We write down what happened. Can we write down why?', ['we', 'write', 'why']] },
    healer: { lean: 'kin', about: 'sanitation', q: ['Those who drink from the low well fall sick first. Why?', ['why', 'water', 'sick']] },
    builder: { lean: 'danger', about: 'wheel', q: ['A wall stands if the stones lean in. How tall can we build?', ['how', 'build', 'tall']] }
  };
  const WORDS = {
    work: (t, a) => ({ urge: 'Work. Again.', say: WORK[t.trade].q, why: WORK[t.trade].q }),
    stuck: (t, a) => ({ urge: 'Close. So close.', say: [`We are close to ${t.skill}: ${Math.round(t.prog * 100)}% of the way. What is the last step?`, ['we', 'near', 'know', 'what', 'last']], why: [`We are close to ${t.skill}: ${Math.round(t.prog * 100)}% of the way. What is it we have not yet seen?`, ['we', 'near', 'what', 'not', 'see']] }),
    teaching: (t, a) => ({ urge: 'Think.', say: [`Our thinkers teach that ${t.what}. Is it true?`, ['we', 'think', 'that', 'true']], why: [`Our thinkers teach that ${t.what}. How would we know if it were not?`, ['how', 'know', 'not', 'true']] }),
    recorded: t => ({
      urge: 'Remember.',
      say: [`${t.text}, in year ${t.y}.${t.cause ? ' ' + t.cause[0].toUpperCase() + t.cause.slice(1) + '.' : ''}`, ['we', 'remember']],
      why: ['Why did it happen to us, and not to them?', ['why', 'we', 'not', 'they']]
    }),
    need: t => ({ urge: t.need === 'hunger' ? 'Food.' : t.need === 'cold' ? 'Cold.' : 'Help.', say: NEEDTEXT[t.need] || NEEDTEXT.hunger, why: ['Why is life so hard for us?', ['why', 'we', 'hard']] }),
    hunger: (t, a) => ({
      urge: t.e < 0.2 ? 'Food. Now.' : 'Food.',
      say: pick(
        [
          ['I am empty. Where is there food?', ['i', 'not', 'eat', 'where', 'food']],
          ['There is nothing left here to eat. Who has found food?', ['not', 'food', 'who', 'find', 'food']],
          ['My belly is at ' + pct(t.e) + '. Where do you eat?', ['i', 'not', 'eat', 'where', 'you', 'eat']]
        ],
        a,
        1
      ),
      why: ['Why must we eat to go on living?', ['why', 'we', 'eat', 'always']]
    }),
    sawFood: (t, a) => ({
      urge: 'There. ' + t.way + '.',
      say: [
        `I saw ${t.what === 'food' ? 'food' : 'a ' + t.what} ${where(t)}. It is out of sight now, but it is there.`,
        ['i', 'see', t.what === 'food' ? 'food' : 'catch', 'that', 'side']
      ],
      why: ['A thing I cannot see is still there. How do I know that?', ['not', 'see', 'that', 'how', 'i', 'know']]
    }),
    ground: (t, a) => ({
      urge: 'Good place. ' + t.way + '.',
      say: pick(
        [
          [
            `There is good ground ${where(t)}. I have eaten there ${plural(t.meals, 'time')}.`,
            ['good', 'ground', 'that', 'side', 'i', 'eat', 'many']
          ],
          [`I always find food ${where(t)}. I go back when it is thin here.`, ['i', 'always', 'find', 'food', 'that', 'side']]
        ],
        a,
        2
      ),
      why: ['The food comes back to the same place. What brings it?', ['food', 'come', 'always', 'what', 'give']]
    }),
    heard: (t, a) => ({
      urge: t.danger ? 'Call. Danger.' : 'Call. Go.',
      say: t.danger
        ? [`#${t.by} called out: a ${t.what}. I am watching for it.`, ['people', 'word', 'hunter', 'i', 'watch']]
        : [`#${t.by} called us to a ${t.what}. Come with me.`, ['people', 'word', 'catch', 'come']],
      why: ['One of us sees it and all of us know. Is a call a way of seeing?', ['word', 'see', 'we', 'know', 'how']]
    }),
    letdown: (t, a) => ({
      urge: 'Nothing here.',
      say: pick(
        [
          [
            `#${t.by} told me where to eat. I went, and there was nothing. Did I hear it wrongly?`,
            ['people', 'word', 'where', 'eat', 'i', 'come', 'not', 'food', 'why']
          ],
          [`I went where #${t.by} said. Nothing. Was the food gone, or the words wrong?`, ['i', 'come', 'where', 'word', 'not', 'food', 'why']]
        ],
        a,
        6
      ),
      why: [
        'Words can point at food that is not there. Can a word be wrong while the one who says it means well?',
        ['word', 'not', 'good', 'who', 'give', 'good', 'how']
      ]
    }),
    hunter: (t, a) => ({
      urge: 'Danger. Run.',
      say: pick(
        [
          [`The ${t.who} has come for me ${plural(t.n, 'time')}. How does it always find us?`, ['hunter', 'come', 'many', 'how', 'find', 'we']],
          [`I have got away from the ${t.who} ${plural(t.n, 'time')}. Where does it wait?`, ['i', 'run', 'from', 'hunter', 'where', 'hunter']]
        ],
        a,
        3
      ),
      why: [`Does the ${t.who} fear, as I do?`, ['hunter', 'know', 'danger', 'who']]
    }),
    prey: (t, a) => ({
      urge: 'Chase. Catch.',
      say: [`I have caught ${t.n}, the last a ${t.who}. I know how they run.`, ['i', 'catch', 'many', 'i', 'know', 'how', 'run']],
      why: ['Is it wrong to take a life to keep my own?', ['catch', 'dead', 'good', 'why']]
    }),
    young: (t, a) => ({
      urge: 'Young. Keep near.',
      say: [
        `I have ${t.n > 1 ? t.n + ' young' : 'one young'}. Will there be enough for ${t.n > 1 ? 'them' : 'it'}?`,
        ['i', 'keep', 'young', 'food', 'many', 'who', 'know']
      ],
      why: ['What will my young know that I never will?', ['young', 'know', 'what', 'i', 'not', 'know']]
    }),
    old: (t, a) => ({
      urge: 'Tired. Slow.',
      say: ['I am old and slow. Who will find the food when I cannot?', ['i', 'old', 'who', 'find', 'food']],
      why: ['Where do we go when we stop?', ['where', 'we', 'come', 'dead']]
    }),
    line: (t, a) => ({
      urge: 'Here. Home.',
      say: [`My mother's mother lived here too: ${t.n} of us in a row. Who was first?`, ['mother', 'mother', 'home', 'who', 'first']],
      why: ['If each of us is a parent with small changes, were the first of us us at all?', ['first', 'people', 'we', 'who']]
    }),
    idea: (t, a) => ({
      urge: 'Look. This.',
      say: [`I have seen that ${t.idea}. Who else should know?`, ['i', 'see', 'that', 'who', 'know']],
      why: [`I have seen that ${t.idea}. What else is waiting to be seen?`, ['i', 'see', 'that', 'what', 'not', 'see']]
    }),
    craft: (t, a) => ({
      urge: 'Watch. Copy.',
      say: [`I know ${t.tricks.map(x => x.name.toLowerCase()).join(' and ')}. I can show you.`, ['i', 'know', 'how', 'do', 'i', 'give']],
      why: ['A thing I know can be given away and still be mine. What else is like that?', ['know', 'give', 'keep', 'what']]
    }),
    taught: (t, a) => ({
      urge: 'Watch. Copy.',
      say: [`The others showed me ${plural(t.n, 'thing')}. Who showed the first one?`, ['people', 'give', 'know', 'who', 'first']],
      why: ['If each of us learns from another, where did the first knowing come from?', ['first', 'know', 'from', 'where']]
    }),
    self: (t, a) => {
      const S = {
        caution: t.up
          ? [
              'Too open. Hide.',
              ['Why do the others walk toward what I run from?', ['why', 'people', 'come', 'i', 'run']],
              ['Is my fear a flaw, or the reason I am still here?', ['i', 'know', 'danger', 'good', 'why']]
            ]
          : [
              'Go. Look.',
              ['The others flee from shadows. What do they see that I do not?', ['people', 'run', 'what', 'see', 'i', 'not']],
              ['Is courage only not knowing what can happen?', ['not', 'know', 'danger', 'good', 'who']]
            ],
        kinSeeking: t.up
          ? [
              'Stay close.',
              ['Why is it easier to rest when the others are near?', ['why', 'good', 'people', 'come']],
              ['Am I one, or a part of all of us?', ['i', 'we', 'who']]
            ]
          : [
              'Away. Alone.',
              ['Why do I think more clearly alone?', ['why', 'i', 'know', 'not', 'people']],
              ['What do I owe the others, if I need none of them?', ['what', 'i', 'give', 'people']]
            ],
        foodSeeking: t.up
          ? ['More. Eat.', ['Why am I hungry again so soon?', ['why', 'i', 'eat', 'always']], ['Is wanting ever finished?', ['eat', 'always', 'why']]]
          : [
              'Enough.',
              ['Why do the others never stop eating?', ['why', 'people', 'eat', 'always']],
              ['How much is enough?', ['how', 'many', 'good']]
            ],
        hungerDriven: t.up
          ? [
              'Empty. Move.',
              ['Why does an empty belly make my legs go?', ['why', 'not', 'eat', 'run']],
              ['Do I choose to move, or does hunger choose for me?', ['i', 'run', 'who', 'do']]
            ]
          : [
              'Wait.',
              ['Why do the others panic when food is thin?', ['why', 'people', 'run', 'not', 'food']],
              ['Is patience a kind of strength?', ['watch', 'good', 'big']]
            ],
        restless: t.up
          ? [
              'Move. Move.',
              ['What is beyond the place where the food ends?', ['what', 'side', 'not', 'food']],
              ['Why can I not be still?', ['why', 'i', 'run', 'always']]
            ]
          : [
              'Still. Rest.',
              ['Why hurry, when food comes back?', ['why', 'run', 'food', 'come', 'always']],
              ['Is there anything worth hurrying for?', ['what', 'good', 'run']]
            ]
      }[t.trait];
      return { urge: S[0], say: S[1], why: S[2] };
    },
    custom: (t, a) => ({
      urge: '',
      say: [`We keep ${t.name}: we ${t.what}. Why? The old ones never said.`, ['we', 'keep', 'that', 'why', 'old', 'not', 'word']],
      why: [`We keep ${t.name} because we always have. Is that a reason?`, ['we', 'keep', 'always', 'why']]
    }),
    grip: (t, a) => ({
      urge: '',
      say: [`The stone slips from my ${t.hold}. Is there a better way to hold it?`, ['stone', 'not', 'keep', 'how', 'good']],
      why: [`Our tools are only as good as the ${t.hold} that holds them. Could we be made otherwise?`, ['hand', 'keep', 'stone', 'how', 'we']]
    }),
    fire: (t, a) => ({
      urge: '',
      say: ['Why does fire eat wood but not stone?', ['why', 'fire', 'eat', 'tree', 'not', 'stone']],
      why: ['Fire was here before we held it. Who held it first?', ['fire', 'first', 'who', 'keep']]
    }),
    seed: (t, a) => ({
      urge: '',
      say: ['Why must the seed be buried before it will live?', ['why', 'seed', 'ground', 'first', 'then', 'come']],
      why: ['We stay where the seed is. Did we tame the grain, or the grain us?', ['we', 'keep', 'seed', 'seed', 'keep', 'we', 'who']]
    }),
    kelp: (t, a) => ({
      urge: '',
      say: ['The weed we tend grows thicker than the wild weed. Why?', ['grass', 'we', 'keep', 'big', 'why']],
      why: ['We keep the weed and the weed keeps us. Which came first?', ['we', 'keep', 'grass', 'who', 'first']]
    }),
    vent: (t, a) => ({
      urge: '',
      say: ['The water from the deep cracks is hot, though no fire burns there. Where does the heat come from?', ['water', 'ground', 'hard', 'fire', 'not', 'where', 'from']],
      why: ['Mud set in the hot water turns to stone. What else would it change?', ['ground', 'water', 'then', 'stone', 'what', 'do']]
    }),
    reef: (t, a) => ({
      urge: '',
      say: ['The coral we set on the frame grows into a wall. Does it know it is a home?', ['stone', 'we', 'keep', 'big', 'home', 'know']],
      why: ['The reef grows from the dead below and the living above. Are we the same?', ['stone', 'dead', 'first', 'then', 'we', 'who']]
    }),
    sick: (t, a) => ({
      urge: t.now ? 'Keep away. Keep away from them.' : '',
      say: t.now
        ? pick(
            [
              [`The ${t.name} is in ${t.at}. Who is sick in your house?`, ['dead', 'come', 'home', 'who', 'not', 'good']],
              [`They are dying faster than we can bury them. Keep the young ones away.`, ['many', 'dead', 'keep', 'young', 'side']]
            ],
            a,
            1
          )
        : [`The ${t.name} took ${pct(t.f)} of us. Why them, and not me?`, ['many', 'dead', 'why', 'not', 'i']],
      why: ['Does the sickness come from the beasts, or the water, or from one another?', ['dead', 'where', 'from', 'water', 'who']]
    }),
    home: (t, a) => ({
      urge: '',
      say: [`Why do we stay at ${t.name}, when the old ones wandered?`, ['why', 'we', 'keep', 'home', 'old', 'run']],
      why: [`${t.name} will outlast me. What is a place?`, ['home', 'always', 'i', 'not', 'what', 'home']]
    }),
    smoke: (t, a) => ({
      urge: '',
      say: ["The summers are hotter than my mother's were. Is it our smoke?", ['sun', 'big', 'mother', 'not', 'fire', 'we', 'why']],
      why: ['We changed the sky without meaning to. What else have we changed?', ['we', 'do', 'sun', 'not', 'know', 'what']]
    }),
    season: (t, a) => ({
      urge: '',
      say: ['Why is the sun higher in the warm season?', ['why', 'sun', 'big', 'then', 'not']],
      why: ['The seasons come back in order. What turns them?', ['sun', 'come', 'always', 'what', 'do']]
    }),
    tide: (t, a) => ({
      urge: '',
      say: ['Why does the water climb the shore and fall back?', ['why', 'water', 'come', 'then', 'run']],
      why: ['Does the moon pull the sea, or does the sea follow it?', ['moon', 'water', 'who', 'do']]
    }),
    rest: (t, a) => ({
      urge: 'Rest.',
      say: ['It is quiet. The food moved again. Does it move by itself?', ['food', 'run', 'who', 'do']],
      why: ['Why is there food at all?', ['why', 'food']]
    })
  };
  /* build 71: a tongue that has number and direction words uses them: "3 times" says three, not many; "to the east" says sunrise, not that side */
  const NUMW = { 1: 'one', 2: 'two', 3: 'three', 4: 'four', 5: 'five', 10: 'ten', 100: 'hundred' }, DIRW = { east: 'sunrise', west: 'sunset', north: 'north', south: 'south' };
  const exact = (L, text, gloss) => {
    if (!L || !L.lex) return gloss;
    let g = gloss;
    const n = (text.match(/\b\d+\b/g) || []).pop(), /* the last count said ("12 paces east... 3 times": many is the 3) */ nw = n && NUMW[+n] ? NUMW[+n] : n && +n > 5 && +n <= 12 ? 'ten' : n && +n >= 80 ? 'hundred' : '';
    if (nw && L.lex[nw] && g.includes('many')) g = g.map(c => (c === 'many' ? nw : c));
    const d = (text.match(/\b(east|west|north|south)/) || [])[1];
    if (d && L.lex[DIRW[d]] && g.includes('side')) g = g.map(c => (c === 'that' ? null : c === 'side' ? DIRW[d] : c)).filter(Boolean);
    return g;
  };
  const own = (a, form) => (a.sp.lang && Lang ? Lang.say(a.sp.lang, exact(a.sp.lang, form[0], form[1]), /\?$/.test(form[0]) ? '?' : '.') : '');
  /** Build 71: the same words in the people's script, if it writes. */
  const writ = (a, ownText) => (ownText && a.sp.script && Lang && Lang.write ? Lang.write(a.sp.script, ownText) : '');

  /** Steps 3 and 4 for one animal on its own: what it would say now. Same shape the page already uses, plus `own` (its people's words). */
  function voice(a, d, planet, k) {
    const sp = a.sp,
      sk = sp.skills || {},
      level = !sk.language ? 0 : sk.writing || sk.philosophy ? 2 : 1,
      th = thoughts(a, d, planet, k),
      lines = [];
    const curious =
      level === 2 &&
      (th.leanings.self.memory + th.leanings.self.ground > 0.4 || a.id % 3 === 0); /* a reflective animal turns its heaviest thought into a why */
    for (const t of th.list) {
      const W = WORDS[t.topic](t, a);
      let text = '',
        mine = '';
      if (level === 0) text = W.urge;
      else {
        const f = level === 2 && (lines.length === 1 || (curious && lines.length === 0)) ? W.why : W.say;
        text = f[0];
        mine = own(a, f);
      }
      if (!text) continue;
      lines.push({
        text,
        own: mine,
        because:
          t.because +
          (t.lean
            ? `; ${NAMES[t.lean]} ${th.leanings.now === t.lean ? 'is what is driving its brain right now' : Math.abs(th.leanings.self[t.lean]) > Math.abs(th.leanings.kind[t.lean]) * 1.2 + 0.05 ? 'moves its brain more than most of its kind' : Math.abs(th.leanings.self[t.lean]) < Math.abs(th.leanings.kind[t.lean]) * 0.8 - 0.05 ? 'moves its brain less than most of its kind' : 'moves its brain about as much as most'}`
            : ''),
        about: t.about,
        topic: t.topic
      });
      if (lines.length === 3) break;
    }
    return { level, heading: LEVELS[level], lines, temperament: th.temperament, now: th.leanings.now, thoughts: th.list };
  }

  /* ---- conversation between two animals ---- */
  /** How much of what `from` says does `to` take in? 1 within a people; between peoples, what the planet has worked out. */
  function understanding(from, to) {
    if (from.sp === to.sp) return 1;
    const u = from.sp.under && from.sp.under[to.sp.id];
    return u !== undefined ? u : from.sp.lang && to.sp.lang && Lang ? Lang.similarity(from.sp.lang, to.sp.lang) : 0;
  }
  const WAYS = ['east', 'south-east', 'south', 'south-west', 'west', 'north-west', 'north', 'north-east'];
  /** One exchange of news between two speakers, beyond tricks and ideas: the asker asks from what it lacks, the other answers from
   *  what it really knows. Returns null if they have nothing to say, else { q, a, kind, give(patch) } where give() does the telling.
   *  `roll` is a number 0..1 from the tile's own random stream: it decides whether a half-understood answer is taken wrongly. */
  function exchange(asker, teller, dA, dT, roll, doubt) {
    const mT = dT.memory || {},
      u = understanding(teller, asker),
      garbled = roll > 0.15 + 0.85 * u;
    const mk = (kind, q, ans, effect) => ({
      kind,
      garbled,
      u,
      q: { text: q[0], own: own(asker, q) },
      a: { text: ans[0], own: own(teller, ans) },
      effect
    });
    /* hungry, and the other knows good ground: ask where it eats, unless this one sent it to empty ground before */
    if (dA.energy < 0.55 && mT.ground && mT.ground.meals >= 2 && doubt)
      return mk(
        'doubt',
        pick(
          [
            ['You sent me to empty ground before. I will look for myself.', ['you', 'give', 'i', 'not', 'good', 'ground', 'i', 'find']],
            ['Your words led me to nothing. Not again.', ['you', 'word', 'not', 'food', 'not', 'then']]
          ],
          asker,
          6
        ),
        pick(
          [
            ['It was good ground when I ate there.', ['that', 'ground', 'good', 'then', 'i', 'eat']],
            ['Then look. I only told you what I knew.', ['you', 'see', 'i', 'know', 'that']]
          ],
          teller,
          2
        ),
        { type: 'doubt' }
      );
    if (dA.energy < 0.55 && mT.ground && mT.ground.meals >= 2) {
      const way = garbled ? WAYS[(WAYS.indexOf(mT.ground.way) + 2 + (asker.id % 5)) % 8] : mT.ground.way;
      return mk(
        'ground',
        pick(
          [
            ['Where do you eat? I have found nothing.', ['where', 'you', 'eat', 'i', 'not', 'find']],
            ['I am empty. Where is the good ground?', ['i', 'not', 'eat', 'where', 'good', 'ground']]
          ],
          asker,
          4
        ),
        [
          `${mT.ground.dist} paces ${mT.ground.way}. I have eaten there ${plural(mT.ground.meals, 'time')}.`,
          ['good', 'ground', 'that', 'side', 'i', 'eat', 'many']
        ],
        { type: 'ground', way, trueWay: mT.ground.way, dist: mT.ground.dist }
      );
    }
    /* the other heard a warning or has met the hunter: ask what is about */
    const mA = dA.memory || {}; /* only one who has not heard for itself asks */
    if (mT.call && mT.call.danger && mT.call.ago < 12 && mT.call.by !== asker.id && !(mA.call && mA.call.ago < 20))
      return mk(
        'warning',
        [`What was the call about?`, ['what', 'word', 'that']],
        [`A ${mT.call.what}. #${mT.call.by} saw it. Keep watch.`, ['hunter', 'people', 'see', 'watch']],
        { type: 'warning', what: mT.call.what }
      );
    /* strangers who can talk and have nothing else to give each other still ask who the other is */
    if (asker.sp !== teller.sp && (asker.id + teller.id) % 4 === 0) {
      const home = teller.sp.name;
      return mk(
        'greeting',
        ['Who are your people?', ['who', 'you', 'people']],
        [
          `We are the ${home}.` + (teller.sp.customs && teller.sp.customs.length ? ` We keep ${teller.sp.customs[0].name}.` : ''),
          ['we', 'people', 'we', 'keep', 'that']
        ],
        { type: 'greeting' }
      );
    }
    return null;
  }
  /** The second turn of a conversation about a place: the one who was told where to eat meets its teller again and says how it went.
   *  report = { paid, kind }. Thanks when the place had food; when it was empty, the teller hears that its ground may be gone. */
  function feedback(reporter, teller, report, roll) {
    const u = understanding(reporter, teller),
      garbled = roll > 0.15 + 0.85 * u;
    const q = report.paid
      ? pick(
          [
            ['The ground you told me of was good. I ate there.', ['you', 'ground', 'good', 'i', 'eat', 'that']],
            ['I found food where you said. Good words.', ['i', 'find', 'food', 'where', 'you', 'word', 'good']]
          ],
          reporter,
          7
        )
      : pick(
          [
            ['I went where you said. There was nothing.', ['i', 'come', 'where', 'you', 'word', 'not', 'food']],
            ['Your ground was empty when I came.', ['you', 'ground', 'not', 'food', 'i', 'come']]
          ],
          reporter,
          8
        );
    const ans = report.paid
      ? pick(
          [
            ['Then go back when you are empty.', ['come', 'then', 'you', 'not', 'eat']],
            ['Good. Keep it in mind.', ['good', 'you', 'keep', 'that']]
          ],
          teller,
          3
        )
      : pick(
          [
            ['Then the ground has changed. I will look again.', ['ground', 'not', 'that', 'then', 'i', 'see', 'first']],
            ['Empty? It was good when I was there.', ['not', 'food', 'that', 'ground', 'good', 'then']]
          ],
          teller,
          4
        );
    return {
      kind: report.paid ? 'thanks' : 'complaint',
      garbled,
      u,
      q: { text: q[0], own: own(reporter, q) },
      a: { text: ans[0], own: own(teller, ans) }
    };
  }
  /** The words for passing on a trick or an idea, built from what the teller has lived. `what` is a trick id or 'insight' or 'stranger'. */
  function teach(asker, teller, dT, what, trick, skill) {
    const mT = (dT && dT.memory) || {};
    let q, ans;
    if (what === 'forage') {
      q = ['Where do you find so much?', ['where', 'you', 'find', 'many', 'food']];
      ans = mT.ground
        ? [`I go back to the same ground, ${mT.ground.way} of here. ${trick.tell}`, ['i', 'always', 'come', 'good', 'ground', 'dig', 'wet', 'ground']]
        : [trick.tell, ['dig', 'where', 'ground', 'wet']];
    } else if (what === 'wary') {
      q = ['How do you always get away?', ['how', 'you', 'always', 'run', 'from', 'hunter']];
      ans =
        dT && dT.escapes > 0
          ? [`I have got away ${plural(dT.escapes, 'time')}. ${trick.tell}`, ['i', 'run', 'many', 'watch', 'grass', 'big']]
          : [trick.tell, ['watch', 'grass', 'big', 'not', 'ground']];
    } else if (what === 'hunt') {
      q = ['How did you catch it?', ['how', 'you', 'catch', 'that']];
      ans =
        dT && dT.kills > 0
          ? [`I have caught ${dT.kills}. ${trick.tell}`, ['i', 'catch', 'many', 'come', 'from', 'two', 'side']]
          : [trick.tell, ['come', 'from', 'two', 'side']];
    } else if (what === 'nurture') {
      q = ['Your young are strong. How?', ['you', 'young', 'big', 'how']];
      ans =
        dT && dT.offspring > 0
          ? [`I have raised ${dT.offspring}. ${trick.tell}`, ['i', 'keep', 'many', 'young', 'feed', 'young', 'first']]
          : [trick.tell, ['feed', 'young', 'first', 'then', 'you']];
    } else if (what === 'stranger') {
      q = ['How do your people do that?', ['how', 'you', 'people', 'do', 'that']];
      ans = [skill.idea[0].toUpperCase() + skill.idea.slice(1) + '.', ['we', 'know', 'that']];
    } else {
      q = ['What did you see?', ['what', 'you', 'see']];
      ans = [skill.idea[0].toUpperCase() + skill.idea.slice(1) + '.', ['i', 'see', 'that']];
    }
    return { q: { text: q[0], own: own(asker, q) }, a: { text: ans[0], own: own(teller, ans) } };
  }
  const LOST = [
    ['I do not follow your words.', ['i', 'not', 'know', 'you', 'word']],
    ['Say it again? I caught only some of it.', ['word', 'not', 'many', 'i', 'know']]
  ];
  const lost = a => {
    const f = pick(LOST, a, 5);
    return { text: f[0], own: own(a, f) };
  };

  /* ---- the player asking an animal something ---- */
  const ASK = [
    { id: 'need', label: 'What do you need?' },
    { id: 'fear', label: 'What do you fear?' },
    { id: 'food', label: 'Where is food?' },
    { id: 'know', label: 'What do you know?' },
    { id: 'who', label: 'Who are you?' },
    { id: 'remember', label: 'What do you remember?' },
    { id: 'want', label: 'What do you want?' }
  ];
  /** The animal's answer to one of the player's questions, from its own thoughts. A kind without Language answers with what it does. */
  function reply(a, d, planet, k, qid) {
    const v = voice(a, d, planet, k),
      T = v.thoughts,
      find = (...topics) => T.find(t => topics.includes(t.topic)),
      sp = a.sp,
      m = d.memory || {};
    const out = (text, form, because) => ({
      q: ASK.find(x => x.id === qid).label,
      text,
      own: form && v.level ? own(a, Array.isArray(form[1]) ? form : [text, form]) : '',
      get written() { return writ(a, this.own); },
      because: because || 'nothing in its life bears on this',
      spoken: v.level > 0
    });
    const speak = v.level > 0;
    if (qid === 'need') {
      const t = find('hunger', 'hunter', 'grip', 'smoke', 'old');
      if (!t)
        return speak
          ? out('I have what I need today.', ['i', 'keep', 'good', 'food'], 'fed, unhunted and able')
          : out('It does not seem to want anything.', null, 'fed and unhunted');
      const W = WORDS[t.topic](t, a);
      return speak
        ? out(W.say[0], W.say, t.because)
        : out(
            t.topic === 'hunger'
              ? 'It noses at the ground and looks at you.'
              : t.topic === 'hunter'
                ? 'It keeps glancing behind it.'
                : 'It moves stiffly and stays near the others.',
            null,
            t.because
          );
    }
    if (qid === 'fear') {
      const t = find('heard', 'hunter');
      if (!t)
        return speak
          ? out('Nothing has hunted me. I do not know what to fear.', ['not', 'hunter', 'i', 'not', 'know', 'danger'])
          : out('It stands easy. Nothing has frightened it yet.', null, 'never chased');
      const W = WORDS[t.topic](t, a);
      return speak
        ? out(W.say[0], W.say, t.because)
        : out(`It flinches ${t.topic === 'heard' ? 'at a remembered call' : 'and looks about for the ' + t.who}.`, null, t.because);
    }
    if (qid === 'food') {
      if (m.food)
        return speak
          ? out(
              `I saw ${m.food.what === 'food' ? 'some' : 'a ' + m.food.what} just now, ${m.food.dist} paces ${m.food.way}.`,
              ['i', 'see', 'food', 'that', 'side'],
              'food seen ' + m.food.ago.toFixed(0) + ' s ago'
            )
          : out(`It turns ${m.food.way}, toward food it saw a moment ago.`, null, 'food seen ' + m.food.ago.toFixed(0) + ' s ago');
      if (m.ground)
        return speak
          ? out(
              `${m.ground.dist} paces ${m.ground.way}. I have eaten there ${plural(m.ground.meals, 'time')}.`,
              ['good', 'ground', 'that', 'side', 'i', 'eat', 'many'],
              'remembers good ground'
            )
          : out(`It looks ${m.ground.way}, toward ground where it has fed ${plural(m.ground.meals, 'time')}.`, null, 'remembers good ground');
      return speak
        ? out(
            m.knowsGround ? 'I have not found a place worth going back to.' : 'I eat what is in front of me. I do not keep places in mind.',
            ['i', 'not', 'know', 'where', 'food'],
            m.knowsGround ? 'no good ground yet' : 'its brain keeps no map of ground'
          )
        : out('It sniffs about. It has nowhere in mind.', null, m.knowsGround ? 'no good ground yet' : 'its brain keeps no map of ground');
    }
    if (qid === 'know') {
      const sk = Object.keys(sp.skills || {}),
        bits = [];
      if (d.tricks.length) bits.push('I know ' + d.tricks.map(t => t.name.toLowerCase()).join(' and '));
      if (d.insight) bits.push(`I have seen that ${d.insight.idea}`);
      if (sk.length && speak) bits.push(`my people have ${plural(sk.length, 'skill')}`);
      if (sp.customs && sp.customs.length && speak) bits.push(`we keep ${sp.customs.map(c => c.name).join(' and ')}`);
      {
        /* what its people fight with and what their lands give: the ground under them, as they know it */ const here =
            planet.settlements && planet.settlements.find(s => s.k === k),
          K = here && here.kit;
        if (speak && K && K.kind !== 'wood')
          bits.push(
            `${K.share < 0.2 && K.kind !== 'stone' ? 'a few of ' : ''}our fighters carry ${{ stone: 'stone-tipped spears', tooth: 'blades edged with teeth and armour of woven fibre', copper: 'copper axes', bronze: 'bronze swords and helmets', iron: here.starIron > 0.05 && !sp.skills.iron ? 'blades of iron that fell from the sky' : 'iron swords and mail', steel: 'steel blades' }[K.kind]}${K.share >= 0.2 && K.share < 0.6 && K.kind !== 'stone' ? ', though not all of them' : ''}`
          );
        if (speak && sp.arch && (typeof Buildings !== 'undefined' || typeof require !== 'undefined')) {
          const Bd = typeof Buildings !== 'undefined' ? Buildings : require('./buildings.js'),
            st = Bd.styleOf(sp, sp.arch.v);
          if (st)
            bits.push(
              `we build our houses of ${Bd.optOf('wall', st.wall).name}, roofed with ${Bd.optOf('roof', st.roof).name}${st.hearth === 'chimney' ? ', with chimneys' : ''}`
            );
        } /* its people's ways of building (buildings.js) */
        const R = here && here.res;
        if (speak && R) {
          const g = ['ore', 'tin', 'iron', 'gold', 'coal'].filter(x => R[x] > 0).map(x => (x === 'ore' ? 'copper' : x));
          if (g.length) bits.push(`our lands give ${g.join(' and ')}`);
          if (sp.skills.bronze && !R.tin) bits.push('we must trade for tin');
        }
      }
      if (!bits.length)
        return speak
          ? out('Only what I was born knowing.', ['i', 'know', 'what', 'mother', 'give'])
          : out('It shows you nothing it was not born doing.', null, 'no tricks or ideas yet');
      return speak
        ? out(
            bits.map(x => x[0].toUpperCase() + x.slice(1)).join('. ') + '.',
            ['i', 'know', 'many', 'we', 'keep', 'that'],
            'what it and its people have learned'
          )
        : out('It shows you: ' + d.tricks.map(t => t.name.toLowerCase()).join(', ') + '.', null, 'tricks it has worked out or copied');
    }
    if (qid === 'remember' || qid === 'want') {
      const Mm = typeof globalThis.Memory !== 'undefined' ? globalThis.Memory : node ? require('./memory.js') : null,
        marks = (d.marks || []).slice().reverse(),
        f = d.fear || 0,
        here = planet.settlements && planet.settlements.find(s => s.k === k && s.sp === sp.id);
      const ours = Mm && here ? Mm.strongest(planet, sp, 2) : [];
      if (qid === 'remember') {
        const pick1 = marks.find(x => x.kind === 'loss') || marks.find(x => x.kind === 'chased') || marks.find(x => x.kind === 'hunger') || marks[0];
        const scar = f > 0.6 ? 'I still start at every shadow.' : f > 0.3 ? 'I keep watch more than I used to.' : '';
        if (!speak)
          return pick1
            ? out(
                f > 0.3
                  ? 'It flinches at your question and edges toward its own kind.'
                  : 'It glances where something once happened to it, then back at you.',
                null,
                pick1.text.toLowerCase()
              )
            : out('It looks at you blankly. Nothing much has happened to it yet.', null, 'no lasting memories');
        const mine = pick1
          ? (
              {
                loss: () => `${pick1.text.replace(/^Saw #(\d+) of its kind/, 'I saw #$1 of my kind')}.`,
                chased: () => `${pick1.text.replace(/^Escaped/, 'I got away from')}.`,
                hunger: () => 'I went hungry once, close to starving.',
                told: () =>
                  pick1.text.startsWith('Grew up beside') ? 'My mother was always afraid; I learned it from her.' : 'The old ones tell of hard times.'
              }[pick1.kind] || (() => pick1.text + '.')
            )()
          : 'Nothing that stays with me.';
        const peoples = ours.length ? ` My people remember ${ours.map(o => o.text).join(', and ')}.` : '',
          turn = sp.turn
            ? ` Now the house of ${sp.turn.house} says it will undo ${sp.turn.why}.`
            : sp.lastTurn && ours.some(o => o.kind === 'turning')
              ? ' We tell our young of the years we turned back, so it is not done again.'
              : '';
        return out(
          `${mine} ${scar}${peoples}${turn}`.replace(/\s+/g, ' ').trim(),
          ['i', 'see', 'that', 'we', 'keep', 'that', 'always'],
          [
            pick1 ? pick1.text.toLowerCase() : 'little has happened to it',
            f > 0.05 ? 'fear ' + f.toFixed(2) : '',
            ours.length ? 'what its people remember' : ''
          ]
            .filter(Boolean)
            .join('; ')
        );
      }
      const W = d.wants || { goal: 'food', D: {} },
        gl = W.goal;
      if (!speak)
        return out(
          {
            food: 'It noses at the ground: it wants food.',
            safety: 'It keeps looking about: it wants to be safe.',
            company: 'It drifts toward its own kind.',
            young: 'It looks about for a mate.',
            explore: 'It wanders off to look at something new.'
          }[gl],
          null,
          'its strongest desire now: ' + (Mm ? Mm.GOAL[gl] : gl)
        );
      const say = {
        food: ['Food. I am hungry.', ['i', 'find', 'food']],
        safety: ['To be safe. I keep watching for hunters.', ['i', 'watch', 'hunter', 'always']],
        company: ['To be near my own kind.', ['i', 'come', 'people']],
        young: ['To raise young.', ['i', 'keep', 'young']],
        explore: ['To see what lies past the next hill.', ['i', 'see', 'where']]
      }[gl];
      const G = sp.grievance || 0,
        wider = sp.turn
          ? ` My people want back what was taken from us.`
          : G > 1 && here
            ? ' My people want back what they lost.'
            : here && (here.gini || 0) > 0.45
              ? ' Many of us want only enough to eat when the harvest fails.'
              : '';
      return out(
        say[0] + wider,
        say[1],
        'its strongest desire now (' +
          Object.entries(W.D)
            .filter(([, v]) => v > 0.05)
            .sort((x, y) => y[1] - x[1])
            .slice(0, 3)
            .map(([kk, v]) => kk + ' ' + v.toFixed(2))
            .join(', ') +
          ')' +
          (wider ? "; its people's grievance and wealth" : '')
      );
    }
    /* who */
    const st = planet.settlements && planet.settlements.find(s => s.k === k),
      tm = v.temperament.standout;
    if (!speak)
      return out(
        `It looks back at you. It is ${tm ? tm.phrase : 'much like the rest of its kind'}.`,
        null,
        tm ? 'read from its brain' : 'its brain is close to its lineage’s'
      );
    const Rm = st && st.realm && planet.realms ? planet.realms.find(r => r.id === st.realm) : null,
      Soc = typeof globalThis.Society !== 'undefined' ? globalThis.Society : null,
      law = (sp.norms || [])[0];
    const rule =
      Rm && Soc
        ? (sp.persons || []).some(x => x.alive !== false && x.role === 'ruler' && x.realm === Rm.id && x.id === a.person)
          ? ` I lead the ${Rm.name}${Rm.succ === 'chosen' ? ', speaking first in its council' : ''}; my people follow me ${{ elders: 'because the old families have always led', war: 'because I lead them in war', gods: 'because the gods favour me', wealth: 'because I keep the stores' }[Rm.legit] || ''}.`
          : ` We are of the ${Rm.name}; we follow ${(() => { const q = (sp.persons || []).find(x => x.alive !== false && x.role === 'ruler' && x.realm === Rm.id); return q && Rm.succ !== 'chosen' ? q.nm + ', ' : ''; })()}${Soc.ruler(Rm).replace(/^an? /, 'the ')}${Rm.house && Rm.succ !== 'chosen' ? ' of the house of ' + Rm.house : ''}${(() => { const q = (sp.persons || []).find(x => x.alive !== false && x.role === 'ruler' && x.realm === Rm.id); return q && Rm.succ === 'chosen' ? ', where ' + q.nm + ' speaks first' : ''; })()}, ${{ elders: 'because the old families have always led', war: 'who leads us in war', gods: 'whom the gods favour', wealth: 'who keeps the stores' }[Rm.legit] || ''}.`
        : st && st.sp === sp.id
          ? ' No one rules us. We decide together.'
          : '';
    const said = law ? ` Among us, ${law.text}.` : '';
    /* what its people once knew and lost for want of hands (Planet.forgetCulture) */
    const LOSS = {
      pottery: 'shape pots in the fire',
      herding: 'keep herds',
      wheel: 'make wheels',
      metal: 'work metal',
      writing: 'make marks that hold words',
      philosophy: 'ask why of everything'
    };
    const gone = sp.lost ? Object.keys(sp.lost).filter(id => !sp.skills[id] && LOSS[id]) : [],
      lostSaid = gone.length
        ? ` Our forebears could ${gone
            .slice(0, 2)
            .map(id => LOSS[id])
            .join(' and ')}; no one now knows how.`
        : sp.codeLost && !sp.code
          ? ' Our laws were written once; now the old ones say them aloud.'
          : '';
    return out(
      `${a.pname ? 'I am ' + a.pname + ', ' : 'I am '}of the ${sp.name}${st && st.sp === sp.id ? ', of ' + st.name : ''}.${rule}${said}${lostSaid} ${d.offspring ? 'I have ' + (d.offspring > 1 ? d.offspring + ' young' : 'one young') + '. ' : ''}${tm ? 'They say I am ' + tm.phrase.replace(' of its kind', ' of us') + '.' : ''}`.trim(),
      ['i', 'people', 'home', 'i', 'keep', 'young'],
      Rm ? 'its lineage, home, ruler, laws, young and temperament' : 'its lineage, home, young and temperament'
    );
  }


  /* ---- questions the animal itself suggests, and free questions typed in (build 43) ----
   * The questions offered are not a fixed menu: each comes from this animal's own state (hunger, age), its life record (what it escaped, caught, was born to),
   * what it has learned, and what its evolved brain makes it unlike its kind (warier, bolder, fonder of company, a loner). A typed question is matched to the
   * nearest of those and of the fixed ones by the words in it. Every answer carries the reason it was given. */
  const lifeOf = a => (a.log || []).filter(l => l && l.text);
  const parseLog = t => {
    let m;
    if ((m = /^Escaped (\S+)/.exec(t))) return { label: `How did you get away from the ${m[1]}?`, say: `I ran from a ${m[1]} and lived.`, c: ['i', 'run', 'from', 'hunter', 'good'] };
    if ((m = /^Caught (\S+)/.exec(t))) return { label: `How did you catch the ${m[1]}?`, say: `I caught a ${m[1]}. I watched, then I came.`, c: ['i', 'catch', 'food', 'watch', 'then'] };
    if ((m = /^Heard #\d+ call out: (.+?)(?: \(|$)/.exec(t))) return { label: 'What was the call you heard?', say: `Someone called out: ${m[1]}.`, c: ['danger', 'come', 'hunter'] };
    if ((m = /^The idea took hold among its kind: (.+?)\.?$/.exec(t))) return { label: 'What idea took hold among you?', say: m[1][0].toUpperCase() + m[1].slice(1) + '.', c: ['we', 'know', 'that', 'first'] };
    if (/^(Born|Hatched|Spawned)/.test(t)) return { label: 'What do you remember of your birth?', say: 'I came from my mother, small.', c: ['i', 'come', 'from', 'mother', 'young'] };
    if (/Sick/i.test(t)) return { label: 'What sickness was on you?', say: `${t}.`, c: ['i', 'not', 'good', 'dead'] };
    return { label: `What was it like: ${t.replace(/\.$/, '').toLowerCase().slice(0, 40)}?`, say: `${t.replace(/\.$/, '')}.`, c: ['i', 'know', 'that', 'first'] };
  };
  /** The questions this animal would be glad to be asked now, heaviest first. Each: { id, label, why }. */
  /* Build 71: the deeper why. The heaviest thing that happened to this people lately, as the ledger has it, asked about in plain words; the answer
     gives the recorded causes, what the people tells of it now (tellings.js), and for a writing or questioning people, the cause behind the cause. */
  const LedgerS = () => (typeof globalThis.Ledger !== 'undefined' ? globalThis.Ledger : node ? require('./ledger.js') : null);
  const TellS = () => (typeof globalThis.Tellings !== 'undefined' ? globalThis.Tellings : node ? require('./tellings.js') : null);
  const WHYKINDS = { war: 5, conquest: 5, sack: 5, belief: 4, alliance: 3, famine: 3, plague: 3, split: 3, absorbed: 3, migrated: 2, decayed: 1 };
  const LivesS = () => (typeof globalThis.Lives !== 'undefined' ? globalThis.Lives : node ? require('./lives.js') : null);
  const FolkS = () => (typeof globalThis.Folk !== 'undefined' ? globalThis.Folk : node ? require('./folk.js') : null);
  const QWORDS = { famine: 'did hunger come to', sack: 'did enemies sack', conquest: 'did enemies take', raid: 'did raiders come to', plague: 'did the sickness come to' };
  const HOMEKINDS = { famine: 'hunger came to', sack: 'enemies sacked', conquest: 'enemies took', raid: 'raiders came to', plague: 'the sickness came to', decayed: 'the walls fell at', migrated: 'people fled' };
  function whyEvent(planet, sp, folk) {
    const Lg = LedgerS(); if (!Lg || !planet || !planet.ledger || !sp || !sp.skills || !sp.skills.language) return null;
    /* build 74: one of a town's folk is asked about what happened at home in their own life */
    if (folk && FolkS()) {
      const L = FolkS().life(planet, folk, Object.keys(HOMEKINDS)).filter(x => x.e.t === folk.home), pickL = L.sort((x, y) => (WHYKINDS[y.e.k] || 2) - (WHYKINDS[x.e.k] || 2) || y.e.y - x.e.y)[0];
      if (pickL) { const e = pickL.e, ag = pickL.age, when = ag >= 4 ? ` when you were ${ag}` : ' when you were small';
        const q = e.k === 'migrated' ? `Why did people flee ${folk.town}${when}?` : e.k === 'decayed' ? `Why did the walls of ${folk.town} fall${when}?` : `Why ${QWORDS[e.k]} ${folk.town}${when}?`;
        return { e, folk, age: ag, q }; }
    }
    let best = null, bv = 0;
    for (const e of Lg.all(planet, x => WHYKINDS[x.k] && (x.p === sp.id || x.q === sp.id), 150)) { const v = WHYKINDS[e.k] / (1 + (planet.year - e.y) / 40); if (v > bv) { bv = v; best = e; } }
    if (!best) return null;
    const e = best, mine = e.p === sp.id;
    const q = e.k === 'war' ? (e.d && e.d.aim ? 'Why did your people go to war?' : 'Why did the war come?') : e.k === 'conquest' || e.k === 'sack' ? (mine ? `Why was ${e.tn || 'that town'} lost?` : `Why did your people take ${e.tn || 'that town'}?`)
      : e.k === 'belief' ? 'Why do your people believe what they believe?' : e.k === 'alliance' ? 'Why did your people make an alliance?' : e.k === 'famine' ? `Why did hunger come to ${e.tn || 'your town'}?`
      : e.k === 'plague' ? 'Why did the sickness come?' : e.k === 'split' ? 'Why did your people part from the others?' : e.k === 'absorbed' ? `Why did ${e.tn || 'that town'} change?` : e.k === 'migrated' ? 'Why did people flee?' : 'Why did the walls fall?';
    return { e, q };
  }
  function whyAnswer(planet, sp, w) {
    const Lg = LedgerS(), e = w.e, deep = !!(sp.skills.writing || sp.skills.philosophy);
    const causes = (e.c || []).filter(Boolean).slice(0, deep ? 3 : 2).map(c => (c.e ? c.w : Lg.causeText(c))).filter(Boolean);
    let text = `${e.text}, in year ${e.y}.`;
    if (causes.length) text += ` It came of this: ${causes.join('; ')}.`;
    if (deep) { const link = (e.c || []).find(c => c && c.e), before = link && Lg.get(planet, link.e); if (before) { const bc = (before.c || []).filter(Boolean)[0]; text += ` And before that: ${before.text}${bc ? ', because ' + (bc.e ? bc.w : Lg.causeText(bc)) : ''}.`; } }
    if (w.folk) { /* build 74: what it meant for their own line */
      const f = w.folk, poor = f.rank > 0.6, rich = f.rank < 0.3;
      const Wl = typeof globalThis.Wealth !== 'undefined' ? globalThis.Wealth : node ? require('./wealth.js') : null, home = (planet.settlements || []).find(x => x.id === f.home), line = home && (home.hh || []).find(h => h.id === f.lineId), hg = Wl && Wl.hungerOf ? Wl.hungerOf(line) : null, lost = !!(hg && Math.abs(hg.year - e.y) <= 2);
      text += e.k === 'famine' ? (lost ? ` The poor lines went short first${poor ? ', and ours is poor' : ''}; we buried kin that year.` : poor ? ' The poor went short first, and we went hungry with them, but all of ours lived.' : rich ? ' Our line had stores, and we came through; others did not.' : ' We tightened our belts and lived.') /* build 80c: only a line that really lost kin says it did (wealth.js) */
        : e.k === 'sack' || e.k === 'conquest' ? (rich ? ' Our line lost the most, for we had the most to lose.' : ' We lost what little we had.')
        : e.k === 'raid' ? ' Our fields and stores were what they came for.' : e.k === 'plague' ? ` Of the ${f.households} household${f.households > 1 ? 's' : ''} of our line, none was spared the fever.` : '';
    }
    const T = TellS(), told = T && !T.OFF.all ? T.about(planet, e.id).find(t => t.people === sp.name) : null;
    if (told) text += ` We tell it so: "${told.now}"`;
    else if (e.k === 'belief') { const b = (sp.beliefs || [])[0]; if (b) text += ' That is what our tellings say.'; }
    return { text, c: ['why', 'we', 'know', 'that', deep ? 'first' : 'then'], because: `the ledger entry for "${e.text}"${told ? ' and their own telling of it' : ''}${deep ? '; a writing people follows the cause behind the cause' : ''}` };
  }
  function questions(a, d, planet, k) {
    const L = leanings(a), Q = [], add = (id, label, w, why) => Q.push({ id, label, w, why });
    if (d.energy < 0.7) add('dyn:hungry', 'Are you hungry?', (1 - d.energy) * 3 * L.w.food, `its energy is ${pct(d.energy)}`);
    const t = a.brain && a.sp.brain ? Mind.temperament(a.brain, a.sp.brain, a.nh || a.sp.nh || 3).standout : null;
    if (t) {
      const q = { caution: [['Why are you so wary?', 'Why do you not fear danger as the others do?'], 'danger'], kinSeeking: [['Why do you stay close to the others?', 'Why do you keep away from the others?'], 'kin'], foodSeeking: [['Why are you so keen on food?', 'Why do you care so little for food?'], 'food'], hungerDriven: [['Why does hunger stir you so?', 'Why are you calm when hungry?'], 'food'], restless: [['Why can you not be still?', 'Why are you so settled?'], 'memory'] }[t.trait];
      if (q) add('dyn:temper', q[0][t.diff > 0 ? 0 : 1], Math.min(3, 1.5 + Math.abs(t.diff)) * L.w[q[1]], `its brain is ${t.phrase}`);
    }
    const log = lifeOf(a).slice(-3).reverse();
    log.forEach((l, i) => { const p = parseLog(l.text); add('dyn:log:' + i, p.label, 1.4 - i * 0.2 + (i === 0 ? 0.3 : 0), `it is in its life record: "${l.text}"`); });
    if (d.offspring > 0) add('dyn:young', 'Tell me of your young.', 1.2 + Math.min(1.4, d.offspring * 0.3) * L.w.kin, `it has raised ${d.offspring}`);
    if (d.tricks && d.tricks.length) add('dyn:learned', 'What have you learned?', 1.3, `it has learned ${d.tricks.length} thing${d.tricks.length === 1 ? '' : 's'}`);
    if (d.age > 0.7 * d.lifespan) add('dyn:old', 'What was it like when you were young?', 1.1, 'it is old for its kind');
    { const w = whyEvent(planet, a.sp, a.folk); if (w) add('dyn:why', w.q, 1.7, `${w.folk ? 'their town' : "its people"}'s ledger: "${w.e.text}" (year ${w.e.y})`); } /* build 71: ask why, of what really happened to its people (74: to their own town, in their own life) */
    if (a.folk) { add('dyn:home', 'Tell me of your household.', 1.8, `${a.folk.nm} is of the ${a.folk.line} line, ${a.folk.wealth} of ${a.folk.town}`); /* build 74 */
      const Lf = a.life && LivesS() ? LivesS().byId(planet, a.life) : null; /* build 84: a life you follow has its own record, and remembers you */
      if (Lf) { add('dyn:met', 'Do you remember me?', 2.2, Lf.talks.length ? `you have spoken to them ${Lf.talks.length} time${Lf.talks.length > 1 ? 's' : ''}` : 'you follow their life'); add('dyn:life', 'What has happened in your life?', 1.9, `${Lf.ev.length} things in the life you follow`); }
      else if (FolkS() && FolkS().life(planet, a.folk).length) add('dyn:life', 'What has happened in your life?', 1.5, `the ledger of ${a.folk.town} since year ${a.folk.born}`); }
    const seen = new Set();
    return Q.sort((x, y) => y.w - x.w).filter(q => !seen.has(q.label) && seen.add(q.label)).slice(0, 5).map(({ id, label, why }) => ({ id, label, why }));
  }
  /** The answer to a suggested question, in the same shape as `reply`. */
  function replyDyn(a, d, planet, k, qid) {
    const speak = !!(a.sp.skills && a.sp.skills.language), log = lifeOf(a).slice(-3).reverse(), L = leanings(a);
    const mk = (q, text, c, because) => { const o = speak && c ? own(a, [text, c]) : ''; return { q, text, own: o, written: writ(a, o), because, spoken: speak }; };
    const qs = questions(a, d, planet, k), q = (qs.find(x => x.id === qid) || { label: qid }).label;
    if (qid === 'dyn:hungry') return d.energy < 0.45 ? mk(q, `Yes. I have eaten ${plural(d.meals, 'time')} in my life, but not lately.`, ['i', 'not', 'eat', 'good'], `energy at ${pct(d.energy)}`) : d.energy < 0.7 ? mk(q, 'A little. I will look for food soon.', ['i', 'find', 'food', 'then'], `energy at ${pct(d.energy)}`) : mk(q, 'No. I have eaten well.', ['i', 'eat', 'good'], `energy at ${pct(d.energy)}`);
    if (qid === 'dyn:temper') { const t = a.brain && a.sp.brain ? Mind.temperament(a.brain, a.sp.brain, a.nh || a.sp.nh || 3).standout : null; if (!t) return mk(q, 'I am as my kind are.', ['i', 'people'], 'its brain is close to its kind\'s');
      const tx = { caution: t.diff > 0 ? `Something in me watches for danger${d.escapes ? `; I have escaped ${plural(d.escapes, 'time')}` : ''}.` : 'I do not feel the fear the others feel.', kinSeeking: t.diff > 0 ? 'I am not well alone. The others are warm.' : 'I do better by myself.', foodSeeking: t.diff > 0 ? 'I find the food first, always.' : 'Food does not call me as it calls the others.', hungerDriven: t.diff > 0 ? 'When I am hungry I can think of nothing else.' : 'Hunger does not hurry me.', restless: t.diff > 0 ? 'I cannot be still.' : 'I am content where I am.' }[t.trait];
      const cs = { caution: t.diff > 0 ? ['i', 'watch', 'danger'] : ['i', 'not', 'danger'], kinSeeking: t.diff > 0 ? ['i', 'keep', 'people'] : ['i', 'not', 'people'], foodSeeking: ['i', 'find', 'food', 'first'], hungerDriven: ['i', 'food', 'always'], restless: t.diff > 0 ? ['i', 'not', 'keep', 'home'] : ['i', 'keep', 'home'] }[t.trait];
      return mk(q, tx, cs, `its brain is ${t.phrase}: ${t.trait} reads ${t.diff > 0 ? 'higher' : 'lower'} than its kind's by ${Math.abs(t.diff).toFixed(2)} (see the senses the network leans on)`); }
    let m;
    if ((m = /^dyn:log:(\d)$/.exec(qid))) { const l = log[+m[1]]; if (!l) return mk(q, 'I do not remember.', ['i', 'not', 'know'], 'nothing in its record'); const p = parseLog(l.text); return mk(q, p.say, p.c, `it is in its life record: "${l.text}"`); }
    if (qid === 'dyn:home' && a.folk) { const f = a.folk, Ls = FolkS() ? FolkS().lines(planet.settlements.find(x => x.id === f.home) || { hh: [] }) : [];
      return mk(q, `I am ${f.nm}, of the ${f.line} line: ${f.households} household${f.households > 1 ? 's' : ''}, ${f.wealth} of ${f.town}${Ls.length ? `, which has ${Ls.length} lines` : ''}. ${f.trade === 'child' ? `I am ${f.age}; I help where I can.` : `I am ${f.age}, and I work as a ${f.tradeName}.`}`, ['i', 'home', 'people', f.rank < 0.3 ? 'good' : 'many'], `drawn from the households of ${f.town} (folk.js): the line's share of its homes and its wealth against the others'`); }
    if ((qid === 'dyn:met' || qid === 'dyn:life') && a.life && LivesS()) { const Lf = LivesS().byId(planet, a.life);
      if (Lf && qid === 'dyn:met') { const m = LivesS().remembers(planet, Lf); return m ? mk(q, m.text, ['i', 'know', 'you', 'then'], `they were spoken to in year ${m.t.y}, at ${m.t.a} (lives.js keeps what was said)`) : mk(q, 'No. I have never seen you before. Who are you, that no one else can see?', ['i', 'not', 'know', 'you'], 'no one has spoken to them before now'); }
      if (Lf) { const said = LivesS().told(planet, Lf, 3).join('. '); return mk(q, said ? said + '.' : `Nothing much yet. I am ${planet.year - Lf.born}.`, ['i', 'know', 'then', 'first'], `the life you follow: ${Lf.ev.length} things recorded since year ${Lf.born}`); } }
    if (qid === 'dyn:life' && a.folk) { const f = a.folk, L = FolkS() ? FolkS().life(planet, f) : [];
      const pickN = L.filter(x => ['famine', 'raid', 'sack', 'conquest', 'plague', 'belief', 'war', 'peace', 'founded', 'migrated'].includes(x.e.k)).slice(-3);
      const said = pickN.map(x => `${x.age <= 1 ? 'Before I could walk' : `When I was ${x.age}`}, ${x.e.text.replace(/^(The|Famine|About|A|An) /, m => m.toLowerCase()).replace(/\.$/, '')}`).join('. ');
      return mk(q, said ? said + '.' : `Nothing much: ${f.town} has been quiet in my years.`, ['i', 'know', 'then', 'first'], `${L.length} entries in ${f.town}'s ledger since year ${f.born}`); }
    if (qid === 'dyn:why') { const w = whyEvent(planet, a.sp, a.folk); if (!w) return mk(q, 'I do not know why.', ['i', 'not', 'know', 'why'], 'nothing recorded'); const r = whyAnswer(planet, a.sp, w); return mk(q, r.text, r.c, r.because); }
    if (qid === 'dyn:young') return mk(q, `I have raised ${plural(d.offspring, 'young')}. I fed them first.`, ['i', 'feed', 'young', 'first'], `${plural(d.offspring, 'offspring')}; its brain answers to kin ${L.self.kin.toFixed(2)}`);
    if (qid === 'dyn:learned') return mk(q, d.tricks.map(t => t.name + (t.level > 1 ? ' ×' + t.level : '')).join(', ') + '.', ['i', 'know', 'many', 'do'], `tricks it holds: ${d.tricks.length}`);
    if (qid === 'dyn:old') { const f = lifeOf(a)[0]; return mk(q, f ? `${f.text.replace(/\.$/, '')}. That was the start.` : 'It was long ago.', ['i', 'old', 'first', 'young'], 'its earliest recorded event'); }
    return mk(q, 'I do not know what to say.', ['i', 'not', 'know'], 'nothing matched');
  }
  const KEYS = { need: /\b(need|lack|missing)\b/, fear: /\b(fear|afraid|scared|danger|threat|hunter|predator)\b/, food: /\b(where|find)\b.*\b(food|eat|graze|hunt)\b|\bfood\b/, know: /\b(know|learn|skill|trick|teach)\b/, who: /\b(who|name|kind)\b/, remember: /\b(remember|past|before|history|happened|life)\b/, want: /\b(want|wish|hope|dream|desire)\b/ };
  /** A question typed by the player: matched to what this animal can answer. Returns the same shape as `reply`; nothing matched is said plainly. */
  function ask(a, d, planet, k, text) {
    const t = String(text || '').toLowerCase().replace(/[^a-z' ]/g, ' ').replace(/\s+/g, ' ').trim();
    if (!t) return null;
    const dyn = questions(a, d, planet, k), words = new Set(t.split(' ').filter(w => w.length > 2));
    if (a.life && /\b(remember|met|seen)\b.*\b(me|you)\b|\bknow me\b/.test(t)) { const r = replyDyn(a, d, planet, k, 'dyn:met'); r.q = text; return r; } /* build 84 */
    if (/\b(hungry|hunger|starv)/.test(t)) { const r = replyDyn(a, d, planet, k, 'dyn:hungry'); r.q = text; return r; }
    if (/\bwhy\b/.test(t)) { const w = dyn.find(x => x.id === 'dyn:temper'); if (w) { const r = replyDyn(a, d, planet, k, w.id); r.q = text; return r; } }
    if (/\b(young|child|children|offspring|baby|babies|mother|father)\b/.test(t) && d.offspring > 0) { const r = replyDyn(a, d, planet, k, 'dyn:young'); r.q = text; return r; }
    let best = null, bs = 0;
    for (const x of dyn) { const ov = x.label.toLowerCase().replace(/[^a-z' ]/g, ' ').split(' ').filter(w => w.length > 3 && words.has(w)).length; if (ov > bs) { bs = ov; best = x; } }
    if (best && bs >= 1) { const r = replyDyn(a, d, planet, k, best.id); r.q = text; return r; }
    for (const id in KEYS) if (KEYS[id].test(t)) { const r = reply(a, d, planet, k, id); r.q = text; return r; }
    const speak = !!(a.sp.skills && a.sp.skills.language);
    return { q: text, text: speak ? 'I do not understand what you ask.' : 'It looks at you and does not understand.', own: speak ? own(a, ['I do not understand.', ['i', 'not', 'know', 'you', 'word']]) : '', because: 'nothing in the question matched what it knows or feels', spoken: speak };
  }
  /** Build 96: everything a voice of your own needs to speak as this one, facts only: its body and life, its brain's leanings and temperament,
   *  what is on its mind (each with why), who it is in its town, the life you follow, and what its people know, are learning, believe and tell.
   *  The contract: your voice gets { dossier, question } and returns a line of speech. It must not invent facts the dossier lacks. */
  function dossier(a, d, planet, k) {
    const sp = a.sp, th = thoughts(a, d, planet, k), Lv = typeof globalThis.Lives !== 'undefined' ? globalThis.Lives : node ? require('./lives.js') : null, Tl = typeof globalThis.Tellings !== 'undefined' ? globalThis.Tellings : node ? require('./tellings.js') : null;
    const life = a.life && Lv ? Lv.byId(planet, a.life) : null, C = CultureS();
    const tm = th.temperament && th.temperament.standout ? th.temperament.standout.phrase : 'like most of its kind';
    return {
      contract: 'spore2-voice/1', year: planet.year,
      who: { name: a.pname || d.name, kind: d.kind, people: sp.name, speaks: !!(sp.skills && sp.skills.language), writes: !!(sp.skills && sp.skills.writing) },
      body: { age: Math.round(d.age), lifespan: d.lifespan, energy: Math.round(d.energy * 100) / 100, meals: d.meals, caught: d.kills, offspring: d.offspring, escapes: d.escapes, drive: d.drive },
      brain: { temperament: tm, leaningNow: th.leanings.now || null, leanings: Object.fromEntries(Object.entries(th.leanings.self || {}).map(([x, v]) => [x, Math.round(v * 100) / 100])),
        now: a.act && a.brain && PersS() ? PersS().readNet(a.brain, a.act.inp, a.nh || sp.nh) : null /* build 107: the network read live: what it sees this moment, where each thing pulls, whether it is torn */ },
      onMind: th.list.slice(0, 6).map(t => ({ topic: t.topic, why: t.because, helps: t.about })),
      townsperson: a.folk ? { name: a.folk.nm, line: a.folk.line, lineWealth: a.folk.wealth, age: a.folk.age, trade: a.folk.tradeName, town: a.folk.town } : null,
      life: life ? { events: life.ev.map(v => `at ${v.a}: ${v.t}`), spokenToBefore: life.talks.map(t => `year ${t.y}, at ${t.a}: "${t.q}"`) } : null,
      recentLife: (a.log || []).slice(-5).map(l => l.text),
      people: { skills: Object.keys(sp.skills || {}), learning: sp.learning && C ? { skill: (C.SKILLS.find(x => x.id === sp.learning.id) || { name: sp.learning.id }).name, progress: Math.round(sp.learning.prog * 100) / 100 } : null,
        thinkersTeach: sp.thought && ThoughtS() ? ThoughtS().name(sp) : null, beliefs: (sp.beliefs || []).map(b => b.text || b.name).filter(Boolean).slice(0, 4),
        tellings: Tl && Tl.told ? Tl.told(planet, sp).slice(0, 4).map(t => t.now) : [] }
    };
  }
  /** A prompt for any chat AI: the rules and the dossier, then the question. */
  function prompt(D, question) {
    return `You are the voice of ${D.who.name}, one of the ${D.who.people}, in a simulated world. Speak as them, in one to three short sentences, plainly, in the first person. ` +
      `Use only the facts below; if they do not answer the question, say you do not know. Let their temperament and what is on their mind colour how they speak; brain.now, when present, is what their brain sees and wants this very moment, and where it is torn. ` +
      `${D.who.speaks ? '' : 'They cannot speak yet: answer as a creature would act, not with words. '}` +
      `\n\nFacts (JSON):\n${JSON.stringify(D, null, 1)}\n\nQuestion: ${question}`;
  }
  const api = { dossier, prompt, voice, thoughts, leanings, exchange, feedback, teach, lost, understanding, reply, ASK, LEVELS, questions, replyDyn, ask };
  if (node) module.exports = api;
  else root.Speech = api;
})(typeof window !== 'undefined' ? window : globalThis);
