"""Locate real coastline rings from the original untiled local PBF."""
from pathlib import Path
import json,tempfile,osmium
from shapely import Polygon,LineString,STRtree,Point
from shapely.ops import linemerge
root=Path(__file__).resolve().parent
src=Path(tempfile.gettempdir())/'qz-osm/fujian-latest.osm.pbf'
coast=[]
class ReadCoast(osmium.SimpleHandler):
 def way(self,w):
  if w.tags.get('natural')!='coastline':return
  v=[((n.lon-118.5865803)*101020,(24.9153194-n.lat)*110770) for n in w.nodes if n.location.valid()]
  if len(v)>1:coast.append(LineString(v))
ReadCoast().apply_file(str(src),locations=True,idx='flex_mem')
closed=[Polygon(r).buffer(0) for r in linemerge(coast,directed=True).geoms if r.is_closed]
index=STRtree(closed)
read=lambda p:json.loads((root/p).read_text(encoding='utf-8-sig'))
islands=[]
for r in read('../../expansion/region5/corridors.json'):
 s=index.query(Point(r['entry']),predicate='within')
 if not len(s):continue
 islands.append(dict(id=r['id'],town=r['town'],wayId=r['wayId'],entry=r['entry'],coast=int(s[0]),area=round(closed[s[0]].area)))
print('island points',len(islands),'distinct rings',len(set(r['coast'] for r in islands)))
for id in ['q5-c-1fa7d2e3e6ecb261','q5-c-8d055e3be1f43f04']:
 print(id,next((r for r in islands if r['id']==id),None))
(root/'coastline.json').write_text(json.dumps(islands,ensure_ascii=False,indent=1),encoding='utf8')

