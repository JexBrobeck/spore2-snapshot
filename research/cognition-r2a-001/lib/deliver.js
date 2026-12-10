/* R2a — delivered observations.
 *
 * The environment writes raw rows. Every arm receives the rows after the accepted A00
 * information contract is applied, so an arm can never see a channel its condition does not
 * grant. The delivered sequence is hashed with the accepted A00 hasher.
 */
'use strict';
const observation = require('../../cognition-a00-001/lib/observation');
const spec = require('./spec');

function contractFor(conditionId) {
  return spec.contractOf(conditionId);
}

/** Masked rows for one trial, with the contract and the sequence hash. */
function history(trial, conditionId) {
  const contract = contractFor(conditionId);
  const rows = trial.rows.map(row => observation.apply(row, contract).values);
  return {
    conditionId,
    contractId: contract.contractId,
    rows,
    length: rows.length,
    hash: observation.sequenceHash(rows)
  };
}

/** Raw rows, used only by the leakage audits: they must see what the task wrote. */
function rawHistory(trial) {
  return trial.rows;
}

module.exports = { contractFor, history, rawHistory };
