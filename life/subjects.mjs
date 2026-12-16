// Disposable camera selection and detached development snapshots. Only the
// schedule in habitat.mjs owns growing bodies. One snapshot per world step.
const views=new WeakMap();
export function observe(planet,host=globalThis.__habitats){
  if(!planet||!host||host.location(planet)<0)return null;
  const revision=host.revision(planet),old=views.get(planet);
  if(old&&old.revision===revision&&old.locked===(planet.p.geo>1)&&
     old.seed===(planet.p.seed|0)&&old.frame.region===host.location(planet))return old;
  const frame=host.read(planet);
  if(!frame)return null;
  const people=frame.residents,seen=old?.seed===(planet.p.seed|0)?old?.subject:null;
  const same=people.find(r=>r.identity===seen?.identity);
  const next=people.find(r=>r.parent===seen?.id);
  const subject=same??next??people.find(r=>r.line===seen?.line)??people[0]??null;
  const site=same?.body.zones.find(z=>z.path===old?.site)?.path??null;
  const view={revision,seed:planet.p.seed|0,locked:planet.p.geo>1,frame,subject,site,
    focus:subject?.id??null,followed:!same&&!!next};
  views.set(planet,view);
  return view;
}
export function select(planet,id,path=null,host){
  const view=observe(planet,host);
  const subject=view?.frame.residents.find(a=>a.id===id);
  if(!subject||(path!==null&&!subject.body.zones.some(z=>z.path===path)))return false;
  views.set(planet,{...view,subject,focus:id,site:path,followed:false});
  return true;
}

function describe(edit){
  if(!edit)return 'Copied the parent’s program';
  const r='Rule '+(edit.rule+1);
  if(!edit.changed)return r+' stayed at its limit';
  switch(edit.kind){
    case 'reach':return r+' changed the direction or length of a branch';
    case 'growth':return r+' changed growth from '+edit.before+' to '+edit.after;
    case 'tissue':return r+' changed the tissue mixture';
    case 'timing':return r+' moved from step '+(edit.before+1)+' to '+(edit.after+1);
    case 'branching':return r+(edit.after[0]==='mirror'?' now grows a pair':' now grows one branch');
  }
}

export function inheritance(a){
  if(!a)return '';
  return a.parent?'From #'+a.parent+' · '+describe(a.edit):'Founder · No parent in this family record';
}
