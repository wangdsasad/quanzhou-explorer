"""Read-only cross-check of the 17 group scene export against the q5 catalogue."""
from build13 import CACHE,HERE,ROOT,read,save,house,Polygon,Point
from shapely import LineString
from collections import Counter

catalogue=read(HERE/'corridors.json')
outlines=read(HERE.parent/'world/sceneGeometry.json')['buildings']
paths=read(ROOT/'src/sceneLinks5.json')
links={p['id']:p for p in paths}
polys={p['id']:Polygon(p['ring']) for p in outlines if p['id'].startswith('q5-')}
sources={f['buildingId']:Polygon(f['ring']) for f in read(HERE/'footprints.json')}
assert len(links)==len(paths)==len(polys)==sum(p['id'].startswith('q5-') for p in outlines)
worst=Counter()
failures=[]
for c in catalogue:
    axis=LineString(c['points'])
    for b in c['buildings']:
        code=b['id']
        line=links.pop(code)
        drawn=polys.pop(code)
        expected=sources.pop(code) if b['basis']=='footprint' else house(b)
        assert line['streetId']==c['id'] and line['roadId']==c['roadId']
        assert line['path']==b.get('doorPath',[b['door'],b['roadPoint']])
        delta={'facade':expected.boundary.hausdorff_distance(drawn.boundary),
               'setback':abs(drawn.distance(Point(line['path'][0]))-1.2),
               'axis':axis.distance(Point(line['path'][-1]))}
        for k,v in delta.items():worst[k]=max(worst[k],v)
        if max(delta.values())>.002:failures.append(dict(id=code,**delta))
assert not links and not polys and not sources
report=dict(checked=len(paths),maxDeltaMetres=dict(worst),errors=failures)
save(CACHE/'scene13.json',report)
print(len(paths),worst,len(failures),failures[:3])
assert not failures
