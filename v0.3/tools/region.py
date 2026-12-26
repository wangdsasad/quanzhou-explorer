"""Convert local OSM extracts to metre coordinates in the existing clock-tower frame.
Run from v0.2 with Python 3 + shapely 2. No network calls during generation or play.
"""
from osm import osm, tags, xy
import xml.etree.ElementTree as ET
import math, random, json
from shapely import affinity, get_parts, STRtree
from shapely.geometry import Point,Polygon,LineString,box
from shapely.ops import unary_union

random.seed(720)
r=random.random
roots=[osm]+[ET.parse('data/source/'+s+'.osm').getroot() for s in ('qingyuan','fengze','luoyang')]
nodes={n.get('id'):xy(n) for root in roots for n in root.findall('node')}
ways={w.get('id'):(tags(w),[nodes[n.get('ref')] for n in w.findall('nd') if n.get('ref') in nodes]) for root in roots for w in root.findall('way')}
# Georeference the hand-built sites separately from the procedural context.
sites=[[-110.808,-2555.572,-.644],[-518.735,-2639.904,-.150892516],[-449.4,-1731.99,-.0082],[9050.41,-4319.32,-.56266]]
for i,(lon,lat) in enumerate([(118.5854834084,24.9383903798),(118.5814452,24.9391517),(118.58213165,24.9309553)]):
 sites[i][:2]=[round((lon-118.5865803)*101020,3),round((24.9153194-lat)*110770,3)]
def rect(i,w,z1,z2,offset=0):
 x,z,a=sites[i]
 return affinity.translate(affinity.rotate(box(offset-w,z1,offset+w,z2),-a,(0,0),use_radians=True),x,z)
old=box(-825,-540,175,460)
plots=[rect(0,80,-92,209),rect(1,77,-68,176),rect(2,20,-48,48),rect(3,7,-365,366),rect(3,26,-537,-467,25)]
area=box(-2380,-5650,10800,1250)
cut=unary_union([old.buffer(-3)]+plots)
usable=area.difference(cut)
def coords(g):return [[round(x,1),round(z,1)] for x,z in g.coords]
def poly(i):return Polygon(ways[i][1]).buffer(0)
def rings(sh):
 return [coords(sh.exterior)]+[coords(l) for l in sh.interiors]
lake=poly('229394561').difference(unary_union([poly(i) for i in ['229394562','229394563','229394564']]))
park=poly('294648663')
# Follow 泉州湾 coastline ways SE -> Luoyang river and back out to the sea.
coast=ways['319069253'][1]+ways['9213369'][1][1:]+ways['9213891'][1][1:68]
river=Polygon(coast+[(13900,-4690),(13900,3000),(8030,3000)]).buffer(0)
water=[rings(river),rings(lake)]
greens=[rings(park)]
waterPoly=[river,lake]
build=[]
roads=[]
roadPoly=[]
parkPoly=[park]
width={'trunk':12,'motorway':13,'primary':11,'secondary':9,'tertiary':8,'trunk_link':6,
       'residential':6,'unclassified':5,'living_street':5,'pedestrian':5,'cycleway':3,'footway':3.1,'steps':3.3,'service':4.3,'path':2.3,'track':3}
for i,(t,p) in ways.items():
 if len(p)<2 or i in ['325153361','325181482','538349866','229394561','229394562','229394563','229394564','294648663']:continue
 k=t.get('highway','')
 if k and (k in width or k.endswith('_link')) and t.get('tunnel')!='yes':
  line=LineString(p).simplify(.42)
  if not area.intersects(line):continue
  w=width.get(k,5)
  if i in ('297539087','297539084','297539083','297539090'):w=4.6
  bridge=int(t.get('bridge','no')!='no')
  if k in ['motorway','trunk','primary','secondary'] and t.get('oneway') not in ['yes','1']: w*=1.52
  kind=2 if w>=8 else 1 if w>4.8 else 0
  for s in get_parts(line.intersection(usable)):
   if s.geom_type!='LineString' or s.length<.8:continue
   roads.append([round(w,1),kind,bridge,coords(s)])
   roadPoly.append(s.buffer(w/2+1.9,quad_segs=2))
  continue
 if len(p)<4 or p[0]!=p[-1]:continue
 k=t.get('landuse')
 if not (t.get('natural')=='water' or k in ['grass','forest'] or t.get('building') or t.get('leisure')=='park'):continue
 g=poly(i)
 if not area.intersects(g) or g.area<50:continue
 if t.get('natural')=='water':
  if g.area<800 or g.area>2300000 or g.intersects(lake) or g.intersects(river):continue
  for sub in get_parts(g.intersection(usable)):
   if sub.area>500:
    water.append(rings(sub.simplify(1)))
    waterPoly.append(sub)
 elif t.get('building'):
  if i not in ('294978292','294978293','297539094','1217924377','1217924382'):build.append((t,g))
 elif g.area>2000:
  for sub in get_parts(g.intersection(usable)):
   if sub.area>500:
    greens.append(rings(sub.simplify(2)))
    parkPoly.append(sub)
def occupied(shapes):
 tree=STRtree(shapes)
 return lambda g:len(tree.query(g,predicate='intersects'))>0
blocked=occupied(plots+[old.buffer(1)]+waterPoly+roadPoly)
woodland=occupied(parkPoly)
lots=[]
reserved=[]
def put(g,h,real):
 if g.area<63 or g.area>8800 or blocked(g) or (not real and woodland(g)):return
 u,v,b,c,_=list(g.minimum_rotated_rectangle.exterior.coords)
 w,d=math.dist(u,v),math.dist(v,b)
 if min(w,d)<4:return
 a=math.atan2(v[1]-u[1],v[0]-u[0])
 x,z=g.centroid.coords[0]
 if x>8050 and z< -3550:h=min(h,14)
 if -1000<x<250 and -3110<z<-2220:h=min(h,24)
 if h>18 and min(w,d)<12:h=15
 if h>33 and w>54:h=27
 lots.append([round(x,1),round(z,1),round(w*.94,1),round(d*.94,1),round(a,3),round(h,1)])
 reserved.append(g.buffer(1))
for t,g in build:
 lvl=t.get('building:levels','')
 h=int(lvl)*3.2 if lvl.isdecimal() else random.choice([7,10,13,16,22,28])
 put(g,min(83,h),True)
# Fill only uncharted blocks. Align building courtyards and avenue trees to road tangents.
taken=occupied(reserved)
extra={}
def free(g):
 x,z=g.centroid.coords[0]
 a,b=int(x//70),int(z//70)
 for i in range(a-1,a+2):
  for j in range(b-1,b+2):
   if any(h.intersects(g) for h in extra.get((i,j),[])):return False
 if blocked(g) or taken(g) or woodland(g):return False
 extra.setdefault((a,b),[]).append(g.buffer(2))
 return True
for w,k,b,p in roads:
 if k==0 or b:continue
 line=LineString(p)
 for t in range(14,int(line.length),34):
  x,z=line.interpolate(t).coords[0];u,v=line.interpolate(t+3).coords[0]
  ang=math.atan2(v-z,u-x)
  for side in [-1,1]:
   if r()<.21:continue
   a=11+r()*17;d=9+r()*12;off=side*(w/2+6+d*.5+r()*9)
   g=affinity.translate(affinity.rotate(box(-a/2,-d/2,a/2,d/2),ang,(0,0),use_radians=True),x-off*math.sin(ang),z+off*math.cos(ang))
   if free(g): put(g,random.choice([6,9,9,12,15,18,21,27,39,48]),False)
# Compact blocks of two- to five-storey houses north of the museums.
# Generate infill while keeping mapped streets and landscape parcels clear.
reserve=occupied([rect(0,119,-128,226),rect(1,125,-101,198)])
for k in range(27):
 for j in range(63):
  x,z=-1230+29*j+r()*5,-3420+32*k+r()*4
  if r()<.15 or z> -2480 and x< -815 or z> -2570 and x> -400:continue
  w,d=12+r()*12,10+r()*10
  a=-.08+math.sin(j*.41)*.15
  g=affinity.translate(affinity.rotate(box(-w/2,-d/2,w/2,d/2),a,(0,0),use_radians=True),x,z)
  if not reserve(g) and free(g):put(g,random.choice([6,9,9,12,12,15,18]),False)
trees=[]
noPlant=occupied(reserved+plots+[old]+waterPoly+roadPoly)
def plant(x,z,y):
 if not noPlant(Point(x,z)):trees.append([round(x,1),round(z,1),round(y,1)])
for w,k,b,p in roads:
 if b:continue
 line=LineString(p)
 for t in range(6,int(line.length),15 if k else 23):
  x,z=line.interpolate(t).coords[0];u,v=line.interpolate(t+1).coords[0]
  ang=math.atan2(v-z,u-x)
  if x>1100 and x<8050 and r()<.48:continue
  for s in [-1,1]:
   if r()<.28:continue
   d=s*(w/2+2.6+r()*2)
   plant(x-d*math.sin(ang),z+d*math.cos(ang),4+r()*4)
for x1,z1,x2,z2,count in [(-1200,-2510,155,-1360,5800),(-1700,-3440,650,-2420,2700),(8150,-5290,10100,-3570,2250),(-1700,-1280,620,-400,1100)]:
 for _ in range(count):
  x,z=random.uniform(x1,x2),random.uniform(z1,z2)
  plant(x,z,3.4+r()*7)
# Screen service yards with groups of banyans. Keep the actual park paths and shore.
for boundary in [*lake.interiors,lake.exterior]:
 for distance in range(0,int(boundary.length),4):
  x,z=boundary.interpolate(distance).coords[0]
  for _ in range(5):
   u,v=x+r()*32-16,z+r()*32-16
   if park.contains(Point(u,v)):plant(u,v,5+r()*8.8)
for _ in range(2800):
 x,z=random.uniform(-754,-34),random.uniform(-1976,-1571)
 plant(x,z,4+r()*8)
for i in [0,1]:
 x,z,a=sites[i]
 for _ in range(1220):
  tx,tz=random.uniform(-159,159),random.uniform(-147,182)
  if abs(tx)<81 and tz> -94:continue
  u,v=x+tx*math.cos(a)+tz*math.sin(a),z-tx*math.sin(a)+tz*math.cos(a)
  plant(u,v,5.4+r()*9)
print('roads / water / parks / buildings / trees',len(roads),len(water),len(greens),len(lots),len(trees),sites)
with open('public/region.json','w',encoding='utf-8') as f:
 json.dump(dict(credit='© OpenStreetMap contributors · ODbL 1.0',origin=[118.5865803,24.9153194],sites=sites,roads=roads,water=water,parks=greens,lots=lots,trees=trees),f,separators=(',',':'),ensure_ascii=False)
