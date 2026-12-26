from diagnosis import *
from shapely import points,distance
from shapely.ops import nearest_points
def options(g,h=None,res=3):
 src=branch[g]
 tr=main if h is None else STRtree(branch[h])
 margin=max(200,iso[g]['d']*1.5)
 if h is not None:margin=600
 a=np.array([l.coords[:] for l in src]).reshape((-1,2))
 view=box(*(a.min(axis=0)-margin),*(a.max(axis=0)+margin))
 dest=tr.geometries[tr.query(view,predicate='intersects')]
 if len(dest)==0:return []
 def possible(lines):
  coords=np.array(list(samples(lines,res)))
  pts=points(coords)
  ok=np.ones(len(coords),bool)
  for index in [banned,blocked]:
   reject,_=index.query(pts,predicate='intersects');ok[reject]=False
  return coords[ok]
 A=possible(src);B=possible(dest)
 print('ends',g,h,len(A),len(B),flush=True)
 if not len(A) or not len(B):return []
 ii,jj=STRtree(points(B)).query(points(A),predicate='dwithin',distance=margin)
 d=np.linalg.norm(A[ii]-B[jj],axis=1)
 candidates=[]
 for k in np.argsort(d)[:18000]:
  a=A[ii[k]];b=B[jj[k]]
  if d[k]<2:continue
  if candidates and d[k]>min(x[0] for x in candidates)+35:break
  l=LineString([a,b])
  if len(blocked.query(l,predicate='intersects')):continue
  hits=analyse(l)
  if not hits:
   candidates.append((d[k],list(l.coords),[]));break
  lo=min(t for hit in hits for t in hit);hi=max(t for hit in hits for t in hit)
  if lo<27 or l.length-hi<27 or hi-lo>85:continue
  if any(math.dist(a,p[0])<4 and math.dist(b,p[-1])<4 for w,p,s in candidates):continue
  candidates.append((d[k]+3*(hi-lo)+50,list(l.coords),[lo-26,hi+26]))
  if len(candidates)>=18:break
 return sorted(candidates)
if __name__=='__main__':
 out={}
 for g in [681,611,579,683,378,666,667,262,263,662]:
  choices=[]
  if g in (683,667):
   h={683:594,667:666}[g]
   path,why=solve(g,640,.9,other=h)
   print('via',h,why,len(path or []))
   if path: choices.append((LineString(path).length,path,[]))
  if not choices:choices=options(g)
  print(g,len(choices),choices[:1],flush=True)
  out[g]=choices;write('options',out)
