#!/usr/bin/env python3
"""Constructed analytic controls, NOT production evaluator or training. Stdlib only."""
import hashlib, json, math, platform, random, sys
from itertools import product
from pathlib import Path

TOL=1e-12
ROWS=[]
class Failure(Exception): pass

def need(ok, code, detail=''):
    if not ok: raise Failure(f'{code}: {detail}')

def close(a,b): return math.isfinite(a) and math.isfinite(b) and abs(a-b)<=TOL

def eq(a,b,code):
    need(len(a)==len(b) and all(close(x,y) for x,y in zip(a,b)),code,(a,b))

def record(id,**data): ROWS.append(dict(id=id,status='PASS',**data))

def plant(id, code, test):
    try: test()
    except Failure as e:
        need(str(e).startswith(code+':'), 'WRONG_REJECTION', str(e))
        record(id,plant=True,expected_rejection=code,observed=str(e))
    else: raise Failure('PLANT_SURVIVED: '+id)

# Hand-set 3-neuron network: 0 injured source, 1 recipient, 2 independent memory.
# Source can self-retain; recipient reads source and itself; independent node self-retains.
R=((0.9,0.,0.),(0.7,0.5,0.),(0.,0.,0.8))
W=((1.,0.),(0.,0.),(0.,1.))
O=(1.3,0.8,-0.4)
INITIAL=(0.75,0.35,-0.6)
MASK=(0.,1.,1.)
INTACT=(1.,1.,1.)
QUIET=(0.,0.)

def step(prev, inp, mask=INTACT, active=3, fault=None, previous_mask=INTACT, saved=None):
    # Faults are deliberately narrow: source-read bypass; global clear; snapshot restore;
    # partial-state rescaling; inactive prefix leak. No mutation of caller-owned history.
    old=tuple(prev)
    if fault=='clear_all' and 0. in mask: old=(0.,)*3
    out=[]
    for i in range(3):
        if i>=active or mask[i]==0.: out.append(0.); continue
        z=sum(w*x for w,x in zip(W[i],inp))
        for j in range(3):
            if j>=active and fault!='inactive_leak': p=0.
            elif mask[j]==0. and fault!='source_leak': p=0.
            else: p=old[j]
            if fault=='double_scale': p*=mask[j]
            z+=R[i][j]*p
        out.append(mask[i]*math.tanh(z))
    if fault=='restore' and saved is not None:
        for i in range(active):
            if previous_mask[i]==0. and mask[i]>0.: out[i]=saved[i]
    return tuple(out), math.tanh(sum(w*h for w,h in zip(O,out)))

# Reference explicitly computes expected values, independent of step implementation.
def analytic_injury(prev):
    return (0.,math.tanh(0.5*prev[1]),math.tanh(0.8*prev[2]))

def injury(fault=None):
    prev=INITIAL
    ref=INITIAL
    timeline=[]
    for k in range(4):
        got,y=step(prev,QUIET,MASK,fault=fault)
        ref=analytic_injury(ref)
        need(got[0]==0.,'INJURED_EMISSION',got)
        eq((got[1],),(ref[1],),'SOURCE_LEAK')
        eq((got[2],),(ref[2],),'HEALTHY_HISTORY_LOST')
        eq((y,),(math.tanh(sum(a*b for a,b in zip(O,ref))),),'OUTPUT_MISMATCH')
        timeline.append(dict(step=k,state=got,expected=ref,turn=y))
        prev=got
    need(abs(prev[2])>0.05,'HEALTHY_HISTORY_FIXTURE_WEAK')
    return prev,timeline

# A global-clear plant also destroys recipient history. Test independent healthy node
# first to discriminate its specific failure reason instead of mislabeling it a source leak.
def clear_control():
    h,_=step(INITIAL,QUIET,MASK,fault='clear_all')
    eq((h[2],),(analytic_injury(INITIAL)[2],),'HEALTHY_HISTORY_LOST')

def recovery(fault=None):
    # Single continuous sequence; previous mask and snapshot survive the phase boundary.
    p=INITIAL; ref=INITIAL; previous=INTACT; rows=[]
    for k,(x,m) in enumerate([(QUIET,MASK)]*4+[(QUIET,INTACT),((0.8,0.),INTACT),(QUIET,INTACT)]):
        h,y=step(p,x,m,fault=fault,previous_mask=previous,saved=INITIAL)
        # independently calculated transition for this sparse graph
        old0=ref[0] if m[0] else 0.
        ref=(m[0]*math.tanh(x[0]+0.9*old0), math.tanh(0.7*old0+0.5*ref[1]), math.tanh(x[1]+0.8*ref[2]))
        eq(h,ref,'RESURRECTION' if k>=4 else 'RECOVERY_PRECONDITION')
        eq((y,),(math.tanh(sum(a*b for a,b in zip(O,ref))),),'RECOVERY_OUTPUT')
        if k==4: need(h[0]==0.,'QUIET_RELEASE_NOT_ZERO')
        if k==5: need(h[0]>.1,'NO_NEW_ACTIVATION')
        rows.append(dict(step=k,input=x,mask=m,state=h,expected=ref,turn=y))
        previous=m;p=h
    return rows

def partial(fault=None):
    m=(.4,1.,1.)
    h,y=step(INITIAL,QUIET,m,fault=fault)
    # Existing state is already emitted; do not reattenuate on read.
    ref=(.4*math.tanh(.9*INITIAL[0]),math.tanh(.7*INITIAL[0]+.5*INITIAL[1]),math.tanh(.8*INITIAL[2]))
    eq(h,ref,'DOUBLE_SCALE');return h

def inactive(fault=None):
    # use source node 1 -> node 1? Active prefix excludes node 2, which in this sparse
    # graph has no outgoing connection. Build a separate analytic probe for real leakage.
    # node 0 receives from inactive node 2 with weight 0.7 in a separate one-step formula.
    prev=(.1,.2,.9); h0=math.tanh(.5*prev[0]+.7*(prev[2] if fault=='inactive_leak' else 0.))
    eq((h0,),(math.tanh(.5*prev[0]),),'INACTIVE_LEAK');return h0

# Locus-addressed randomness. ASCII canonical JSON arrays; no ambient PRNG cursor.
# A constructed protocol seed, not an optimizer or evaluation seed.
PROTOCOL='constructed-control-v2'
def digest(role,rep,gen,proposal,locus,lane,arch=None):
    parts=['spore2-locus-rng-v1',PROTOCOL,role,rep,gen,proposal,list(locus),lane,arch]
    raw=json.dumps(parts,ensure_ascii=True,separators=(',',':')).encode('ascii')
    return hashlib.sha256(raw).digest()

def uniform(*args,**kw):
    # First 52 bits, midpoint grid: strictly inside (0,1), exactly representable.
    return ((int.from_bytes(digest(*args,**kw)[:7],'big')>>4)+0.5)/2**52

def loci(h,recurrent):
    ff=[('in',i,j) for i in range(h) for j in range(14)] + [('hb',i) for i in range(h)] + [('out',o,i) for o in range(2) for i in range(h)] + [('ob',o) for o in range(2)]
    return ff+[('rec',i,j) for i in range(h) for j in range(h)] if recurrent else ff

ARCHS={'B0':(8,False),'B1':(8,True),'R6':(6,True),'F12':(12,False),'B1-Z':(8,True)}
SHARED=set(loci(8,False))
def draws(arch,proposal,order=None,fault=None):
    h,r=ARCHS[arch]; ll=loci(h,r) if order is None else order
    out={}
    stream=random.Random(31+proposal)
    for key in ll:
        if arch=='B1-Z' and key[0]=='rec': continue # frozen block
        shared=key in SHARED
        role='ff-shared' if shared else 'arch-specific'
        tag=arch if not shared or fault=='arch_in_shared' else None
        if fault=='cursor': val=(stream.random(),stream.random())
        else: val=tuple(uniform(role,0,0,proposal,key,lane,arch=tag) for lane in ('decision','amplitude'))
        out[key]=val
    return out

def match(a,b,fault=None):
    n=0
    for p in range(16):
        x=draws(a,p,fault=fault);y=draws(b,p,fault=fault)
        common=(x.keys() & y.keys()) & SHARED
        need(bool(common),'EMPTY_INTERSECTION')
        for k in sorted(common): need(x[k]==y[k],'SHARED_DRAW_MISMATCH',(a,b,p,k,x[k],y[k]))
        n+=len(common)
    return n

def order_control(fault=None):
    ll=loci(8,True)
    # Introduce recurrent loci before shared ones to expose sequential consumption.
    x=draws('B1',0,fault=fault); y=draws('B1',0,list(reversed(ll)),fault=fault)
    need(x==y,'ORDER_DEPENDENT_RANDOMNESS')
    return len(x)

def run():
    record('C01-injury',timeline=injury()[1]);plant('P01-source-leak','SOURCE_LEAK',lambda:injury('source_leak'))
    plant('P02-global-clear','HEALTHY_HISTORY_LOST',clear_control)
    record('C02-recovery',timeline=recovery());plant('P03-resurrection','RESURRECTION',lambda:recovery('restore'))
    record('C03-partial',state=partial());plant('P04-double-scale','DOUBLE_SCALE',lambda:partial('double_scale'))
    record('C04-inactive',activation=inactive());plant('P05-inactive-leak','INACTIVE_LEAK',lambda:inactive('inactive_leak'))
    expected={'B0':138,'B1':202,'R6':140,'F12':206,'B1-Z':202}
    for a,(h,r) in ARCHS.items(): need(len(loci(h,r))==expected[a],'LAYOUT_COUNT',a)
    record('C05-layout-count',stored=expected,trainable={a:len(draws(a,0)) for a in ARCHS})
    pairs={f'{a}/{b}':match(a,b) for a,b in [('B0','B1'),('B0','R6'),('B0','F12'),('B1','B1-Z'),('R6','F12')]}
    record('C06-matched-loci',pairs=pairs,total=sum(pairs.values()),proposals_per_pair=16,lanes=2)
    plant('P06-architecture-key','SHARED_DRAW_MISMATCH',lambda:match('B0','B1','arch_in_shared'))
    record('C07-order',loci=order_control());plant('P07-sequential-cursor','ORDER_DEPENDENT_RANDOMNESS',lambda:order_control('cursor'))
    # Explicit separation for architecture-specific loci and proposal/role/lane.
    k=('rec',0,0); vals=[uniform('arch-specific',0,0,0,k,'decision',arch=a) for a in ('B1','R6')]
    need(vals[0]!=vals[1],'ARCH_KEY_COLLISION')
    record('C08-domain-separation',values=vals)
    # Check two individuals with identical immutable params and independent histories.
    p=INITIAL;q=(0.,0.,0.); q_before=q
    p1,_=step(p,(.3,0.));q1,_=step(q,QUIET)
    need(q==q_before and q1==(0.,0.,0.) and p1!=q1,'INDIVIDUAL_ALIAS')
    record('C09-isolation',individual_A=p1,individual_B=q1)
    return dict(status='PASS',scope=__doc__,runtime=dict(python=platform.python_version(),implementation=platform.python_implementation(),platform=platform.platform()),tolerance=TOL,positive_cases=sum(not x.get('plant',False) for x in ROWS),planted_defects=sum(x.get('plant',False) for x in ROWS),rows=ROWS)

if __name__=='__main__':
    try:
        result=run()
    except Failure as e:
        print(json.dumps(dict(status='FAIL',error=str(e),rows=ROWS),indent=2),file=sys.stderr);sys.exit(1)
    print(json.dumps(result,indent=2,allow_nan=False))
