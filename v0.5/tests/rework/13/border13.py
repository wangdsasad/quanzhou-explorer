"""Record the Shijing border clipping and the difference from the inferred pedestrian link."""
from routes13 import *
from shapely.ops import substring
import os,osmium
record=next(r for r in read('tests/rework/links13.json') if r['id']=='network:rw13-303c12082376ef77')
path=LineString(record['points'])
scope=S.union_all([Polygon(r).buffer(0) for f in ['expansion/geo/base.json','expansion/region5/base.json']
                    for b in read(f)['boundaries'] if b['adminLevel']==6 for r in b['rings']])
class Source(osmium.SimpleHandler):
    def way(self,w):
        if w.id!=833923843:return
        self.trace=LineString([((n.lon-118.5865803)*101020,(24.9153194-n.lat)*110770) for n in w.nodes])
        self.highway=w.tags.get('highway')
raw=Source()
raw.apply_file(str(Path(os.environ['TEMP'])/'qz-osm/fujian-latest.osm.pbf'),locations=True,idx='flex_mem')
axis=substring(raw.trace,*[raw.trace.project(Point(p)) for p in path.coords])
outOfDistrict=path.difference(scope)
evidence=dict(id=record['id'],origin='OSM way/833923843',roadType=raw.highway,
              road=list(axis.coords),pedestrian=record['points'],roadMetres=axis.length,gameMetres=path.length,
              endpointOffset=[raw.trace.distance(Point(p)) for p in path.coords],
              outsideMetres=outOfDistrict.length,roadOutsideMetres=axis.difference(scope).length,
              maxDeviation=axis.hausdorff_distance(path),
              note='边界切开的同一居民路。游戏推估步道直连两端，不代表原始道路实际走向。未增加街镇、目录或道路权限。')
assert max(evidence['endpointOffset'])<.1
save('border13.json',evidence)
print(evidence)

