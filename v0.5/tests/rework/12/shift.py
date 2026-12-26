from common import *
from shapely.ops import substring
r=next(r for r in read('tests/rework/layers12') if r['id'].endswith('632'))
m=LineString([r['points'][0],r['points'][-1]])
geom=read('expansion/world/sceneGeometry')
roads=[(r['id'],r['width'],LineString(r['points'])) for r in geom['roads'] if 'rw12' not in r['id'] and any(23100<x<23400 and -18300<z<-18100 for x,z in r['points'])]
b=[Polygon(r['ring']) for r in geom['buildings'] if any(23100<x<23400 and -18300<z<-18100 for x,z in r['ring'])]
wet=STRtree(fields())
for id_,w,l in roads:
 if l.distance(m)<20:print(id_,w,round(l.distance(m),2),list(l.intersection(m.buffer(10)).coords)[:4] if l.intersection(m.buffer(10)).geom_type=='LineString' else '')
for shift in [2,3,4,5,5.5,6,7]:
 p,q=[(m.interpolate(t).x,m.interpolate(t).y-shift) for t in (6,113)]
 x=LineString([m.coords[0],p,q,m.coords[-1]])
 deck=substring(x,x.project(Point(p))+3.21,x.project(Point(p))+96.14)
 print(shift,min([t.distance(deck) for t in b]+[999]),wet.geometries[wet.nearest(x)].distance(x),[(id_,w,round(l.distance(deck),2)) for id_,w,l in roads if l.distance(deck)<12])
