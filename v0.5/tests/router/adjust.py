"""Check the full width, not just a centreline, before adjusting five approaches."""
import gzip
from pathlib import Path
import math,json,sys
from shapely import Polygon,LineString,STRtree
here=Path(__file__).resolve().parent
read=lambda n:json.loads((here/(n+'.json')).read_text(encoding='utf8'))
water=STRtree([Polygon(p[0],p[1:]).buffer(0) for n in ['../../expansion/geo/base','../../expansion/region5/base','../../public/region'] for p in read(n)['water']])
restricted=STRtree([LineString(p).buffer(w/2+.65,cap_style='flat') for w,_,_,p in json.loads(gzip.decompress((here/'first/surfaces.json.gz').read_bytes()))['denied'] if len(p)>=2])
fitted={r['id']:r for r in read('fit')}
assert len(fitted)==5
for r in fitted.values():
 g=LineString(r['points'])
 d=water.geometries[water.nearest(g)].distance(g)
 print(r['id'],round(g.length,2),'shore clearance',round(d,3))
 assert d>.7 and len(restricted.query(g,predicate='intersects'))==0 and g.length<=135
if '--write' in sys.argv:
 tests=read('fit-links')
 assert len(tests)==5
 assert all(t['walk']['ok'] for t in read('fit-fit'))
 for t in tests:
  r=fitted[t['id']]
  assert t['walk']['ok'] and t['reverse']['ok'] and t['link']['ok']
  assert t['target']==r['points'][0] and t['reverseTarget']==r['points'][-1]
  assert abs(LineString(r['points']).length-t['link']['metres'])<1e-6
 current=read('../../src/roadRouterLinks')
 assert len(current)==205 and {r['id'] for r in current[36:]}>=fitted.keys()
 for r in current:
  if r['id'] in fitted:
   fix=fitted[r['id']]
   assert r['streetIds']==fix['streetIds']
   r['points']=fix['points']
 path=here/'../../src/roadRouterLinks.json'
 path.write_text(json.dumps(current,ensure_ascii=False,indent=1)+'\n',encoding='utf8',newline='\n')

