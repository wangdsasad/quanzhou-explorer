from shore import *
from shapely import prepare,shortest_line,linestrings,distance
import numpy as np
mesh=json.loads(gzip.decompress((root/'current.json.gz').read_bytes()))
water=mapped();sea=ocean()
sea=max(sea.geoms,key=lambda a:a.area)
mappedWater=read('../../../expansion/region5/base.json')['water']+read('../../../expansion/geo/base.json')['water']
wet=union_all([Polygon(w[0],w[1:]).buffer(0) for w in mappedWater],grid_size=.001)
denied=STRtree([LineString(p).buffer(w/2+.65,cap_style='flat') for w,_,_,p in mesh['denied'] if len(p)>1])
result=[]
for k,p in ships.items():
 g=503 if k=='shijing' else 477
 hole=next(Polygon(r) for r in sea.interiors if Polygon(r).covers(p))
 basin=max([r for r in water.geoms if r.distance(p)<200],key=lambda r:r.area)
 navigable=basin.intersection(wet).intersection(sea).buffer(-4.8)
 nav=max(navigable.geoms if hasattr(navigable,'geoms') else [navigable],key=lambda r:r.area)
 print(k,'sea: ',nav.bounds,'island dist',nav.distance(p),hole.bounds,flush=True)
 print('main shore',p.distance(sea.exterior))
 from shapely import to_geojson
 (root/(k+'-sea.json')).write_text(to_geojson(nav),encoding='utf8')
 prepare(nav);prepare(wet)
 def choices(island):
  group=g if island else -1
  shore=hole.exterior if island else sea.exterior
  r=20000 if not island else 1000
  samples=[LineString([a,b]) for i,a,b in mesh['pieces'] if i==group and math.dist(a,p.coords[0])<r]
  coast=shore.intersection(p.buffer(r+400))
  idx=STRtree(samples)
  hits=idx.query(coast,predicate='dwithin',distance=400 if island else 180)
  print('candidate',island,len(hits))
  out=[]
  for i in hits:
   l=samples[i]
   for t in [0,.5,1]:
    a=l.interpolate(t,normalized=True)
    at=nearest_points(a,coast)[1]
    if a.distance(at)>(240 if island else 100) or a.distance(at)<1.45:continue
    target=nearest_points(at,nav)[1]
    if at.distance(target)>8:continue
    path=LineString([a,target])
    # Dock landing is 1.6 metres inland. Boat centre lies 5 metres out.
    land=path.interpolate(-6.5)
    if wet.covers(land) or wet.distance(land)<1.1:continue
    line=LineString([a,land])
    if line.length<.1 or line.intersects(wet) or len(denied.query(line,predicate='intersects')):continue
    if path.intersection(wet).length>6:continue
    out.append(dict(start=a.coords[0],land=land.coords[0],boat=target.coords[0],d=line.length,cost=line.length*10+p.distance(target)))
  chosen=[]
  for q in sorted(out,key=lambda r:r['cost']):
   if any(math.dist(q['land'],t['land'])<(3 if island else 30) for t in chosen):continue
   chosen.append(q)
   if len(chosen)>=50:break
  print('kept',len(chosen),chosen[:2])
  return chosen
 a,b=choices(False),choices(True)
 result.append(dict(id=k,main=a,island=b,ring=list(hole.exterior.coords)))
(root/'docks.json').write_text(json.dumps(result,indent=1),encoding='utf8')

