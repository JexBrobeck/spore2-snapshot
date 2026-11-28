/* Spore 2 — battles, soldier by soldier.
 *
 * What real pre-modern battles were like, and what this model does about it:
 *  - Lines mostly stood a short way apart, trading insults and missiles; the bold surged forward in brief flurries of close fighting, and whoever got
 *    the worse of a flurry stepped back (Sabin, "The Face of Roman Battle"). Here: a standoff, surges, pull-backs.
 *  - Battles were decided by fear more than by killing. Armies usually broke at or before about 10% losses, often before contact, and the death of a
 *    leader could end a fight (Devereaux, ACOUP, "Morale and Cohesion"). Here: each soldier has nerve (its own courage, from its lineage's evolved brain)
 *    and cohesion (friends standing close, and the leader alive); fear spreads from those who fall or flee; a side breaks when a third of it is gone.
 *  - Winners rarely lost more than 5%; losers lost heavily, mostly in the pursuit (Sabin). Here: those who flee do not fight back and are cut down
 *    as they run, until the pursuit tires.
 *  - In melee only those in reach fight (Lanchester's linear law): a bigger host helps by being deeper and wider, overlapping the flanks.
 *  - Arms and armour come from the settlement's forge (society.js st.kit): better blades hit harder, armour turns blows aside.
 * The model is deterministic for a seed, runs headless in node for testing and calibration, and is what the Close-up draws.
 */
(function (root) {
  'use strict';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  function rng(seed) {
    let s = seed >>> 0 || 1;
    return () => {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const MAX_DRAWN = 60; // soldiers drawn for the larger side; each stands for a band of men when hosts are large
  const T = {
    reach: 1.05,
    gap: 2.5,
    walk: 1.0,
    run: 2.4,
    flurry: 0.08,
    missile: 0.0004,
    maxTime: 900,
    pursuit: 45,
    breakAt: 0.25,
    flee: 30,
    steel: 0.035,
    tire: 0.0005
  };

  /** Make a battle. Each side: { name, men, q, a (armour), share (fraction carrying the side's best arms), q0, a0 (the others' arms),
   *  nerve (0 to about 1.1: its people's courage and morale), aggro (0..1: how readily its fighters surge), leader (bool), walls (0..3, defenders only) }. */
  function make(A, B, seed) {
    const R = rng(seed || 1),
      big = Math.max(A.men, B.men, 1),
      rep = Math.max(1, big / MAX_DRAWN),
      S = [];
    const sides = [A, B].map((d, side) => ({
      ...d,
      side,
      dir: side ? -1 : 1,
      drawn: Math.max(3, Math.min(MAX_DRAWN, Math.round(d.men / rep))),
      fell: 0,
      fled: 0,
      broken: false,
      leaderDown: false
    }));
    for (const sd of sides) {
      const n = sd.drawn,
        w = Math.max(3, Math.ceil(Math.sqrt(n * 2.2))); // a bigger host stands wider as well as deeper
      for (let i = 0; i < n; i++) {
        const rank = Math.floor(i / w),
          file = i % w,
          armed = (i + 0.5) / n < (sd.share === undefined ? 1 : sd.share);
        const s = {
          side: sd.side,
          x: -sd.dir * (T.gap + 12 + rank * 1.1),
          y: (file - (w - 1) / 2) * 1.05 + (R() - 0.5) * 0.2,
          home: -sd.dir * (T.gap + rank * 1.1),
          rank,
          q: armed ? sd.q : sd.q0 || 1,
          ar: armed ? sd.a : sd.a0 || 0,
          nerve: clamp(sd.nerve + (R() - 0.5) * 0.25, 0.1, 1.3),
          base: 0,
          stam: 1,
          hurt: 0,
          cool: 2 + R() * 6,
          state: 'advance',
          lead: false,
          foe: null,
          t: 0,
          bled: 0
        };
        s.base = s.nerve;
        if (sd.walls) {
          s.nerve += 0.25 * Math.min(2, sd.walls);
          s.base = s.nerve;
        }
        S.push(s);
      }
      if (sd.leader) {
        const front = S.filter(s => s.side === sd.side && s.rank === 2).length
          ? S.filter(s => s.side === sd.side && s.rank === 2)
          : S.filter(s => s.side === sd.side && s.rank === 1);
        /* the leader stands a little back, among a bodyguard */ const L = front[front.length >> 1] || S.filter(s => s.side === sd.side)[0];
        if (L) {
          L.lead = true;
          L.nerve = L.base = Math.max(L.nerve, 1);
        }
      }
    }
    return { S, sides, rep, R, time: 0, over: false, winner: -1, broke: -1, brokeAt: 0, pursuitLeft: T.pursuit, log: [], marks: [] };
  }
  const alive = s => s.state !== 'down' && s.state !== 'fled';
  const fighting = s => s.state !== 'down' && s.state !== 'fled' && s.state !== 'flee';
  function note(B, t) {
    B.log.push({ t: Math.round(B.time), text: t });
  }

  /** Advance the battle by dt seconds. */
  function step(B, dt) {
    if (B.over) return;
    dt = dt || 0.25;
    const S = B.S,
      R = B.R;
    B.time += dt;
    const n = S.length,
      standing = [0, 0],
      total = [0, 0],
      fear = [0, 0];
    const leadUp = [false, false];
    for (const s of S) {
      total[s.side]++;
      if (fighting(s)) standing[s.side]++;
      if (s.lead && fighting(s)) leadUp[s.side] = true;
    }
    for (let i = 0; i < n; i++) {
      const s = S[i];
      if (!alive(s)) continue;
      const sd = B.sides[s.side],
        fo = B.sides[1 - s.side];
      // what is around it: nearest foe, friends standing near, friends fleeing or falling near
      let foe = null,
        fd = 1e9,
        near = 0,
        flee = 0,
        foesNear = 0,
        rush = 0;
      for (let j = 0; j < n; j++) {
        if (i === j) continue;
        const o = S[j];
        if (!alive(o)) continue;
        const dx = o.x - s.x,
          dy = o.y - s.y,
          d2 = dx * dx + dy * dy;
        if (o.side === s.side) {
          if (d2 < 7) {
            if (o.state === 'flee') flee++;
            else near++;
          }
          if (d2 < 5 && o.state === 'surge' && o.t < 3) rush++;
        } else if (o.state !== 'fled') {
          if (d2 < fd) {
            fd = d2;
            foe = o;
          }
          if (d2 < 4) foesNear++;
        }
      }
      fd = Math.sqrt(fd);
      s.foe = foe;
      let ahead = false;
      for (let j = 0; j < n; j++) {
        const o = S[j];
        if (o === s || o.side !== s.side || !fighting(o) || o.state === 'waver') continue;
        if (Math.abs(o.y - s.y) < 0.7 && (o.x - s.x) * sd.dir > 0.3 && (o.x - s.x) * sd.dir < 2.5) {
          ahead = true;
          break;
        }
      }
      s.front = !ahead && !s.lead;
      if (s.front && (s.state === 'line' || s.state === 'back') && (s.home - -sd.dir * T.gap) * sd.dir < -0.2)
        s.home += sd.dir * Math.min(0.5 * dt, Math.abs(s.home + sd.dir * T.gap)); /* the ranks behind close up into the gaps */
      const lead = leadUp[s.side],
        coh = clamp(near / 6, 0, 1) * 0.75 + (lead ? 0.25 : 0);
      // fear: fleeing friends spread it; a foe at your side more than your front; standing friends steady you
      s.nerve -= dt * (0.025 * flee + 0.015 * Math.max(0, foesNear - 1) + T.tire);
      /* and a long day wears everyone down */ if (s.state === 'line' || s.state === 'back')
        s.nerve += dt * (lead ? 0.016 : 0.01) * (s.base - s.nerve) * coh; /* a leader seen standing steadies the line */
      if (s.state === 'flee') {
        // running: no fighting back; out of the field it has fled
        s.x -= sd.dir * T.run * dt * (1 - 0.4 * s.ar) * (1 - 0.4 * s.hurt);
        if (Math.abs(s.x) > T.flee) {
          s.state = 'fled';
          sd.fled++;
        }
        continue;
      }
      const thr = 0.22 + 0.33 * (1 - coh);
      if (s.nerve < 0.1 || (s.nerve < thr && flee >= Math.max(2, near))) {
        s.state = 'flee';
        continue;
      } /* panic takes a soldier when more around it run than stand */
      if (s.nerve < thr && s.state !== 'waver') s.state = 'waver';
      if (sd.broken && s.state !== 'flee') {
        if (R() < dt * 0.5) s.state = 'flee';
      }
      if (fo.broken && foe && foe.state === 'flee' && s.stam > 0.25 && B.pursuitLeft > 0 && !s.lead) s.state = 'pursue';
      // movement and fighting by state
      if (s.state === 'advance') {
        const tx = s.home;
        s.x += Math.sign(tx - s.x) * Math.min(Math.abs(tx - s.x), T.walk * dt);
        s.nerve -= (dt * 0.008 * (fo.drawn * fo.q)) / Math.max(1, sd.drawn * sd.q);
        /* the approach is the most frightening part */ if (Math.abs(s.x - tx) < 0.05) s.state = 'line';
      } else if (s.state === 'line') {
        s.x += Math.sign(s.home - s.x) * Math.min(Math.abs(s.home - s.x), T.walk * dt);
        s.stam = Math.min(1, s.stam + 0.06 * dt);
        s.cool -= dt;
        if (s.front && R() < dt * T.missile * fo.drawn) {
          const hit = 0.4 * (1 - 1.5 * s.ar);
          if (R() < hit) {
            s.hurt += 0.3;
            s.nerve -= 0.06;
            /* shields catch most missiles */ if (s.hurt >= 1) down(B, s, null);
          }
        }
        const bold = s.nerve * s.stam * (0.6 + 0.8 * (sd.aggro || 0.5));
        if (foe && s.cool <= 0 && !s.lead && (s.front || fd < 3) && R() < dt * (0.03 + 0.35 * rush) * bold) {
          s.state = 'surge';
          s.t = 0;
        } /* the bold start a rush and their neighbours go with them */ else if (foe && fd < T.reach && foe.state === 'surge') {
          s.state = 'surge';
          s.t = 0;
        }
      } else if (s.state === 'surge' || s.state === 'pursue') {
        s.t += dt;
        if (!foe) {
          s.state = 'back';
          continue;
        }
        if (fd > T.reach) {
          const sp = s.state === 'pursue' ? T.run * (1 - 0.35 * s.ar) : T.walk * 1.3;
          s.x += ((foe.x - s.x) / fd) * sp * dt;
          s.y += ((foe.y - s.y) / fd) * sp * dt * 0.7;
          if (s.state === 'surge' && (s.t > 8 || Math.abs(s.x) > T.gap + 6)) s.state = 'back';
        } else {
          s.stam -= dt * (s.state === 'pursue' ? 0.02 : 0.09);
          const run = foe.state === 'flee',
            w = foe.walls && !run ? 0.5 : 1;
          if (!run) s.nerve -= dt * T.steel * (foe.q / s.q) * (1 - s.ar); /* cold steel at arm's length is terrifying */
          const p =
            dt *
            (run ? 0.9 : T.flurry) *
            (s.q / (s.q + foe.q)) *
            2 *
            (1 - foe.ar) *
            Math.max(0.2, s.stam) *
            w *
            (foe.lead ? 0.4 : 1); /* a bodyguard shields the leader */
          if (R() < p) {
            foe.hurt += 0.45 + R() * 0.5;
            foe.bled = 1;
            if (foe.hurt >= 1) down(B, foe, s);
            else foe.nerve -= 0.08;
          }
          if (s.state === 'surge' && (s.stam < 0.4 || s.hurt > 0.45 || s.nerve < thr + 0.1 || s.t > 6)) {
            s.state = 'back';
            s.cool = 3 + R() * 6;
            const lost = s.hurt > (foe.hurt || 0);
            s.nerve += lost ? -0.06 : 0.03;
          }
        }
        if (s.state === 'pursue' && (s.stam < 0.25 || B.pursuitLeft <= 0)) s.state = 'back';
      } else if (s.state === 'back') {
        s.x += Math.sign(s.home - s.x) * Math.min(Math.abs(s.home - s.x), T.walk * 1.2 * dt);
        s.y *= 1 - 0.02 * dt;
        if (Math.abs(s.x - s.home) < 0.1) s.state = s.nerve < thr ? 'waver' : 'line';
      } else if (s.state === 'waver') {
        const tx = s.home - sd.dir * 1.2;
        s.x += Math.sign(tx - s.x) * Math.min(Math.abs(tx - s.x), T.walk * 0.6 * dt);
        s.stam = Math.min(1, s.stam + 0.04 * dt);
        s.nerve += dt * 0.008 * coh;
        if (s.nerve > thr + 0.15) s.state = 'line';
      }
    }
    // does a side break?
    for (const sd of B.sides) {
      if (sd.broken) continue;
      const mine = B.S.filter(s => s.side === sd.side),
        gone =
          mine.reduce((t, s) => t + (!fighting(s) ? 1 : s.state === 'waver' ? 0.5 : 0), 0) /
          Math.max(1, mine.length); /* those wavering at the back count half: a line that thins is a line about to go */
      if (gone > T.breakAt) {
        sd.broken = true;
        if (B.broke < 0) {
          B.broke = sd.side;
          B.brokeAt = B.time;
        }
        for (const s of B.S) if (s.side === sd.side && fighting(s)) s.nerve -= 0.35;
        note(B, `The ${sd.name} broke and ran`);
      }
    }
    if (B.broke >= 0) B.pursuitLeft -= dt;
    const loser = B.sides.find(sd => sd.broken),
      still = sd => B.S.some(s => s.side === sd.side && s.state !== 'down' && s.state !== 'fled' && s.state !== 'flee');
    if (loser && !still(loser) && (B.pursuitLeft <= 0 || !B.S.some(s => s.side === loser.side && s.state === 'flee'))) finish(B, 1 - loser.side);
    else if (B.time >= T.maxTime) finish(B, -1);
    else if (!still(B.sides[0]) && !still(B.sides[1])) finish(B, -1);
  }
  function down(B, s, by) {
    if (s.state === 'down') return;
    const sd = B.sides[s.side];
    const wasFleeing = s.state === 'flee';
    s.state = 'down';
    sd.fell++;
    if (wasFleeing) sd.fellFleeing = (sd.fellFleeing || 0) + 1;
    B.marks.push({ x: s.x, y: s.y, side: s.side, t: B.time });
    for (const o of B.S) {
      if (!alive(o) || o === s) continue;
      const d2 = (o.x - s.x) ** 2 + (o.y - s.y) ** 2;
      if (d2 > 9) continue;
      if (o.side === s.side) o.nerve -= 0.1;
      else o.nerve += 0.02;
    }
    if (s.lead && !sd.leaderDown) {
      sd.leaderDown = true;
      for (const o of B.S) {
        if (!alive(o)) continue;
        if (o.side === s.side) o.nerve -= 0.2;
        else o.nerve += 0.08;
      }
      note(B, `${sd.leaderName ? sd.leaderName + ', who led' : 'The leader of'} the ${sd.name} fell`);
    }
  }
  function finish(B, w) {
    B.over = true;
    B.winner = w;
    for (const s of B.S)
      if (s.state === 'flee') {
        s.state = 'fled';
        B.sides[s.side].fled++;
      }
    note(B, w < 0 ? 'Night fell with neither side broken; both drew off' : `The ${B.sides[w].name} held the field`);
  }
  /** Run a battle to its end without drawing it; returns the record kept in the chronicle and used to calibrate the long-clock tally. */
  function run(B, dt) {
    let guard = 0;
    while (!B.over && guard++ < 20000) step(B, dt || 0.25);
    return record(B);
  }
  function record(B) {
    const side = sd => ({
      name: sd.name,
      men: sd.men,
      fell: Math.round(sd.fell * B.rep),
      fled: Math.round(sd.fled * B.rep),
      fellFleeing: Math.round((sd.fellFleeing || 0) * B.rep),
      drawn: sd.drawn,
      leaderFell: sd.leaderDown,
      leaderId: sd.leaderId || 0,
      leaderName: sd.leaderName || ''
    });
    return {
      winner: B.winner,
      time: Math.round(B.time),
      brokeAt: Math.round(B.brokeAt),
      a: side(B.sides[0]),
      b: side(B.sides[1]),
      log: B.log.slice()
    };
  }
  /** One side of a battle from a settlement, using its people, its arms (society.js st.kit) and its realm. Society is passed in to avoid a load-order tie. */
  function sideOf(P, st, Society, opts) {
    const sp = P.animals.find(a => a.id === st.sp) || {},
      K = st.kit || { kind: 'wood', share: 1 },
      KIT = Society ? Society.KIT : { wood: { q: 1, a: 0 } };
    const k = KIT[K.kind] || KIT.wood,
      low = sp.skills && sp.skills.tools ? KIT.stone || k : KIT.wood || k,
      R = st.realm ? (P.realms || []).find(r => r.id === st.realm) : null;
    const bold = Society && Society.boldOf ? Society.boldOf(sp) : 0.5,
      morale =
        (R ? 0.08 * R.conc + (R.legit === 'war' ? 0.08 : 0) - (R.crisis && P.year - R.crisis < 30 ? 0.1 : 0) : 0) +
        0.1 * Math.min(1, (st.vigor || 1) - 0.5);
    const side = {
      name: st.name,
      men: Math.max(3, Math.round(((st.size || 0) + 10) * 0.25 * ((opts && opts.share) || 1))),
      q: k.q,
      a: K.armour || k.a || 0,
      share: K.share,
      q0: low.q,
      a0: sp.skills && sp.skills.clothing ? 0.06 : 0,
      nerve: clamp(0.62 + 0.3 * (bold - 0.5) + morale + ((opts && opts.nerve) || 0), 0.3, 1.1),
      aggro: clamp(0.4 + 0.4 * bold + (sp.diet === 'carn' ? 0.2 : 0), 0, 1),
      leader: !!R,
      walls: (opts && opts.walls) || 0
    };
    const Pz = typeof globalThis.Persons !== 'undefined' ? globalThis.Persons : typeof require !== 'undefined' ? require('./persons.js') : null;
    return Pz ? Pz.battleSide(P, st, side) : side; /* a named leader steadies the line, or throws it forward (persons.js) */
  }
  const api = { make, step, run, record, sideOf, T, MAX_DRAWN };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Battle = api;
})(typeof window !== 'undefined' ? window : globalThis);
