"""Read-only verification of the scene export, independent of route sampling."""
from routes13 import *
from hashlib import sha256
links=read('tests/rework/links13.json')
doors=read('tests/rework/doors13.json')
arc=read('expansion/world/arcade13.json')
geometry=read('expansion/world/sceneGeometry.json')
published={b['id']:b for b in read('src/sceneLinks5.json')}
physical={b['id']:b for b in read('src/roadRouterLinks.json')}
layer=next(b for b in read('expansion/world/layers5.json') if b['id'].startswith('network:rw13-'))
scene=defaultdict(list)
for b in geometry['buildings']:
    if b['id'] in ('base-lot:1542','base-lot:1543',arc['id']):scene[b['id']].append(Polygon(b['ring']))
assert len(scene[arc['id']])==3
footprint=S.union_all(scene[arc['id']])
deviation=S.union_all([Polygon(r) for r in arc['parts']]).boundary.hausdorff_distance(footprint.boundary)
assert deviation<.002
roads=defaultdict(list)
slabs=[]
axes=[]
for r in geometry['roads']:
    if r['id'].startswith('network:rw13-') or r['id']=='base:571':roads[r['id']].append(r)
    if len(r['points'])>=2:
        axes.append(LineString(r['points']))
        slabs.append(r)
paint=STRtree(axes)
def covered(line):
    # The exporter clips away existing paved portions; check the complete
    # route against finite actual slabs including adjoining road surfaces.
    parts=[]
    for i in paint.query(line,predicate='dwithin',distance=35):
        r=slabs[i];w=r['width']
        cap=min(.26*w,.475) if r['id'].startswith(('region:','base:','approach:')) else 0
        for a,b in zip(r['points'],r['points'][1:]):
            n=math.dist(a,b)
            if n<.001:continue
            u,v=(b[0]-a[0])/n,(b[1]-a[1])/n
            cut=LineString([(a[0]-cap*u,a[1]-cap*v),(b[0]+cap*u,b[1]+cap*v)])
            if cut.distance(line)<=w/2+.001:parts.append(cut.buffer(w/2,cap_style='flat'))
    return line.difference(S.union_all(parts)).length
results=[]
for d,face in zip(doors,arc['doorFaces'],strict=True):
    p=published[d['id']]
    assert p['path']==d['path'] and p['roadId']==p['sceneRoadId']==d['roadId']
    wall=scene[d['id']][0]
    path=LineString(d['path'])
    assert wall.boundary.distance(Point(face['anchor']))<.001
    assert abs(wall.distance(Point(d['path'][0]))-1.2)<.001
    assert path.distance(footprint)>1
    assert min(LineString(r['points']).distance(Point(p['path'][-1])) for r in roads[d['roadId']])<.001
    results.append(dict(id=d['id'],clearance=path.distance(footprint),length=path.length))
denied=json.loads(gzip.decompress((out.parent/'14/current.json.gz').read_bytes()))['denied']
ban=STRtree([LineString(p).buffer(w/2+.65,quad_segs=4) for w,_,_,p in denied if len(p)>=2])
wet=STRtree(readwater()+list(polys(S.from_geojson((out.parent/'14/coast.json').read_text()))))
checks=[]
for row in links:
    data=roads[row['id']]
    assert data and row==physical[row['id']]
    segments=[LineString(r['points']) for r in data]
    axis=LineString(row['points'])
    assert not ban.query(axis,predicate='intersects').size,row['id']
    measured=axis.intersection(S.union_all(wet.geometries[wet.query(axis,predicate='intersects')])).length
    if row.get('separated'):
        assert 1<measured<1.6 and len(data)==1
        assert data[0]['kind']=='footbridge' and data[0]['heights']==layer['heights'] and data[0]['points']==layer['deck']
    else:assert measured==0
    union=S.union_all(segments)
    assert all(abs(r['width']-row['width'])<.001 for r in data)
    assert axis.buffer(.002).covers(union),row['id']
    gap=covered(axis)
    assert gap<.001,(row['id'],gap)
    checks.append(dict(id=row['id'],fragments=len(data),metres=axis.length,wet=measured,denied=False,gap=gap))
files=['src/roadRouterLinks.json','src/sceneLinks5.json','expansion/world/sceneGeometry.json','expansion/world/arcade13.json','expansion/world/layers5.json']
report=dict(sha256={n:sha256((root/n).read_bytes()).hexdigest() for n in files},links=len(checks),doors=results,parts=3,delta=deviation,rows=checks)
save('map13.json',report)
print({k:v for k,v in report.items() if k!='rows'})
