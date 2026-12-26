"""Read-only cross-check of in-game infill, 17-group polygons and walked links."""
import json,math,statistics,sys
sys.stdout.reconfigure(encoding="utf-8")
from collections import Counter
from pathlib import Path
from shapely import Polygon,STRtree
here=Path(__file__).parent
root=here.parents[1]
def read(p):
 return json.loads((root/p).read_text(encoding='utf-8-sig'))
west=read('public/west.json')
houses=dict(zip(west['seedIds'],west['houses']))
for c in read('tests/roof/oldCity.json')['changes']:
 if 'to' in c:houses[c['seed']]=c['to']
 else:houses.pop(c['seed'])
raw=read('expansion/world/sceneGeometry.json')
geo={b['id']:Polygon(b['ring']).buffer(0) for b in raw['buildings']}
actual=read('tests/roof/site-photos/buildings.json')
ledger=read('tests/roof/parcelLedger.json')
links=read('expansion/world/buildingLinks.json')
replay={r['id']:r for r in actual['visits']}
live={r['id']:r for r in links}
assert len(ledger)==len(replay)==148
assert sum(k.startswith('front:') for k in geo)==31
placements=read('src/oldCityParcels.json')
assert len(placements)==492
distances=[]
maxError=0
arcades=0
for seed,px,pz,x,z in placements:
 X,Z,w,d,a,k=houses[seed]
 assert math.hypot(px-X,pz-Z)<.001 and k<100
 inset=1.35 if k==2 else 0
 arcades+=int(k==2)
 c,s=math.cos(a),math.sin(a)
 ring=Polygon([(x+i*c-j*s,z+i*s+j*c) for i,j in [(-w/2,-d/2),(w/2,-d/2),(w/2,d/2-inset),(-w/2,d/2-inset)]])
 error=ring.hausdorff_distance(geo['west-house:'+str(seed)])
 assert error<.001,(seed,error)
 maxError=max(error,maxError)
 distances.append(math.hypot(px-x,pz-z))
old=[v for k,v in geo.items() if k.startswith('west-house:')]
ix=STRtree(old)
hits=[]
for r in ledger:
 k=r['id']
 assert k in geo and k in live and k in replay
 assert not replay[k]['failures']
 assert replay[k]['path']==live[k]['path'],k
 for i in ix.query(geo[k],predicate='intersects'):
  if geo[k].intersection(old[i]).area>.000001:hits.append(k)
assert not hits,hits
print('mapped',len(old),'fixed',len(placements),'arcades',arcades,'maximum error m',maxError,'median/max displacement m',statistics.median(distances),max(distances))
print('crossings',hits,'visits',len(replay),Counter(r['kind'] for r in ledger),'samples',sum(r['samples'] for r in replay.values()))
