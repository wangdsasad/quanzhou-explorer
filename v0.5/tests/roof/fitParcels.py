"""Derive old-town infill placements from the baseline and rendered polygons.
Generate a new candidate from the current exported geometry and links.
Requires NumPy and Shapely 2.1+. Use verifyParcels.py to check the current fit.
"""
from pathlib import Path
from shapely import Polygon,Point,LineString,STRtree,box
from math import sin,cos,hypot
import csv,json,sys
sys.stdout.reconfigure(encoding='utf-8')
here=Path(__file__).parent
raw=lambda p:json.loads(Path(p).read_text(encoding='utf-8-sig'))
rows=[r for r in csv.DictReader(open('验收/通行返工/基线/未验证通行楼栋.csv',encoding='utf-8-sig')) if 'city' in r['阻挡来源']]
west=raw('public/west.json')
houses=dict(zip(west['seedIds'],west['houses']))
original=raw('tests/roof/oldCity.json')
for c in original['changes']:
 if 'to' in c:houses[c['seed']]=c['to']
 else:houses.pop(c['seed'])
scene=raw('expansion/world/sceneGeometry.json')
real={b['id']:Polygon(b['ring']).buffer(0) for b in scene['buildings'] if not b['id'].startswith('west-house:')}
def rectangle(h,front=False):
 x,z,w,d,a,k=h;c=cos(a);s=sin(a)
 return Polygon([(x+c*i-s*j,z+s*i+c*j) for i,j in [(-w/2,-d/2),(w/2,-d/2),(w/2,d/2+front),(-w/2,d/2+front)]])
def stall(seed,h):
 x,z,w,d,a,k=h;c=cos(a);s=sin(a)
 if seed%3==0 and k<=3 and k!=2:return [x+c*(w/2-1.42)-s*(d/2+.57),z+s*(w/2-1.42)+c*(d/2+.57),1.65,.85,a,k]
mapping={tuple(round(u,3) for u in v[:4]):i for i,h in houses.items() for v in (h,stall(i,h)) if v}
targets={r['ID']:real[r['ID']] for r in rows}
index=STRtree(list(targets.values()))
old={i:rectangle(h,1.1 if stall(i,h) else 0) for i,h in houses.items()}
ids=set()
for r in rows:
 seeds=set()
 for block in json.loads(r['阻挡来源']):
  if block[0]!='city':continue
  match=mapping.get(tuple(round(u,3) for u in block[1:]))
  if match is None: print('no match',block)
  else:seeds.add(match)
 r['seeds']=sorted(seeds)
 ids.update(seeds)
additional={i for i,h in old.items() if index.query(h,predicate='intersects').size and i not in ids}
print('targets',len(targets),'blockers',len(ids),'other overlapping',len(additional),'protected',[(i,houses[i]) for i in ids|additional if houses[i][5]>=100 or hypot(*houses[i][:2])<40])
print('overlap on primary',sum(index.query(old[i],predicate='intersects').size>0 for i in ids),'active',len(old))


import numpy as np,shapely as sh
from time import monotonic
start=monotonic()
active={int(b['id'].split(':')[1]) for b in scene['buildings'] if b['id'].startswith('west-house:')}
zone=box(-1000,-710,350,660)
change=(ids|additional)&active
def roads():
 for line in scene['roads']:
  axis=LineString(line['points'])
  if axis.intersects(zone):yield axis.buffer(line['width']/2+.5,quad_segs=3)
 for line in raw('expansion/lc/corridors.json'):
  axis=LineString(line['points'])
  if axis.intersects(zone):yield axis.buffer(line['width']/2+.5,quad_segs=3)
def walkways():
 for link in raw('expansion/world/buildingLinks.json'):
  line=LineString(link['path'])
  if line.intersects(zone):yield line.buffer(1.18,quad_segs=3)
 for r in csv.DictReader(open('验收/通行返工/基线/未验证通行楼栋.csv',encoding='utf-8-sig')):
  x,z,tx,tz=(float(r[k]) for k in ['候选入口X','候选入口Z','最近接点X','最近接点Z'])
  if zone.contains(Point(x,z)):yield LineString([(x,z),(tx,tz)]).buffer(1.4,quad_segs=3)
 for r in raw('验收/通行返工/基线/修后-专属点位.json'):
  p=Point(*r['door'])
  if zone.contains(p):yield p.buffer(6)
 for path in ['验收/通行返工/基线/逐栋通行.csv','验收/通行返工/基线/底图楼通行.csv']:
  for r in csv.DictReader(open(path,encoding='utf-8-sig')):
   if not zone.contains(Point(float(r['候选入口X']),float(r['候选入口Z']))):continue
   if not r['可走折线XZ']:continue
   points=json.loads(r['可走折线XZ'])
   if len(points)>1:yield LineString(points).buffer(1.1,quad_segs=3)
def blocks():
 for v in real.values():
  if zone.intersects(v):yield v.buffer(.4,quad_segs=2)
 for i in active-change:
  yield old[i].buffer(.32,quad_segs=2)
 for t in west['trees']:yield Point(t).buffer(.7,quad_segs=2)
 area=raw('public/region.json')
 for rings in area['water']+area['parks']:
  q=Polygon(rings[0],rings[1:]).buffer(0)
  if q.intersects(zone):yield q.intersection(zone)
 yield Point(0,0).buffer(50)
 yield box(-690,-275,-443,-68)
 yield box(-16,-592,175,-40)
 yield box(130,-380,200,-300)
 yield box(145,-412,199,-360)
 yield box(40,-665,120,-590)
 for r in raw('expansion/lc/places.json'):
  x,z=(r['lon']-118.5865803)*101020,(24.9153194-r['lat'])*110770
  if zone.contains(Point(x,z)):yield Point(x,z).buffer(r['radius'])
obstacles=[*blocks(),*roads(),*walkways()]
ix=STRtree(obstacles)
print('reserved',len(obstacles),monotonic()-start,flush=True)
# Rasterise candidate centres only. Final acceptance always uses full oriented polygons.
grid=np.arange(-985,334,1.2);ys=np.arange(-670,615,1.2)
X,Z=np.meshgrid(grid,ys)
available=np.ones(X.shape,dtype=bool)
for v in obstacles:
 x0,z0,x1,z1=v.bounds
 sl=np.s_[np.searchsorted(ys,z0-3.5):np.searchsorted(ys,z1+3.5),np.searchsorted(grid,x0-3.5):np.searchsorted(grid,x1+3.5)]
 if available[sl].size:available[sl]&=~sh.intersects_xy(v.buffer(3.25,quad_segs=2),X[sl],Z[sl])
print('available',available.sum(),monotonic()-start,flush=True)
def candidates(x,z,r):
 sl=np.s_[np.searchsorted(ys,z-r):np.searchsorted(ys,z+r),np.searchsorted(grid,x-r):np.searchsorted(grid,x+r)]
 valid=available[sl];xs,zs=X[sl][valid],Z[sl][valid]
 dist=(xs-x)**2+(zs-z)**2
 return [(round(float(xs[i]),3),round(float(zs[i]),3)) for i in np.argsort(dist) if dist[i]<=r*r]
def choose(seed):
 x,z,w,d,a,k=houses[seed]
 extra=1.1 if stall(seed,houses[seed]) else 0
 for r in [10,22,40,70,110,160,215]:
  for u,v in candidates(x,z,r):
   test=[u,v,w,d,a,k]
   shape=rectangle(test,extra)
   if ix.query(shape,predicate='intersects').size:continue
   if movedIndex.query(shape,predicate='intersects').size:continue
   if any(shape.intersects(other) for other in recent):continue
   return test,shape
moved={};pending=[];placed=[];recent=[];movedIndex=STRtree([])
for i,seed in enumerate(sorted(change,key=lambda k:(houses[k][5]>3,-houses[k][2]*houses[k][3],k))):
 found=choose(seed)
 if found:
  h,shape=found
  moved[seed]=h
  pad=shape.buffer(.35,quad_segs=2);placed.append(pad);recent.append(pad)
  x0,z0,x1,z1=shape.bounds
  sl=np.s_[np.searchsorted(ys,z0-3.5):np.searchsorted(ys,z1+3.5),np.searchsorted(grid,x0-3.5):np.searchsorted(grid,x1+3.5)]
  available[sl]&=~sh.intersects_xy(pad.buffer(3.25,quad_segs=2),X[sl],Z[sl])
  if len(recent)>=10:movedIndex=STRtree(placed);recent=[]
 else:pending.append(seed)
 if i%50==0: print('done',i,'pending',len(pending),monotonic()-start,flush=True)
print('pending',pending,'count',len(moved),'time',monotonic()-start)
distances=[hypot(h[0]-houses[k][0],h[1]-houses[k][1]) for k,h in moved.items()]
print('meters',np.percentile(distances,[0,25,50,75,90,95,100]))
print('ratio',np.percentile([h[2]*h[3]/(houses[k][2]*houses[k][3]) for k,h in moved.items()],[0,25,50,75,90,95,100]))

assert not pending and len(moved)==len(change)
# The runtime changes X,Z only, keyed by the same id used by Pen and maps.
seeds=sorted(moved)
payload=[[i,*houses[i][:2],*moved[i][:2]] for i in seeds]
def output(file,value):
 Path(file).write_text(json.dumps(value,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf-8')
output('src/oldCityParcels.json' if '--publish-local' in sys.argv else here/'parcelCandidate.json',payload)
finalIndex=STRtree(placed)
ledger=[]
for r in rows:
 ring=targets[r['ID']]
 touched=sorted(i for i in seeds if ring.intersects(old[i]))
 overlaps=[int(i) for i in finalIndex.query(ring,predicate='intersects')]
 assert not overlaps
 ledger.append(dict(id=r['ID'],kind=r['类型'],sourceBlockers=r['seeds'],otherOverlaps=[i for i in touched if i not in r['seeds']],after=overlaps,door=[float(r['候选入口X']),float(r['候选入口Z'])],road=[float(r['最近接点X']),float(r['最近接点Z'])]))
output(here/('parcelLedger.json' if '--publish-local' in sys.argv else 'ledgerCandidate.json'),ledger)
