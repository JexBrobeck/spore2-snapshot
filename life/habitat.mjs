import {nursery,shoreline,weather} from './nursery.mjs';

// The schedule belongs to completed home-world steps. A renderer only calls
// the read-only accessors. No property is added to a Planet or save.
export function habitats(G){
  const roots=new WeakMap();
  function open(b){
    const p=b?.planet;
    if(!b?.home||!b.claimed||!p||p._half)return;
    const root=roots.get(p);
    if(root&&root.seed===(p.p.seed|0)&&root.extent===p.N)return;
    const region=shoreline(p);
    const study=region<0?null:nursery({G,world:p.p.seed|0,region});
    roots.set(p,{region,study,seed:p.p.seed|0,extent:p.N,start:p.step_,completed:p.step_,skipped:0,stopped:null});
  }
  function start(system){
    for(const b of system.bodies)open(b);
  }
  function advance(b){
    const p=b?.planet;
    if(!b?.home||!b.claimed||!p||p._half)return false;
    const root=roots.get(p);
    if(!root){open(b);return false;}
    if(root.completed===p.step_||root.stopped||!root.study)return false;
    if(root.completed+1!==p.step_){
      root.stopped='World time changed';return false;
    }
    root.completed=p.step_;
    // The existing world keeps its own deep-time modes. The nursery cannot
    // fabricate unobserved years. No catch-up when ordinary play returns.
    if(p.p.geo>1){root.skipped++;return false;}
    try{return root.study.step(weather(p,root.region));}
    catch(err){
      // Quarantine the study before another incomplete frame. Never block
      // endStep(), drive a second calendar step or expose a partial body.
      root.stopped='Study stopped';console.error('Shoreline schedule',err);
      return false;
    }
  }
  function location(p){return roots.get(p)?.region??-1;}
  function revision(p){const r=roots.get(p);return r?.stopped?-2:r?.completed??-1;}
  function read(p){
    const r=roots.get(p);
    if(!r?.study)return null;
    if(r.stopped)return {region:r.region,halt:r.stopped,residents:[],tick:r.study.revision()};
    return {...r.study.view(),start:r.start,locked:p.p.geo>1,skipped:r.skipped};
  }
  function abundance(p){
    const r=roots.get(p);
    return r&&!r.stopped?r.study?.abundance()??0:0;
  }
  function counts(p){
    const r=roots.get(p);
    return r&&!r.stopped?r.study?.counts():null;
  }
  function snapshot(p){
    const root=roots.get(p);
    if(!root?.study)return null;
    const {study,...meta}=root;
    return {...meta,history:study.state()};
  }
  function looks(p){
    const r=roots.get(p);
    return r&&!r.stopped?r.study?.looks():null;
  }
  return Object.freeze({start,advance,location,revision,read,snapshot,abundance,counts,looks});
}

if(typeof window!=='undefined'&&window.LifeGrowth){
  window.__habitats=habitats(window.LifeGrowth);
}
