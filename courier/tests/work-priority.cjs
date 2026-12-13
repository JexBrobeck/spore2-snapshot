'use strict';
const assert=require('node:assert/strict');
const {work}=require('../work');
const git=(...args)=>require('node:child_process').execFileSync('git',args,{encoding:'utf8'});
const md=git('show','1fddfff5d40d2d5dd7a10f58c4bea408922a4862:TASKS.md');
const snapshot={md,rows:[],names:['gpt','codex','freebuff','abacus','duet'],mail:[]};
const [astra,freebuff,abacus,duet]=work(snapshot).seats;
assert.equal(astra.next.id,'T03');
assert.equal(astra.backup,true);
assert.equal(freebuff.next.id,'T01');
assert.equal(abacus.next.id,'T10'); // T09 still listed under Open but already in Done
assert.equal(duet.next.id,'T08');
assert.throws(()=>work({...snapshot,md:'incomplete'}));
console.log('PASS 6 priority checks at 1fddfff5 including stale T09, backup and malformed board');
