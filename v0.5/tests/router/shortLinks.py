"""Dry, same-grade approaches to detached, walkable street components in game space."""
import gzip
from pathlib import Path
import numpy as np, json, math
from collections import defaultdict
from shapely import LineString,Polygon,STRtree,shortest_line,distance
here=Path(__file__).resolve().parent
read=lambda n:json.loads((here/(n+'.json')).read_text(encoding='utf8'))
physical=json.loads(gzip.decompress((here/'first/surfaces.json.gz').read_bytes()))
records=read('branches')['groups']
targets={r['g']:r for r in records}
xyz=np.array([[a,b] for _,a,b in physical['pieces']])
groups=np.array([g for g,_,_ in physical['pieces']])
from shapely import linestrings
roads=STRtree(linestrings(xyz))
for r in read('first/residual'):
 if r['walk']['ok'] or r['id'].startswith('q5-'):continue
 from shapely import Point
 p=Point(r['target'])
 j=roads.nearest(p)
 g=int(groups[j])
 if g==-1 or p.distance(roads.geometries[j])>1:continue
 t=targets.setdefault(g,dict(g=g,targets=[],towns=[]))
 if r['town'] not in t['towns']:t['towns'].append(r['town'])
 t['targets'].append(r['id'])
(here/'targetGroups.json').write_text(json.dumps(list(targets.values()),ensure_ascii=False),encoding='utf8')
banned=[LineString(p).buffer(w/2+.65,cap_style='flat') for w,_,_,p in physical['denied'] if len(p)>=2]
water=[Polygon(w[0],w[1:]).buffer(0) for n in ['../../expansion/geo/base','../../expansion/region5/base','../../public/region'] for w in read(n)['water']]
obstacles=STRtree(banned+water)
print('geometry',len(xyz),'forbidden',len(banned),'water',len(water),flush=True)
pairs=defaultdict(list)
nearest={}
for g,t in targets.items():
 a=roads.geometries[groups==g]
 if len(a)==0:continue
 ii,jj=roads.query(a,predicate='dwithin',distance=100)
 mask=groups[jj]!=g
 ii,jj=ii[mask],jj[mask]
 if not len(ii):continue
 d=distance(a[ii],roads.geometries[jj])
 order=d.argsort()
 for k in order[:500]:
  h=int(groups[jj[k]])
  if h in targets and h>g:continue
  if h not in targets and h!=-1:continue
  key=(g,h)
  if len(pairs[key])>=16:continue
  p=shortest_line(a[ii[k]],roads.geometries[jj[k]])
  if p.length<.02:continue
  u,v=p.coords
  if any(math.dist(u,t['a'])<2 and math.dist(v,t['b'])<2 for t in pairs[key]):continue
  if len(obstacles.query(p,predicate='intersects')):continue
  pairs[key].append(dict(g=g,h=h,a=u,b=v,d=p.length))
rows=sorted([r for vs in pairs.values() for r in vs],key=lambda r:r['d'])
print('dry pairs',sum(bool(a) for a in pairs.values()),'distinct candidates',len(rows))
for threshold in [12,25,40,65,82,100]:
 main={-1}
 while True:
  n=len(main)
  for r in rows:
   if r['d']>threshold:break
   if r['g'] in main or r['h'] in main:main.update([r['g'],r['h']])
  if n==len(main):break
 print(threshold,len(main)-1,sum(len(t['targets']) for g,t in targets.items() if g in main))
(here/'shortCandidates.json').write_text(json.dumps(rows,indent=1),encoding='utf8')

