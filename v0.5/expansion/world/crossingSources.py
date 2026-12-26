"""Inspect the remaining isolated waterways, looking for explicit crossings."""
import osmium,json,tempfile,hashlib
from pathlib import Path
here=Path(__file__).resolve().parent
path=Path(tempfile.gettempdir())/'qz-osm'/'fujian-latest.osm.pbf'
assert hashlib.sha256(path.read_bytes()).hexdigest()==json.loads((here.parent/'geo/sources.json').read_text(encoding='utf-8'))['pbf']['sha256']
targets=[1354600089,1334090145,832196718,1090938933,219395946,590137458,1457433218,1457433217,1067869413,1561388899]
boxes=[(-400,7500,900,8450),(-4300,6900,-3400,7800),(-4800,18100,-4000,18900)]
def inside(x,z):return any(l<x<r and a<z<b for l,a,r,b in boxes)
def proj(n):return [round((n.lon-118.5865803)*101020,3),round((24.9153194-n.lat)*110770,3)]
items=[]
class Scan(osmium.SimpleHandler):
 def way(self,w):
  if w.id not in targets and not any(w.tags.get(k) for k in ['bridge','tunnel','culvert','covered','ford','waterway','man_made','location']):return
  try:
   n=w.nodes[0]
   if w.id not in targets and not 118.42<n.lon<118.68:return
   coords=[proj(n) for n in w.nodes]
   if w.id in targets or any(inside(*p) for p in coords):items.append(dict(way=w.id,tags=dict(w.tags),points=coords))
  except:pass
 def node(self,n):
  if (n.tags.get('bridge') or n.tags.get('tunnel') or n.tags.get('ford') or n.tags.get('man_made') or n.tags.get('waterway')) and inside(*proj(n)):
   items.append(dict(node=n.id,tags=dict(n.tags),point=proj(n)))
Scan().apply_file(str(path),locations=True,idx='flex_mem')
(here/'crossingSources.json').write_text(json.dumps(items,ensure_ascii=False,separators=(',',':')),encoding='utf-8')
for r in items:
 if r.get('way') in targets or r.get('node'):print(r.get('way'),r['tags'])
