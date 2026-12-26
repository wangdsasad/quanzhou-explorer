"""Independently intersect streamed scenery with the exported mesh footprints."""
from math import cos,sin
from pathlib import Path
import json
from shapely import Polygon,STRtree,LineString
here=Path(__file__).resolve().parent
def read(name):
    return json.loads((here/name).read_text(encoding='utf8'))
sample=read('vergeSample.tmp.json')
sg=read('sceneGeometry.json')
strips=read('../../src/sceneLinksData.json')
def rectangle(r):
    a=r['a']
    c,s=cos(a),sin(a)
    w,d=(.17,.17) if r['light'] else (r['bed']/2,.495)
    return Polygon([(r['x']+i*w*c-j*d*s,r['z']+i*w*s+j*d*c) for i,j in [(-1,-1),(-1,1),(1,1),(1,-1)]])
boxes=[rectangle(r) for r in sample]
idx=STRtree(boxes)
counts={}
failures=[]
def check(category,id_,shape):
    counts[category]=counts.get(category,0)+1
    for i in idx.query(shape,predicate='intersects'):
        failures.append(dict(category=category,id=id_,item=sample[i]))
for b in sg['buildings']:
    if len(b['ring'])>=3:check('building',b['id'],Polygon(b['ring']))
for id_,x,z,u,v,width,kind,*_ in strips:
    check('strip-'+kind,id_,LineString([(x,z),(u,v)]).buffer(width*.5,cap_style='flat'))
for r in sg['roads']:
    if len(r['points'])>=2:check('road',r['id'],LineString(r['points']).buffer(r['width']*.5,cap_style='flat',join_style='bevel'))
for i,j in zip(*idx.query(boxes,predicate='intersects')):
    if i<j:failures.append(dict(category='pair',items=[sample[i],sample[j]]))
summary=dict(sample=len(sample),sources=counts,conflicts=len(failures))
print(summary,failures[:2])
(here/'vergeCheck5.json').write_text(json.dumps(dict(summary=summary,failures=failures),ensure_ascii=False,indent=1)+'\n',encoding='utf8')
assert len(sample)>0 and not failures
