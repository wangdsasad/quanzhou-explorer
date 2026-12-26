from build13 import *
out=CACHE/sys.argv[1] if len(sys.argv)>1 else HERE
cs=read(out/'corridors.json');roads=read(out/'streets.json')
fps=read(out/'footprints.json')
ways=read(HERE/'ways.json')
lookup={r['roadId']:r for r in ways}
registry=Counter()
byid=defaultdict(list)
seen={};door_count=0
duplicates=[];overlaps=[]
for c,g in zip(cs,roads,strict=True):
    src=lookup[c['originRoadId']]
    assert key(c)==key(g)==key(src)
    assert c['wayId']==src['wayId'] and walkable(src)
    assert c['roadId']==g['roadId'] and c['points']==g['points']
    assert c['id'].startswith('q5-') and g['roadId'].startswith('q5-')
    assert g['name']==(src.get('name') or '').strip() or src.get('name') in ('无','无名','未命名','无名路')
    if g['name']:assert c['name']==g['name']
    assert not c['sourceIds']
    trace=LineString(c['points'])
    assert trace.distance(Point(c['entry']))<.001
    source=LineString(src['points'])
    assert source.buffer(.03,quad_segs=2).covers(trace),c['id']
    for other in byid[c['wayId']]:
        if trace.distance(other[0])>.01:continue
        length=trace.intersection(other[0]).length
        if length>.2:overlaps.append([other[1],c['id'],length])
    byid[c['wayId']].append((trace,c['id']))
    for b in c['buildings']:
        assert b['id'] not in seen and b['id'].startswith('q5-')
        assert not b['sourceIds'] and b['basis'] in ('footprint','inferred') and '推估' in b['style']
        assert trace.distance(Point(b['roadPoint']))<.001
        assert hypot(*vec(b['door'],b['roadPoint']))>.79
        seen[b['id']]=b
        door_count+=1
    registry[c['originRoadId']]+=1
fp={f['buildingId']:f for f in fps}
assert len(fp)==len(fps)==sum(b['basis']=='footprint' for b in seen.values())
polys=[]
for b in seen.values():
    if b['basis']=='footprint':
        assert b['footprintId']==b['id']
        shape=Polygon(fp[b['id']]['ring'])
    else:shape=house(b)
    assert abs(shape.distance(Point(b['door']))-1.2)<.001,b['id']
    polys.append(shape)
tree=STRtree(polys)
for i,p in enumerate(polys):
    for j in tree.query(p,predicate='intersects'):
        if j>i and p.intersection(polys[j]).area>.01:duplicates.append([int(i),int(j)])
stats=read(out/'summary13.json')
assert len(stats['stats'])==72 and all(t['ways']>1 and t['buildings']>1 for t in stats['stats'])
coverage=[]
for t in stats['stats']:
    raw=[w for w in ways if key(w)==key(t)]
    names={w['name'] for w in raw if w.get('name') and walkable(w)}
    covered={g['name'] for g in roads if key(g)==key(t) and g['name']}
    coverage.append({**t,'namedSources':len(names),'uncoveredNames':sorted(names-covered),
        'originalWays':len(set(w['wayId'] for w in raw if walkable(w)))})
log('checked',len(cs),'segments',len(byid),'unique OSM ways',door_count,'entrances',len(duplicates),'duplicate buildings',len(overlaps),'overlaps')
log('traces',overlaps[:4])
log('minimum ways',min(t['ways'] for t in coverage),'buildings',min(t['buildings'] for t in coverage))
save(CACHE/'coverage13.json',dict(corridors=len(cs),osmWays=len(byid),sourceSegments=len(registry),doorCount=door_count,
    duplicateBuildings=duplicates,overlappingWays=overlaps,coverage=coverage))
assert not duplicates and not overlaps
