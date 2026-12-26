import osmium,json,os,tempfile,hashlib
from pathlib import Path
from shapely import wkb
from shapely.geometry import LineString
from shapely.ops import transform
from collections import Counter
path=Path(tempfile.gettempdir())/'qz-osm'/'fujian-latest.osm.pbf'
root=Path(__file__).resolve().parents[2]
read=lambda p:json.loads((root/p).read_text(encoding='utf-8'))
assert hashlib.sha256(path.read_bytes()).hexdigest()==read('expansion/geo/sources.json')['pbf']['sha256']
baseline=read('验收/通行返工/基线/逐街通行.json')['streets']
target=[(r['id'],p) for r in baseline for p in r['runs'] if any(q[0]=='water' for q in p['causes'])]
roads={r['id']:r for k in ['fz','lc','jn','js'] for r in read('expansion/'+k+'/corridors.json')}
meta={r['roadId']:r for r in read('expansion/geo/street_attributes.json')}
from shapely.geometry import Point
from shapely import STRtree
points=[Point(p['x'],p['z']) for _,p in target]
tree=STRtree(points)
results=[dict(id=id,station=p['from'],p=[p['x'],p['z']],road=meta[roads[id]['roadId']]['sourceWayIds'],ways=[]) for id,p in target]
class Scan(osmium.SimpleHandler):
 def __init__(self):
  super().__init__()
  self.fac=osmium.geom.WKBFactory()
 def way(self,w):
  if not (w.tags.get('waterway') or w.tags.get('natural')=='water' or w.tags.get('highway') or w.tags.get('bridge')):return
  try:
   p=w.nodes[0]
   if not 118.33<p.lon<118.86 or not 24.60<p.lat<24.97:return
   l=LineString([((n.lon-118.5865803)*101020,(24.9153194-n.lat)*110770) for n in w.nodes])
  except: return
  for i in tree.query(l,predicate='dwithin',distance=80):
   d=l.distance(points[i])
   if d>15 and not (w.tags.get('bridge') or w.tags.get('tunnel') or w.tags.get('waterway')):continue
   tags={k:v for k,v in w.tags if k in ('natural','water','highway','foot','waterway','layer','bridge','tunnel','name','width','covered','access','ford','culvert','location')}
   results[i]['ways'].append([w.id,round(d,3),tags])
Scan().apply_file(str(path),locations=True,idx='flex_mem')
for row in results:row['ways'].sort(key=lambda t:t[1])
Path(__file__).with_name('waterEvidence.json').write_text(json.dumps(results,ensure_ascii=False,indent=1),encoding='utf-8')
print(len(results),'runs',Counter(w[2].get('tunnel') for r in results for w in r['ways'] if w[2].get('waterway')))
