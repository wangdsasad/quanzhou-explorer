"""Fit sea lanes to mapped, navigable water only. Leave >=4.7m shore clearance."""
from shore import *
from shapely import from_geojson,prepare,contains_xy
import heapq,functools
def solve(k,rows):
 basin=from_geojson((root/(k+'-sea.json')).read_text(encoding='utf8')).buffer(.025)
 prepare(basin)
 @functools.lru_cache(None)
 def visible(a,b):return basin.covers(LineString([a,b]))
 def plan(a,b,step):
  if visible(a,b):return [a,b]
  def cell(p):return tuple(round(v/step) for v in p)
  def at(i,j):return (i*step,j*step)
  queue=[];done=set();best={};previous={}
  def queueNode(p,g,prev):
   if g>=best.get(p,1e10):return
   previous[p]=prev;best[p]=g
   heapq.heappush(queue,(g+math.dist(p,b)*1.04,p))
  queueNode(a,0,None)
  while queue and len(done)<60000:
   _,p=heapq.heappop(queue)
   if p in done:continue
   done.add(p)
   if math.dist(p,b)<step*5 and visible(p,b):
    path=[b]
    while p:
     path.insert(0,p);p=previous[p]
    out=[a]
    i=0
    while i<len(path)-1:
     j=len(path)-1
     while j>i+1 and not visible(path[i],path[j]):j-=1
     out.append(path[j]);i=j
    return out
   i,j=cell(p)
   h=4 if p==a else 1
   for u in range(-h,h+1):
    for v in range(-h,h+1):
     t=at(i+u,j+v)
     if t in done or best[p]+math.dist(p,t)>=best.get(t,1e10) or not contains_xy(basin,*t) or not visible(p,t):continue
     queueNode(t,best[p]+math.dist(p,t),p)
 best=None
 for m in rows['main']:
  for i in rows['island']:
   a,b=tuple(m['boat']),tuple(i['boat'])
   cost=(m['d']+i['d'])*3
   if best and cost+math.dist(a,b)>best[0]:continue
   path=plan(a,b,94) or plan(a,b,36)
   if not path:continue
   # Soften heading changes without cutting across the shore.
   out=[a]
   for j in range(1,len(path)-1):
    u,v,w=path[j-1:j+2]
    t=min(48,.24*math.dist(u,v),.24*math.dist(v,w))
    for trial in [t,t/2,t/4,0]:
     left=[v[l]+(u[l]-v[l])*trial/math.dist(u,v) for l in range(2)]
     right=[v[l]+(w[l]-v[l])*trial/math.dist(v,w) for l in range(2)]
     arc=[[left[l]*(1-s)**2+2*v[l]*s*(1-s)+right[l]*s*s for l in range(2)] for s in [0,.2,.4,.6,.8,1]]
     if trial==0:arc=[v]
     if basin.covers(LineString([out[-1]]+arc+[w])):out+=arc;break
   out.append(b)
   line=LineString(out)
   if not basin.covers(line):continue
   if not best or cost+line.length<best[0]:best=(cost+line.length,m,i,out)
 return best
routes=[];links=[]
for rec in read('accepted.json'):
 k=rec['id']
 solution=solve(k,rec)
 if not solution:raise ValueError('no sail '+k)
 score,main,island,points=solution
 name='石井' if k=='shijing' else '南埔'
 targets=[v['id'] for v in read('../../router/coastline.json') if v['town']==name+'镇']
 source='沿已绘海面推估的游戏渡运，非现实班线或码头。'
 routes.append(dict(id=k,name=name+'海岛渡运',main=main['land'],island=island['land'],water=points,
   streetIds=targets,source=source,ring=rec['ring']))
 print(k,'metres',LineString(points).length,'vertices',len(points),'main',main,'island',island,flush=True)
 for side,landing,label in [('main',main,'大陆'),('island',island,'岛上')]:
  links.append(dict(id='network:rw14-'+k+'-'+side,width=1.6,points=[landing['start'],landing['land']],
   source=name+' · '+label+'码头游戏推估步道，现实通行待核。',streetIds=targets))
(root/'../links14.json').write_text(json.dumps(links,ensure_ascii=False,indent=1)+'\n',encoding='utf8')
(root/'../../../src/roadRouterFerries.json').write_text(json.dumps(routes,ensure_ascii=False,indent=1)+'\n',encoding='utf8')

