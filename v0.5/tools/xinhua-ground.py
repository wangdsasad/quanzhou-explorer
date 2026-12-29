"""Rebuild only the design overlay for the Xinhua pilot. Run from v0.5 with Shapely 2."""
from pathlib import Path
from math import atan2, sin, cos, hypot
import json
from shapely import affinity, from_wkb, union_all, make_valid, get_parts
from shapely.geometry import Point, Polygon, LineString, box

def load(name):
    return json.loads(Path(name).read_text(encoding='utf-8-sig'))

reg=load('public/region.json')
road=reg['roads'][0]
(x0,z0),(x1,z1),(x2,z2)=road[3][:3]
a=atan2(z1-z0,x1-x0)
c=cos(a)
d=sin(a)
def local(g):
    return affinity.affine_transform(g,[c,d,-d,c,-c*x0-d*z0,d*x0-c*z0])
def point(x,z):
    return (c*(x-x0)+d*(z-z0),-d*(x-x0)+c*(z-z0))
def rect(row):
    x,z,w,h,angle,_=row
    return local(affinity.rotate(box(x-w/2,z-h/2,x+w/2,z+h/2),angle,origin=(x,z),use_radians=True))
def nearby(x,z):
    return -1350<x< -900 and -2620<z< -2080
def buffered(points,r,cap='round'):
    return LineString(points).buffer(r,quad_segs=4,cap_style=cap,join_style='round')

axis=local(LineString(road[3][:3]))
axis=LineString([axis.coords[0],axis.coords[1],axis.interpolate(300)])
window=axis.buffer(112,cap_style='flat').intersection(box(0,-18,303,100))
context=load('tests/poi/region5/context.json')
# This boundary only constrains the concept garden. No household-level data.
parcel=local(from_wkb(next(w for k,i,w in context['areas'] if i==3112702598)))
lots=[]
lanes=[]
tree=[]
protected=[]
for source in (reg,load('../v0.3/expansion/geo/base.json'),load('expansion/region5/base.json')):
    for row in source.get('lots',[]):
        if nearby(*row[:2]):lots.append(rect(row))
    for x,z,h in source.get('trees',[]):
        if nearby(x,z):tree.append(point(x,z))
    for w,k,b,points,*_ in source['roads']:
        if b or len(points)<2:continue
        if max(p[0] for p in points)<-1350 or min(p[0] for p in points)>-900 or max(p[1] for p in points)<-2620 or min(p[1] for p in points)>-2080:continue
        route=local(LineString(points))
        if window.distance(route)<w:lanes.append(route.buffer(.5*w+.055,quad_segs=5))
    for rings in source.get('parks',[])+source.get('water',[]):
        if not rings or len(rings[0])<3:continue
        polygon=Polygon(rings[0],rings[1:])
        if polygon.distance(Point(-1130,-2370))<230:protected.append(local(make_valid(polygon)))
hard=union_all([*lanes,*lots,*protected])
roots=union_all([Point(s,t).buffer(.83,quad_segs=3) for s,t in tree if -3<s<304 and -19<t<100])
safe=window.difference(hard).difference(roots)
# Continuous pavement with a separated dark stone edge. Avoid widening into
# a slip lane or carrying a straight strip across an intersection.
street=axis.buffer(11.94,cap_style='flat').intersection(safe)
lip=axis.buffer(7.19,cap_style='flat').intersection(street)
guide=axis.buffer(8.93,cap_style='flat').difference(axis.buffer(8.64,cap_style='flat')).intersection(street)
outer=street.intersection(axis.buffer(11.94,cap_style='flat').difference(axis.buffer(11.60,cap_style='flat')))
# Approaches follow the original address footprints and door centres.
fore=[]
for i in [714,715,716,717,718,719,5654,2762]:
    shape=rect(reg['lots'][i])
    l,b,r,t=shape.bounds
    fore.append(box(l-.95,7,r+.95,b+1.52))
    fore.append(shape.buffer(.98,join_style='mitre'))
fore.extend([box(91,10,109,19),box(125,10,141,18),box(159,10,174,16),box(195,10,212,19),box(225,10,242,17)])
fore.extend([box(s-1.68,t-3.4,s+3.84,t+3.4) for s,t in [(129.25,23.6),(199.02,25.83),(236.05,22.58)]])
# Gardens and paths are an illustrative layout inside a residential parcel.
main=buffered([(132.65,10),(132.65,29),(134.4,33),(138,35.7),(149,36.6),(166,35),(188,35.25),(198.7,33.5),(202,30),(202,9)],2.46)
loop=buffered([(151,36),(159,44),(163,51),(164,57),(161,64),(153,71),(151,76.5),(152,82),(156,86),(166,88),(179,87),(193,81),(199,73),(200,65),(197,58),(191,52),(180,47),(176,43),(175,35)],1.77)
cross=buffered([(166,35),(166,42),(170,51),(175,57),(183,61),(191,62),(199.5,66)],1.56)
courts=union_all([main,loop,cross,Point(170,55).buffer(9.65,quad_segs=10),Point(187,79).buffer(4.55,quad_segs=6),
  buffered([(140,35),(147,51),(147,62),(153,71)],1.11),buffered([(187,35),(200,42),(206,55),(206,76),(194,81)],1.24)])
courts=courts.intersection(parcel.union(box(127,9,207,26))).intersection(safe)
pod=Point(170,55).buffer(7.9,quad_segs=10).intersection(courts)
rim=courts.difference(courts.buffer(-.32,quad_segs=3))
apron=union_all(fore).intersection(safe)
beds=union_all([Point(s,t).buffer(r,quad_segs=5) for s,t,r in [(152,54,5.7),(181,69,6.8),(195,46,5.1),(177,81,4.5),(160,76,4.6),(210,61,4.7)]])
beds=beds.intersection(safe).intersection(parcel).difference(courts)
# Use disjoint surfaces. A single material receives the paving via world UVs.
rows=[]
claimed=Polygon()
def polygons(shape):
    if shape.geom_type=='Polygon':yield shape
    elif hasattr(shape,'geoms'):
        for sub in shape.geoms:yield from polygons(sub)
def surface(tint,shape):
    global claimed
    clean=shape.difference(claimed)
    cover=[]
    for g in polygons(clean):
        if g.area<.06:continue
        poly=g.simplify(.021,preserve_topology=True)
        def coords(ring):
            return [[round(x,3),round(z,3)] for x,z in list(ring.coords)[:-1]]
        rows.append([tint,[coords(poly.exterior)]+[coords(q) for q in poly.interiors]])
        cover.append(g)
    claimed=claimed.union(union_all(cover))
surface('87847a',lip)
surface('d6aa57',guide)
surface('8b847a',outer)
surface('c9c5b9',street)
surface('b57859',pod)
surface('887f71',rim)
surface('e0c9a3',courts)
surface('bab3a6',apron)
surface('8c9956',beds)
assert claimed.intersection(hard).area<.001
assert claimed.difference(window).area<.001
# Preserve tree centres and stretch planting to fit the available verge.
islands=[[round(s,2),round(t,2)] for s,t in tree if 0<s<300 and abs(t)<16 and hard.distance(Point(s,t))>1.02 and claimed.distance(Point(s,t))<1.08 and (s<220 or abs(t)>7)]
data={'surfaces':rows,'islands':islands}
output=Path('src/clockreal/xinhuaGround.json')
output.write_text(json.dumps(data,separators=(',',':'))+'\n',encoding='utf-8')
print(len(rows),'patches,',len(islands),'tree wells,',round(claimed.area,1),'m2,',output.stat().st_size,'bytes')
