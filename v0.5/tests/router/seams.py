"""Find road end gaps in geometry exported by topology.mjs --segments."""
from pathlib import Path
import json
from shapely import LineString,STRtree,MultiLineString,Point,Polygon,unary_union
from shapely.ops import nearest_points
from collections import defaultdict
here=Path(__file__).resolve().parent
def read(s):return json.loads((here/s).read_text(encoding='utf-8-sig'))
lines=defaultdict(list)
for g,a,b in read('segments.tmp.json'):lines[g].append([a,b])
base=read('../../expansion/region5/base.json')
meta=read('../../expansion/region5/roadMeta.json')
source=[LineString(r[3]) for r in base['roads']]
src=STRtree(source)
water=[Polygon(p[0],p[1:]).buffer(0) for p in base['water']]
wet=STRtree(water)
main=STRtree([LineString(p) for p in lines[-1]])
out=[]
def tag(i):
 r=meta[i];return [r['wayId'],r['name'],r['highway'],r['walkable'],r['bridge'],r['layer']]
for group in read('topology-survey.json')['gaps']:
 g=group['g']
 candidates=[]
 for p in lines[g]:
  l=LineString(p)
  idx=main.nearest(l)
  a,b=nearest_points(l,main.geometries[idx]);d=a.distance(b)
  candidates.append((d,a.coords[0],b.coords[0]))
 result=[]
 for d,a,b in sorted(candidates):
  if any(Point(a).distance(Point(r['a']))<40 for r in result):continue
  cross=LineString([a,b])
  rivers=[i for i in wet.query(cross,predicate='intersects')]
  other=[tag(i) for i in src.query(cross,predicate='dwithin',distance=.5)]
  row=dict(a=a,b=b,d=d,wet=sum(cross.intersection(water[i]).length for i in rivers),roads=other)
  result.append(row)
  if len(result)<=3:print(g,round(d),[round(x) for x in a],[round(x) for x in b],round(row['wet']),[(r[0],r[1],r[2]) for r in other[:6]])
  if len(result)>=15:break
 out.append(dict(group=g,targets=group['targets'],candidates=result))
(here/'seams.json').write_text(json.dumps(out,ensure_ascii=False,indent=1),encoding='utf8')
