"""Check the proposed visible paths against every new density-model rectangle."""
from pathlib import Path
import json,math,sys
from shapely import Polygon,LineString,STRtree
here=Path(__file__).resolve().parent
read=lambda n:json.loads((here/(n+'.json')).read_text(encoding='utf8'))
draft=sys.argv[1] if len(sys.argv)>1 else 'density'
buildings=[b for c in read('../poi/region5/'+draft+'/corridors') for b in c['buildings'] if b['id'].startswith('q5-d-')]
def rect(b):
 c,s=math.cos(b['yaw']),math.sin(b['yaw'])
 return Polygon([(b['x']+c*u+s*v,b['z']-s*u+c*v) for u,v in [(-b['w']/2,-b['d']/2),(b['w']/2,-b['d']/2),(b['w']/2,b['d']/2),(-b['w']/2,b['d']/2)]])
m=STRtree([rect(b) for b in buildings])
paths={r['id']:r for r in read('combined')+read('../../src/roadRouterLinks')}
issues=[]
for r in paths.values():
 line=LineString(r['points'])
 for i in m.query(line,predicate='dwithin',distance=1.25):
  issues.append(dict(id=buildings[i]['id'],road=r['id'],clearance=round(line.distance(m.geometries[i]),3)))
print(len(buildings),len(paths),issues)
(here/(draft+'Check.json')).write_text(json.dumps(dict(count=len(buildings),paths=len(paths),issues=issues),indent=1),encoding='utf8')
