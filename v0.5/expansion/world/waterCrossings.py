"""Rebuild isolated deck spans from the exact source ways and scene water.
Explicit bridge tags are handled separately in county.ts. This file never edits water."""
from pathlib import Path
import json,math
from shapely.geometry import Point,Polygon,LineString
from shapely.ops import unary_union,substring
from shapely import get_parts
here=Path(__file__).resolve().parent
read=lambda name:json.loads((here/(name+'.json')).read_text(encoding='utf-8-sig'))
save=lambda name,data:(here/(name+'.json')).write_text(json.dumps(data,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf-8')
scene=read('hydroScene.tmp')
features=read('crossingData')
ways={r['way']:r for r in features['features'] if 'way' in r}
tags=read('roadTags.tmp')
water=unary_union([Polygon(row[0],row[1:]).buffer(0) for row in scene['water']])
base=read('../geo/base')['roads']
assert scene['roads'][len(read('../../public/region')['roads']):][:len(base)]==base
assert features['sha256']==read('../geo/sources')['pbf']['sha256']
rows={}
terminals={589934514,768796620}
for rec in read('waterEvidence'):
 p=Point(rec['p'])
 if not water.covers(p):continue
 src=next(i for i,d,t in rec['ways'] if i in rec['road'])
 if src in terminals or src==1569167896:continue
 if src==663542373:
  # The branch itself stops at the junction. It does not cross the creek.
  # The through way at the exact shared node supplies the surface.
  assert ways[src]['nodes'][0] in ways[363724496]['nodes']
  src=363724496
 way=ways[src]
 t=way['tags']
 assert t['highway'] in ('tertiary','residential','service','secondary','unclassified')
 assert not any(k in t for k in ['bridge','tunnel','construction','disused','abandoned','ford','proposed'])
 assert not any(t.get(k) in ('no','private') for k in ['access','foot'])
 ix=min((i for i,m in enumerate(tags) if m and m[0]==src),key=lambda i:LineString(base[i][3]).distance(p))
 width,k,bridge,points=base[ix]
 line=LineString(points)
 assert not bridge and line.distance(p)<.02
 raw=LineString(way['points'])
 regions=[a for a in features['features'] if rec['id'] in a.get('near',[])]
 if regions:
  assert len(regions)==1 and regions[0]['area']==6967611
  hydro=6967611
  shape=unary_union([Polygon(rr[0],rr[1:]) for rr in regions[0]['shape']])
  assert shape.covers(p)
  kind='river'
 else:
  hydro=next(i for i,d,t in rec['ways'] if 'waterway' in t)
  shape=LineString(ways[hydro]['points'])
  kind=ways[hydro]['tags']['waterway']
  assert shape.crosses(raw)
 crossing=min(get_parts(line.intersection(water)),key=lambda m:m.distance(p))
 assert crossing.distance(p)<.01
 lo,hi=[line.project(Point(crossing.coords[j])) for j in [0,-1]]
 assert lo>1 and hi<line.length-1, (src,lo,hi,line.length)
 assert hi-lo < (55 if kind=='river' else 12)
 # Require a dry approach on both sides, on this single exact source way.
 segment=substring(line,lo-.85,hi+.85)
 assert segment.difference(raw.buffer(.015)).is_empty
 assert all(not water.covers(Point(q)) for q in [segment.coords[0],segment.coords[-1]])
 key=(ix,round(lo,3))
 if key in rows:
  rows[key]['streets'].append(rec['id']);continue
 coords=list(segment.coords)
 a,b=[raw.project(Point(q)) for q in [coords[0],coords[-1]]]
 r=substring(raw,a,b)
 assert r.intersects(shape)
 assert abs(r.length-segment.length)<.05
 first,last=next((i,j) for i in range(len(points)-1) for j in range(i,len(points)-1) if LineString(points[i:i+2]).distance(Point(coords[0]))<.001 and LineString(points[j:j+2]).distance(Point(coords[-1]))<.001)
 parts=[]
 for i in range(first,last+1):
  axis=LineString(points[i:i+2])
  start=axis.project(Point(coords[0])) if i==first else 0
  end=axis.project(Point(coords[-1])) if i==last else axis.length
  assert end>start
  parts.append(dict(index=i,a=points[i],b=points[i+1],start=round(start,6),end=round(end,6)))
 rows[key]=dict(id='inferred:'+str(src)+':'+str(round(lo,3)),roadId='base:'+str(ix),road=src,water=hydro,kind=kind,
  nodes=way['nodes'][first:last+2] if len(points)==len(way['nodes']) else way['nodes'],streets=[rec['id']],width=width,
  wetMeters=round(hi-lo,3),points=[[round(x,6),round(z,6)] for x,z in coords],parts=parts,
  basis='按连续道路推估，桥型未核实')
result=list(rows.values())
print(len(result),'spans',len(set(r['road'] for r in result)), 'ways',len({i for r in result for i in r['streets']}),'streets')
for r in result:
 if len(r['streets'])>1 or r['kind']=='river':print(r)
save('waterCrossings',result)
# Dry approach ends stay rendered up to the real bank. Clip wet pavement on
# the lake path and the two terminal branches, never carve the water instead.
from shapely.affinity import affine_transform
from shapely.geometry import box
cuts=[]
for src in [589934514,768796620,1569167896,1019292127]:
 for ix,m in enumerate(tags):
  if not m or m[0]!=src:continue
  w,_,_,points=base[ix]
  for i,(a,b) in enumerate(zip(points,points[1:])):
   if src==589934514 and i!=0:continue
   n=math.dist(a,b)
   line=LineString([a,b])
   local=water.intersection(line.buffer(w/2+1))
   if local.is_empty:continue
   x,z=a
   c,s=(b[0]-x)/n,(b[1]-z)/n
   hit=affine_transform(local,[c,s,-s,c,-c*x-s*z,s*x-c*z]).intersection(box(-.475,-w/2,n+.475,w/2))
   if hit.is_empty:continue
   # Account for the rounded visual caps of ordinary county road slabs.
   lo=max(0,hit.bounds[0]-.48)
   hi=min(n,hit.bounds[2]+.48)
   if hi-lo<.001:continue
   cuts.append(dict(roadId='base:'+str(ix),road=src,width=w,parts=[dict(index=i,a=a,b=b,start=round(lo,6),end=round(hi,6))]))
print('wet pavement clips',len(cuts))
save('waterCuts',cuts)
chosen=[c for c in read('candidates.tmp') if c['id'].endswith(('ce1531','508d5b','9d3126'))]
assert len(chosen)==3
for c in chosen:
 if c['id'].endswith('ce1531'):c['reason']='湖面 1569167894 没有桥标，沿西侧现有园路绕湖，原有两岸道路和入口保留。'
save('waterDetours',chosen)
