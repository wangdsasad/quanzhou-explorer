"""Core study area and provenance of the 72 requested towns. No synthetic administrative limits."""
from roads import *
from shapely.geometry import box
from shapely import set_precision
from collections import defaultdict
def cleaned(g):
    return unary_union([p for p in parts(make_valid(g)) if p.area>.0001])
districts={};townPolys=[];boundaries=[];registry=[];townIds={}
for v in towns:
    k,g=townRel(v)
    townPolys.append(g)
    if k:townIds[v['town']]=k
for district in list(DISTRICTS)[3:]:
    k=districtId[district]
    if district in ('惠安县','石狮市'):
        g=unary_union([townPolys[j] for j,v in enumerate(towns) if v['district']==district])
        basis='union of constituent OSM towns'
    else:g=relation(k);basis='OSM relation'
    assert g.is_valid and g.area>1e6
    districts[district]=g
    boundaries.append(dict(district=district,name=district,adminLevel=6,osmRelationId=k,basis=basis,rings=[coords(p.exterior,3) for p in parts(g)]))
N=districts['南安市']
available=N.difference(unary_union([g for g,v in zip(townPolys,towns) if v['district']=='南安市' and g is not None]+[relation(21497366)]))
nodes={}
for typ,i,t,p in P:
    name=t.get('name')
    if typ=='node' and t.get('place') and name in DISTRICTS['南安市'].split() and N.covers(Point(p)):
        assert name not in nodes
        nodes[name]=(i,Point(p))
assert len(nodes)==26
for j,v in enumerate(towns):
    d=v['district'];name=v['town'];k=townIds.get(name);g=townPolys[j]
    if k:
        entry=dict(**v,townBasis='boundary',osmRelationId=k)
        if v['stage']>1:boundaries.append(dict(name=name,district=d,adminLevel=8,osmRelationId=k,rings=[coords(p.exterior,3) for p in parts(g)]))
    else:
        i,point=nodes[name]
        assert available.covers(point), name
        # Small settlement search window only. It is NEVER exported as a boundary.
        radius=min(1300,math.floor(.47*min(point.distance(pt) for key,(_,pt) in nodes.items() if key!=name)))
        g=point.buffer(radius,quad_segs=48).intersection(available)
        townPolys[j]=g
        entry=dict(**v,townBasis='place',osmNodeId=i,placeXZ=list(point.coords[0]),searchRadiusM=radius,estimated=True)
    registry.append(entry)
tree=STRtree(townPolys)
oldZone=unary_union([merge(r['rings']) for r in old['boundaries'] if r['adminLevel']==6]).buffer(350.)
region=unary_union(list(districts.values()))
mask=region.difference(oldZone)
for g in [mask,region,oldZone,*townPolys]:prepare(g)
oldLines=[LineString(r[3]) for r in old['roads']]
oldTree=STRtree(oldLines)
def previous(line):
    p=line.interpolate(.5,normalized=True)
    d,dist=oldTree.query_nearest(p,max_distance=.08,return_distance=True)
    if not len(d):return -1
    return int(d[dist.argmin()])
def build():
    roads=[];meta=[];ways=[];byTown=Counter()
    for i,t,pts in L:
        r=road(i,t)
        if not r or len(pts)<2:continue
        line=LineString(pts)
        candidates=sorted(map(int,tree.query(line,predicate='intersects')))
        sub=[]
        if mask.intersects(line):
            for frag,seg in enumerate(cut(line,mask)):
                path=coords(seg)
                if len(path)<2:continue
                idx=len(oldLines)+len(roads)
                sub.append((idx,seg))
                kind=2 if r['highway'].split('_')[0] in ('motorway','trunk','primary') else 1 if r['highway'].split('_')[0] in ('secondary','tertiary') else 0
                roads.append([r['width'],kind,int(r['bridge']),path])
                mid=seg.interpolate(.5,normalized=True)
                j=next((j for j in candidates if j>=8 and townPolys[j].covers(mid)),None)
                v=towns[j] if j is not None else dict(town='',district=next((d for d,g in districts.items() if g.covers(mid)),''))
                meta.append(dict(**r,roadId=f'b{i}-{frag}',baseIndex=idx,district=v['district'],town=v['town'],townBasis=registry[j]['townBasis'] if j is not None else 'district'))
        for j in candidates:
            v=towns[j]
            for n,seg in enumerate(cut(line,townPolys[j])):
                if seg.length<1:continue
                mid=seg.interpolate(.5,normalized=True)
                idx=next((idx for idx,s in sub if s.distance(mid)<.02),-1)
                if idx<0:idx=previous(seg)
                w=output(r,seg,v,n,idx)
                w['townBasis']=registry[j]['townBasis']
                ways.append(w)
                if r['walkable'] and not r['bridge'] and not r['tunnel']:byTown[v['town']]+=1
    assert len({w['roadId'] for w in ways})==len(ways)
    print('sources',len(ways),'increment',len(roads),'by town',len(byTown),byTown.most_common()[-14:], 'missing',[(v['town']) for v in towns if not byTown[v['town']]],flush=True)
    print('unmatched',Counter(w['town'] for w in ways if w['baseIndex']==-1),flush=True)
    save('towns.json',registry);save('roadMeta.json',meta);save('ways.json',ways)
    with open(HERE/'increment.tmp','wb') as f:pickle.dump(roads,f,protocol=5)
if __name__=='__main__':build()
