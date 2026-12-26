from route11 import *
from shapely.ops import substring
def analyse(line):
 spans=[denied[i].intersection(line) for i in banned.query(line,predicate='intersects')]
 if not spans:return []
 allhits=unary_union(spans)
 hits=[allhits] if allhits.geom_type=='LineString' else list(allhits.geoms)
 return sorted([round(line.project(Point(p.coords[0])),1),round(line.project(Point(p.coords[-1])),1)] for p in hits if p.geom_type=='LineString')
if __name__=='__main__':
 out={}
 for g,n,why in read('currentReport'):
  if why=='ok':continue
  d=iso[g]['d'];group=branch[g]
  path,why=solve(g,max(330,d*1.4),.8,deck=True)
  alt=sorted((round(min(a.distance(b) for a in group for b in k)),j) for j,k in branch.items() if j!=g)
  note=[(i,h) for i,h in alt[:3] if i<max(330,d*1.2)]
  if path:
   line=LineString(path);print(g,round(line.length),analyse(line),len(path),note,flush=True)
   out[g]=path
  else: print(g,why,note,flush=True)
 write('diagnosis',out)
