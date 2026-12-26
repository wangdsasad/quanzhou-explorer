from pathlib import Path
from shapely import LineString,Point,Polygon,STRtree,union_all,box
from shapely.ops import linemerge,split,nearest_points
import json,gzip,math,tempfile,osmium
root=Path(__file__).resolve().parent
read=lambda n:json.loads((root/n).read_text(encoding='utf8'))
def ocean():
 data=root/'coast.json'
 if not data.exists():
  coast=[]
  class Handler(osmium.SimpleHandler):
   def way(self,w):
    if w.tags.get('natural')!='coastline':return
    v=[((n.lon-118.5865803)*101020,(24.9153194-n.lat)*110770) for n in w.nodes if n.location.valid()]
    if len(v)>1:coast.append(LineString(v))
  Handler().apply_file(str(Path(tempfile.gettempdir())/'qz-osm/fujian-latest.osm.pbf'),locations=True,idx='flex_mem')
  lines=list(linemerge(coast,directed=True).geoms)
  main=max(lines,key=lambda g:g.length)
  frame=box(-51000,-47500,52000,46000)
  sea,=[p for p in split(frame,main).geoms if p.covers(Point(48000,25000))]
  islands=union_all([Polygon(l).buffer(0) for l in lines if l.is_closed and frame.intersects(l)])
  sea=sea.difference(islands)
  from shapely import to_geojson
  data.write_text(to_geojson(sea),encoding='utf8')
 from shapely import from_geojson
 return from_geojson(data.read_text(encoding='utf8'))
def mapped():
 return union_all([Polygon(q[0],q[1:]).buffer(0) for q in read('../../../expansion/region5/coastalWater.json')],grid_size=.001)
ships={'shijing':Point(-13340.76,38788.96),'nanpu':Point(41345.47,-29681.2)}
if __name__=='__main__':
 sea=ocean();wet=mapped()
 print('ocean',sea.geom_type,sea.bounds,'mapped',wet.geom_type,wet.bounds)
 for k,p in ships.items():
  line=LineString([p,(-16300,32900) if k=='shijing' else (32000,-31000)])
  print(k,p.distance(sea),p.distance(wet),line.length,line.intersection(sea).length,line.intersection(wet).length)
  print('water polygons',[(r.bounds,round(r.area)) for r in wet.geoms if r.distance(p)<1200][:8])

