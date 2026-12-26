"""Match every draft frontage with the live physical result and a fixed entry."""
from filterDensity13 import *

out=CACHE/'density'
cs=read(out/'corridors.json')
ids=compare(cs,base())
targets=read(ROOT/'src/roadRouterTowns.json')
assert targets==read(out/'sources13.json')['doorTargets']
assert not deviations(cs)
assert (out/'streets.json').read_bytes()==(HERE/'streets.json').read_bytes()
assert (out/'footprints.json').read_bytes()==(HERE/'footprints.json').read_bytes()
checks=read(CACHE/'densePhysical.json')
summary=checks['summary']
assert not summary['counts']['missingLegacy'] and summary['step']==.25
assert not any(summary[k] for k in ('faults','entry','failedDoors','missingBuildings','linkBlocked','poiBlocked'))
assert summary['audit']['ok'] and summary['pois']==135 and summary['links']==554
assert summary['coverage'][1]['uncovered']==0 and summary['towns']==100
assert summary['coverage'][1]['streets']==11033 and summary['coverage'][0]['streets']==4979
all_live={b['id']:b for b in checks['buildings']}
assert len(all_live)==len(ids)+32649 and all(b['present'] and b['ok'] for b in all_live.values())
counts=Counter()
rows=[];tally=Counter()
bytarget={}
houses=[]
for c in cs:
    if c['id'] in targets.values():bytarget[key(c)]=c
    line=LineString(c['points'])
    for b in c['buildings']:
        assert all_live[b['id']]['corridor']==c['id']
        houses.append(b)
        if b['id'] in ids:
            counts[key(c)]+=1
            tally[b['locationBasis']]+=1
            assert not b['sourceIds'] and '推估' in b['style']
            assert abs(house(b).distance(Point(b['door']))-1.2)<.001
            assert line.distance(Point(b['roadPoint']))<.001
            assert LineString([b['door'],b['roadPoint']]).length>.8
assert len(bytarget)==len(counts)==72
tree=STRtree([Point(b['x'],b['z']) for b in houses])
for district,town in sorted(bytarget):
    c=bytarget[district,town]
    p=Point(c['entry']);u,v=sin(c['heading']),cos(c['heading'])
    d=Counter()
    for i in tree.query(p,predicate='dwithin',distance=150):
        b=houses[i]
        dx,dz=b['x']-p.x,b['z']-p.y
        front=dx*u+dz*v
        lateral=dx*v-dz*u
        fresh=b['id'] in ids
        d['total']+=1;d['added']+=int(fresh)
        if front>5 and abs(lateral)<front*.9:
            d['front']+=1;d['newFront']+=int(fresh)
            d['left' if lateral>0 else 'right']+=1
    rows.append([district,town,c['id'],c['name'],counts[district,town],d['total']-d['added'],d['total'],d['added'],
                 d['front']-d['newFront'],d['front'],d['left'],d['right']])
with (out/'入口补密.csv').open('w',encoding='utf-8-sig',newline='') as f:
    w=csv.writer(f);w.writerow(['区县','镇街','锁定入口','名称','全镇补密','150米原楼','150米现楼','150米新增',
                              '前方原楼','前方现楼','前方左侧','前方右侧']);w.writerows(rows)
meta=dict(added=len(ids),towns=len(counts),total=len(all_live),unchanged=32649,
          unchangedStreets=len(cs),minTown=min(counts.values()),basis=tally,
          near150m=sum(r[7]>0 for r in rows),bothSides=sum(bool(r[10] and r[11]) for r in rows),
          sparse=[r[1] for r in rows if not r[7]],routePaths=len(routes()),
          streetSamples=summary['samples'],addedDoorSamples=sum(all_live[i]['samples'] for i in ids),
          physicallyVerified=True,blocked=summary['faults'],missing=summary['missingBuildings'],failed=summary['failedDoors'],
          sha256=hashlib.sha256((out/'corridors.json').read_bytes()).hexdigest())
save(out/('current13.json' if (HERE/'release13.json').exists() else 'auditDensity13.json'),meta)
print(meta)
for r in rows:
    if r[1] in ['洛阳镇','崇武镇','马甲镇']:print(r)
