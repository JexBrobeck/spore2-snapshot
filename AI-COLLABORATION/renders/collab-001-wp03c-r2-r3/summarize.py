import json,statistics,pathlib,sys
p=pathlib.Path(sys.argv[1]); out={}
for f in sorted([*p.glob('r[23]-*.json'),*p.glob('attribution-*.json')]):
 row=json.loads(f.read_text(encoding='utf-8-sig'))['runs'][0]; b=row['bench']; a=row['fauna']['animation']
 item={'commit':row['commit'],'renderer':row['renderer'],'query':row['query'],'intervals':b['frames'],
 'medianMs':b['medianFrameMs'],'p95Ms':b['p95FrameMs'],'maxMs':b['worstFrameMs'],'trisMax':b['trisMax'],
 'callsMax':b['callsMax'],'residentTiles':b['residentTiles'],'finalAnim':a}
 if 'auditFrames' in b:
  raw=b['auditFrames']; fvalues=sorted(r['frameMs'] for r in raw)
  item['p99Ms']=fvalues[int(len(fvalues)*.99)]
  item['longFrames']={str(threshold):sum(v>threshold for v in fvalues) for threshold in (33,50,100)}
  item['cpuMedians']={k:round(statistics.median(r.get(k,0) for r in raw),3) for k in sorted(set().union(*(r for r in raw))) if k!='frameMs'}
 out[f.stem]=item
print(json.dumps(out,indent=2))
