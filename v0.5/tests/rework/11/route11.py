"""Source-anchored routes to the road components from the fixed 149-entry audit."""
import gzip,math,json,sys,time,heapq
from pathlib import Path
from collections import defaultdict,Counter
import numpy as np,cv2
from shapely import LineString,Point,Polygon,STRtree,box,linestrings,unary_union,shortest_line
here=Path(__file__).resolve().parent
def read(name):return json.loads((here/(name+'.json')).read_text('utf-8-sig'))
def write(name,x):
 p=here/(name+'.json');tmp=p.with_suffix('.pending');tmp.write_text(json.dumps(x,ensure_ascii=False,separators=(',',':')),encoding='utf8');tmp.replace(p)
cv2.setNumThreads(1)
items=[r for r in read('../../../验收/主路返工/基线/remaining') if r['reason']=='最近候选穿越受限道路']
assert len(items)==149
targets=defaultdict(list)
for r in items:targets[r['branch']].append(r)
iso={r['g']:r for r in read('../../router/isolation')}
first=json.loads(gzip.decompress((here/'../14/current.json.gz').read_bytes()))
at={i['id']:i['g'] for i in first['targets']}
groups={g:{at[row['id']] for row in rows} for g,rows in targets.items()}
assert all(len(v)==1 for v in groups.values())
bybranch={g:next(iter(v)) for g,v in groups.items()}
reached={-1}
labels=np.array([g for g,a,b in first['pieces']])
axes=linestrings(np.array([[a,b] for g,a,b in first['pieces']]))
branch={g:axes[labels==bybranch[g]] for g in targets}
main=STRtree(axes[np.isin(labels,list(reached))])
V=read('../../../expansion/world/sceneGeometry')
houses=[Polygon(a['ring']).buffer(0) for a in V['buildings'] if len(a['ring'])>=3]
old=read('../../../expansion/geo/base')
region=read('../../../expansion/region5/base')
public=read('../../../public/region')
public['water'][0]=read('../../../expansion/world/estuary5')['newRing']
changes={a['index']:a['water'] for a in read('../../../expansion/world/surfaceWater')['changes']}
old['water']=[r for i,row in enumerate(old['water']) for r in changes.get(i,[row])]
water=[Polygon(r[0],r[1:]).buffer(0) for b in [old,region,public] for r in b['water']]
denied=[LineString(p).buffer(w/2+.95,cap_style='flat') for w,_,_,p in first['denied'] if len(p)>1]
def parts(p):
 if p.is_empty:return []
 if p.geom_type=='Polygon':return [p]
 return [g for g in getattr(p,'geoms',[]) for g in parts(g)]
from shapely import from_geojson
coast=from_geojson((here/'../14/coast.json').read_text('utf8'))
land=unary_union([Polygon(r).buffer(0) for b in [old,region] for a in b['boundaries'] if a['adminLevel']==6 for r in a['rings']])
# Reject shortcuts into the sea and outside the 100-town study region.
outside=box(-51000,-48000,53000,76000).difference(land).union(coast)
water.extend(parts(outside))
def get_blockers():
 extra=[Point(x,z).buffer(rad) for x,z,rad in (read('avoid') if (here/'avoid.json').exists() else [])]
 return STRtree([s for q in [*water,*houses,*extra] for s in parts(q.buffer(.97,quad_segs=3))])
blocked=get_blockers()
banned=STRtree(denied)
def clear(a,b,deck=False):
 l=LineString([a,b])
 return not len(blocked.query(l,predicate='intersects')) and (deck or not len(banned.query(l,predicate='intersects')))
def samples(lines,scale):
 for axis in lines:
  a,b=axis.coords
  n=max(1,math.ceil(axis.length/scale))
  for j in range(n+1):yield (a[0]+j/n*(b[0]-a[0]),a[1]+j/n*(b[1]-a[1]))
def simplify(path,deck=False):
 if not path or len(path)<2:return
 out=[path[0]];i=0
 while i<len(path)-1:
  j=len(path)-1
  while j>i and not clear(path[i],path[j],deck):
   j-=max(1,(j-i)//12)
  if j==i:return
  if math.dist(out[-1],path[j])>.001:out.append(path[j])
  i=j
 return out
def solve(g,margin,scale,other=None,deck=False):
 group=branch[g]
 # bound search by the complete reachable component, never just one nearest pair
 allp=np.array([a.coords[:] for a in group]).reshape((-1,2))
 start=allp.min(axis=0)-margin;stop=allp.max(axis=0)+margin
 extent=box(*start,*stop)
 tr=main if other is None else STRtree(branch[other])
 dest=tr.geometries[tr.query(extent,predicate='intersects')]
 if not len(dest):return None,'no road'
 scale=max(scale,max(stop-start)/2800)
 W,H=np.ceil((stop-start)/scale).astype(int)+1
 W=int(W);H=int(H);x,z=start
 canvas=np.ones((H,W),dtype='uint8')
 def render(t):
  for v in t.geometries[t.query(extent)]:
   for p in parts(v):
    cv2.fillPoly(canvas,[np.rint((np.array(r.coords)-start)/scale).astype('int32') for r in [p.exterior,*p.interiors]],0)
 render(blocked)
 if not deck:render(banned)
 canvas[[0,-1],:]=0;canvas[:,[0,-1]]=0
 if scale>1.5:canvas=cv2.erode(canvas,np.ones((3,3),np.uint8))
 def candidates(ls):
  out={}
  for a,b in samples(ls,scale*1.2):
   i,j=round((a-x)/scale),round((b-z)/scale)
   if 0<i<W-1 and 0<j<H-1 and canvas[j,i]:out[j*W+i]=(float(a),float(b))
  return out
 A=candidates(group);B=candidates(dest)
 if not A or not B:return None,'no dry ends '+str((len(A),len(B)))
 _,cc=cv2.connectedComponents(canvas,connectivity=4);cc=cc.ravel()
 match=set(cc[list(A)])&set(cc[list(B)])
 if not match:return None,'separated'
 A={k:v for k,v in A.items() if cc[k] in match}
 B={k:v for k,v in B.items() if cc[k] in match}
 seeds=np.ones((H,W),dtype=np.uint8)
 seeds.ravel()[list(B)]=0
 heuristic=cv2.distanceTransform(seeds,cv2.DIST_L2,5).ravel()
 if (here/'search11.dll').exists():
  import ctypes
  impl=ctypes.CDLL(str(here/'search11.dll')).route11
  seeds=np.array(list(A),dtype=np.int32)
  path=np.empty(W*H,dtype=np.int32)
  n=impl(W,H,ctypes.c_void_p(canvas.ctypes.data),ctypes.c_void_p(heuristic.ctypes.data),ctypes.c_void_p(seeds.ctypes.data),len(seeds),ctypes.c_void_p(path.ctypes.data))
  if n<1:return None,'exhausted'
  trace=[A[path[n-1]]]+[(float(x+j%W*scale),float(z+j//W*scale)) for j in path[n-2:0:-1]]+[B[path[0]]]
  clearPath=simplify(trace,deck)
  return (clearPath,'ok') if clearPath else (None,'corner collision')
 grid=canvas.ravel();Q=[(float(heuristic[t])*1.14,0.,t) for t in A]
 heapq.heapify(Q);prev={t:-1 for t in A};cost={t:0. for t in A}
 while Q:
  _,d,k=heapq.heappop(Q)
  if d>cost[k]:continue
  if k in B:
   back=[B[k]];j=k
   while prev[j]!=-1:
    j=prev[j]
    if j not in A:back.append((float(x+j%W*scale),float(z+j//W*scale)))
   back.append(A[j]);path=simplify(back[::-1],deck)
   if path:return path,'ok'
   return None,'corner collision'
  for step,weight in ((1,1.),(-1,1.),(W,1.),(-W,1.),(W+1,1.415),(W-1,1.415),(1-W,1.415),(-1-W,1.415)):
   j=k+step
   if not grid[j]:continue
   if weight>1 and not (grid[k+(W if step>0 else -W)] and grid[k+(step-W if step>0 else step+W)]):continue
   new=d+weight
   if new<cost.get(j,1e20):
    cost[j]=new;prev[j]=k;heapq.heappush(Q,(new+1.14*float(heuristic[j]),new,j))
 return None,'exhausted'
def footprint(g,path):
 return dict(id=f'network:rw11-{g}',width=1.6,points=path,streetIds=[r['id'] for r in targets[g]],source='、'.join(iso[g]['towns'])+' · 沿受限车道外侧干地连接既有街巷，游戏推估步道，现实通行待核。')
if __name__=='__main__':
 result={};report=[]
 for g in sorted(targets,key=lambda k:-len(targets[k])):
  d=iso[g]['d']
  for mul,scale in [(1.35,.8),(2.6,1.0),(5.,1.8)]:
   margin=max(150*mul,d*mul)
   if margin>3600:break
   path,why=solve(g,margin,scale)
   if path:break
  if path:result[str(g)]=footprint(g,path)
  print(g,len(targets[g]),int(d),why,round(LineString(path).length) if path else '-',flush=True)
  report.append((g,len(targets[g]),why));write('current',result);write('currentReport',report)
 print('paths',len(result),'entries',sum(len(v['streetIds']) for v in result.values()))
