'use strict';
const fs = require('node:fs');
const path = require('node:path');
const {createHash} = require('node:crypto');
const {execFileSync} = require('node:child_process');

const pins = new Set([
  '3b4881948c117af9bf9832ce371fc1fbf8bb8001',
  'f3d4361cffb22bbb9642bf0503e11a5853648fbc',
  '2564e8b',
  '5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5',
  '15906d9d6eabf4a82be04e2616980b7f793bd9ab',
  '81e09358ea9acc7e5ddfe619ad2a3bcb1deba060'
]);
const omitted = new Set(['ledger','stageMs','cutoff']);
const sha = bytes => createHash('sha256').update(bytes).digest('hex');

function capture(checkout, destination) {
  const root = path.resolve(checkout);
  const git = (...args) => execFileSync('git', ['-C',root,...args],{encoding:'utf8'}).trim();
  const commit = git('rev-parse','HEAD');
  if (![...pins].some(pin=>commit.startsWith(pin))) throw Error('Unexpected checkout '+commit);
  if (git('status','--porcelain','--untracked-files=no')) throw Error('Tracked files must be clean');
  if (process.env.GAME) throw Error('Unset GAME so it cannot override the pinned source');
  const fixture = 'tests/fixtures/mature.s2w.txt';
  const {GAME,S,Saves,openFixture} = require(path.join(root,'tests/lib.js'));
  const S2 = require(path.join(GAME,'society.js'));
  const p = openFixture('mature.s2w.txt').cur;
  p.sliced = false;
  S.OFF.herds = true;
  S2.OFF.hunt = true;
  for (const name of ['NEED','SPLIT','TOWNS','SPREAD','TONGUE','NAMES']) S.Planet['OFF_'+name] = true;
  require(path.join(GAME,'diplomacy.js')).OFF.all = true;
  require(path.join(GAME,'tellings.js')).OFF.all = true;
  require(path.join(GAME,'works.js')).OFF.shape = true;
  const start = p.snapshot();
  p.runYears(10);
  const end = p.snapshot();
  const strip = source => Object.fromEntries(Object.entries(source).filter(([key])=>!omitted.has(key)));
  const full = strip(end);
  const {deadLines,...without} = full;
  const output = {
    identity:{commit,fixtureBlob:git('rev-parse','HEAD:'+fixture),fixtureSha256:sha(fs.readFileSync(path.join(root,fixture))),
      node:process.version,platform:process.platform,arch:process.arch,gameRoot:GAME},
    digests:{start:Saves.hash({x:strip(start)}),full:Saves.hash({x:full}),withoutArchive:Saves.hash({x:without})},
    start:Saves.toTree(start),
    end:Saves.toTree(end)
  };
  fs.writeFileSync(path.resolve(destination),JSON.stringify(output),{flag:'wx'});
  console.log(JSON.stringify({identity:output.identity,digests:output.digests}));
}

function compare(before, after) {
  const [a,b] = [before,after].map(file=>JSON.parse(fs.readFileSync(file,'utf8')));
  const fields = [...new Set([...Object.keys(a.end),...Object.keys(b.end)])].sort();
  const states = fields.map(key=>{
    const left = JSON.stringify(a.end[key]);
    const right = JSON.stringify(b.end[key]);
    return {key,equal:left===right,excludedFromGate:omitted.has(key),
      beforeSha256:left===undefined?null:sha(left),afterSha256:right===undefined?null:sha(right)};
  });
  console.log(JSON.stringify({before:a.identity,after:b.identity,
    digests:[a.digests,b.digests],changed:states.filter(row=>!row.equal),
    unchanged:states.filter(row=>row.equal).map(row=>row.key)},null,2));
}
const [mode,...args] = process.argv.slice(2);
if (mode === 'capture' && args.length === 2) capture(...args);
else if (mode === 'compare' && args.length === 2) compare(...args);
else throw Error('Usage: capture <pinned checkout> <new output>, or compare <before> <after>');
