// a fingerprint of everything on a planet that can change its future (used by page tests through page.evaluate(FP))
module.exports = `(() => { const P = window.__planet; let h = 2166136261 >>> 0; const mix = v => { h ^= (Math.round(v * 1000) | 0); h = Math.imul(h, 16777619) >>> 0; };
  for (const k of ['T','Tmean','rain','elev','ice','soil','veg','q','cloud']) { const a = P[k]; if (a) for (let i = 0; i < a.length; i += 7) mix(a[i]); }
  for (const g of ['species','fungi','animals']) for (const sp of P[g] || []) { mix(sp.id); let c = 0; for (let i = 0; i < sp.cover.length; i += 5) c += sp.cover[i]; mix(c); if (sp.brain) for (let i = 0; i < sp.brain.length; i += 9) mix(sp.brain[i]); }
  for (const r of P.rs || []) mix(r); mix(P.year); mix(P.step_); mix(P.p.ocean); mix((P.settlements || []).length);
  return { hash: h.toString(16), year: P.year, step: P.step_, species: (P.species||[]).length + (P.animals||[]).length + (P.fungi||[]).length }; })()`;
