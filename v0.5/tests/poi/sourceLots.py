"""Recover pre-rectangle geometry from the original, locally cached OSM snapshot."""
from pathlib import Path
import json,hashlib,math,osmium
from shapely import wkb
from shapely.ops import transform,unary_union
from shapely import Polygon,get_parts

out=Path(__file__).resolve().parent
root=out.parents[1]
source=Path.home()/'AppData/Local/Temp/qz-osm/fujian-latest.osm.pbf'
read=lambda p:json.loads((root/p).read_text(encoding='utf8'))
assert hashlib.sha256(source.read_bytes()).hexdigest()==read('expansion/geo/sources.json')['pbf']['sha256']
old=read('expansion/geo/base.json')['lots']
target={(x,z):i for i,(x,z,*_) in enumerate(old)}
factory=osmium.geom.WKBFactory()
class Source(osmium.SimpleHandler):
    def __init__(self):
        super().__init__()
        self.records={}
        self.ambiguous=set()
    def area(self,a):
        if a.tags.get('building') in (None,'no','roof','construction') or a.tags.get('building:part')=='yes':return
        try:
            mp=wkb.loads(bytes.fromhex(factory.create_multipolygon(a)))
        except Exception:return
        for poly in mp.geoms:
            x,y=poly.centroid.coords[0]
            if not 118<x<119.5 or not 24<y<25.5:continue
            shape=transform(lambda x,y:((x-118.5865803)*101020,(24.9153194-y)*110770),poly)
            box=shape.minimum_rotated_rectangle
            if box.geom_type!='Polygon':continue
            i=target.get(tuple(round(v,2) for v in box.centroid.coords[0]))
            if i is None:continue
            coords=list(box.exterior.coords)
            edges=[math.dist(x,y) for x,y in zip(coords,coords[1:])]
            if [round(max(edges),1),round(min(edges),1)]!=old[i][2:4]:continue
            if i in self.records:self.ambiguous.add(i)
            self.records[i]=dict(source=('way/' if a.from_way() else 'relation/')+str(a.orig_id()),lot=old[i],
              ring=[[round(x,4),round(z,4)] for x,z in list(shape.exterior.coords)[:-1]],holes=len(shape.interiors))
handler=Source()
handler.apply_file(str(source),locations=True,idx='flex_mem')
for k in handler.ambiguous:del handler.records[k]
print('Exact matches',len(handler.records),'of',len(old))
(out/'sourceLots.json').write_text(json.dumps(handler.records,separators=(',',':')),encoding='utf8')
# Use source polygons only for the overlapping groups. Do not alter base.json.
indices=[1161,1535,1536,1537,*range(1542,1556),1999,2000,2001]
rows=[]
for i in indices:
    record=handler.records[i]
    assert record['holes']==0
    rows.append([i,record['source'],record['lot'],record['ring']])
(root/'expansion/world/entranceFootprints.json').write_text('[\n'+',\n'.join(json.dumps(row,separators=(',',':')) for row in rows)+'\n]\n',encoding='utf8')

# Check the enclosed pair without *any* collision buffer. Even an ideal
# zero-radius walker cannot get from the enclosed courtyards out to a street.
evidence=[]
for i in [1542,1543]:
    part=Polygon(handler.records[i]['ring'])
    neighbors={j:Polygon(handler.records[j]['ring']) for j in range(1542,1556) if i!=j}
    compound=unary_union(list(neighbors.values()))
    shells=unary_union([Polygon(g.exterior) for g in get_parts(compound)])
    assert shells.contains(part) and part.distance(shells.boundary)>0
    shared=[dict(id=f'base-lot:{j}',source=handler.records[j]['source'],meters=round(a.boundary.intersection(part.boundary).length,4))
            for j,a in neighbors.items() if a.boundary.intersection(part.boundary).length>.01]
    evidence.append(dict(id=f'base-lot:{i}',source=handler.records[i]['source'],
        perimeter=round(part.length,4),shared=shared,outerDistance=round(part.distance(shells.boundary),4),
        exposedWall=round(part.boundary.difference(compound).length,4)))
(out/'enclosed.json').write_text(json.dumps(evidence,indent=2)+'\n',encoding='utf8')
