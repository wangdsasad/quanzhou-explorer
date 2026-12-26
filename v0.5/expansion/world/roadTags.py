"""Match each base alignment against the same frozen PBF used to build it."""
from pathlib import Path
import hashlib,json,tempfile,sys
from shapely.geometry import Polygon,box
from shapely.ops import unary_union
here=Path(__file__).resolve().parent
sys.dont_write_bytecode=True
sys.path.insert(0,str(here.parents[2]/'v0.3/expansion/geo'))
import build_base as source
read=lambda p:json.loads(p.read_text(encoding='utf-8'))
raw=read(here.parent/'geo/base.json')
pbf=Path(tempfile.gettempdir())/'qz-osm'/'fujian-latest.osm.pbf'
assert hashlib.sha256(pbf.read_bytes()).hexdigest()==read(here.parent/'geo/sources.json')['pbf']['sha256']
study=unary_union([Polygon(r).buffer(0) for d in raw['boundaries'][:3] for r in d['rings']])
mask=study.buffer(350).difference(box(-2380,-5650,10800,1250))
class Filter(source.FeatureHandler):
 def __init__(self):
  super().__init__(mask,study,set())
  self.meta=[]
 def way(self,w):
  if not w.tags.get('highway'):return
  n=len(self.roads)
  super().way(w)
  for r in self.roads[n:]:
   self.meta.append([w.id,{k:v for k,v in w.tags if k in ['highway','motorroad','bridge','access','foot','tunnel','layer','name']}])
 def area(self,a):pass
 def node(self,n):pass
f=Filter()
f.apply_file(str(pbf),locations=True,idx='flex_mem')
print('base roads',len(raw['roads']),'matched',len(f.meta))
wayByLine={str(source.line_coordinates(r['line'])):m for r,m in zip(f.roads,f.meta)}
records=[wayByLine.get(str(line)) for w,k,b,line in raw['roads']]
print('unmatched',records.count(None))
(here/'roadTags.tmp.json').write_text(json.dumps(records,ensure_ascii=False,separators=(',',':')),encoding='utf-8')
