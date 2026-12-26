"""Reconcile the former clipped Luoyang estuary with the new OSM hydrography.
Only public/region.json water[0] was an artificial open-water closure. Do not
modify the source or replace any pond, river, mudflat or bridge collider.
"""
from pathlib import Path
import json
from hashlib import sha256
from shapely.geometry import Polygon, LineString, Point, box
from shapely.ops import split, linemerge
import pickle
from shapely.ops import unary_union
from shapely import set_precision

root = Path(__file__).resolve().parents[2]
read = lambda path: json.loads((root/path).read_text(encoding='utf-8'))
def districts(d):
    return unary_union([Polygon(r).buffer(0) for b in d['boundaries'] if b['adminLevel']==6 for r in b['rings']])

raw = read('public/region.json')['water'][0]
source = Polygon(raw[0], raw[1:])
increment = read('expansion/region5/base.json')
# The exact extraction window in expansion/region5/limits.py. Keep original
# estuary geometry inside the 350 m old data apron and outside new districts.
old = read('expansion/geo/base.json')
footprint = districts(increment).difference(districts(old).buffer(350))
keep = source.difference(footprint)
assert keep.is_valid and keep.geom_type=='Polygon' and keep.area>0
water = [Polygon(v[0],v[1:]) for v in increment['water']]
replaced = source.intersection(footprint)
wet = unary_union([p for p in water if p.intersects(replaced)]).intersection(replaced)
# The diagonal from the old clip rectangle to the estuary crosses Donghai.
# Recover only the contiguous mainland touching that artificial corner.
# Do not infer land at the canal mouths or on the opposite riverbank.
_, lines, areas, _, _ = pickle.load((root/'expansion/region5/features.tmp').open('rb'))
coast = linemerge([LineString(p) for _,t,p in lines if t.get('natural')=='coastline'], directed=True)
mainland = max(coast.geoms, key=lambda p:p.length)
sea, = [p for p in split(box(-51000,-47500,52000,46000),mainland).geoms if p.covers(Point(48000,25000))]
corner = Point(source.bounds[0],source.bounds[3])
land, = [p for p in keep.difference(sea).geoms if p.covers(corner)]
hydro = [Polygon(v[0],v[1:]) for v in read('public/region.json')['water'][1:]+old['water']]
retained = unary_union([p for p in hydro if p.intersects(land)])
lakes = []
for typ,i,t,polys in areas:
    if t.get('natural')!='water' and t.get('waterway')!='riverbank' and t.get('landuse') not in ('reservoir','basin'):continue
    for outer,holes in polys:
        p=Polygon(outer,holes).buffer(0)
        if not p.intersects(land):continue
        # Original water shapes in the joined data still cover the mapped lakes.
        gap=p.intersection(land).difference(retained).area
        assert gap<5, (i, gap)
        lakes.append(i)
assert not any(LineString(p).intersects(land) for _,t,p in lines if t.get('waterway') in ('river','canal','stream','ditch','drain'))
assert sea.intersection(land).area < .001, sea.intersection(land).area
keep = set_precision(keep.difference(land),.001)
assert keep.is_valid and keep.geom_type=='Polygon'
out = dict(donghaiLandArea=round(land.area,2),retainedLakes=lakes,source='public/region.json water[0]', method='OSM region5 surface water within survey mask plus coastal mainland at the artificial Donghai closure',
           sourceRing=raw[0],newRing=[list(r.coords) for r in [keep.exterior,*keep.interiors]],
           regionWaterCount=len(water),regionWaterSha256=sha256(json.dumps(increment['water'],separators=(',',':')).encode()).hexdigest(),
           oldArea=round(source.area,2),keptArea=round(keep.area,2),replacedArea=round(replaced.area,2),
           waterInsideReplacement=round(wet.area,2))
(root/'expansion/world/estuary5.json').write_text(json.dumps(out,separators=(',',':'))+'\n',encoding='utf-8')
print({k:v for k,v in out.items() if not isinstance(v,list)})
