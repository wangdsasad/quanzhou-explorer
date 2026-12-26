from limits import *
gov=json.load(open(HERE/'villageDirectory.json',encoding='utf8'))
def norm(s):return s.removesuffix('社区').removesuffix('村')
def matches():
    for name,ls in gov.items():
        if name in townIds:continue
        point=nodes[name][1]
        for rec in ls:
            n=norm(rec['name'])
            if len(n)<2:continue
            for typ,i,t,xy in P:
                if typ!='node' or t.get('place') not in ('neighbourhood','village','hamlet','suburb','quarter','locality'):continue
                if norm(t.get('name',''))!=n:continue
                pt=Point(xy);dist=round(point.distance(pt))
                if dist>8500 or not available.covers(pt):continue
                near=min((round(q.distance(pt)),nt) for nt,(_,q) in nodes.items() if nt!=name)
                yield name,n,i,pt,dist,near,rec
def windows():
    villageRows=[];claims=defaultdict(list)
    ids=set()
    for name,n,i,pt,dist,near,rec in matches():
        if i in ids:continue
        ids.add(i)
        # Avoid same-name duplicates nearer another town or outside the local settlement.
        if dist>6500 or near[0]<dist*.90 or i in (3646579245,3646579246,3647507892,13147598092):continue
        radius=1100 if name in ('向阳乡','九都镇') else 850 if name in ('洪梅镇','码头镇') else 650
        claims[name].append(pt.buffer(radius,quad_segs=48))
        villageRows.append(dict(town=name,name=rec['name'],osmNodeId=i,placeXZ=list(pt.coords[0]),searchRadiusM=radius,govSource=rec['source'],estimated=True))
    wins={name:unary_union(ls) for name,ls in claims.items()}
    core=unary_union([p for v,p in zip(registry,townPolys) if v['townBasis']=='place'])
    for name,g in list(wins.items()):
        other=unary_union([a for d,ls in claims.items() if d!=name for a in ls if g.intersects(a)])
        wins[name]=g.intersection(available).difference(core).difference(other)
    return villageRows,wins
def supplement():
    from parcels import parcel_rows
    villages,wins=windows()
    meta=json.load(open(HERE/'roadMeta.json',encoding='utf8'))
    sources=json.load(open(HERE/'ways.json',encoding='utf8'))
    ways=[w for w in sources if not w.get('villageNodes')]
    orig=len(ways)
    roads=pickle.load(open(HERE/'increment.tmp','rb'))
    lines=[LineString(r[3]) for r in roads]
    ix=STRtree(lines)
    for j,v in enumerate(towns):
        town=v['town']
        if town not in wins:continue
        g=wins[town]
        places=[row for row in villages if row['town']==town]
        for a in sorted(ix.query(g,predicate='intersects')):
            r=meta[a]
            if not r['town'] and g.covers(lines[a].interpolate(.5,normalized=True)):
                r.update(town=town,townBasis='place')
            for n,seg in enumerate(cut(lines[a],g)):
                if seg.length<5:continue
                ids=[row['osmNodeId'] for row in places if Point(row['placeXZ']).distance(seg)<row['searchRadiusM']+.02]
                assert ids
                ways.append({**r,'roadId':f"v{a}-{j+1}-{n}",'town':town,'townBasis':'place','points':coords(seg),'villageNodes':ids})
        townPolys[j]=townPolys[j].union(g)
        registry[j]['villageNodes']=[x['osmNodeId'] for x in places]
    assert len(set(w['roadId'] for w in ways))==len(ways)
    print('extensions',len(ways)-orig,Counter(w['town'] for w in ways[orig:]),flush=True)
    for town in ('向阳乡','九都镇','洪梅镇','码头镇'):
        r=[w for w in ways if w['town']==town and w['walkable'] and not w['tunnel'] and not w['bridge']]
        print(town,len(r),len(set(w['wayId'] for w in r)),round(sum(LineString(w['points']).length for w in r)),flush=True)
    save('settlements.json',villages);save('towns.json',registry);save('roadMeta.json',meta);save('ways.json',ways)
    import parcels
    parcels.tree=STRtree(townPolys)
    parcel_rows()
if __name__=='__main__':supplement()
