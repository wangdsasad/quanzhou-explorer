"""Read-only linkage audit of group 13 sources, independent of the GIS rebuild."""
from roster import *
from collections import Counter
from shapely import LineString,distance,points
import hashlib
def read(key):
    return json.loads((HERE/(key+'.json')).read_text('utf8'))
def audit():
    keys=('ways','corridors','streets','towns','parcels')
    def hashes():return {k:hashlib.sha256((HERE/(k+'.json')).read_bytes()).hexdigest() for k in keys}
    sources=hashes()
    ways={v['roadId']:v for v in read('ways')}
    cs=read('corridors')
    ss=read('streets')
    streets={s['roadId']:s for s in ss}
    assert len(streets)==len(ss)==len(cs)==len({c['roadId'] for c in cs})
    assert len({v['town'] for v in cs})==72
    towns=read('towns')
    mismatch=Counter();maxError=0
    for c in cs:
        s=streets[c['roadId']]
        w=ways[c['originRoadId']]
        for k in ('town','district','wayId','townBasis'):
            if c[k]!=w[k] or s[k]!=w[k]:mismatch[k]+=1
        if s['points']!=c['points']:mismatch['points']+=1
        if not w['name'] and s.get('name'):mismatch['unexpectedName']+=1
        err=float(max(distance(points(c['points']),LineString(w['points']))))
        maxError=max(maxError,err)
        if err>.1:mismatch['vertexOffSourceByMoreThan10cm']+=1
    coverage=[]
    for v in towns:
        rs=[r for r in cs if r['town']==v['town']]
        coverage.append(dict(town=v['town'],district=v['district'],streets=len(rs),uniqueWays=len({r['wayId'] for r in rs}),buildings=sum(len(r['buildings']) for r in rs)))
    assert hashes()==sources,'Group 13 export changed during check. Retry when stable.'
    report=dict(scope='source linkage of group 13 export at these hashes, not physical walkability',sourceHashes=sources,streets=len(ss),towns=len(coverage),minDistinctWays=min(r['uniqueWays'] for r in coverage),maxVertexErrorM=round(maxError,5),mismatch=mismatch,coverage=coverage)
    print({k:v for k,v in report.items() if k not in ('coverage','sourceHashes')})
    save('handoff11.json',report)
if __name__=='__main__':audit()
