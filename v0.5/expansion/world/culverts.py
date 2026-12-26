"""Reproduce the legacy OSM water buffers, separating explicitly covered culverts.
No source OSM files or legacy scripts are edited. Requires the original PBF."""
from pathlib import Path
import hashlib,json,tempfile,sys
from shapely.geometry import Polygon,Point,box
from shapely.ops import unary_union
from shapely import STRtree
here=Path(__file__).resolve().parent
sys.dont_write_bytecode=True
sys.path.insert(0,str(here.parents[2]/'v0.3/expansion/geo'))
import build_base as source
read=lambda p:json.loads(p.read_text(encoding='utf-8'))
raw=read(here.parent/'geo/base.json')
pbf=Path(tempfile.gettempdir())/'qz-osm'/'fujian-latest.osm.pbf'
sha=hashlib.sha256(pbf.read_bytes()).hexdigest()
assert sha==read(here.parent/'geo/sources.json')['pbf']['sha256']
study=unary_union([Polygon(r).buffer(0) for d in raw['boundaries'][:3] for r in d['rings']])
mask=study.buffer(350).difference(box(-2380,-5650,10800,1250))
class Filter(source.FeatureHandler):
 def __init__(self):
  super().__init__(mask,study,set())
  self.pipes=[]
 def way(self,w):
  if not w.tags.get('waterway'):return
  n=len(self.water_polys)
  super().way(w)
  if w.tags.get('tunnel')=='culvert' and len(self.water_polys)>n:
   self.pipes.append((w.id,unary_union(self.water_polys[n:])))
   del self.water_polys[n:]
 def area(self,a):
  if a.tags.get('building'):return
  super().area(a)
 def node(self,n):pass
f=Filter()
f.apply_file(str(pbf),locations=True,idx='flex_mem')
surface=STRtree(f.water_polys)
ids,pipes=zip(*f.pipes)
index=STRtree(pipes)
changes=[]
for i,rings in enumerate(raw['water']):
 poly=Polygon(rings[0],rings[1:])
 near=index.query(poly,predicate='intersects')
 if not len(near):continue
 # Recreate only the footprint of the covered waterway. Protect open water
 # polygons, river banks and all open tributaries, including their intersections.
 remove=unary_union([pipes[n] for n in near]).intersection(poly)
 overlay=unary_union([f.water_polys[n] for n in surface.query(remove,predicate='intersects')])
 remove=remove.difference(overlay)
 if remove.area<.02:continue
 # Retain unrelated islands and the original precision of the rest of the body.
 revised=poly.difference(remove)
 output=source.polygon_rings(revised)
 geometry=unary_union([Polygon(a[0],a[1:]) for a in output])
 assert abs(geometry.area-revised.area)<max(.3,revised.area*.0001)
 changes.append(dict(index=i,signature=[len(rings[0]),rings[0][0]],culverts=[ids[n] for n in near],water=output))
print('explicit culverts',len(pipes),'bodies',len(changes),'surface water',len(raw['water']))
(here/'surfaceWater.json').write_text(json.dumps(dict(sha256=sha,changes=changes),ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf-8')
