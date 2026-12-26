"""Rank dry connections between mapped road components. No scene edits."""
import json,math
from pathlib import Path
from collections import defaultdict
from shapely import LineString,Point,Polygon,STRtree
from shapely.ops import nearest_points
root=Path(__file__).resolve().parent
read=lambda p:json.loads((root/p).read_text(encoding='utf-8-sig'))
edges=defaultdict(list)
for i,a,b in read('land.tmp.json'):edges[i].append(LineString([a,b]))
water=STRtree([Polygon(p[0],p[1:]).buffer(0) for p in read('../../expansion/region5/base.json')['water']])
roads=STRtree([LineString(r[3]) for r in read('../../expansion/region5/base.json')['roads']])
meta=read('../../expansion/region5/roadMeta.json')
groups=sorted(edges,key=lambda i:-len(edges[i]))[:20]
trees={i:STRtree(edges[i]) for i in groups}
answers=[]
for gi,g in enumerate(groups):
 for h in groups[:gi]:
  if g!=-1 and h!=-1 and gi>10 and len(edges[h])<500:continue
  candidates=[]
  for line in edges[g]:
   near=trees[h].nearest(line)
   other=edges[h][near]
   if line.distance(other)>900:continue
   a,b=nearest_points(line,other)
   candidates.append((a.distance(b),tuple(a.coords[0]),tuple(b.coords[0])))
  selected=[]
  for d,a,b in sorted(candidates):
   if any(math.dist(a,v['a'])<30 for v in selected):continue
   cross=LineString([a,b])
   wet=sum(water.geometries[k].intersection(cross).length for k in water.query(cross,predicate='intersects'))
   touched=[meta[k] for k in roads.query(cross,predicate='dwithin',distance=.02)]
   no=[v['wayId'] for v in touched if not v['walkable'] and not v['bridge'] and not v['tunnel']]
   selected.append(dict(a=a,b=b,d=d,wet=wet,no=no,ways=[v['wayId'] for v in touched]))
   if len(selected)==15:break
  if selected:
   best=min(selected,key=lambda r:(bool(r['wet']),len(r['no']),r['d']))
   print(g,len(edges[g]),'to',h,len(edges[h]),'shortest',round(selected[0]['d'],1),'best',round(best['d'],1),'wet',round(best['wet'],1),'blocked',best['no'][:3],'a',list(map(round,best['a'])))
   answers.append(dict(g=g,h=h,selected=selected))
(root/'paired.json').write_text(json.dumps(answers,indent=1),encoding='utf8')
