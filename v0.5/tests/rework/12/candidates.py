from common import *
raw=data();parts,labels=segments(raw)
rows=main()
target={t['id']:t['g'] for t in raw['targets']}
groups=collections.defaultdict(list)
for r in rows:groups[target[r['id']]].append(r)
rest=collections.defaultdict(list)
for r in read('验收/主路返工/基线/remaining'):rest[target[r['id']]].append(r)
wet=STRtree(fields())
si=read('expansion/region5/streams')
st=STRtree([LineString(r['points']) for r in si])
barriers=STRtree([LineString(p).buffer(w/2+.65,cap_style='flat') for w,_,b,p in raw['denied'] if len(p)>1])
pri=STRtree(parts[labels==-1])
def near(group,arr):
    s=arr.nearest(group)
    m=min(shortest_line(group,arr.geometries[s]),key=lambda t:t.length)
    return m
for g,rs in groups.items():
    group=parts[labels==g]
    m=near(group,pri)
    a=parts[np.isin(labels,[k for k in rest if k!=g])]
    ag=labels[np.isin(labels,[k for k in rest if k!=g])]
    t=STRtree(a)
    idx=t.nearest(group)
    other,j=min(zip(shortest_line(group,t.geometries[idx]),idx),key=lambda q:q[0].length)
    if other.length<m.length:
        m=other;h=ag[j]
    else:h=-1
    nw=unary_union(wet.geometries[wet.query(m,predicate='intersects')])
    blocked=len(barriers.query(m,predicate='intersects'))
    print(rs[0]['branch'],g,rs[0]['town'],h,'*' if h in groups or h==-1 else 'EXT',round(m.length,1),'wet',round(m.intersection(nw).length,1),'ban',blocked,[(si[j]['wayId'],si[j]['waterway']) for j in st.query(m,predicate='intersects')][:3],'.'.join(str(round(wet.geometries[j].area)) for j in wet.query(m,predicate='intersects')[:3]))
