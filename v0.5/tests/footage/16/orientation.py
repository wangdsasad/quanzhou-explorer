"""Read-only comparison. Run from v0.5. No edits to lots, geometry, roads or physics."""
from pathlib import Path
import math, os, json, osmium
from shapely.geometry import Polygon
from shapely import STRtree
root = Path(__file__).resolve().parents[3]
def read(name):
    return json.loads((root/name).read_text(encoding='utf-8'))
lots = read('expansion/geo/base.json')['lots']
ids = {b['id'] for b in read('tests/footage/16/bindings.json') if b['id'].startswith('base-lot:')}
mesh = {b['id']:Polygon(b['ring']) for b in read('expansion/world/sceneGeometry.json')['buildings'] if b['id'] in ids}
def rectangle(lot, sign):
    x,z,w,d,a,h = lot
    c,s = math.cos(a),math.sin(a)*sign
    return Polygon([(x+c*u-s*v,z+s*u+c*v) for u,v in [(-w/2,-d/2),(w/2,-d/2),(w/2,d/2),(-w/2,d/2)]])
keys = sorted(ids)
original = [lots[int(k.split(':')[1])] for k in keys]
rects = [rectangle(lot,1) for lot in original]
unflipped = [rectangle(lot,-1) for lot in original]
tree = STRtree([r.centroid for r in rects])
out = {}
class Compare(osmium.SimpleHandler):
    def way(self,w):
        if not (w.is_closed() and w.tags.get('building')): return
        if not w.nodes[0].location.valid() or not(118.4<w.nodes[0].lon<118.72 and 24.67<w.nodes[0].lat<24.93):return
        points=[((n.lon-118.5865803)*101020,(24.9153194-n.lat)*110770) for n in w.nodes if n.location.valid()]
        if len(points)<4:return
        actual=Polygon(points).buffer(0).minimum_rotated_rectangle
        if actual.is_empty:return
        for i in tree.query(actual.centroid,predicate='dwithin',distance=.1):
            k=keys[i]
            rectToSource=rects[i].hausdorff_distance(actual)
            reversedToSource=unflipped[i].hausdorff_distance(actual)
            if min(rectToSource,reversedToSource)>.15:continue
            assert k not in out
            out[k]=dict(way=w.id,lot=original[i],centreError=round(rects[i].centroid.distance(actual.centroid),4),
                       nativeVsOSM=round(rectToSource,4),negatedVsOSM=round(reversedToSource,4),
                       nativeVsScene=round(rects[i].hausdorff_distance(mesh[k]),4))
Compare().apply_file(str(Path(os.environ['TEMP'])/'qz-osm/fujian-latest.osm.pbf'),locations=True,idx='flex_mem')
result=dict(unit='m, Hausdorff distance to the minimum oriented rectangle; not surveying precision',rows=out,unmatched=sorted(ids-set(out)))
(root/'tests/footage/16/orientation.json').write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf8')
print(result)

