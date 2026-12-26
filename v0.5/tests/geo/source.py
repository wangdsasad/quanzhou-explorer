"""Spatial evidence for road/water conflicts. Read-only against production files."""
import osmium,os,json,math
from pathlib import Path
from shapely import STRtree,Polygon,LineString,Point,make_valid
HERE=Path(__file__).resolve().parent
PBF=Path(os.environ['TEMP'])/'qz-osm/fujian-latest.osm.pbf'
rows=[r for r in json.loads((HERE.parent/'router/isolation.json').read_text('utf8')) if r['wet'] and r['d']<15]
gaps=[LineString(r['points']) for r in rows]
def xy(p):return (round((p.lon-118.5865803)*101020,5),round((24.9153194-p.lat)*110770,5))
tree=STRtree(gaps);out=[{'gap':r,'ways':[],'areas':[],'nodes':[]} for r in rows]
class Evidence(osmium.SimpleHandler):
 def way(self,w):
    t=w.tags
    if not any(k in t for k in ('highway','waterway','bridge','tunnel','ford','covered','man_made','railway','embankment')) or len(w.nodes)<2:return
    if not w.nodes[0].location.valid() or not (118.19<w.nodes[0].lon<119.01 and 24.46<w.nodes[0].lat<25.34):return
    pts=[xy(n.location) for n in w.nodes if n.location.valid()]
    if len(pts)<2:return
    g=LineString(pts)
    for j in tree.query(g,predicate='dwithin',distance=45):
        out[j]['ways'].append(dict(id=w.id,tags=dict(t),geometry=pts,nodeIds=[n.ref for n in w.nodes if n.location.valid()]))
 def area(self,a):
    t=a.tags
    if not (t.get('natural') in ('water','wetland','coastline') or t.get('water') or t.get('waterway') or t.get('landuse') in ('reservoir','basin') or t.get('man_made')=='bridge'):return
    for o in a.outer_rings():
        if not (118.19<o[0].lon<119.01 and 24.46<o[0].lat<25.34):continue
        shell=[xy(n.location) for n in o];holes=[[xy(n.location) for n in r] for r in a.inner_rings(o)]
        g=make_valid(Polygon(shell,holes))
        for j in tree.query(g,predicate='dwithin',distance=45):
            out[j]['areas'].append(dict(typ='way' if a.from_way() else 'relation',id=a.orig_id(),tags=dict(t),shell=shell,holes=holes))
if __name__=='__main__':
 Evidence().apply_file(str(PBF),locations=True,idx='flex_mem')
 for n in osmium.FileProcessor(str(PBF),osmium.osm.NODE).with_filter(osmium.filter.KeyFilter('ford','bridge','waterway','tunnel','barrier','crossing','highway','covered')):
    if not n.location.valid() or not (118.19<n.location.lon<119.01 and 24.46<n.location.lat<25.34):continue
    p=xy(n.location)
    for j in tree.query(Point(p),predicate='dwithin',distance=45):
        out[j]['nodes'].append(dict(id=n.id,tags=dict(n.tags),point=p))
 (HERE/'localEvidence.json').write_text(json.dumps(out,separators=(',',':'),ensure_ascii=False),encoding='utf8')
 for v in out:print(v['gap']['g'],len(v['ways']),len(v['areas']),len(v['nodes']))
