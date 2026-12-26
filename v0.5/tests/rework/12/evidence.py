"""Read-only source check within the footprints of the 12-team deck panels."""
from common import *
import osmium,tempfile,hashlib
from shapely import make_valid
path=Path(tempfile.gettempdir())/'qz-osm/fujian-latest.osm.pbf'
layers=[r for r in read('expansion/world/layers5') if r['id'].startswith('network:rw12-')]
lines=[LineString(r['deck']) for r in layers];tree=STRtree(lines)
rows=[dict(id=r['id'],start=r['start'],kind=r['kind'],source=r['source'],highways=[],waters=[],surfaces=[]) for r in layers]
def xy(n):return ((n.lon-118.5865803)*101020,(24.9153194-n.lat)*110770)
class Check(osmium.SimpleHandler):
    def way(self,w):
        t=w.tags
        if not (t.get('highway') or t.get('waterway') or t.get('natural')=='coastline'):return
        if len(w.nodes)<2 or not w.nodes[0].location.valid():return
        n=w.nodes[0]
        if not (117.9<n.lon<119.2 and 24.35<n.lat<25.5):return
        pts=[xy(p) for p in w.nodes if p.location.valid()]
        if len(pts)<2:return
        shape=LineString(pts)
        for j in tree.query(shape,predicate='dwithin',distance=.12):
            axis=lines[j];length=axis.intersection(shape.buffer(.12)).length
            if t.get('highway') and length<.5 and not t.get('bridge'):continue
            row=dict(way=w.id,alongM=round(length,3),tags=dict(t))
            rows[j]['highways' if t.get('highway') else 'waters'].append(row)
    def area(self,a):
        t=a.tags
        if not (t.get('natural') in ('water','wetland') or t.get('water') or t.get('waterway') or t.get('landuse') in ('reservoir','basin')):return
        for ring in a.outer_rings():
            if not (117.9<ring[0].lon<119.2 and 24.35<ring[0].lat<25.5):continue
            p=make_valid(Polygon([xy(n) for n in ring],[[xy(n) for n in h] for h in a.inner_rings(ring)]))
            for j in tree.query(p,predicate='intersects'):
                rows[j]['surfaces'].append(dict(type='way' if a.from_way() else 'relation',id=a.orig_id(),tags=dict(t),metres=round(lines[j].intersection(p).length,3)))
Check().apply_file(str(path),locations=True,idx='flex_mem')
for line,r in zip(lines,rows):
    r['metres']=round(line.length,3)
    r['sameMappedWay']=any(t['alongM']>=line.length-.06 for t in r['highways'])
    print(r['id'],r['sameMappedWay'],[t['way'] for t in r['waters']],[(t['id'],t['tags'].get('water'),t['tags'].get('name')) for t in r['surfaces']])
save('evidence',dict(pbf=path.name,sha256=hashlib.sha256(path.read_bytes()).hexdigest(),records=rows))
