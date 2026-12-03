// OPS-001 R1 — offline, read-only evidence register. No automatic milestone approval.
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
const sha = x => typeof x === 'string' && /^[0-9a-f]{40}$/.test(x);
const str = x => typeof x === 'string' && x.trim().length > 0;
const arr = x => Array.isArray(x);
const statuses = ['pass','fail','incomplete','not-run'];
const levels = ['reported','source-reviewed','independently-executed'];
const rank = x => levels.indexOf(x);
function requireThat(ok, message) { if (!ok) throw new Error(message); }
function indexed(rows, label) {
  requireThat(arr(rows), `${label} must be an array`);
  const map = new Map();
  for (const row of rows) {
    requireThat(row && str(row.id), `${label}: missing id`);
    requireThat(!map.has(row.id), `${label}: duplicate id ${row.id}`);
    map.set(row.id,row);
  }
  return map;
}
function uniqueStrings(x,label) {
  requireThat(arr(x) && x.every(str) && new Set(x).size === x.length,`${label}: expected unique strings`);
}
export function evaluate(doc) {
  requireThat(doc && doc.version===1 && str(doc.repository) && str(doc.observedAt) && Number.isFinite(Date.parse(doc.observedAt)), 'invalid snapshot metadata');
  const branches = indexed(doc.branches,'branches');
  for (const b of branches.values()) requireThat(sha(b.head),`invalid branch head ${b.id}`);
  const candidates = indexed(doc.candidates,'candidates');
  const evidence = indexed(doc.evidence,'evidence');
  const findings = indexed(doc.findings,'findings');
  const gates = indexed(doc.gates,'gates');
  for (const c of candidates.values()) {
    requireThat(sha(c.revision) && branches.has(c.branch),`invalid candidate ${c.id}`);
    requireThat(str(c.label),`missing candidate label ${c.id}`);
  }
  for (const e of evidence.values()) {
    requireThat(candidates.has(e.candidate) && sha(e.revision) && sha(e.publication) && str(e.kind) && str(e.source) && str(e.scope),`invalid evidence ${e.id}`);
    requireThat(statuses.includes(e.status) && levels.includes(e.level),`invalid evidence disposition ${e.id}`);
    if(e.counts!==undefined) {
      const {passed,failed}=e.counts;
      requireThat(Number.isSafeInteger(passed)&&passed>=0&&Number.isSafeInteger(failed)&&failed>=0,`invalid counts ${e.id}`);
      requireThat(e.status!=='pass'||(passed>0&&failed===0),`contradictory pass counts ${e.id}`);
      requireThat(e.status!=='fail'||failed>0,`contradictory fail counts ${e.id}`);
    }
  }
  for (const f of findings.values()) {
    requireThat(candidates.has(f.candidate)&&sha(f.revision)&&str(f.summary)&&['critical','high','medium','low'].includes(f.severity)&&['open','partial','closed','unverified'].includes(f.state),`invalid finding ${f.id}`);
    if(f.state==='closed') {
      const e=evidence.get(f.closureEvidence);
      requireThat(e&&e.status==='pass'&&e.candidate===f.candidate&&e.revision===f.revision&&rank(e.level)>=1&&str(f.closureScope),`unsupported closure ${f.id}`);
    }
  }
  for (const g of gates.values()) {
    requireThat(candidates.has(g.candidate)&&str(g.label)&&arr(g.requires)&&g.requires.length>0,`invalid gate ${g.id}`);
    uniqueStrings(g.dependsOn,`${g.id} dependencies`);
    uniqueStrings(g.blocksOn,`${g.id} findings`);
    uniqueStrings(g.requires.map(r=>r.kind),`${g.id} required evidence`);
    for(const r of g.requires) requireThat(levels.includes(r.minimumLevel),`invalid minimum level ${g.id}`);
    for(const d of g.dependsOn) requireThat(gates.has(d),`unknown dependency ${d}`);
    for(const f of g.blocksOn) requireThat(findings.has(f),`unknown finding ${f}`);
    if(g.decision) requireThat(['held','approved','rejected'].includes(g.decision.state)&&sha(g.decision.revision)&&str(g.decision.by)&&str(g.decision.basis),`invalid decision ${g.id}`);
  }
  const results = new Map(), visiting = new Set();
  function gate(id) {
    if(results.has(id))return results.get(id);
    requireThat(!visiting.has(id),`dependency cycle at ${id}`);visiting.add(id);
    const g=gates.get(id), c=candidates.get(g.candidate);
    const checks=g.requires.map(r=>{
      const all=[...evidence.values()].filter(e=>e.candidate===c.id&&e.kind===r.kind);
      const exact=all.filter(e=>e.revision===c.revision&&rank(e.level)>=rank(r.minimumLevel));
      // Conflicting qualifying evidence never passes implicitly. A new revision or explicitly reviewed scope is required.
      const state=exact.some(e=>e.status==='fail')?'fail':exact.some(e=>e.status==='incomplete'||e.status==='not-run')?'incomplete':exact.some(e=>e.status==='pass')?'pass':'missing';
      return {kind:r.kind,state,evidence:exact.map(e=>e.id),excluded:all.filter(e=>!exact.includes(e)).map(e=>e.id)};
    });
    const blockers=g.blocksOn.filter(fid=>{const f=findings.get(fid);return f.state!=='closed'||f.revision!==candidates.get(f.candidate).revision;});
    const dependencies=g.dependsOn.map(gate).filter(d=>d.state!=='approved').map(d=>d.id);
    const currentDecision=g.decision?.revision===c.revision?g.decision:null;
    const ready=checks.every(x=>x.state==='pass')&&!blockers.length&&!dependencies.length;
    const state=currentDecision?.state==='rejected'?'rejected':!ready?'blocked':currentDecision?.state==='approved'?'approved':currentDecision?.state==='held'?'held':'review-required';
    const result={id,label:g.label,candidate:c.id,revision:c.revision,state,checks,blockers,dependencies,decision:currentDecision,staleDecision:!!g.decision&&!currentDecision};
    results.set(id,result);visiting.delete(id);return result;
  }
  for(const id of gates.keys())gate(id);
  return {version:1,repository:doc.repository,observedAt:doc.observedAt,branches:doc.branches,candidates:doc.candidates.map(c=>({...c,headDiffers:branches.get(c.branch).head!==c.revision})),evidence:doc.evidence.map(e=>({...e,stale:e.revision!==candidates.get(e.candidate).revision})),findings:doc.findings.map(f=>({...f,stale:f.revision!==candidates.get(f.candidate).revision})),gates:doc.gates.map(g=>results.get(g.id)),notice:'Offline register evaluation; evidence origin and human decisions are not authenticated by this tool. No automatic approval.'};
}
export function drift(report, current) {
  const refs=indexed(current,'observed branches');
  for(const b of refs.values())requireThat(sha(b.head),`invalid observed head ${b.id}`);
  return report.branches.map(b=>({id:b.id,recorded:b.head,observed:refs.get(b.id)?.head??null,state:!refs.has(b.id)?'missing':refs.get(b.id).head===b.head?'unchanged':'changed'}));
}
export function localRefs(repo) {
  const output=execFileSync('git',['-C',repo,'for-each-ref','--format=%(refname)%09%(objectname)','refs/heads','refs/remotes'],{encoding:'utf8',maxBuffer:8*1024*1024});
  return output.trim().split('\n').filter(Boolean).map(line=>{const [id,head]=line.split('\t');return {id,head};});
}
const cell=x=>String(x??'').replace(/[\r\n]+/g,' ').replace(/\|/g,'\\|').replace(/[<>]/g,c=>c==='<'?'&lt;':'&gt;');
export function markdown(r) {
  const lines=[`# Project evidence register — ${cell(r.repository)}`,`Observed: ${cell(r.observedAt)}`, '',r.notice,'','## Gates','| Gate | Revision | State | Blockers |','|---|---|---|---|'];
  for(const g of r.gates)lines.push(`| ${cell(g.id+' — '+g.label)} | ${g.revision.slice(0,12)} | ${g.state} | ${cell([...g.checks.filter(c=>c.state!=='pass').map(c=>c.kind+': '+c.state),...g.blockers,...g.dependencies].join('; ')||'none')} |`);
  lines.push('','## Candidate revisions','| Candidate | Revision | Branch head differs |','|---|---|---|');
  for(const c of r.candidates)lines.push(`| ${cell(c.id)} | ${c.revision} | ${c.headDiffers?'yes (not a reachability claim)':'no'} |`);
  lines.push('','## Evidence','| ID | Kind | Revision | Status | Level | Scope |','|---|---|---|---|---|---|');
  for(const e of r.evidence)lines.push(`| ${cell(e.id)} | ${cell(e.kind)} | ${e.revision.slice(0,12)} | ${e.status}${e.stale?' (stale)':''} | ${e.level} | ${cell(e.scope)} |`);
  lines.push('','## Findings','| ID | Severity | State | Summary |','|---|---|---|---|');
  for(const f of r.findings)lines.push(`| ${cell(f.id)} | ${f.severity} | ${f.state}${f.stale?' (stale)':''} | ${cell(f.summary)} |`);
  return lines.join('\n')+'\n';
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  try{
    const [cmd,path,format]=process.argv.slice(2);
    if(cmd==='inventory'){requireThat(str(path),'inventory requires local repo');console.log(JSON.stringify(localRefs(path),null,2));}
    else if(cmd==='report'){const r=evaluate(JSON.parse(readFileSync(path,'utf8')));console.log(format==='md'?markdown(r):JSON.stringify(r,null,2));}
    else if(cmd==='drift'){const r=evaluate(JSON.parse(readFileSync(path,'utf8')));console.log(JSON.stringify(drift(r,JSON.parse(readFileSync(format,'utf8'))),null,2));}
    else throw Error('usage: node ops001.mjs report register.json [md] | inventory repo | drift register.json refs.json');
  }catch(e){console.error(e.message);process.exitCode=1;}
}
