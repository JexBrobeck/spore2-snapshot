"""Offline evidence visualization; not the game renderer. Requires matplotlib."""
from pathlib import Path
import json
import matplotlib.pyplot as plt
from matplotlib.patches import Rectangle, Patch
from matplotlib.colors import ListedColormap
import numpy as np
root=Path(__file__).resolve().parent.parent
ex=json.loads((root/'evidence/settlement-plans.json').read_text()); t=ex['terrain']; W,H=t['width'],t['height']; step=t['step']
fig,axes=plt.subplots(1,2,figsize=(12.5,6.4),facecolor='#f5f6f2')
base=np.array([1 if wet else 2 if e>5 else 0 for e,wet in zip(t['elevation'],t['water'])]).reshape(H,W)
first_ids={p['id'] for p in ex['first']['parcels']};first_roads=set(ex['first']['roads'])
for ax,label,s in zip(axes,['Phase 1 · 16 parcels','Phase 2 · 44 parcels'],[ex['first'],ex['second']]):
 ax.imshow(base,cmap=ListedColormap(['#e7edd8','#8cb8cf','#c6c9b9']),vmin=0,vmax=2,origin='lower',extent=(0,W*step,0,H*step),interpolation='nearest')
 for k in s['roads']:
  ax.add_patch(Rectangle(((k%W)*step,(k//W)*step),step,step,color='#aaa18e' if k in first_roads else '#cfc4ad',lw=0))
 for p in s['parcels']:
  b=p['box'];old=p['id'] in first_ids;house=p['kind']=='house';color=('#9d5537' if old else '#db9165') if house else ('#567b39' if old else '#9abb5d')
  ax.add_patch(Rectangle((b['x']*step,b['y']*step),b['w']*step,b['h']*step,facecolor=color,edgecolor='#4c5246',lw=.55,hatch='///' if not house else None))
 rootk=s['root'];ax.plot((rootk%W+.5)*step,(rootk//W+.5)*step,'o',markersize=4,color='#263238')
 ax.set_title(label,fontsize=15,loc='left',fontweight='bold');ax.set_xlabel('Local east coordinate (m)');ax.set_ylabel('Local north coordinate (m)');ax.set_aspect('equal');ax.set_xlim(0,W*step);ax.set_ylim(0,H*step);ax.set_xticks([0,40,80,120,160]);ax.set_yticks([0,40,80,120]);ax.spines[:].set_visible(False)
fig.suptitle('WORLD-PERSISTENCE-001 R3 | Measured incremental plans',fontsize=17,fontweight='bold',x=.06,ha='left',y=.97)
fig.text(.06,.915,'Synthetic 160 × 144 m river valley • previous plots and roads remain in place',fontsize=11,color='#4f5953')
legend=[Patch(color='#9d5537',label='Earlier building site'),Patch(color='#db9165',label='New building site'),Patch(facecolor='#567b39',hatch='///',label='Earlier farm'),Patch(facecolor='#9abb5d',hatch='///',label='New farm'),Patch(color='#aaa18e',label='Road'),Patch(color='#8cb8cf',label='Water'),Patch(color='#c6c9b9',label='Steep ground')]
fig.legend(handles=legend,loc='lower center',ncol=4,frameon=False,fontsize=10,bbox_to_anchor=(.5,.025));fig.subplots_adjust(left=.075,right=.97,top=.84,bottom=.20,wspace=.24)
fig.savefig(root/'evidence/settlement-map.png',dpi=150,bbox_inches='tight',facecolor=fig.get_facecolor());plt.close(fig)
