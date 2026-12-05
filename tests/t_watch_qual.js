'use strict';
const path = require('node:path');
const { GAME, Saves, openFixture, check, num, done } = require('./lib.js');
const { Patch } = require(path.join(GAME, 'closeup.js'));

const p = openFixture('mature.s2w.txt').cur;
const town = p.settlements[0];
const lineage = p.animals.find(sp => sp.id === town.sp);
const patch = new Patch(p, town.k);
const [victim, witness] = patch.agents.filter(a => a.alive && a.sp === lineage);
if (!witness || !lineage.skills.language) throw new Error('Mature town lacks speaking witnesses');
patch.agents = [victim, witness];
witness.x = victim.x;
witness.y = victim.y;

const measure = () => ({
  hash: Saves.hash({ planet: p.snapshot() }),
  memory: JSON.stringify(lineage.memory),
  rng: Array.from(p.rs),
});
const before = measure();
patch.die(victim, 'caught by the qualification predator');
const after = measure();
check('WATCH-QUAL witnessed predation executed locally',
  !victim.alive && patch.traumas === 1 && witness.log.some(e => e.text.includes('qualification predator')));
check('WATCH-QUAL passive predation preserves authoritative memory and planet hash',
  before.memory === after.memory && before.hash === after.hash);
check('WATCH-QUAL passive predation preserves exact planet RNG words',
  JSON.stringify(before.rng) === JSON.stringify(after.rng));
num('predation', { before: before.hash, after: after.hash, rng: [before.rng, after.rng] });
done();
