"""Search only mapped, paved, pedestrian-accessible roads for hydro detours.
Inputs are derived from the frozen PBF and the live full scene. No source edits.
Run roadTags.py and node access.mjs --water --export-water first.
"""
from pathlib import Path
import json,math,sys
import networkx as nx
from shapely.geometry import Point,Polygon,LineString
from shapely.ops import unary_union,substring
from shapely import STRtree,get_parts,prepare
here=Path(__file__).resolve().parent
read=lambda name:json.loads((here/(name+'.json')).read_text(encoding='utf-8-sig'))
save=lambda name,data:(here/(name+'.json')).write_text(json.dumps(data,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf-8')
scene=read('hydroScene.tmp')
tags=read('roadTags.tmp')
roads=scene['roads']
legacy=len(roads)-len(tags)-len(scene['approaches'])
water=[Polygon(p[0],p[1:]).buffer(0) for p in scene['water']]
bridges=[LineString(p).buffer(max(.1,w*.5-.4),cap_style='flat') for w,k,b,p in roads if b]
wet=unary_union(water).difference(unary_union(bridges))
prepare(wet)
shore=wet.buffer(.5)
prepare(shore)
cs={r['id']:r for g in ['jn','js','fz','lc'] for r in read('../'+g+'/corridors')}
# Deliberately simulate the stricter alternative without inferred decks.
# This diagnostic must also reproduce after all final crossings are loaded.
review=read('waterEvidence')
rows=[dict(id=k) for k in dict.fromkeys(r['id'] for r in review if wet.covers(Point(r['p'])))]
assert len(rows)==35
def allowed(i):
 if i<legacy:return False
 if i>=legacy+len(tags):return True
 if not tags[i-legacy]:return False
 _,m=tags[i-legacy]
 return m.get('highway') not in ['trunk','motorway','motorway_link','trunk_link','construction','proposed','raceway','abandoned','corridor','bus_guideway'] and m.get('foot') not in ['no','private'] and m.get('access') not in ['no','private'] and m.get('motorroad')!='yes' and m.get('tunnel','no')=='no'
def roundp(p):return tuple(round(n,5) for n in p)
def way(i):return tags[i-legacy][0] if i<legacy+len(tags) else 'approach:'+str(i-legacy-len(tags))
G=nx.Graph()
def addline(line,i):
 for a,b in zip(line.coords,list(line.coords)[1:]):
  a,b=roundp(a),roundp(b)
  if a!=b:G.add_edge(a,b,weight=math.dist(a,b),road=i)
for i,(w,k,b,p) in enumerate(roads):
 if not allowed(i):continue
 line=LineString(p)
 if not b and shore.intersects(line):
  for segment in get_parts(line.difference(shore)):
   if segment.length>.01:addline(segment,i)
 else:addline(line,i)
# Tie split corridor endpoints back onto their source road, including interior
# stations. Only the two documented terminal junctions need a short setback.
edges=list(G.edges)
lines=[LineString(e) for e in edges]
tree=STRtree(lines)
def attach(q,limit=.04):
 q=tuple(q)
 if q in G:return q
 p=Point(q)
 for j in sorted(tree.query(p,predicate='dwithin',distance=limit),key=lambda j:lines[j].distance(p)):
  a,b=edges[j]
  if not G.has_edge(a,b):continue
  if wet.intersects(LineString([q,a])) or wet.intersects(LineString([q,b])):continue
  i=G[a][b]['road']
  addline(LineString([a,q,b]),i)
  return q
def connect(q,radius):
 p=Point(q)
 for j in tree.query(p,predicate='dwithin',distance=radius):
  a,b=edges[j]
  i=G[a][b]['road']
  if lines[j].distance(p)>roads[i][0]*.5-.3:continue
  for u in (a,b):
   if math.dist(q,u)>8:continue
   if wet.intersects(LineString([q,u])):continue
   G.add_edge(q,u,weight=math.dist(q,u),road=i)
# On ground, include a corner between two paved strips even where OSM
# stores independent adjacent ends or crossing polylines without a shared node.
# Do not join bridges to crossing ground streets, or infer crossings over water.
from shapely.ops import nearest_points
def joinable(i):
 if roads[i][2] or not legacy<=i<legacy+len(tags) or not tags[i-legacy]:return False
 return tags[i-legacy][1].get('layer','0') in ['0','']
joinableRoads={i for i in range(legacy,len(roads)) if joinable(i)}
corners=0
for i,(a,b) in enumerate(edges):
 r=G[a][b]['road']
 if r not in joinableRoads:continue
 if a[1]<5500 or a[1]>20700 or not -6200<a[0]<4300:continue
 for j in tree.query(lines[i],predicate='dwithin',distance=13):
  if j<=i:continue
  u,v=edges[j]
  z=G[u][v]['road']
  if z==r or z not in joinableRoads or a in [u,v] or b in [u,v]:continue
  if lines[i].distance(lines[j])>(roads[r][0]+roads[z][0])/2-1.35:continue
  p,q=map(lambda x:roundp(x.coords[0]),nearest_points(lines[i],lines[j]))
  # A paved corner must not be a centerline-only extrapolation beyond a cap.
  if math.dist(p,q)>.3:
   valid=True
   for x,y,l,w in [(p,q,lines[i],roads[r][0]),(q,p,lines[j],roads[z][0])]:
    f=(w/2-.65)/((roads[r][0]+roads[z][0])/2-1.3)
    m=Point(x[0]+(y[0]-x[0])*f,x[1]+(y[1]-x[1])*f)
    aa,bb=l.coords
    offset=(m.x-aa[0])*(bb[0]-aa[0])+(m.y-aa[1])*(bb[1]-aa[1])
    if offset<-.05*l.length or offset>l.length*(l.length+.05):valid=False
   if not valid:continue
  if shore.intersects(LineString([p,q])):continue
  addline(LineString([a,p,b]),r)
  addline(LineString([u,q,v]),z)
  if p!=q:addline(LineString([p,q]),r)
  corners+=1
print('mapped pavement connections',corners)
# Opposite banks of the same covered junction must stay separate.
south=(856.66,7306.25)
north=(856.0,7301.47)
connect(south,4);connect(north,4)
print('junctions',list(G[south]),list(G[north]))
candidates=[];log=[]
for row in rows:
 c=cs[row['id']]
 a,b=map(tuple,[c['points'][0],c['points'][-1]])
 old=LineString(c['points'])
 reason=''
 if (856.87,7303.34) in [a,b]:
  if a==(856.87,7303.34):a=south
  if b==(856.87,7303.34):b=south
  reason='三路共用路口移至南岸两条现有路面相交处。'
 if b==(-288.46,13403.68):
  b=(-292.4,13402.26);reason='涵沟前止于现有公共次干道交点，沟内的末端通向私人支路。'
 if a==(-13674.46,11324.48):
  a=(-13677.852,11323.618);reason='疏解公路交点移至同岸两条现有路面重叠处。'
 s,t=attach(a,.03),attach(b)
 record={'id':c['id'],'originalMeters':round(old.length,2),'originalPoints':c['points'],'originalEntry':c['entry']}
 log.append(record)
 if not s or not t or not nx.has_path(G,s,t):
  print(c['id'][-6:],'unresolved',s,t)
  record['status']='pending'
  continue
 # Retain the original street landing. When a road ends at an open
 # channel this may require walking back to the last dry junction.
 entry=attach(c['entry'],.04)
 ps=nx.shortest_path(G,s,t,weight='weight')
 if entry and nx.has_path(G,s,entry) and LineString(ps).distance(Point(entry))>.04:
  ps=nx.shortest_path(G,s,entry,weight='weight')[:-1]+nx.shortest_path(G,entry,t,weight='weight')
  reason+='保留原街段入口，沿原路返回最近可通行路口。'

 path=LineString(ps)
 via=list(dict.fromkeys(way(G[u][v]['road']) for u,v in zip(ps,ps[1:]) if roads[G[u][v]['road']][2]))
 source=list(dict.fromkeys(way(G[u][v]['road']) for u,v in zip(ps,ps[1:])))
 print(c['id'][-6:],round(old.length),round(path.length),round(path.distance(Point(c['entry']))),via)
 if via:reason+='原线遇明水，沿已绘道路经桥面 '+ '、'.join(map(str,via))+' 绕行。'
 elif path.length>old.length+1:reason+='原线遇明水，沿已绘道路从水道外侧绕行。'
 if not reason:reason='原线与水面相交，改沿同岸既有道路。'
 record.update(status='candidate',roads=source,bridges=via,meters=round(path.length,2),entryOffset=round(path.distance(Point(c['entry'])),2))
 candidates.append(dict(id=c['id'],points=ps,reason=reason,originalPoints=c['points']))
save('candidates.tmp',candidates)
save('waterRoutes',dict(scope='无推估路面的保守绕行比较，非运行时通行清单。仅三条水路改线入选，见 waterDetours.json。',alternatives=log))
