"""Subset the proposed buildings after testing. Never modify release data or street geometry."""
from density13 import *

def routes():
    paths={}
    for f in [ROOT/'tests/router/staged.json',ROOT/'tests/router/combined.json',ROOT/'src/roadRouterLinks.json']:
        if f.exists():
            paths.update((p['id'],p) for p in read(f))
    return list(paths.values())
def deviations(cs):
    paths=routes()
    shapes=[LineString(r['points']).buffer(r['width']/2+1.25) for r in paths]
    tree=STRtree(shapes)
    issues={}
    for c in cs:
        for b in c['buildings']:
            if b['id'].startswith('q5-d-'):
                for i in tree.query(house(b),predicate='intersects'):
                    issues[b['id']]=paths[i]['id']
    return issues
def select():
    original=base()
    cs=read(CACHE/'blocks/corridors.json')
    added=compare(cs,original)
    r=read(CACHE/'blocksCheck.json')
    assert not r['summary']['faults'] and not r['summary']['counts']['missingLegacy']
    assert r['summary']['towns']==100 and len(r['buildings'])==32649+len(added)
    assert set(b['id'] for b in r['buildings'])=={b['id'] for c in cs for b in c['buildings']}
    issues={b['id']:b.get('reason','door') for b in r['buildings'] if not b['ok'] or not b['present']}
    issues.update(deviations(cs))
    assert issues.keys()<=added,issues
    for c in cs:c['buildings']=[b for b in c['buildings'] if b['id'] not in issues]
    write_draft(cs,'density')
    save(CACHE/'density/exclusions13.json',issues)
    log('excluded proposals',len(issues),Counter(issues.values()))
    log('provisional paths',len(routes()),'new buildings',len(added)-len(issues))
if __name__=='__main__':select()
