/* Spore 2 — the Chronicle (build 87): the world's history written as a book, from what was recorded.
 *
 * Chapters by span of years (a century at history pace), each told from the ledger: the wars begun and ended, towns founded, taken and sacked,
 * famines and sicknesses (gathered, with the worst named), skills learned, beliefs, alliances and marriages, fire mountains, floods, droughts
 * and the rising sea, and how the peoples answered. Each chapter is named for its greatest event. Then what the peoples tell of their past
 * (tellings.js), the lives the player followed (lives.js), and what the peoples did to the planet (mark.js).
 * Nothing is invented: every sentence comes from an entry. Read-only; it changes nothing. toMarkdown() gives the text for export.
 */
(function (root) {
  'use strict';
  const node = typeof module !== 'undefined' && module.exports;
  const G = (name, file) => (typeof globalThis[name] !== 'undefined' ? globalThis[name] : node ? require(file) : null);
  const RANK = { war: 9, conquest: 8, sack: 8, plague: 7, eruption: 7, flood: 6, split: 6, absorbed: 5, wonder: 5, deluge: 4, learned: 4, belief: 4, alliance: 3, marriage: 3, peace: 3, drought: 3, famine: 2, founded: 1, abandoned: 1 };
  const TITLE = { war: e => e.text.replace(/ began$/, ''), conquest: e => `The fall of ${e.tn}`, sack: e => `The sack of ${e.tn}`, plague: e => `The sickness at ${e.tn}`, eruption: e => `The fire mountain above ${e.tn}`, flood: () => 'The rising sea', split: e => `The parting of the ${e.pn}`, absorbed: e => `${e.tn} joins the ${e.qn || e.pn}`, wonder: e => e.text.replace(/\.$/, ''), deluge: e => `The flood at ${e.tn}`, learned: e => e.text.replace(/\.$/, ''), belief: e => e.text.replace(/^The \w+ came to believe /, 'A new faith: '), alliance: () => 'Alliances', marriage: () => 'A royal marriage', peace: e => e.text, drought: () => 'The dry years', famine: e => `Hunger at ${e.tn}`, founded: () => 'New towns', abandoned: () => 'Towns left empty' };
  const clean = t => String(t || '').replace(/\.$/, '');
  const list = (xs, n) => { const a = [...new Set(xs)].filter(Boolean); const s = a.slice(0, n || 4); return s.length <= 1 ? s.join('') : s.slice(0, -1).join(', ') + (a.length > s.length ? `, ${s[s.length - 1]} and ${a.length - s.length} more` : ` and ${s[s.length - 1]}`); };
  /** One chapter's prose from its entries. */
  function chapter(es) {
    const by = k => es.filter(e => e.k === k), P = [];
    const wars = by('war'), peace = by('peace');
    if (wars.length) P.push(`${wars.length === 1 ? clean(wars[0].text) : `${wars.length} wars began: ${list(wars.map(e => clean(e.text).replace(/ began$/, '')), 3)}`}.`);
    for (const e of by('conquest').concat(by('sack')).slice(0, 4)) P.push(`${clean(e.text)}.`);
    if (peace.length) P.push(`${peace.length === 1 ? clean(peace[0].text) : `${peace.length} wars ended; ${list(peace.map(e => clean(e.text)), 2)}`}.`);
    const al = by('alliance'), ma = by('marriage'), le = by('envoy');
    if (al.length) P.push(`${al.length === 1 ? clean(al[0].text) : `${al.length} alliances were made, first ${clean(al[0].text).replace(/^[A-Z]/, c => c.toLowerCase())}`}.`);
    if (ma.length) P.push(`${clean(ma[0].text)}${ma.length > 1 ? `; ${ma.length - 1} more such marriages followed` : ''}.`);
    if (le.length > 2) P.push(`Envoys went between the realms ${le.length} times.`);
    const fo = by('founded'), ab = by('abandoned');
    if (fo.length) P.push(`${fo.length} ${fo.length === 1 ? 'town was' : 'towns were'} founded${fo.length > 1 ? ', among them ' : ': '}${list(fo.map(e => e.tn), 3)}.`);
    if (ab.length) P.push(`${ab.length === 1 ? clean(ab[0].text) : `${ab.length} towns were abandoned, among them ${list(ab.map(e => e.tn), 3)}`}.`);
    const fa = by('famine');
    if (fa.length) { const w = fa.slice().sort((a, b) => ((b.d && b.d.hit) || parseFloat((b.text.match(/(\d+)%/) || [0, 0])[1])) - ((a.d && a.d.hit) || parseFloat((a.text.match(/(\d+)%/) || [0, 0])[1])))[0]; P.push(`Famine struck ${fa.length === 1 ? 'once' : fa.length + ' times'}${fa.length > 1 ? '; the worst' : ''}: ${clean(w.text).replace(/^Famine at /, 'at ')}.`); }
    for (const e of by('plague').slice(0, 2)) P.push(`${clean(e.text)}.`);
    for (const k of ['eruption', 'deluge', 'drought', 'flood']) { const xs = by(k); if (xs.length) P.push(xs.length === 1 ? `${clean(xs[0].text)}.` : `${clean(xs[0].text)}; it happened ${xs.length} times in these years.`); }
    const an = by('answered'); if (an.length) P.push(`${clean(an[0].text)}.`);
    const fl = by('migrated'); if (fl.length > 1) P.push(`People fled their homes ${fl.length} times; ${clean(fl[0].text).replace(/^About/, 'once about')}.`);
    const lr = by('learned'); if (lr.length) P.push(lr.length <= 3 ? lr.map(e => clean(e.text) + '.').join(' ') : `${lr.length} skills were learned, among them ${list(lr.map(e => clean(e.text).replace(/^The /, 'the ')), 4)}.`);
    const fg = by('forgot'); if (fg.length) P.push(`${clean(fg[0].text)}.`);
    for (const k of ['split', 'absorbed', 'wonder', 'belief', 'thought', 'turning', 'restored']) for (const e of by(k).slice(0, 2)) P.push(`${clean(e.text)}.`);
    /* EXTINCT-001: a group wipe writes one entry for several lineages, so count the losses it records, not the entries */
    const ex = by('extinct'), lost = ex.reduce((n, e) => n + ((e.d && e.d.lineages) || 1), 0);
    if (lost) P.push(ex.length === 1 ? `${clean(ex[0].text)}${lost > 1 ? ` (${lost} lineages)` : ''}.` : `${lost} lineages died out.`);
    const told = by('told'); if (told.length) P.push(`A voice from the sky spoke to them ${told.length} time${told.length > 1 ? 's' : ''}.`);
    return P;
  }
  const OFF = { annals: false };
  /** Build 97: when a century ends, its chapter is written down and kept with the world (P.annals), so the Chronicle remembers it after the
   *  ledger lets its smaller entries go (200 years). Called each year from society.js. */
  function keep(P) {
    if (OFF.annals) return;
    const Lg = G('Ledger', './ledger.js'); if (!Lg || !P.ledger) return;
    const c = Math.floor(P.year / 100) - 1; if (c < 0) return;
    const A = P.annals || [], last = A.length ? A[A.length - 1].c : -1; if (c <= last) return;
    const a = c * 100, es = Lg.all(P, e => e.y >= a && e.y < a + 100).reverse(); if (!es.length) { if (P.annals) A.push({ c, from: a, to: a + 99, title: 'Quiet years', paras: [], n: 0 }); return; }
    const paras = chapter(es), top = es.filter(e => RANK[e.k]).sort((x, y) => RANK[y.k] - RANK[x.k] || x.y - y.y)[0];
    A.push({ c, from: Math.max(a, es[0].y), to: Math.min(a + 99, es[es.length - 1].y), title: top ? TITLE[top.k](top) : 'Quiet years', paras, n: es.length });
    if (A.length > 60) A.splice(0, A.length - 60);
    P.annals = A;
  }
  /** The whole Chronicle. span: years per chapter (default 100). */
  function build(P, span) {
    const Lg = G('Ledger', './ledger.js'), Tl = G('Tellings', './tellings.js'), Lv = G('Lives', './lives.js'), Mk = G('Mark', './mark.js'), In = G('Insight', './insight.js');
    const E = Lg ? Lg.all(P).reverse() : [], S = span || 100, chapters = [];
    if (E.length) {
      const y0 = Math.min(Math.floor(E[0].y / S) * S, ...(P.annals || []).filter(x => x.paras.length).map(x => x.c * 100));
      for (let a = y0; a <= P.year; a += S) {
        const kept = S === 100 && (P.annals || []).find(x => x.c === a / 100 && x.paras.length); if (kept) { chapters.push(Object.assign({}, kept)); continue; } /* build 97: a century written down when it ended */
        const es = E.filter(e => e.y >= a && e.y < a + S); if (!es.length) continue;
        const paras = chapter(es); if (!paras.length) continue;
        const top = es.filter(e => RANK[e.k]).sort((x, y) => RANK[y.k] - RANK[x.k] || x.y - y.y)[0];
        chapters.push({ from: Math.max(a, es[0].y), to: Math.min(a + S - 1, es[es.length - 1].y), title: top ? TITLE[top.k](top) : 'Quiet years', paras, n: es.length });
      }
    }
    const tells = [];
    if (Tl && Tl.told) for (const sp of P.animals || []) { const T = Tl.told(P, sp) || []; if (T.length) tells.push({ people: sp.name, lines: T.slice(0, 4).map(t => t.now + (t.myth ? ' (now a myth)' : '')), beliefs: (sp.beliefs || []).slice(0, 3).map(b => b.text || b.name || '').filter(Boolean) }); }
    const lives = Lv && P.lives ? P.lives.map(L => ({ line: Lv.line(P, L), family: Lv.familyLine ? Lv.familyLine(P, L) : '', events: L.ev.filter(v => v.k !== 'born').map(v => `at ${v.a}, ${v.t}`) })) : [];
    const mark = Mk && Mk.card ? Mk.card(P) : null;
    /* build 108: the line the player marked, followed to the end of the record. Display only: it reads the lineage
     * lists and states what they hold. It draws nothing, and it changes nothing whether or not a line is marked. */
    let marked = null;
    if (In && P.markLine) {
      const L = In.lineage(P, P.markLine.id), M = P.markLine;
      const when = M.geo > 0 ? `, marked ${(M.geo / 1e6).toFixed(2)} million years ago` : M.year !== undefined ? `, marked in year ${M.year}` : '';
      const head = !L.n ? `${L.name}${when} has died out and left nothing living` : L.alive && L.n === 1 ? `${L.name}${when} still lives, with no line split off it` : `${L.name}${when}: ${L.n} living ${L.n === 1 ? 'line' : 'lines'} ${L.alive ? 'in it' : 'descend from it, though the line as marked has died out'}`;
      marked = { text: `${head}, ${Math.round(L.pop).toLocaleString()} animals and ${(L.cover * 100).toFixed(1)}% of the plant cover${L.fungi ? ` and ${(L.fungusCover * 100).toFixed(1)}% of the fungus cover` : ''}` + (L.top.length ? `. Largest: ${L.top.slice(0, 3).map(t => t.name).join(', ')}` : '') + '.' };
    }
    const peoples = (P.animals || []).filter(a => a.skills && a.skills.language).map(a => a.name);
    return { title: `A Chronicle of ${P.name || 'this world'}`, upTo: P.year, peoples, chapters, tells, lives, mark, marked, co2: Math.round(P.p.co2) };
  }
  function toMarkdown(C) {
    const L = [`# ${C.title}`, '', `As recorded to the year ${C.upTo}. Peoples who speak: ${C.peoples.join(', ') || 'none yet'}.`, ''];
    for (const c of C.chapters) { L.push(`## ${c.title} (${c.from === c.to ? 'year ' + c.from : `years ${c.from}–${c.to}`})`, '', c.paras.join(' '), ''); }
    if (C.tells.length) { L.push('## What the peoples tell', ''); for (const t of C.tells) L.push(`**The ${t.people}:** ${t.lines.map(x => `“${x}”`).join(' ')}${t.beliefs.length ? ` They believe ${t.beliefs.join('; ')}.` : ''}`, ''); }
    if (C.lives.length) { L.push('## Lives followed', ''); for (const l of C.lives) L.push(`**${l.line.replace(/<[^>]+>/g, '')}.** ${l.family ? `Family: ${l.family}. ` : ''}${l.events.slice(-8).join('; ')}.`, ''); }
    if (C.marked) L.push('## The marked line', '', C.marked.text, '');
    if (C.mark) L.push('## The planet', '', `The air holds ${C.co2.toLocaleString('en-US')} ppm of CO2. Cleared forest has given ${C.mark.cleared < 0.01 ? (C.mark.cleared * 1000).toFixed(1) + ' million' : C.mark.cleared.toFixed(2) + ' billion'} tonnes of carbon to the air${C.mark.smoke ? `, and smoke shades the ground by ${C.mark.smoke} W/m²` : ''}${C.mark.dikes ? `; ${C.mark.dikes} towns stand behind dikes` : ''}.`, '');
    return L.join('\n');
  }
  function toHtml(C) {
    const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
    const marked = C.marked ? `<h3 style="margin:8px 0 2px">The marked line</h3><p style="margin:0">${esc(C.marked.text)}</p>` : '';
    return (C.chapters.length ? C.chapters.map(c => `<h3 style="margin:8px 0 2px">${esc(c.title)} <small style="color:var(--muted)">${c.from === c.to ? 'year ' + c.from : `${c.from}–${c.to}`}</small></h3><p style="margin:0">${esc(c.paras.join(' '))}</p>`).join('') +
      (C.tells.length ? `<h3 style="margin:8px 0 2px">What the peoples tell</h3>` + C.tells.map(t => `<p style="margin:0"><b>The ${esc(t.people)}:</b> ${t.lines.map(x => `“${esc(x)}”`).join(' ')}</p>`).join('') : '') +
      (C.lives.length ? `<h3 style="margin:8px 0 2px">Lives followed</h3>` + C.lives.map(l => `<p style="margin:0"><b>${esc(l.line)}</b>: ${esc(l.events.slice(-5).join('; '))}</p>`).join('') : '')
      : '<p class="note">Nothing has been recorded yet: the Chronicle begins when peoples settle.</p>') + marked;
  }
  const api = { OFF, keep, build, chapter, toMarkdown, toHtml };
  if (node) module.exports = api;
  else root.Chronicle = api;
})(typeof window !== 'undefined' ? window : globalThis);
