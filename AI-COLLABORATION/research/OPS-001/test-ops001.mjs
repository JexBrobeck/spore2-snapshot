import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {evaluate,drift,localRefs,markdown} from './ops001.mjs';
const A='a'.repeat(40), B='b'.repeat(40);
function fixture(){return {version:1,repository:'example/project',observedAt:'2026-12-02T18:00:00Z',branches:[{id:'refs/heads/exp',head:A}],candidates:[{id:'c',label:'Candidate',branch:'refs/heads/exp',revision:A}],evidence:[{id:'e',candidate:'c',revision:A,publication:B,kind:'test',source:'raw.log',scope:'fixture only',status:'pass',level:'independently-executed',counts:{passed:2,failed:0}}],findings:[],gates:[{id:'g',label:'Gate',candidate:'c',requires:[{kind:'test',minimumLevel:'independently-executed'}],dependsOn:[],blocksOn:[]}]};}
function g(f){return evaluate(f).gates[0];}
const decision=(revision=A,state='approved')=>({revision,state,by:'reviewer',basis:'specific fixture'});
const finding=(state='open',revision=A)=>({id:'f',candidate:'c',revision,severity:'high',state,summary:'identity defect',closureEvidence:'e',closureScope:'fixture'});
const cases=[
 ['passing evidence requires explicit review',f=>assert.equal(g(f).state,'review-required')],
 ['current approval accepted',f=>{f.gates[0].decision=decision();assert.equal(g(f).state,'approved');}],
 ['held decision remains held',f=>{f.gates[0].decision=decision(A,'held');assert.equal(g(f).state,'held');}],
 ['rejection remains explicit',f=>{f.gates[0].decision=decision(A,'rejected');assert.equal(g(f).state,'rejected');}],
 ['missing evidence blocks',f=>{f.evidence=[];assert.equal(g(f).checks[0].state,'missing');}],
 ['missing evidence overrides approval',f=>{f.evidence=[];f.gates[0].decision=decision();assert.equal(g(f).state,'blocked');}],
 ['stale evidence excluded',f=>{f.evidence[0].revision=B;assert.equal(g(f).checks[0].state,'missing');assert.equal(evaluate(f).evidence[0].stale,true);}],
 ['stale approval excluded',f=>{f.gates[0].decision=decision(B);assert.equal(g(f).state,'review-required');assert.equal(g(f).staleDecision,true);}],
 ['reported evidence cannot satisfy independent gate',f=>{f.evidence[0].level='reported';assert.equal(g(f).state,'blocked');}],
 ['incomplete not pass',f=>{f.evidence[0].status='incomplete';assert.equal(g(f).checks[0].state,'incomplete');}],
 ['not-run not pass',f=>{f.evidence[0].status='not-run';assert.equal(g(f).checks[0].state,'incomplete');}],
 ['contradictory same-revision failure retained',f=>{f.evidence.push({...f.evidence[0],id:'e2',status:'fail',counts:{passed:0,failed:1}});assert.equal(g(f).checks[0].state,'fail');}],
 ['contradictory pass counts rejected',f=>{f.evidence[0].counts.failed=1;assert.throws(()=>evaluate(f),/contradictory/);}],
 ['empty pass counts rejected',f=>{f.evidence[0].counts.passed=0;assert.throws(()=>evaluate(f),/contradictory/);}],
 ['open finding blocks approval',f=>{f.findings=[finding()];f.gates[0].blocksOn=['f'];f.gates[0].decision=decision();assert.equal(g(f).state,'blocked');}],
 ['partial finding blocks',f=>{f.findings=[finding('partial')];f.gates[0].blocksOn=['f'];assert.equal(g(f).state,'blocked');}],
 ['closed finding requires proof',f=>{f.findings=[finding('closed')];f.findings[0].closureEvidence='missing';assert.throws(()=>evaluate(f),/unsupported closure/);}],
 ['closed finding supported',f=>{f.findings=[finding('closed')];f.gates[0].blocksOn=['f'];assert.equal(g(f).state,'review-required');}],
 ['old closure does not transfer',f=>{f.findings=[finding('closed',B)];f.evidence.push({...f.evidence[0],id:'old',revision:B});f.findings[0].closureEvidence='old';f.gates[0].blocksOn=['f'];assert.equal(g(f).state,'blocked');}],
 ['duplicate evidence rejected',f=>{f.evidence.push({...f.evidence[0]});assert.throws(()=>evaluate(f),/duplicate/);}],
 ['short commit rejected',f=>{f.candidates[0].revision='abc';assert.throws(()=>evaluate(f),/invalid candidate/);}],
 ['unknown dependency rejected',f=>{f.gates[0].dependsOn=['no'];assert.throws(()=>evaluate(f),/unknown dependency/);}],
 ['cycles rejected',f=>{f.gates[0].dependsOn=['g'];assert.throws(()=>evaluate(f),/cycle/);}],
 ['dependency needs actual approval',f=>{f.gates.push({...f.gates[0],id:'child',dependsOn:['g']});assert.equal(evaluate(f).gates[1].state,'blocked');}],
 ['approved dependency unlocks review',f=>{f.gates[0].decision=decision();f.gates.push({...f.gates[0],id:'child',decision:undefined,dependsOn:['g']});assert.equal(evaluate(f).gates[1].state,'review-required');}],
 ['head divergence is not automatic staleness',f=>{f.branches[0].head=B;assert.equal(evaluate(f).candidates[0].headDiffers,true);assert.equal(g(f).checks[0].state,'pass');}],
 ['drift detects changed refs',f=>assert.equal(drift(evaluate(f),[{id:f.branches[0].id,head:B}])[0].state,'changed')],
 ['drift detects missing refs',f=>assert.equal(drift(evaluate(f),[])[0].state,'missing')],
 ['drift detects unchanged refs',f=>assert.equal(drift(evaluate(f),f.branches)[0].state,'unchanged')],
 ['markdown escapes delimiters',f=>{f.findings=[{...finding(),summary:'a|b\n<c>'}];assert.match(markdown(evaluate(f)),/a\\\|b &lt;c&gt;/);}],
 ['evaluation does not mutate input',f=>{const before=JSON.stringify(f);evaluate(f);assert.equal(JSON.stringify(f),before);}]
];
for(const [name,run] of cases)test(name,()=>run(fixture()));
test('local Git ref inventory is read-only',()=>{const dir=mkdtempSync(join(tmpdir(),'ops001-'));try{const git=(...args)=>execFileSync('git',['-C',dir,...args],{encoding:'utf8',stdio:['ignore','pipe','pipe']});git('init','-b','main');git('-c','user.name=Test','-c','user.email=test@example.invalid','commit','--allow-empty','-m','fixture');const before=git('status','--porcelain');const head=git('rev-parse','HEAD').trim();assert.deepEqual(localRefs(dir),[{id:'refs/heads/main',head}]);assert.equal(git('status','--porcelain'),before);}finally{rmSync(dir,{recursive:true,force:true});}});
