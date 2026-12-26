"""Compare the complete width of the new ramps against the original 6 m roads."""
from common import *
from shapely.ops import substring
from hashlib import sha256
layers=read('expansion/world/layers5')
row=next(r for r in layers if r['id']=='network:rw12-632')
link=next(r for r in read('src/roadRouterLinks') if r['id']==row['id'])
source=next(r for r in read('tests/rework/links12') if r['id']==row['id'])
assert row['points']==link['points']==source['points']
assert row['points'][0]==[23326.5965,-18195.7665] and row['points'][-1]==[23207.619866666668,-18209.7888]
base=read('expansion/region5/base')
geom=read('expansion/world/sceneGeometry')
line=LineString(row['points']);deck=LineString(row['deck'])
deckMask=deck.buffer(row['width']/2,cap_style='flat')
clear={}
for n in [14533,14535]:
    w,k,b,coords=base['roads'][n-8983]
    clear[n]=deckMask.distance(LineString(coords).buffer(w/2,cap_style='flat'))
    assert w==6 and clear[n]>.2
houses=[Polygon(b['ring']) for b in geom['buildings'] if any(23100<x<23400 and -18300<z<-18100 for x,z in b['ring'])]
walls=min(deckMask.distance(p) for p in houses)
water=min(line.distance(p) for p in fields())
doors=read('src/sceneLinks5')+read('expansion/world/buildingLinks')
paths=[LineString(r['path']) for r in doors if any(23050<x<23450 and -18300<z<-18100 for x,z in r['path'])]
doorClearance=min(deckMask.distance(p) for p in paths)
assert walls>.2 and water>2 and doorClearance>2
plateau=LineString(row['deck'][1:3])
traffic=[]
for ix in [12219,12220]:
    w,k,b,points=base['roads'][ix-8983]
    crossing=line.intersection(LineString(points).buffer(w/2+.65,cap_style='flat'))
    s,e=sorted(line.project(Point(c)) for c in crossing.coords)
    assert row['start']+row['ramp']<s<e<row['end']-row['ramp']
    traffic.append(dict(index=ix,fromM=s,toM=e))
ramps=read('tests/rework/14/ramp')
assert len(ramps)==39 and all(not r['issues'] for r in ramps)
result=dict(id=row['id'],endpoints=[row['points'][0],row['points'][-1]],width=row['width'],length=line.length,roadClearance=clear,wallClearance=walls,waterClearance=water,plateau=[row['start']+row['ramp'],row['end']-row['ramp']],traffic=traffic,rampCheck=[r for r in ramps if r['id'].endswith(('-666','-579','-632'))],sha256=sha256((root/'expansion/world/layers5.json').read_bytes()).hexdigest())
result.update(doorPathClearance=doorClearance,doorId='q5-i-292c048ddb71c742')
print(result)
save('clearance632',result)
