from pathlib import Path
from collections import defaultdict
from shapely import LineString,Point,Polygon,STRtree,unary_union,shortest_line,distance,intersects,prepare
import json,numpy as np
root=Path(__file__).resolve().parent
read=lambda p:json.loads((root/p).read_text(encoding='utf-8-sig'))
edges=defaultdict(list)
for i,a,b in read('land.tmp.json'):edges[i].append(LineString([a,b]))
base=read('../../expansion/region5/base.json')
water=[Polygon(p[0],p[1:]).buffer(0) for p in base['water']]
meta=read('../../expansion/region5/roadMeta.json')
roads=STRtree([LineString(r[3]) for r in base['roads']])
barriers=STRtree(water+[r.buffer(base['roads'][i][0]/2+.65,cap_style='flat') for i,r in enumerate(roads.geometries) if not meta[i]['walkable'] and not meta[i]['bridge'] and not meta[i]['tunnel']])
edgeMap=STRtree([r for vs in edges.values() for r in vs])
groupMap=np.array([k for k,vs in edges.items() for r in vs])
def search(g,targets,limit):
 a=np.array(edges[g]);qa,qb=edgeMap.query(a,predicate='dwithin',distance=limit)
 filt=np.isin(groupMap[qb],targets)
 qa,qb=qa[filt],qb[filt]
 if not len(qa):return []
 d=distance(a[qa],edgeMap.geometries[qb]);order=d.argsort()
 out=[]
 for low in range(0,len(order),600):
  idx=order[low:low+600];p=shortest_line(a[qa[idx]],edgeMap.geometries[qb[idx]])
  ok=np.ones(len(idx),bool)
  ok[barriers.query(p,predicate='intersects')[0]]=False
  for k in ok.nonzero()[0]:
   start,end=p[k].coords
   if any(Point(start).distance(Point(r['a']))<18 for r in out):continue
   wayIds=[meta[i]['wayId'] for i in roads.query(p[k],predicate='dwithin',distance=.06)]
   out.append(dict(a=start,b=end,d=p[k].length,ways=wayIds,h=int(groupMap[qb[idx[k]]])))
   if len(out)>=5:return out
 return out
out=[]
for g,targets,limit in [(540,[-1],1100),(541,[-1],850),(548,[540],1200),(553,[-1,618,541],1500),(618,[-1],600),(559,[541],400),(559,[540],400),(562,[540],400)]:
 opt=search(g,targets,limit)
 print(g,len(edges[g]),[(v['h'],round(v['d']),list(map(round,v['a'])),v['ways']) for v in opt[:2]],flush=True)
 out.append(dict(g=g,to=targets,candidates=opt))
(root/'dry.json').write_text(json.dumps(out,indent=1),encoding='utf8')
