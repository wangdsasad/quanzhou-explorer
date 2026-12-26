from common import *
raw=data();parts,labels=segments(raw)
target={t['id']:t['g'] for t in raw['targets']}
groups=collections.defaultdict(list)
for r in main():groups[target[r['id']]].append(r)
geo=read('expansion/geo/base')['roads']+read('expansion/region5/base')['roads']
roads=STRtree([LineString(r[3]) for r in geo])
corrs={c['id']:c for c in read('expansion/region5/corridors')}
for g,rs in groups.items():
    pieces=parts[labels==g];c=rs[0]
    net=STRtree(parts[labels==-1])
    m=min(shortest_line(pieces,net.geometries[net.nearest(pieces)]),key=lambda t:t.length)
    def hits(pt):return set(roads.query(Point(pt),predicate='dwithin',distance=.3))
    ids=hits(m.coords[0])&hits(m.coords[1])
    r=corrs.get(c['id'],{})
    print(c['branch'],g,c['town'],[c.get('wayId'),r.get('baseIndex')],'same',list(map(int,ids)), 'len',round(sum(p.length for p in pieces)), 'p',list(map(round,c['entry'])))
