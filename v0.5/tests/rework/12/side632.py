from common import *
from shapely.ops import substring
r=next(r for r in read('tests/rework/layers12') if r['id'].endswith('-632'))
m=LineString([r['points'][0],r['points'][-1]])
geom=read('expansion/world/sceneGeometry')
roads=[(r['id'],r['width'],LineString(r['points'])) for r in geom['roads'] if 'rw12' not in r['id'] and any(23100<x<23400 and -18300<z<-18100 for x,z in r['points'])]
b=[Polygon(r['ring']) for r in geom['buildings'] if any(23100<x<23400 and -18300<z<-18100 for x,z in r['ring'])]
w=STRtree(fields())
doors=[LineString(r['path']) for r in read('src/sceneLinks5') if any(23100<x<23400 and -18300<z<-18100 for x,z in r['path'])]
base=read('expansion/region5/base')['roads']
traffic=unary_union([LineString(base[j-8983][3]).buffer(8.65) for j in [12219,12220]])
for shift in [6,7,8,9,10,11,12,13,14,15]:
    p,q=[(m.interpolate(t).x,m.interpolate(t).y+shift) for t in (6,113)]
    x=LineString([m.coords[0],p,q,m.coords[-1]])
    a,b0=sorted(x.project(Point(j)) for j in x.intersection(traffic.buffer(1.8)).coords)
    deck=substring(x,a-29,b0+29)
    print(shift,'wall',round(min([t.distance(x) for t in b]+[999]),2),'wet',round(w.geometries[w.nearest(x)].distance(x),2),'doors',round(min([t.distance(x) for t in doors]+[999]),2),'curve',round(a-29-x.project(Point(p)),2),round(x.project(Point(q))-b0-29,2),'road',[(id_,w,round(l.distance(deck),2)) for id_,w,l in roads if l.distance(deck)<15])
