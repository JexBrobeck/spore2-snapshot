'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { gunzipSync } = require('node:zlib');
const { demographicEndpoints } = require('./pilot-observation.js');

const read = (folder, file) => fs.readFileSync(path.join(folder, file), 'utf8');
const json = (folder, file) => JSON.parse(read(folder, file));
const jsonl = (folder, file) => read(folder, file).split(/\r?\n/).filter(Boolean).map(line => JSON.parse(line));

function checkLink(parentFolder, parent, link) {
  const checkpoint = parent.publishedCheckpoints.find(row => row.cycle === link.cycle);
  if (!checkpoint || checkpoint.sha256 !== link.sha256 || checkpoint.digest !== link.digest ||
      checkpoint.rng !== link.rng || link.attemptId !== parent.attemptId) {
    throw Error('Resume does not match a published parent checkpoint');
  }
  const bytes = fs.readFileSync(path.join(parentFolder, checkpoint.file));
  if (createHash('sha256').update(bytes).digest('hex') !== link.sha256) throw Error('Parent checkpoint bytes do not match');
  const saved = JSON.parse(gunzipSync(bytes));
  if (saved.attemptId !== link.attemptId || saved.cycle !== link.cycle || saved.hash !== link.digest || saved.rng !== link.rng) {
    throw Error('Parent checkpoint payload does not match');
  }
}

function reconstruct(folders) {
  if (!folders.length) throw Error('Supply an initial attempt and its descendants in order');
  const summaries = folders.map(folder => json(folder, 'summary.json'));
  const last = summaries.at(-1);
  if (folders.length === 1 && !fs.existsSync(path.join(folders[0], 'start.json')) &&
      ['ENV-MISMATCH', 'ERROR'].includes(last.status) && last.committedCycle === 0) {
    return {status:last.status, reason:last.reason, plannedCycles:last.plannedCycles, committedCycle:0,
      attempts:[{attemptId:last.attemptId,status:last.status,afterCycle:0,throughCycle:0}],
      seedProvenance:last.seedProvenance, coverage:last.coverage, totalExposure:{}, realmTimeAtWar:null, demography:null, events:[], observations:[]};
  }
  const starts = folders.map(folder => json(folder, 'start.json'));
  const events = [], observations = [], attempts = [];
  const attemptIds = new Set(), eventIds = new Set(), observedCycles = new Set();
  const totalExposure = {};
  let previousCutoff = 0;
  for (const [index, folder] of folders.entries()) {
    const report = summaries[index], start = starts[index], successor = starts[index+1];
    const link = start.resumedFrom;
    if (report.attemptId !== start.attemptId || attemptIds.has(start.attemptId) ||
        JSON.stringify(report.resumedFrom) !== JSON.stringify(link) ||
        report.family !== last.family || report.runnerSha256 !== last.runnerSha256 ||
        report.manifestSha256 !== last.manifestSha256 || report.fixtureSha256 !== last.fixtureSha256 ||
        report.instrument !== last.instrument || report.plannedCycles !== last.plannedCycles ||
        report.stopOnExtinction !== last.stopOnExtinction) {
      throw Error('Mismatched or duplicate attempt');
    }
    attemptIds.add(start.attemptId);
    if (index === 0 && link) throw Error('Initial attempt is missing');
    if (index > 0) {
      if (!link || start.initial.cycle !== link.cycle || start.initial.digest !== link.digest ||
          start.initial.rng !== link.rng || link.cycle !== previousCutoff) throw Error('Resume start differs from its checkpoint');
      checkLink(folders[index-1], summaries[index-1], link);
    }
    const lower = start.initial.cycle;
    const upper = successor ? successor.resumedFrom?.cycle : report.committedCycle;
    if (!Number.isSafeInteger(upper) || lower > upper || upper > report.committedCycle) throw Error('Invalid committed cycle range');

    const localEvents = jsonl(folder, 'events.jsonl');
    const localObservations = jsonl(folder, 'observations.jsonl');
    const within = row => row.cycle > lower && row.cycle <= upper && Number.isSafeInteger(row.cycle);
    const acceptedEvents = localEvents.filter(within);
    const acceptedObservations = localObservations.filter(within);
    if (report.instrument && acceptedObservations.length !== upper-lower) throw Error('Missing or duplicate exposure records');
    for (const row of acceptedEvents) {
      if (!Number.isSafeInteger(row.event.id) || eventIds.has(row.event.id)) throw Error('Invalid or duplicate committed ledger ID');
      eventIds.add(row.event.id);
      events.push(row);
    }
    for (const row of acceptedObservations) {
      if (observedCycles.has(row.cycle)) throw Error('Duplicate committed exposure cycle');
      observedCycles.add(row.cycle);
      observations.push(row);
      for (const update of row.updates) {
        for (const [key,value] of Object.entries(update.exposure)) totalExposure[key] = (totalExposure[key] || 0) + value;
      }
    }
    attempts.push({ attemptId:report.attemptId, status:report.status, afterCycle:lower, throughCycle:upper,
      droppedEventRows:localEvents.length-acceptedEvents.length,
      droppedObservationRows:localObservations.length-acceptedObservations.length });
    previousCutoff=upper;
  }
  const baseline = starts[0].initial.risk, endpoint = observations.at(-1)?.endpoint;
  const demography = baseline && endpoint ? demographicEndpoints(baseline, endpoint) : null;
  return { status:last.status, reason:last.reason, plannedCycles:last.plannedCycles, committedCycle:previousCutoff, attempts, demography,
    seedProvenance:last.seedProvenance, coverage:last.coverage, totalExposure,
    realmTimeAtWar:totalExposure.realmYears ? totalExposure.realmYearsAtWar/totalExposure.realmYears : null, events, observations };
}

if (require.main === module) {
  const [output, ...folders] = process.argv.slice(2);
  if (!output) throw Error('Usage: node tests/cal/pilot-reconstruct.js <new.json> <initial-attempt> [resumed-attempt ...]');
  fs.writeFileSync(output, JSON.stringify(reconstruct(folders), null, 2) + '\n', { flag: 'wx' });
}
module.exports = { reconstruct };
