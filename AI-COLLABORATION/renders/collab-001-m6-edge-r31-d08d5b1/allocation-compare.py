import json,pathlib,sys
def read(p):return json.loads(p.read_text(encoding='utf-8-sig'))
old,new=(pathlib.Path(p) for p in sys.argv[1:]); results={}
for name in ('forest','grass','fungus','mixed','zero'):
 a,b=(read(p/(name+'.json')) for p in (old,new))
 def alloc(x):
  return {t['tile']['key']:sorted(v['representationId'] for v in t['tile']['instances']) for t in x['tiles']}
 results[name]={'beforeCount':a['live']['instances'],'afterCount':b['live']['instances'],
  'sameAllocationByKey':alloc(a)==alloc(b),'sameOwnerMasks':{t['tile']['key']:t['tile']['holes'] for t in a['tiles']}=={t['tile']['key']:t['tile']['holes'] for t in b['tiles']}}
print(json.dumps(results,indent=2))
