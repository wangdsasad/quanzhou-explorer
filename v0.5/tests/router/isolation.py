"""Do not conflate isolation by the sea with a missing sidewalk or an unmodelled crossing."""
import json
import gzip
from pathlib import Path
import numpy as np
from shapely import STRtree,Point,Polygon,LineString,linestrings,shortest_line
here=Path(__file__).resolve().parent
read=lambda n:json.loads((here/(n+'.json')).read_text(encoding='utf8'))
# Island status is checked separately in islands.py against untiled coastlines.
network=json.loads(gzip.decompress((here/'first/surfaces.json.gz').read_bytes()))
segments=linestrings(np.array([[a,b] for _,a,b in network['pieces']]))
labels=np.array([g for g,a,b in network['pieces']])
reached=set([-1]+[r['g'] for r in read('staged-details')])
main=STRtree(segments[np.isin(labels,list(reached))])
barriers=STRtree([LineString(p).buffer(w/2+.65,cap_style='flat') for w,_,_,p in network['denied'] if len(p)>=2])
water=STRtree([Polygon(w[0],w[1:]).buffer(0) for n in ['../../expansion/geo/base','../../expansion/region5/base'] for w in read(n)['water']])
roads=read('../../expansion/region5/base')['roads']
metadata=read('../../expansion/region5/roadMeta')
index=STRtree([LineString(p) for w,k,b,p in roads])
extra={r['id'] for r in read('extra') if not r['walk']['ok']}
out=[]
for row in sorted(read('notLinked'),key=lambda g:-len(g['targets'])):
 g=row['g']
 valid=segments[labels==g]
 if not len(valid):continue
 toward=main.nearest(valid)
 lines=shortest_line(valid,main.geometries[toward])
 l=min(lines,key=lambda x:x.length)
 touched=[metadata[i] for i in index.query(l,predicate='dwithin',distance=1)]
 p=dict(g=g,towns=row['towns'],count=len(row['targets']),d=round(l.length,2),wet=bool(len(water.query(l,predicate='intersects'))),
  restricted=bool(len(barriers.query(l,predicate='intersects'))),points=list(l.coords),roads=[(m['wayId'],m['highway'],m.get('oneway'),m['name']) for m in touched])
 if p['count']>=5 or set(row['targets'])&extra:print(g,p['towns'],p['count'],p['d'],p['wet'],p['restricted'],p['roads'][:4])
 out.append(p)
(here/'isolation.json').write_text(json.dumps(out,indent=1,ensure_ascii=False),encoding='utf8')

