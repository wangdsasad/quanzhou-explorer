from common import *
from shapely import from_geojson
from shapely.ops import substring
raw=data();parts,labels=segments(raw)
target={t['id']:t['g'] for t in raw['targets']}
groups=collections.defaultdict(list)
for r in main():groups[target[r['id']]].append(r)
others=collections.defaultdict(list)
for r in read('验收/主路返工/基线/remaining'):others[target[r['id']]].append(r)
geo=read('expansion/geo/base')['roads']+read('expansion/region5/base')['roads']
roads=STRtree([LineString(r[3]) for r in geo])
wet=STRtree(fields())
sea=from_geojson((here.parent/'14/coast.json').read_text())
blocked=STRtree([LineString(p).buffer(w/2+.65,cap_style='flat') for w,_,b,p in raw['denied'] if len(p)>1])
bui=read('expansion/world/sceneGeometry')['buildings']
build=STRtree([Polygon(r['ring']) for r in bui])
prim=STRtree(parts[labels==-1])
corrs={c['id']:c for c in read('expansion/region5/corridors')}
def group(g):return parts[labels==g]
def close(g,h):
    arr=group(g);net=prim if h==-1 else STRtree(group(h))
    return min(shortest_line(arr,net.geometries[net.nearest(arr)]),key=lambda t:t.length)
def edge(g,h,perp=.2):
    m=close(g,h)
    def hits(pt):return set(roads.query(Point(pt),predicate='dwithin',distance=perp))
    ids=hits(m.coords[0])&hits(m.coords[1])
    return m,sorted(list(map(int,ids)))
if __name__=='__main__':
 for g in groups:
    print(g, end=' ')
    for h in [-1]+[k for k in others if k!=g and min(group(g)[0].distance(q) for q in group(k))<2600]:
        a,ix=edge(g,h)
        if a.length>500 and not ix and h!=-1:continue
        mx=a.intersection(unary_union(wet.geometries[wet.query(a)])).length
        ns=len(blocked.query(a,predicate='intersects'))
        nb=len(build.query(a,predicate='dwithin',distance=1.1))
        print(f'{h}{"*" if h in groups or h==-1 else "+"}({round(a.length)}m,w{round(mx,1)},c{ns},b{nb},s{round(a.intersection(sea).length)},r{ix})',end=' ')
    print()
 for id_ in [520,75,452]:print('dep',id_,[(r['branch'],r['reason']) for r in others[id_]][:2])
