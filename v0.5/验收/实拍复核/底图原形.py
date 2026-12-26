import os,osmium,json,sys,csv,math
from pathlib import Path
from shapely.geometry import Polygon,MultiPolygon,Point,LineString
from shapely.ops import unary_union
from shapely import STRtree
base=Path(__file__).parent
src=base.parents[1]
def get(p):return json.loads(Path(p).read_text(encoding='utf-8-sig'))
def save(p,o):Path(p).write_text(json.dumps(o,ensure_ascii=False),encoding='utf-8')
folder=base/('预检' if '--dev' in sys.argv else '离线')
folder.mkdir(exist_ok=True)
links=get(src/'tests/footage/17/candidates.json')
wanted={str(c['way']):k for k,c in links.items()}
frozen=get(base/'首测/全量轮廓.json')['ids']
path=base/'首测/独立地块原始坐标.json'
raw=get(path) if path.exists() else {}
if '--source' in sys.argv or set(links)-set(raw):
 class OSM(osmium.SimpleHandler):
  def area(self,a):
   k=str(a.orig_id()) if a.from_way() else 'relation/'+str(a.orig_id())
   if k not in wanted:return
   id=wanted[k]
   parts=[]
   for ring in a.outer_rings():
    v=[[(n.lon-118.5865803)*101020,(24.9153194-n.lat)*110770] for n in ring]
    if len(v)>=4:parts.append(v[:-1])
   if parts:raw[id]=dict(key=k,rings=parts)
 OSM().apply_file(str(Path(os.environ['TEMP'])/'qz-osm'/'fujian-latest.osm.pbf'),locations=True,idx='flex_mem')
 save(path,raw)
print('OSM',len(raw),'requested',len(wanted), 'missing',set(links)-set(raw))
if '--source' in sys.argv:sys.exit(int(bool(set(links)-set(raw))))
def shape(rings):return unary_union([Polygon(t).buffer(0) for t in rings])
def axis(poly):
 co=list(poly.minimum_rotated_rectangle.exterior.coords)
 return max((math.dist(u,v),math.degrees(math.atan2(v[1]-u[1],v[0]-u[0]))%180) for u,v in zip(co,co[1:]))[1]
def angle(a,b):return round(abs((axis(a)-axis(b)+90)%180-90),3)
def inside2d(poly):
 if poly.geom_type=='Polygon':return poly
 return max([p for p in poly.geoms if p.geom_type=='Polygon'],key=lambda p:p.area)
def sample(poly):
 p=poly.representative_point();c=poly.centroid
 if c.within(poly) and c.distance(poly.boundary)>p.distance(poly.boundary):p=c
 return list(p.coords[0])
scene=get(src/'expansion/world/sceneGeometry.json')
if '--trial' in sys.argv:
 curr={t['id']:t['parts'] for t in get(src/'tests/footage/17/trial.json')}
else:curr=get(folder/'全量轮廓.json')['ids']
items=[b['buildingId'] for b in get(folder/'证据核对.json')['buildings'] if b['buildingId'].startswith('base-lot:')]
idx=[];features=[]
def add(k,v):
 if not v.is_empty:idx.append(k);features.append(v)
for r in scene['buildings']:
 if r['id'] not in items:add(r['id'],Polygon(r['ring']).buffer(0))
for r in scene['roads']:
 if len(r['points'])>1:add('道路 '+r['id'],LineString(r['points']).buffer(r['width']/2,cap_style='flat',join_style='bevel'))
for r in get(src/'src/sceneLinks5.json')+get(src/'expansion/world/buildingLinks.json')+get(src/'src/roadRouterLinks.json'):
 path=r.get('path',r.get('points'))
 if len(path)>1:add('入口 '+r['id'],LineString(path).buffer(.31))
for k in items:
 if k in curr:add(k,shape(curr[k]))
tree=STRtree(features)
result=[]
for k in items:
 if k not in curr or k not in raw:
  result.append(dict(id=k,error='缺轮廓'))
  continue
 earlier=shape(frozen[k]);now=shape(curr[k])
 original=shape(raw[k]['rings'])
 ratio=now.intersection(original).area/original.area
 outside=now.difference(original).area
 conflicts=[];oldConflicts=[]
 for s,out in [(now,conflicts),(earlier,oldConflicts)]:
  for ix in tree.query(s,predicate='intersects'):
   if idx[ix]==k:continue
   area=s.intersection(features[ix]).area
   if area>.025:out.append([idx[ix],round(area,3)])
 freed=earlier.difference(now).buffer(-.8)
 if not freed.is_empty:
  nearby=[features[ix] for ix in tree.query(freed,predicate='intersects') if idx[ix]!=k]
  if nearby:freed=freed.difference(unary_union(nearby).buffer(.8))
 release=sample(inside2d(freed)) if not freed.is_empty and freed.area>2 else None
 inner=[sample(Polygon(part).buffer(0)) for part in curr[k]]
 result.append(dict(id=k,osm=raw[k]['key'],oldDeg=angle(earlier,original),newDeg=angle(now,original),ratio=round(ratio,6),outside=round(outside,4),oldConflicts=oldConflicts,conflicts=conflicts,inner=inner,freed=release))
name='候选地块' if '--trial' in sys.argv else '地块复测'
save(folder/(name+'.json'),result)
with (folder/(name+'.csv')).open('w',encoding='utf-8-sig',newline='') as f:
 w=csv.writer(f);w.writerow(['地块','OSM 对象','原长轴偏角°','现长轴偏角°','原轮廓覆盖率','轮廓外面积 m²','原重叠','现重叠'])
 for r in result:w.writerow([r.get(k) for k in ['id','osm','oldDeg','newDeg','ratio','outside','oldConflicts','conflicts']])
errors=[r for r in result if r.get('error') or r['ratio']<.97 or r['outside']>1 or r['newDeg']>max(.5,r['oldDeg']) or r['conflicts']]
for r in result: print(r.get('id'),r.get('oldDeg'),r.get('newDeg'),r.get('ratio'),r.get('outside'),str(r.get('conflicts'))[:160])
print('issues',len(errors))
if errors:sys.exit(1)
