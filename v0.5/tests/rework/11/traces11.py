from audit11 import *
traces=json.loads(gzip.decompress((HERE/'../14/paths.json.gz').read_bytes()))
fixed={r['id']:r['entry'] for r in read('../../../验收/主路返工/基线/remaining') if r['reason']=='最近候选穿越受限道路'}
paths={r['id']:LineString(r['path']) for r in traces if r['id'] in fixed and r['from']==[16.7,8.06]}
assert len(paths)==149 and all(list(g.coords[-1])==fixed[i] for i,g in paths.items())
report=[]
for d in read('../../../expansion/world/layers5'):
 if not d['id'].startswith('network:rw11-'):continue
 deck=LineString(d['deck']);buffer=deck.buffer(.015)
 used=[i for i,g in paths.items() if g.intersection(buffer).length>deck.length-.03]
 print(d['id'],len(used),'of',len(d['streetIds']))
 report.append(dict(id=d['id'],length=deck.length,usedBy=used))
save('upperRoutes',report)
