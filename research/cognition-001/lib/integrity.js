/* COGNITION-001 — individual integrity: a mask over the eight hidden nodes.
 *
 * The mask is per individual and lives outside the genome: no inherited weight is touched, and nh
 * keeps its product meaning (a prefix of active nodes that also gates senses). A lesion only
 * scales what a node emits, so developmental capacity is preserved.
 *
 * Values: 1 intact, 0 disabled, 0 < v < 1 partially impaired.
 */
'use strict';
const { DIMS, checkMask } = require('./dims');

const NH = DIMS.NH;

function intact() {
  return new Float64Array(NH).fill(1);
}

function disabled() {
  return new Float64Array(NH);
}

/** Build a mask from a lesion list: [{node, value}] or a plain number for a disabled node. */
function fromLesions(lesions) {
  const m = intact();
  for (const L of lesions || []) {
    const node = typeof L === 'number' ? L : L.node;
    const value = typeof L === 'number' ? 0 : L.value === undefined ? 0 : L.value;
    if (!Number.isInteger(node) || node < 0 || node >= NH) throw new Error('COG-DIM: no hidden node ' + node + ' (0..' + (NH - 1) + ')');
    m[node] = value;
  }
  return checkMask(m);
}

/** Add or change lesions without touching the genome. Returns a new mask. */
function withLesions(mask, lesions) {
  const m = Float64Array.from(mask || intact());
  for (const L of lesions) {
    const node = typeof L === 'number' ? L : L.node;
    const value = typeof L === 'number' ? 0 : L.value === undefined ? 0 : L.value;
    if (!Number.isInteger(node) || node < 0 || node >= NH) throw new Error('COG-DIM: no hidden node ' + node);
    if (!(value >= 0 && value <= 1)) throw new Error('COG-RANGE: lesion value outside 0..1 (' + value + ')');
    m[node] = value;
  }
  return checkMask(m);
}

/** True when every node is intact. */
function isIntact(mask) {
  if (!mask) return true;
  for (let h = 0; h < mask.length; h++) if (mask[h] !== 1) return false;
  return true;
}

/** The number of fully disabled nodes. */
function disabledCount(mask) {
  if (!mask) return 0;
  let n = 0;
  for (let h = 0; h < mask.length; h++) if (mask[h] === 0) n++;
  return n;
}

module.exports = { intact, disabled, fromLesions, withLesions, isIntact, disabledCount };
