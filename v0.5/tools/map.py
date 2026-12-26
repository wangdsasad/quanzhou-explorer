"""Build the 1 km district with a small visual apron. See frontage.py for the surveyed street overlay."""
import json, random, math
import shapely as sh
from shapely import LineString, Point, Polygon, box
from osm import ways
import frontage
random.seed(921)
r=random.uniform
clip=box(-890,-600,240,520)
limits=[-825,-540,175,460]
defaults=dict(secondary=10,tertiary=8,living_street=4,residential=6,unclassified=5,service=3,footway=2.4,path=2,steps=2.4)
roads=[]
layers=[[],[],[],[]]
main=['西街','中山中路','中山北路','东街']
for i,t,p in ways:
    if i=='229531797': temple=Polygon(p)
    if t.get('highway') not in defaults:continue
    try:w=float(t['width'])
    except (KeyError,ValueError):w=defaults[t['highway']]
    n=t.get('name','')
    if n=='东街':w=8
    a=LineString(p).intersection(clip)
    for seg in sh.get_parts(a):
        if seg.length<0.2:continue
        k=0 if i=='166164157' else 1 if w>=6 else 2
        roads.append(dict(id=i,n=n,w=w,p=list(seg.coords),k=k))
        layers[k].append(seg.buffer(w/2,quad_segs=4))
        layers[3].append(seg.buffer(w/2+(2.25 if n in main else 1.1),quad_segs=4))
layers[1].append(Point(0,0).buffer(14))
layers[1].append(Polygon([(4,-6),(34,6),(34,11),(4,9)]))
layers[3].append(Point(0,0).buffer(16))
layers[3].append(Polygon([(-586,-89),(-582,-119),(-538,-116),(-538,-82)]))
# The base sampler must not change when we add an authored forecourt.

surface=[]
used=Polygon()
for layer in layers:
    if layer is layers[3]:
        base_layers=used.union(sh.union_all(layer).difference(used).simplify(.06))
        layer.extend(frontage.plazas)
    geo=sh.union_all(layer).difference(used).simplify(.06)
    used=used.union(geo)
    tri=sh.constrained_delaunay_triangles(geo)
    surface.append([round(float(a),2) for t in sh.get_parts(tri) for xy in list(t.exterior.coords)[:3] for a in xy])
reserved=sh.union_all([base_layers.buffer(-.55),temple.buffer(.7),Point(0,0).buffer(16.3),Point(-229,-102).buffer(8)])
sh.prepare(reserved)
houses=[]
grid={}
def buckets(poly):
    a,b,c,d=poly.bounds
    for x in range(math.floor(a/20),math.floor(c/20)+1):
        for z in range(math.floor(b/20),math.floor(d/20)+1):yield x,z
def hits(poly):
    return reserved.intersects(poly) or any(poly.intersects(other) for key in buckets(poly) for other in grid.get(key,[]))
def place(x,z,w,d,a,kind):
    u,v=math.cos(a),math.sin(a)
    poly=Polygon([(x+i*w*u/2-j*d*v/2,z+i*w*v/2+j*d*u/2) for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]])
    if hits(poly):return False
    for key in buckets(poly):grid.setdefault(key,[]).append(poly)
    houses.append([round(x,2),round(z,2),round(w,2),round(d,2),round(a,5),kind])
    return True
for road in sorted(roads,key=lambda a: (a['id']!='166164157',a['n'] not in main,-a['w'])):
    line=LineString(road['p'])
    name=road['n']
    kind=1 if name=='西街' else 2 if name in main else 3 if road['w']>4.5 else 4
    for side in [-1,1]:
        if name=='东街':
            if road['id']=='548159188' and side==1:continue
            if road['id']=='1568580743' and side==1:continue
        at=0
        while at<line.length-4:
            w=r(5.1,8.6) if kind==1 else r(6.3,11.8)
            d=r(7.8,12.2)
            if line.length-at<w+3:w=min(w+3,line.length-at)
            p=line.interpolate(at)
            q=line.interpolate(at+w)
            a=math.atan2(q.y-p.y,q.x-p.x)+(math.pi if side<0 else 0)
            offset=road['w']/2+(2.35 if kind==2 else 2 if kind==1 else 1.0)+r(0,.38)+d/2
            x=(p.x+q.x)/2+math.sin(a)*offset
            z=(p.y+q.y)/2-math.cos(a)*offset
            if math.hypot(x,z)<48 and kind==1: typ=2
            else:typ=kind
            if place(x,z,w,d,a,typ):at+=w+r(.09,.32)
            else:at+=.88
# Background blocks fill unmapped interiors while leaving alleys
for row in range(-39,34):
    for col in range(-63,22):
        x=col*15-row*2.48
        z=row*16+col*2.325
        if clip.contains(Point(x,z)):place(x,z,r(9,14.4),r(9,15),.154+random.choice([0,math.pi]),5)
trees=[]
for i in range(2700):
    x,z=r(-865,210),r(-560,485)
    poly=Point(x,z).buffer(1.3)
    if not hits(poly):trees.append([round(x,1),round(z,1)])
houses,trees,fronts,seedIds=frontage.replace(houses,trees)
data=dict(fronts=fronts,seedIds=seedIds,license='© OpenStreetMap contributors · ODbL 1.0 · https://osm.org/copyright',origin=[118.5865803,24.9153194],limits=limits,roads=roads,surface=surface,houses=houses,trees=trees,temple=list(temple.exterior.coords))
with open('public/west.json','w',encoding='utf8') as f:json.dump(data,f,ensure_ascii=False,separators=(',',':'))
print('roads',len(roads),'west',LineString(next(m['p'] for m in roads if m['id']=='166164157')).length,'buildings',len(houses),'trees',len(trees))
print([h for h in houses if math.hypot(h[0],h[1])<36])


