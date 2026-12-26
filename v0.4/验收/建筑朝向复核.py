"""Use the rendered footprint orientation to check the full scene building ledger independently."""
from pathlib import Path
from math import sin, cos
from collections import Counter
import json, csv, sys
from shapely import STRtree, Polygon

here = Path(__file__).resolve().parent
root = here.parent / 'expansion'
def read(path):
    return json.loads(path.read_text(encoding='utf-8-sig'))

footprints = {b['buildingId']: b for b in read(root/'geo/footprints.json')}
buildings = {b['id']: footprints.get(b.get('footprintId'), b)
             for group in ['fz','lc','jn','js']
             for c in read(root/group/'corridors.json') for b in c['buildings']}
with (here/'按场景建筑对账.csv').open(encoding='utf-8-sig') as source:
    ledger = list(csv.DictReader(source))
assert len(buildings)==len(ledger) and set(buildings)=={r['建筑编号'] for r in ledger}

def rectangle(b,mirror=False):
    c,s = cos(b['yaw']), sin(b['yaw'])*(-1 if mirror else 1)
    return Polygon([(b['x']+u*b['w']*c+v*b['d']*s,b['z']-u*b['w']*s+v*b['d']*c)
                    for u,v in [(-.5,-.5),(.5,-.5),(.5,.5),(-.5,.5)]])

ids = [r['建筑编号'] for r in ledger]
kept = [r['渲染筛选']=='保留' and r['抽检中已载入']=='是' for r in ledger]
actual = [rectangle(buildings[i]) for i in ids]
mirrored = [rectangle(buildings[i],True) for i in ids]
indexes = [STRtree(polys) for polys in [actual,mirrored]]
def colliders(i,k):
    return [int(j) for j in indexes[k].query(actual[i],predicate='dwithin',distance=.08)
            if j<i and kept[j]]

conflicts, suspects, examples = [], Counter(), []
acceptedJn = sum(k and id.startswith('jn-r2-inferred-') for k,id in zip(kept,ids))
for i,r in enumerate(ledger):
    if kept[i]:
        for j in colliders(i,0):
            shared = actual[j].intersection(actual[i]).area
            if shared > .001:
                conflicts.append(dict(first=ids[j],second=ids[i],sharedBoxM2=round(shared,3)))
    elif r['避让原因']=='overlaps existing mapped building':
        reflected = colliders(i,1)
        if reflected and not colliders(i,0):
            suspects[ids[i][:2]]+=1
            if len(examples)<15:
                j=reflected[0]
                examples.append(dict(earlier=ids[j],later=ids[i],distanceM=round(actual[j].distance(actual[i]),3),
                                     mirrorOverlapM2=round(mirrored[j].intersection(actual[i]).area,3)))
report=dict(total=len(ids),loaded=sum(kept),inferredJnLoaded=acceptedJn,loadedPairsIntersecting=len(conflicts),
            conflicts=conflicts,removedWithOnlyReflectedNewNeighbour=dict(suspects),examples=examples,
            method='取真实底图参数或推估框参数，在 XZ 平面按 Three.js 朝向重画矩形。按场景插入顺序检查加载模型对。镜像命中仅用于排查，旧版房屋仍可能独立构成避让原因。')
print(json.dumps({k:v for k,v in report.items() if k not in ['method','examples','conflicts']}))
(here/'建筑朝向复核.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
if conflicts: sys.exit(1)
