"""Test-only inferred ground floor under way/1562019510. Never modifies survey data."""
import json, math
from pathlib import Path
from shapely import Polygon,LineString,Point,get_parts
from shapely.ops import unary_union
out=Path(__file__).resolve().parent
source=json.loads((out.parents[1]/'expansion/world/entranceFootprints.json').read_text(encoding='utf8'))
polys={i:Polygon(ring) for i,_,_,ring in source}
house=polys[1548]
def midpoint(line):return list(line.interpolate(.5,normalized=True).coords[0])
doors=[midpoint(house.boundary.intersection(polys[k].boundary)) for k in (1542,1543)]
south=midpoint(LineString(list(house.exterior.coords)[1:3]))
corner=[-37.25,1747.95]
lines=[[[-39.55,1760.6],south,corner],[corner,[-35.34,1744.25],doors[0]],[corner,[-31.4,1748.0],doors[1]]]
cut=unary_union([LineString(line).buffer(1.32,quad_segs=4,join_style='round') for line in lines]).intersection(house)
parts=list(get_parts(house.difference(cut)))
coords=lambda p:[[round(x,6),round(z,6)] for x,z in list(p.exterior.coords)[:-1]]
assert all(p.area>1 and not p.interiors for p in parts)
assert len(parts)==3 and abs(sum(p.area for p in parts)+cut.area-house.area)<.000001
payload=dict(id='base-lot:1548',source='way/1562019510',inferred=True,ceiling=3.1,top=7.2,
             upper=coords(house),parts=[coords(p) for p in parts],arch=coords(cut),
             gate=south,doors=doors,lines=lines)
(out/'arcade.json').write_text(json.dumps(payload,indent=1)+'\n',encoding='utf8')
print(south,doors,house.area,cut.area,[p.area for p in parts])
