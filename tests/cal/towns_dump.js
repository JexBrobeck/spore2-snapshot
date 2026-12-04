'use strict';
// Diagnostic companion to fate_hash_cause.js. The committed oracle is unchanged.
const fs = require('fs'), path = require('path'), {createHash} = require('crypto');
const {GAME,S,Saves,Runtime,openFixture} = require('../lib.js');
const file = process.argv[2];
if (!file) throw Error('Usage: node tests/cal/towns_dump.js <out.json>');
const hash = value => Saves.hash({x:value});
const fixture = 'mature.s2w.txt';
const gate = Runtime.check();
const switches = {
  herds: S.OFF, hunt: require(path.join(GAME,'society.js')).OFF,
  allDiplomacy: require(path.join(GAME,'diplomacy.js')).OFF,
  allTellings: require(path.join(GAME,'tellings.js')).OFF,
  shape: require(path.join(GAME,'works.js')).OFF
};
switches.herds.herds = switches.hunt.hunt = switches.allDiplomacy.all = switches.allTellings.all = switches.shape.shape = true;
const planetSwitches = ['NEED','SPLIT','TOWNS','SPREAD','TONGUE','NAMES'].map(name=>'OFF_'+name);
for (const name of planetSwitches) S.Planet[name] = true;
const open = () => { const p=openFixture(fixture).cur; p.sliced=false; return p; };
const p=open();
const start=p.step_;

// Steps exactly as divergence_dump.js does, and writes full p.settlements at rows 10, 11 and 12.
const canon = v => JSON.stringify(v, (k, x) => (x && typeof x === 'object' && !Array.isArray(x) && !ArrayBuffer.isView(x)) ? Object.keys(x).sort().reduce((o, key) => (o[key] = x[key], o), {}) : (ArrayBuffer.isView(x) ? Array.from(x) : x));
const out = {};
let i = 1;
while (i <= 12) { if (p.step() === false) continue; if (p.step_ !== start + i) throw Error('Unexpected successful step index'); if (i >= 10) out['row' + i] = JSON.parse(canon(p.settlements)); i++; }
fs.writeFileSync(file, JSON.stringify({runtime: process.version, platform: process.platform, out}, null, 1));
console.log('wrote', file);
