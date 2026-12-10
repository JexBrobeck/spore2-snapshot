#!/usr/bin/env python3
"""Independent mathematical controls for proposed cognition research.
Not a game evaluator, biological model, qualification run, or training benchmark.
Python standard library only. Run: python known_answer_fixtures.py
"""
import math
import json
import platform
from dataclasses import dataclass
from itertools import permutations, product

@dataclass(frozen=True)
class Brain:
    w: tuple
    b: tuple
    r: tuple
    o: tuple
    bias: float = 0.0

    def step(self, inp, prev, mask=None):
        n = len(self.b)
        mask = (1.0,) * n if mask is None else mask
        h = tuple(mask[i] * math.tanh(self.b[i] + sum(w*x for w,x in zip(self.w[i],inp)) +
                          sum(self.r[i][j] * (prev[j] if mask[j] else 0.0) for j in range(n)))
                  for i in range(n))
        return math.tanh(self.bias + sum(w*x for w,x in zip(self.o,h))), h

    def reorder(self, order):
        # Reorder incoming rows, biases, both recurrent axes, and output columns together.
        return Brain(tuple(self.w[i] for i in order), tuple(self.b[i] for i in order),
                     tuple(tuple(self.r[i][j] for j in order) for i in order),
                     tuple(self.o[i] for i in order), self.bias)

def avg(a,b):
    v=lambda x,y: tuple((u+w)/2 for u,w in zip(x,y))
    m=lambda x,y: tuple(v(u,w) for u,w in zip(x,y))
    return Brain(m(a.w,b.w),v(a.b,b.b),m(a.r,b.r),v(a.o,b.o),(a.bias+b.bias)/2)

def check_equal(a,b,tol=1e-12):
    assert abs(a-b) <= tol, (a,b)

# A1: Balanced two-history delayed choice; no body motion or score feedback.
# Two sensory channels: cue and external trace. Neither differs at choice in the no-trace condition.
def choice(cue, delay, rec, external_trace=False, clear=False, lesion=False):
    brain=Brain(((1.0,1.0),),(0.,),((rec,),),(2.,))
    prev=(0.,)
    prev=brain.step((float(cue),0.),prev)[1]
    for i in range(delay):
        _,prev=brain.step((0.,0.),prev,(0.,) if lesion and i==0 else None)
    if clear: prev=(0.,)
    inp=(0.,float(cue) if external_trace else 0.)
    out,prev=brain.step(inp,prev)
    return inp,out

def run():
    rows=[]
    for delay in (1,4,16,64):
        cases=[('FF_no_trace',0.,False,False,False,0),('RNN_no_trace',2.,False,False,False,1),
               ('FF_external_trace',0.,True,False,False,1),('RNN_reset',2.,False,True,False,0),
               ('RNN_lesion_then_recover',2.,False,False,True,0)]
        for label,rec,trace,reset,lesion,success in cases:
            vals=[choice(c,delay,rec,trace,reset,lesion) for c in (-1,1)]
            if not trace: assert vals[0][0]==vals[1][0]
            score=sum((v[1]*c)>0 for c,v in zip((-1,1),vals))
            assert score==2*success
            rows.append(dict(task='cue',delay=delay,control=label,choice_inputs=[v[0] for v in vals],outputs=[v[1] for v in vals],correct=score,total=2))
    # A2: Known equivalent parents in differently ordered hidden slots.
    a=Brain(((1.,0.),(0.,1.)),(0.,0.),((0.,0.),(0.,0.)),(1.,-1.))
    b=a.reorder((1,0)); naive=avg(a,b); aligned=avg(a,b.reorder((1,0)))
    for x in product((-1.,0.,1.),repeat=2):
        ya=a.step(x,(0.,0.))[0]; yb=b.step(x,(0.,0.))[0]
        yn=naive.step(x,(0.,0.))[0]; yc=aligned.step(x,(0.,0.))[0]
        check_equal(ya,yb);check_equal(ya,yc);check_equal(yn,0.)
        rows.append(dict(task='crossover',inputs=x,parent_a=ya,parent_b=yb,naive=yn,aligned=yc))
    assert abs(a.step((1.,0.),(0.,0.))[0])>0.6
    # A3: A genuinely recurrent network; coordinate permutation invariance over a sequence.
    base=Brain(((0.8,-0.4),(0.2,0.9),(-0.6,0.7)),(0.1,-0.2,0.05),
               ((0.6,0.2,-0.1),(-0.1,0.5,0.3),(0.25,-0.3,0.4)),(0.9,-0.5,0.4))
    seq=[(0.7,-0.2),(0.0,0.0),(0.1,0.9),(-0.7,0.0),(0.,0.)]
    for p in permutations(range(3)):
        perm=base.reorder(p); state=(0.2,-0.3,0.1); state_p=tuple(state[i] for i in p)
        for k,x in enumerate(seq):
            mask=(1.,0.,0.5) if k>=2 else (1.,1.,1.)
            y,state=base.step(x,state,mask)
            yp,state_p=perm.step(x,state_p,tuple(mask[i] for i in p))
            check_equal(y,yp)
            for j,i in enumerate(p): check_equal(state[i],state_p[j])
        rows.append(dict(task='recurrent_permutation',order=p,steps=len(seq),final_output=y,permuted_output=yp))
    return {'scope':'constructed mathematical fixtures only', 'python':platform.python_version(), 'rows':rows,
            'checks':{'cue_conditions':20,'cue_choices':40,'crossover_inputs':9,'recurrent_permutations':6,'recurrent_steps':30},'status':'PASS'}

if __name__=='__main__':
    print(json.dumps(run(),indent=2,allow_nan=False))
