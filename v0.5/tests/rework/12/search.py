from guide import *
from shapely.ops import substring
import shapely as sh
def spans(line,index,extend):
    geometry=unary_union(index.geometries[index.query(line,predicate='dwithin',distance=extend)]).buffer(extend)
    def extract(shape):
        if shape.is_empty:return []
        if shape.geom_type=='LineString':
            s,t=sorted(line.project(Point(p)) for p in [shape.coords[0],shape.coords[-1]])
            return [(s,t)] if t>s+.0001 else []
        return [row for part in getattr(shape,'geoms',[]) for row in extract(part)]
    return extract(line.intersection(geometry))
def near(g,h):
    a=group(g);tree=prim if h==-1 else STRtree(group(h))
    distance=close(g,h).length
    ids,ids2=tree.query(a,predicate='dwithin',distance=distance*1.58+200)
    lines=shortest_line(a[ids],tree.geometries[ids2])
    ranking=sh.length(lines).argsort()
    seen=set();best=1e6;winning=None;info=None
    for i in ranking:
        line=lines[i];length=line.length
        if length>best:break
        pts=tuple(round(v/2) for p in line.coords for v in p)
        if pts in seen:continue
        seen.add(pts)
        if len(seen)>700:break
        if len(build.query(line,predicate='dwithin',distance=1.2)):continue
        if len(blocked.query(line,predicate='dwithin',distance=.8)):continue
        if line.intersects(sea):continue
        ws=spans(line,wet,1.12)
        if ws and min(ws[0][0],length-ws[-1][1])<5:continue
        score=length+len(ws)*175+sum((b-a)*3 for a,b in ws)
        if score<best:best=score;winning=line;info=ws
    if winning is not None:return winning,info
    return None,[]
if __name__=='__main__':
 result={}
 for g,h in [(519,520),(527,-1),(528,527),(528,-1),(534,-1),(536,-1),(489,491),(491,-1),(488,491),(488,-1),(500,448),(450,-1),(431,-1),(337,-1),(453,-1),(76,-1)]:
    l,ws=near(g,h)
    print(g,h,round(l.length,1) if l is not None else 'none',ws,flush=True)
    if l is not None:result[f'{g}/{h}']=dict(points=list(l.coords),wet=ws)
 save('options',result)
