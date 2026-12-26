"""Match existing geometry to the same frozen extract. Only restrict exact matches."""
from pathlib import Path
from shapely.geometry import Polygon,box,LineString
from shapely import STRtree
from shapely.ops import unary_union
import sys, tempfile, json, hashlib
here=Path(__file__).resolve().parent
root=here.parents[1]
sys.dont_write_bytecode=True
sys.path.insert(0,str(root.parent/'v0.3/expansion/geo'))
import build_base as source
read=lambda path:json.loads(path.read_text(encoding='utf-8-sig'))
geo=root/'expansion/geo'
pbf=Path(tempfile.gettempdir())/'qz-osm/fujian-latest.osm.pbf'
assert hashlib.sha256(pbf.read_bytes()).hexdigest()==read(geo/'sources.json')['pbf']['sha256']
data=read(geo/'base.json')
study=unary_union([Polygon(r).buffer(0) for d in data['boundaries'][:3] for r in d['rings']])
mask=study.buffer(350).difference(box(-2380,-5650,10800,1250))
class Filter(source.FeatureHandler):
 def __init__(self):
  super().__init__(mask,study,set())
  self.meta={}
 def way(self,w):
  if not w.tags.get('highway'):return
  n=len(self.roads)
  super().way(w)
  for r in self.roads[n:]:
   self.meta[str(source.line_coordinates(r['line']))]=(int(w.id),dict(w.tags))
 def area(self,a):pass
 def node(self,n):pass
f=Filter()
f.apply_file(str(pbf),locations=True,idx='flex_mem')
offset=len(read(root/'public/region.json')['roads'])
flags={'start':offset,'end':offset+len(data['roads']),'ban':[],'raised':[],'trunk':[]}
restricted=['private','no','military','customers','permit','agricultural','forestry','delivery','use_sidepath']
miss=[]
tree=STRtree([r['line'] for r in f.roads])
for i,(w,k,b,line) in enumerate(data['roads'],offset):
 record=f.meta.get(str(line))
 if record is None:
  # District polygons were rounded before storage. Only accept a clipped
  # alignment if all interior bends match and both ends are within 10 cm.
  g=LineString(line)
  candidates=[f.roads[j]['line'] for j in tree.query(g,predicate='dwithin',distance=.1)]
  matches=[r for r in candidates if r.hausdorff_distance(g)<.1 and source.line_coordinates(r)[1:-1]==line[1:-1]]
  if len(matches)!=1:miss.append(i);continue
  record=f.meta[str(source.line_coordinates(matches[0]))]
 way,tags=record
 foot=tags.get('foot')
 hw=tags.get('highway')
 explicit=foot in ['yes','permissive','designated']
 if foot in restricted or not explicit and (tags.get('access') in restricted or hw in ['motorway','motorway_link'] or tags.get('motorroad')=='yes'):
  flags['ban'].append(i)
 if hw in ['trunk','trunk_link'] and not explicit:flags['trunk'].append(i)
 if tags.get('layer','0') not in ['','0'] or tags.get('tunnel','no') not in ['','no','0','false']:flags['raised'].append(i)
print('missed',miss,'restricted',len(flags['ban']),'trunk',len(flags['trunk']),'non-level',len(flags['raised']))
assert not miss,miss
(root/'src/roadRouterAccess.json').write_text(json.dumps(flags,separators=(',',':'))+'\n',encoding='utf8')
