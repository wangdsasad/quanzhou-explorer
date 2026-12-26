from pathlib import Path
from shapely import Point,STRtree,linestrings
import json,gzip
here=Path(__file__).resolve().parent
data=json.loads(gzip.decompress((here/'current.json.gz').read_bytes()))
roads=json.loads((here/'../../../src/roadRouterLinks.json').read_text(encoding='utf8'))[205:]
groups=[g for g,a,b in data['pieces']]
tree=STRtree(linestrings([[a,b] for g,a,b in data['pieces']]))
byId={r['id']:r['g'] for r in data['targets']}
seen={-1}
rows=[]
for r in roads:
 ends=[]
 for v in [r['points'][0],r['points'][-1]]:
  p=Point(v);near=tree.nearest(p)
  ends.append(dict(g=groups[near],d=round(tree.geometries[near].distance(p),3)))
 rows.append(dict(id=r['id'],ends=ends,targets=sorted({byId[t] for t in r['streetIds']})))
for i in range(len(roads)):
 for row in rows:
  if row['id'].startswith('network:rw14'):continue
  a,b=row['ends']
  if a['g'] in seen and a['d']<3:seen.add(b['g'])
  if b['g'] in seen and b['d']<3:seen.add(a['g'])
unseen=[r for r in rows if not set(r['targets'])<=seen or any(p['d']>1 for p in r['ends'])]
print('main groups',len(seen),'not attached under simple projection',len(unseen))
for r in unseen[:20]:print(r)
(here/'union.json').write_text(json.dumps(rows,ensure_ascii=False,indent=1),encoding='utf8')

