from pathlib import Path
import json,gzip,collections,math
import numpy as np
from shapely import Point,LineString,Polygon,STRtree,linestrings,shortest_line,unary_union
here=Path(__file__).resolve().parent
root=here.parents[2]
def read(path):return json.loads((root/(path+'.json')).read_text(encoding='utf-8-sig'))
def save(path,data): (here/(path+'.json')).write_text(json.dumps(data,ensure_ascii=False,indent=1)+'\n',encoding='utf8')
def main():
    return [t for t in read('验收/主路返工/基线/remaining') if t['reason'] in ('最近候选穿水','渠段待核','渡槽下层待核')]
def fields():
    r=read('public/region')['water']
    r[0]=read('expansion/world/estuary5')['newRing']
    b=read('expansion/geo/base')['water']
    changes={m['index']:m['water'] for m in read('expansion/world/surfaceWater')['changes']}
    r.extend(t for i,bp in enumerate(b) for t in changes.get(i,[bp]))
    r.extend(read('expansion/region5/base')['water'])
    return [Polygon(p[0],p[1:]).buffer(0) for p in r]
def data():
    path=here.parent/'14/current.json.gz'
    if not path.exists(): path=root/'tests/router/first/surfaces.json.gz'
    return json.loads(gzip.decompress(path.read_bytes()))
def segments(raw):
    parts=linestrings(np.array([[a,b] for _,a,b in raw['pieces']]))
    labels=np.array([g for g,_,_ in raw['pieces']])
    return parts,labels
if __name__=='__main__':
    raw=data()
    print(raw.keys())
    rows=main()
    target={t['id']:t['g'] for t in raw.get('targets',[])}
    groups=collections.defaultdict(list)
    for r in rows:groups[target.get(r['id'],r['branch'])].append(r)
    parts,labels=segments(raw)
    wet=STRtree(fields())
    barriers=STRtree([LineString(p).buffer(w/2+.65,cap_style='flat') for w,_,b,p in raw['denied'] if len(p)>1])
    seeds={-1}
    if not target:seeds.update([row['g'] for row in read('tests/router/staged-details')]);seeds.update([row['g'] for row in read('tests/geo/crossingAudit') if row.get('kind')=='stream'])
    print('seeds',len(seeds),'targets',len(target),len(groups),len(rows))
    net=STRtree(parts[np.isin(labels,list(seeds))])
    def near(group,arr):
        s=arr.nearest(group)
        m=min(shortest_line(group,arr.geometries[s]),key=lambda t:t.length)
        return m
    for g,rs in groups.items():
        group=parts[labels==g]
        if not len(group):print(g,'no members');continue
        m=near(group,net)
        nw=unary_union(wet.geometries[wet.query(m,predicate='intersects')])
        blocked=len(barriers.query(m,predicate='intersects'))
        same=parts[np.isin(labels,[k for k in groups if k!=g])]
        other=near(group,STRtree(same))
        print(g,rs[0]['town'],len(rs),round(m.length,1),'wet',round(m.intersection(nw).length,1),'ban',blocked,'closest',round(other.length,1),''.join(f'{a:.1f},{b:.1f} ' for a,b in m.coords))
