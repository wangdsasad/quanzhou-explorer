"""Cross-check the published geometry and the full three-dimensional walking report."""
from context13 import read,save,HERE,CACHE
from collections import Counter,defaultdict
from hashlib import sha256
from math import dist
import csv,sys

raw=read(CACHE/(sys.argv[1] if len(sys.argv)>1 else 'strictCheck.json'))
s=raw['summary']
assert s['audit']['ok'] and not s['preview'] and s['step']<=.25
assert s['coverage'][0]['streets']==4979 and s['towns']==100
assert not any(s[k] for k in ('faults','entry','missingBuildings','failedDoors','poiBlocked','linkBlocked'))
assert s['pois']>=135 and s['links']==554 and not s['counts']['missingLegacy']
streets=read(HERE/'corridors.json')
status=read(CACHE/'coverage13.json')
assert not status['overlappingWays'] and not status['duplicateBuildings']
byid={r['id']:r for r in raw['rows'] if r['id'].startswith('q5-')}
byhouse={b['id']:b for b in raw['buildings']}
assert len(byid)==len(streets)==status['corridors']
assert len(byhouse)==len(raw['buildings'])==status['doorCount']
groups=defaultdict(list)
for c in streets:groups[(c['district'],c['town'])].append(c)
assert len(groups)==72
rows=[];stages=defaultdict(Counter);allstats=Counter()
for town in status['coverage']:
    cs=groups[town['district'],town['town']]
    counts=Counter(towns=1,segments=len(cs),named=town['names'],mapped=0,inferred=0)
    ways=set()
    for c in cs:
        r=byid.pop(c['id'])
        assert c['roadId']==r['roadId'] and r['entryClear'] and not r['faults'] and not r['uncovered']
        assert abs(r['meters']-sum(map(dist,c['points'],c['points'][1:])))<.002
        counts.update(meters=r['meters'],streetSamples=r['samples'],entries=1)
        ways.add(c['wayId'])
        for b in c['buildings']:
            q=byhouse.pop(b['id'])
            assert q['present'] and q['ok'] and q['samples']>=2 and q['corridor']==c['id']
            counts.update(buildings=1,doors=1,doorSamples=q['samples'])
            counts['mapped' if b['basis']=='footprint' else 'inferred']+=1
    assert len(ways)==town['ways']>=2 and counts['buildings']==town['buildings']>=2
    assert counts['mapped']==town['mapped']
    stages[town['stage']].update(counts)
    allstats.update(counts)
    rows.append([town['stage'],town['district'],town['town'],town['townBasis'],len(ways),len(cs),
                 counts['named'],round(counts['meters']/1000,3),counts['entries'],counts['streetSamples'],
                 counts['buildings'],counts['mapped'],counts['inferred'],counts['doors'],counts['doorSamples'],
                 town['occupiedKmCells'],'、'.join(town['uncoveredNames'])])
assert not byid and not byhouse and [stages[i]['towns'] for i in (1,2,3)]==[8,19,45]
for item in [allstats,*stages.values()]:item['meters']=round(item['meters'],3)
hashes={f:sha256((HERE/f).read_bytes()).hexdigest() for f in [
    'ways.json','parcels.json','base.json','towns.json','corridors.json','streets.json','footprints.json']}
root=HERE.parents[1]
for name in ('src/roadRouterLinks.json','src/roadRouterTowns.json','src/county.ts','expansion/world/check5.mjs'):
    hashes[name]=sha256((root/name).read_bytes()).hexdigest()
filename=sys.argv[1] if len(sys.argv)>1 else 'strictCheck.json'
hashes[filename]=sha256((CACHE/filename).read_bytes()).hexdigest()
legacy=[r['id'] for r in raw['rows'] if not r['id'].startswith('q5-') and r['uncovered']]
save(CACHE/'physical13.json',dict(total=allstats,stages=stages,distinctOsmWays=status['osmWays'],
    scene=s,legacyOutsideCountyPavement=legacy,sha256=hashes))
with (CACHE/'72镇实走复核.csv').open('w',encoding='utf-8-sig',newline='') as f:
    w=csv.writer(f)
    w.writerow(['阶段','区县','镇街','归属依据','去重OSM路源','实际街段','不同有名街道','实走公里','可落地入口',
                '街道采样数','场景实存楼','采用轮廓','推估位置','接路通过','楼前采样数','有楼方公里网格数','未独立收录路名'])
    w.writerows(rows)
print('total',allstats,'ways',status['osmWays'])
for k,v in stages.items():print(k,v)
