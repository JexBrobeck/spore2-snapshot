/* spike2/procedural/fauna-budget.js — AOD-002 WP-03c R4 (LIVE-07a): the per-frame animation budget contract.
 *
 * Pure data. No three.js, no DOM, no renderer: this module decides *which* representatives may be written in one frame
 * and *how much* matrix work that costs, and nothing else. The renderer consumes the decision; it does not re-derive it.
 *
 * Why this module exists. R3's loop read
 *
 *     if (written > 0 && matrices + costNow > budget) break;
 *
 * so the first candidate was always admitted, however expensive it was. A single organism with fifty capsules could
 * spend more than the whole allowance, and the reported counters said the budget had been respected because no *later*
 * animal was added. "The first one is free" is not a budget.
 *
 * The contract stated here, in order:
 *
 *  1. The allowance is a hard maximum on emitted matrices per frame. No write may take the total above it. A write whose
 *     own cost exceeds the whole allowance can never fit in any frame; it is `unaffordable`, counted, and skipped rather
 *     than written or allowed to block the queue forever.
 *  2. Nothing is hidden. Every candidate not written is attributed to exactly one named cause (`zero-budget`,
 *     `organism-budget`, `matrix-budget`, `unaffordable`).
 *  3. Fairness is positional, not by cost. Candidates are visited from a rotating cursor and the cursor advances past
 *     everything examined, so a cheap animal behind an expensive one is reached in a later frame instead of never.
 *  4. Recovery is automatic: the decision is a pure function of this frame's allowance, so raising the allowance writes
 *     more in the very next frame. No state remembers a past shortage.
 *
 * A candidate left out because the frame stopped early keeps its place: the cursor stops *at* it, so it is first in the
 * next frame. That is deferral, not starvation, and it is why a frame is never restarted from an arbitrary position.
 */

export const BUDGET_POLICY = 'hard-matrix-cap;defer-in-order;skip-unaffordable';

/* Causes, exported so a report cannot invent one. */
export const CAUSE = Object.freeze({
  ZERO_MATRIX: 'zero-matrix-budget',
  ZERO_ORGANISMS: 'zero-organism-budget',
  ORGANISM: 'organism-budget',
  MATRIX: 'matrix-budget',
  UNAFFORDABLE: 'unaffordable',
  COMPLETE: 'complete',
});

function integer(v, fallback) {
  return Number.isFinite(v) ? Math.max(0, Math.floor(v)) : fallback;
}

/**
 * Decide one frame's writes.
 *
 * @param {Array<{cost:number}>} items  candidates in stable order; `cost` is emitted matrices (capsules + membranes)
 * @param {object} opts
 * @param {number} opts.matrixBudget   hard maximum emitted matrices this frame
 * @param {number} opts.orgBudget      maximum organisms this frame
 * @param {number} opts.cursor         first candidate to examine
 * @returns {{writes:Array, matrices:number, examined:number, nextCursor:number, written:number,
 *            unaffordable:number, deferred:number, stopReason:string, policy:string}}
 */
export function planFrame(items, opts = {}) {
  const list = Array.isArray(items) ? items : [];
  const n = list.length;
  const matrixBudget = integer(opts.matrixBudget, 0);
  const orgBudget = integer(opts.orgBudget, n);
  const window = Math.min(orgBudget, n);
  const cursor = n > 0 ? ((integer(opts.cursor, 0) % n) + n) % n : 0;

  const result = { writes: [], matrices: 0, examined: 0, nextCursor: cursor, written: 0,
    unaffordable: 0, deferred: 0, stopReason: CAUSE.COMPLETE, policy: BUDGET_POLICY };

  if (n === 0) return result;
  if (orgBudget === 0) {
    result.stopReason = CAUSE.ZERO_ORGANISMS;
    result.deferred = n;
    return result;
  }
  /* A zero matrix allowance is a declared degradation, not a licence to write the first animal anyway. */
  if (matrixBudget === 0) {
    result.stopReason = CAUSE.ZERO_MATRIX;
    result.deferred = n;
    return result;
  }

  let examined = 0;
  for (let k = 0; k < window; k += 1) {
    const item = list[(cursor + k) % n];
    const cost = integer(item && item.cost, 0);
    /* Structurally impossible this frame and every frame at this allowance: count it and move on, so it cannot occupy
     * the head of the queue and freeze everything behind it. */
    if (cost > matrixBudget) { examined += 1; result.unaffordable += 1; continue; }
    if (result.matrices + cost > matrixBudget) {
      /* It would fit on its own, just not after what has already been written. Stop *at* it: next frame starts here. */
      result.stopReason = CAUSE.MATRIX;
      break;
    }
    examined += 1;
    result.writes.push(item);
    result.matrices += cost;
    result.written += 1;
  }

  /* Advance past everything examined. When the loop stopped on a candidate, `examined` excludes it, so the cursor lands
   * on that candidate and it is tried first next frame. When every candidate was visited, the cursor wraps. */
  result.examined = examined;
  result.nextCursor = n > 0 ? (cursor + examined) % n : 0;
  result.deferred = Math.max(0, n - result.written);
  if (result.stopReason === CAUSE.COMPLETE && result.written < window) {
    /* The window was fully visited, but some candidates were unaffordable. Name that rather than claiming completion. */
    result.stopReason = result.unaffordable > 0 ? CAUSE.UNAFFORDABLE : CAUSE.COMPLETE;
  }
  if (result.stopReason === CAUSE.COMPLETE && result.written === window && window === orgBudget && orgBudget < n) {
    result.stopReason = CAUSE.ORGANISM;
  }
  return result;
}

export default { BUDGET_POLICY, CAUSE, planFrame };
