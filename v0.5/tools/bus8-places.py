"""Extract named OSM points for the five boundary-defined towns or all of Nan'an, in scene metres.
Data © OpenStreetMap contributors, ODbL. See tests/bus/第八批村居接入.csv.
Use the same origin as expansion/region5/scan.py. Never edit the base map.
"""
import json
from contextlib import chdir
import sys
from pathlib import Path

root = Path(__file__).resolve().parents[1]
cache = root / 'node_modules/.cache/bus8'
sys.path.insert(0, str(cache / 'lib'))
import osmium

towns = {'丰州镇','洪濑镇','霞美镇','水头镇','石井镇'}
all_nanan = '--nanan' in sys.argv
if all_nanan:
    towns = {'南安市'}
shapes = []
base = json.loads((root/'expansion/region5/base.json').read_text('utf8'))
for area in base['boundaries']:
    if area['district'] != '南安市' or area['name'] not in towns:
        continue
    for ring in area['rings']:
        xx,zz = zip(*ring)
        shapes.append((area['name'], min(xx), min(zz), max(xx), max(zz), ring))

def inside(x,z,ring):
    hit = False
    a,b = ring[-1]
    for u,v in ring:
        if (v>z) != (b>z) and x < a+(u-a)*(z-b)/(v-b):
            hit = not hit
        a,b = u,v
    return hit

places = []
def save(obj, lon, lat, kind):
    x,z = round((lon-118.5865803)*101020,4),round((24.9153194-lat)*110770,4)
    for town,left,top,right,bottom,ring in shapes:
        if left<=x<=right and top<=z<=bottom and inside(x,z,ring):
            t = obj.tags
            tag = t.get('place') or t.get('amenity') or t.get('highway') or t.get('office') or t.get('building') or t.get('landuse') or ''
            places.append(dict(town=town,type=kind,id=obj.id,name=t.get('name:zh') or t.get('name'),place=tag,x=x,z=z))
            break

class Local(osmium.SimpleHandler):
    def node(self,n):
        p=n.location
        if p.valid() and 118.12<p.lon<118.65 and 24.4<p.lat<25.35 and ('name' in n.tags or 'name:zh' in n.tags):
            save(n,p.lon,p.lat,'node')
    def way(self,w):
        if len(w.nodes)<2 or not ('name' in w.tags or 'name:zh' in w.tags):
            return
        p=w.nodes[0].location
        if not p.valid() or not (118.12<p.lon<118.65 and 24.4<p.lat<25.35):
            return
        coords=[(n.lon,n.lat) for n in w.nodes if n.location.valid()]
        if coords[0]==coords[-1] and len(coords)>1:
            coords.pop()
        save(w,sum(p[0] for p in coords)/len(coords),sum(p[1] for p in coords)/len(coords),'way')

# libosmium on Windows needs a relative filename when the project path contains Chinese.
with chdir(cache):
    Local().apply_file('fujian.osm.pbf',locations=True,idx='flex_mem')
output = cache
if all_nanan:
    # This assignment is only a search hint, not proof of a village's jurisdiction.
    streets = json.loads((root/'expansion/region5/corridors.json').read_text('utf8'))
    entries = [(e['town'],*e['entry']) for e in streets if e['district']=='南安市']
    for p in places:
        x,z = p['x'],p['z']
        p['town'] = min(entries,key=lambda r:(x-r[1])**2+(z-r[2])**2)[0]
    output = cache.parent/'bus9'
    output.mkdir(exist_ok=True)
    towns = {p['town'] for p in places}
(output/'places.json').write_text(json.dumps(places,ensure_ascii=False,indent=1),'utf8')
print({t:sum(p['town']==t for p in places) for t in sorted(towns)})
