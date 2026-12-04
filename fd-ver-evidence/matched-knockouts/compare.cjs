'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const canon = value => Array.isArray(value) ? value.map(canon)
  : value && typeof value === 'object'
    ? Object.fromEntries(Object.keys(value).sort().map(k=>[k,canon(value[k])]))
    : value;
function read(file) {
  const lines = fs.readFileSync(file,'utf8').split(/\r?\n/);
  const assertions = lines.filter(line=>/^(PASS|FAIL) /.test(line));
  const summaries = lines.filter(line=>/^\d+ passed, \d+ failed$/.test(line));
  const outputs = lines.filter(line=>line.startsWith('NUMBERS '));
  assert.equal(summaries.length,1,'Expected exactly one suite summary in '+file);
  assert.equal(outputs.length,1,'Expected exactly one NUMBERS block in '+file);
  const [, pass, fail] = summaries[0].match(/(\d+) passed, (\d+) failed/).map(Number);
  assert.equal(assertions.filter(x=>x.startsWith('PASS ')).length,pass);
  assert.equal(assertions.filter(x=>x.startsWith('FAIL ')).length,fail);
  const numbers = JSON.parse(outputs[0].slice('NUMBERS '.length));
  const seconds = numbers.seconds;
  delete numbers.seconds;
  return { assertions, numbers:canon(numbers), seconds, pass, fail };
}
const [baseFile = path.join(__dirname,'base.log'), mergedFile = path.join(__dirname,'merged.log')] = process.argv.slice(2);
const base = read(baseFile), merged = read(mergedFile);
const assertions = Array.from({length:Math.max(base.assertions.length,merged.assertions.length)},(_,i)=>({
  line:i+1,base:base.assertions[i],merged:merged.assertions[i]
})).filter(r=>r.base!==r.merged);
const numbers = [...new Set([...Object.keys(base.numbers),...Object.keys(merged.numbers)])].filter(key=>
  JSON.stringify(base.numbers[key])!==JSON.stringify(merged.numbers[key])
).map(key=>({key,base:base.numbers[key],merged:merged.numbers[key]}));
const result = {
  base:{pass:base.pass,fail:base.fail,seconds:base.seconds},
  merged:{pass:merged.pass,fail:merged.fail,seconds:merged.seconds},
  assertionsIdentical:assertions.length===0, numbersIdentical:numbers.length===0,
  assertionDifferences:assertions, numbersDifferences:numbers
};
console.log(JSON.stringify(result,null,2));
if(assertions.length||numbers.length)process.exitCode=1;
