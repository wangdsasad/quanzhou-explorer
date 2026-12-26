"""Check for omitted highway/bridge ways near the two water-cut samples."""
import json,tempfile,osmium
from shapely.geometry import Point,LineString
from pathlib import Path
root=Path(__file__).resolve().parent
meta=set(r['wayId'] for r in json.loads((root/'../../expansion/region5/roadMeta.json').read_text(encoding='utf8')))
src=Path(tempfile.gettempdir())/'qz-osm/fujian-latest.osm.pbf'
refs=[Point(-31478,-28965),Point(7856,-20635)]
class Trace(osmium.SimpleHandler):
 def way(self,w):
  if len(w.nodes)<2 or not any(k in w.tags for k in ['highway','bridge','man_made']):return
  if w.id in meta and w.id not in [360148501,700995234,360003038]:return
  first=w.nodes[0].location
  if not first.valid() or not (118<first.lon<118.8 and 25.0<first.lat<25.3):return
  line=LineString([((n.lon-118.5865803)*101020,(24.9153194-n.lat)*110770) for n in w.nodes if n.location.valid()])
  for p in refs:
   if p.distance(line)<2500:print(p.x,w.id,dict(w.tags),round(p.distance(line)))
Trace().apply_file(str(src),locations=True,idx='flex_mem')

