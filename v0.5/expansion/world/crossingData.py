"""Read the original snapshot, not the simplified display layer.
Record continuous source ways and explicit water polygons at each crossing."""
from pathlib import Path
import hashlib,json,tempfile,sys,osmium
from shapely.geometry import Polygon,Point,box,LineString
from shapely.ops import unary_union
from shapely import STRtree
here=Path(__file__).resolve().parent
sys.dont_write_bytecode=True
sys.path.insert(0,str(here.parents[2]/'v0.3/expansion/geo'))
import build_base as source
read=lambda p:json.loads(p.read_text(encoding='utf-8-sig'))
pbf=Path(tempfile.gettempdir())/'qz-osm'/'fujian-latest.osm.pbf'
sha=hashlib.sha256(pbf.read_bytes()).hexdigest()
assert sha==read(here.parent/'geo/sources.json')['pbf']['sha256']
targets=read(here/'waterEvidence.json')
ways={i for r in targets for i in r['road']}|{w[0] for r in targets for w in r['ways'] if 'waterway' in w[2]}
samples=[Point(x['p']) for x in targets]
tree=STRtree(samples)
long=[Point(-5098,7087),Point(-3802,7396),Point(-3695,7236)]
window=unary_union([p.buffer(280) for p in long])
out=[]
class Inspect(osmium.SimpleHandler):
 def __init__(self):
  super().__init__()
  self.fac=osmium.geom.WKBFactory()
 def way(self,w):
  if w.id not in ways and not (w.tags.get('highway') or w.tags.get('waterway') or w.tags.get('natural') or w.tags.get('bridge') or w.tags.get('man_made')):return
  try:
   n=w.nodes[0]
   if w.id not in ways and not (118.5<n.lon<118.59 and 24.82<n.lat<24.89):return
   line=LineString([((n.lon-118.5865803)*101020,(24.9153194-n.lat)*110770) for n in w.nodes])
  except:return
  if w.id not in ways and not window.intersects(line):return
  out.append(dict(way=w.id,tags=dict(w.tags),nodes=[n.ref for n in w.nodes],points=[[round(x,5),round(z,5)] for x,z in line.coords]))
 def area(self,a):
  if not (a.tags.get('water') or a.tags.get('natural')=='water' or a.tags.get('waterway')=='riverbank' or a.tags.get('landuse') in ['reservoir','basin']):return
  try:g=source.project_geom(source.load_wkb(self.fac.create_multipolygon(a)))
  except:return
  points=tree.query(g,predicate='dwithin',distance=10)
  if len(points):out.append(dict(area=a.orig_id(),isWay=a.from_way(),tags=dict(a.tags),shape=source.polygon_rings(g),near=[targets[i]['id'] for i in points]))
Inspect().apply_file(str(pbf),locations=True,idx='flex_mem')
(here/'crossingData.json').write_text(json.dumps(dict(sha256=sha,features=out),ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf-8')
print(len(out),'features')
for d in out:
 if 'area' in d or d.get('way') in [1090938933,1103899586]:print(d.get('way',d.get('area')),d['tags'],d.get('near',d.get('nodes')))
