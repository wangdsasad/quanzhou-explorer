"""Ground only. Build a constrained navigation mesh between surveyed walkable components."""
import gzip,json,sys,time,math,heapq
from pathlib import Path
from collections import defaultdict,Counter
import numpy as np
import shapely as S
from shapely import Point,LineString,Polygon,STRtree,box
out=Path(__file__).resolve().parent
root=out.parents[2]
def read(name):return json.loads((root/name).read_text(encoding='utf-8-sig'))
def save(name,y):(out/name).write_text(json.dumps(y,ensure_ascii=False,indent=1)+'\n',encoding='utf8')
start=time.monotonic()
def log(*x):print(round(time.monotonic()-start,1),*x,flush=True)
def lines(geom):
    if geom.is_empty:return
    if geom.geom_type=='LineString':
        if geom.length>.05:yield geom
    elif hasattr(geom,'geoms'):
        for g in geom.geoms:yield from lines(g)
def polys(g):
    if g.is_empty:return
    if g.geom_type=='Polygon':yield g
    elif hasattr(g,'geoms'):
        for p in g.geoms:yield from polys(p)
def readwater():
    old=read('public/region.json')['water']
    old[0]=read('expansion/world/estuary5.json')['newRing']
    geo=read('expansion/geo/base.json')['water']
    fixes={row['index']:row['water'] for row in read('expansion/world/surfaceWater.json')['changes']}
    geo=[w for i,s in enumerate(geo) for w in fixes.get(i,[s])]
    return [Polygon(w[0],w[1:]).buffer(0) for w in old+geo+read('expansion/region5/base.json')['water'] if len(w[0])>=3]

def string_pull(area,pts):
    S.prepare(area)
    def clear(a,b):return area.covers(LineString([a,b]))
    path=[pts[0]];k=0
    while k<len(pts)-1:
        j=len(pts)-1
        while j>k+1 and not clear(pts[k],pts[j]):j-=1
        path.append(pts[j]);k=j
    return path

def navigate(area,a,b):
    route=S.shortest_line(a,b)
    if area.covers(route):return list(route.coords)
    S.prepare(area)
    # A centreline slightly farther along either street can avoid going
    # around an entire block when the nearest pair is obstructed.
    def sample(rows):
        for seg in rows.geoms:
            for i in range(max(1,math.ceil(seg.length/4))):
                yield seg.interpolate(min(.02+4*i,seg.length/2 if not i else seg.length))
            yield seg.interpolate(max(0,seg.length-.02))
    candidates=[]
    for first,last,reverse in [(a,b,False),(b,a,True)]:
        if first.length>4500:continue
        for p in sample(first):
            near=S.shortest_line(p,last)
            if near.length>route.length*1.4+20:continue
            if area.covers(near):candidates.append((near.length,list(near.coords)[::-1 if reverse else 1]))
    direct=min(candidates,default=None)
    if direct and direct[0]<route.length*1.08:return direct[1]
    start,end=route.coords
    mesh=list(S.get_parts(S.constrained_delaunay_triangles(area)))
    if not mesh:return
    tree=STRtree(mesh)
    src=int(tree.nearest(Point(start)));goal=int(tree.nearest(Point(end)))
    centers=[p.centroid.coords[0] for p in mesh]
    adj=defaultdict(list);edge={}
    for i,t in enumerate(mesh):
        coords=list(t.exterior.coords)
        for u,v in zip(coords,coords[1:]):
            key=tuple(sorted((u,v)))
            if key in edge:
                j=edge[key]
                mid=((u[0]+v[0])/2,(u[1]+v[1])/2)
                adj[j].append((i,mid));adj[i].append((j,mid))
            else:edge[key]=i
    queue=[(0,src)];best={src:0};prev={src:(None,start)};seen=set()
    while queue:
        _,i=heapq.heappop(queue)
        if i in seen:continue
        seen.add(i)
        if i==goal:
            path=[end]
            while i is not None:
                i,p=prev[i];path.append(p)
            path=string_pull(area,list(reversed(path)))
            for _ in range(3):
                dense=list(S.segmentize(LineString(path),3).coords)
                path=string_pull(area,dense)
            if direct and direct[0]<LineString(path).length*1.07:return direct[1]
            return path
        for j,p in adj[i]:
            val=best[i]+math.dist(prev[i][1],p)
            if val>=best.get(j,math.inf):continue
            prev[j]=(i,p);best[j]=val
            heapq.heappush(queue,(val+math.dist(p,end),j))

class Model:
    def __init__(self):
        self.targets=[r for r in read('验收/主路返工/基线/remaining.json')
                      if r['reason'] in ('附近缺少已核实的短连接','尚无通过实走的连续路线')]
        assert len(self.targets)==57
        snapshot=json.loads(gzip.decompress((out.parent/'14/current.json.gz').read_bytes()))
        groups={r['id']:r['g'] for r in snapshot['targets']}
        self.rows=defaultdict(list)
        for r in self.targets:self.rows[groups[r['id']]].append(r)
        self.group=np.asarray([g for g,a,b in snapshot['pieces']])
        xyz=np.asarray([[a,b] for g,a,b in snapshot['pieces']])
        self.roads=S.linestrings(xyz)
        self.main=self.roads[self.group==-1]
        self.index=STRtree(self.main)
        self.deny=[LineString(pts).buffer(width/2+1.05,quad_segs=4) for width,_,_,pts in snapshot['denied'] if len(pts)>1]
        self.water=readwater()+list(polys(S.from_geojson((out.parent/'14/coast.json').read_text())))
        self.solid=[Polygon(b['ring']) for b in read('expansion/world/sceneGeometry.json')['buildings'] if len(b['ring'])>=3]
        self.layers=[(STRtree(self.solid),1.22),(STRtree(self.water),1.3),(STRtree(self.deny),.1)]
        if (out/'avoid13.json').exists():
            extra=[Point(p[:2]).buffer(p[2]) for p in read(out/'avoid13.json')]
            self.layers.append((STRtree(extra),.1))
        log('geometry',len(self.main),len(self.rows),len(self.solid))
    def solve(self,g,margin):
        branch=self.roads[self.group==g]
        if not len(branch):return
        branch=S.union_all(branch)
        # The two Luoyang residential components on the same side of a
        # restricted carriageway continue to the next local street instead.
        relay={463:459,459:458}.get(g)
        main=self.roads[self.group==relay] if relay else self.main
        index=STRtree(main) if relay else self.index
        idx=index.nearest(branch)
        d=branch.distance(main[idx])
        radius=max(d*1.4,d+margin)
        main=main[index.query(branch,predicate='dwithin',distance=radius)]
        lo,top,hi,btm=branch.bounds
        frame=box(lo-radius,top-radius,hi+radius,btm+radius)
        blocks=[]
        for layer,padding in self.layers:
            local=layer.geometries[layer.query(frame,predicate='dwithin',distance=padding)]
            if len(local):
                shapes=S.intersection(local,frame.buffer(3))
                blocks.extend(S.buffer(shapes,padding,quad_segs=3))
        blocked=S.union_all(blocks)
        free=frame.difference(blocked)
        # Start and end on real walk axes, sufficiently far from every road restriction.
        choices=[]
        for area in polys(free):
            if not area.intersects(branch):continue
            srcs=list(lines(area.intersection(branch)))
            if not srcs:continue
            active=main[S.intersects(main,area)]
            if not len(active):continue
            dsts=[p for r in S.intersection(active,area) for p in lines(r)]
            if not dsts:continue
            a=S.MultiLineString(srcs);b=S.MultiLineString(dsts)
            near=S.shortest_line(a,b)
            if near.length<.02:continue
            choices.append((near.length,area,a,b))
        for length,area,a,b in sorted(choices,key=lambda o:o[0]):
            points=navigate(area,a,b)
            if points and len(points)>1:
                path=LineString(points)
                if path.length<.1:continue
                return dict(g=g,points=points,length=path.length,nearest=d)
    def generate(self):
        result=[];miss=[]
        for g,targets in self.rows.items():
            if g==-1:
                log('already main',[(r['id'],r['branch']) for r in targets]);continue
            if g==101:
                # Walk around the whole north-west face of the mapped
                # industrial block. The closest straight line is inside it.
                wall=next(Polygon(b['ring']) for b in read('expansion/world/sceneGeometry.json')['buildings'] if b['id']=='base-lot:1797')
                corners=list(wall.buffer(1.65,join_style='mitre').exterior.coords)[:-1]
                a=LineString([(8007.1579,4476.9659),(8021.54,4465.97)]).interpolate(3.4)
                b=LineString([(7972.0749,4517.7571),(7962.45,4568.32)]).interpolate(3.4)
                line=LineString([a,min(corners,key=lambda p:p[1]),min(corners,key=lambda p:p[0]),b])
                for layer,dist in self.layers:
                    assert layer.geometries[layer.nearest(line)].distance(line)>dist
                row=dict(g=g,points=list(line.coords),length=line.length)
            elif g==25:
                a=(-372.8,-1660.3)
                b=LineString([(-381.9,-1681.5),(-374.1614,-1666.756)]).interpolate(-3.6).coords[0]
                line=LineString([a,b])
                assert self.index.geometries[self.index.nearest(Point(b))].distance(Point(b))<1e-6
                assert S.distance(Point(a),self.roads[self.group==g]).min()<1e-6
                wet=line.intersection(S.union_all([p for p in self.water if p.intersects(line)]))
                assert wet.geom_type=='LineString' and 1<wet.length<1.6
                assert min(wet.distance(Point(a)),wet.distance(Point(b)))>4
                row=dict(g=g,points=[a,b],length=line.length,wet=wet.length)
            else:
                for margin in [65,330,950]:
                    row=self.solve(g,margin)
                    if row:break
            if not row:
                miss.append(dict(g=g,targets=targets));log('no dry',g,targets[0]['town']);continue
            row['streetIds']=[r['id'] for r in targets]
            row['town']=targets[0]['town']
            result.append(row)
            log('ok',g,row['town'],len(row['streetIds']),round(row['length'],1),round(row.get('nearest',0),1),len(row['points']))
            save('candidates13.json',result)
        save('noDry.json',miss)
        save('byGroup.json',self.rows)
        return result
def export(data):
    rows=[];layers=[]
    for r in data:
        s=r['streetIds'][0].replace('q5-c-','')
        rows.append(dict(id='network:rw13-'+s,points=r['points'],width=1.6,streetIds=r['streetIds'],
                         source=r['town']+' · 依已有道路和可通行地面布设的游戏推估步道，现实通行待核。'))
        if r['g']==25:
            row=rows[-1]
            row.update(separated=True,structureId=row['id'],width=1.8,
                       source='清源街道 · 连接 OSM 步道与对岸步道的游戏推估步桥，实际桥型与通行权待核。')
            layers.append(dict(**row,kind='footbridge',start=0,end=r['length'],rise=.48,ramp=3.2))
    save('draft13.json',rows)
    if '--stage' in sys.argv:
        assert len(rows)==39 and sum(len(r['streetIds']) for r in rows)==57
        save('../links13.json',rows)
        save('../layers13.json',layers)
    log(len(rows),'connections',sum(len(r['streetIds']) for r in rows),'targets')
if __name__=='__main__':export(Model().generate())
