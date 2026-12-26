import gzip
from pathlib import Path
import math,json
from shapely import STRtree,Polygon,LineString,shortest_line,unary_union
here=Path(__file__).resolve().parent
read=lambda n:json.loads((here/(n+'.json')).read_text(encoding='utf8'))
raw=json.loads(gzip.decompress((here/'first/surfaces.json.gz').read_bytes()))
wet=STRtree([Polygon(w[0],w[1:]).buffer(0) for n in ['../../expansion/geo/base','../../expansion/region5/base','../../public/region'] for w in read(n)['water']])
blocked=STRtree([LineString(p).buffer(w/2+.65,cap_style='flat') for w,_,_,p in raw['denied'] if len(p)>=2])
details={r['id']:r for r in read('staged-details')}
out=[]
for r in read('combined'):
 line=LineString(r['points'])
 if wet.geometries[wet.nearest(line)].distance(line)>.7:continue
 group=details[r['id']]
 g=group['g'];h=group['h']
 x,z=line.centroid.coords[0]
 mask=unary_union([wet.geometries[i] for i in wet.query(line,predicate='dwithin',distance=200)]).buffer(1.2)
 def nearby(k):
  pieces=[]
  for j,a,b in raw['pieces']:
   if j!=k or math.dist(a,(x,z))>260:continue
   road=LineString([a,b])
   cut=road.difference(mask)
   if cut.length<.1:continue
   pieces.extend(list(cut.geoms) if hasattr(cut,'geoms') else [cut])
  return pieces
 choices=[]
 for a in nearby(g):
  for b in nearby(h):
   part=shortest_line(a,b)
   if part.length>135 or part.length<1 or len(blocked.query(part,predicate='intersects')):continue
   u,v=part.coords
   choices.append((part.length+part.intersection(mask).length*2,u,v))
 use=[]
 for d,a,b in sorted(choices):
  if any(math.dist(a,t['a'])<1 and math.dist(b,t['b'])<1 for t in use):continue
  use.append(dict(a=a,b=b,d=d))
  if len(use)>=16:break
 out.append(dict(row=r,candidates=use))
 print(g,h,r['id'],len(use),use[:1])
(here/'fitCandidates.json').write_text(json.dumps(out,ensure_ascii=False),encoding='utf8')
