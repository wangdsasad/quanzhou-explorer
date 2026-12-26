from source import *
from shapely.ops import substring,unary_union
from shapely import get_parts
from collections import Counter
read=lambda key:json.loads((HERE/'../../expansion'/(key+'.json')).read_text('utf8'))
old=read('geo/base');new=read('region5/base')
patch={a['index']:a['water'] for a in read('world/surfaceWater')['changes']}
hydro=[Polygon(v[0],v[1:]).buffer(0) for n,r in enumerate(old['water']) for v in patch.get(n,[r])]+[Polygon(v[0],v[1:]) for v in new['water']]
ht=STRtree(hydro)
roads=old['roads']+new['roads'];rs=[LineString(r[3]) for r in roads];rt=STRtree(rs)
cuts=read('world/waterCuts5')
streets=read('region5/corridors')
out=[];audit=[]
def xy6(p):return [round(x,6) for x in p]
for v in json.loads((HERE/'localEvidence.json').read_text('utf8')):
 gap=v['gap'];g=gap['g'];l=LineString(gap['points']);mid=l.interpolate(.5,normalized=True)
 road,=[a for a in v['ways'] if 'highway' in a['tags'] and LineString(a['geometry']).distance(l)<.2]
 source=LineString(road['geometry']);t=road['tags']
 assert not any(k in t for k in ['bridge','tunnel','construction','disused','abandoned','ford','proposed'])
 assert all(t.get(k) not in ('no','private') for k in ('access','foot'))
 w=[a for a in v['ways'] if 'waterway' in a['tags'] and LineString(a['geometry']).distance(l)<.2]
 faces=[a for a in v['areas'] if Polygon(a['shell'],a['holes']).intersects(l)]
 ix=int(rt.nearest(mid));line=rs[ix];pts=roads[ix][3];width=roads[ix][0]
 assert not roads[ix][2] and (g==715 or line.distance(mid)<.35)
 rid=f'base:{ix}'
 if not w:
    assert g==715 and len(faces)==1
    audit.append(dict(g=g,roadId=rid,road=road['id'],water=faces[0]['id'],kind='lake',decision='待核，不跨湖、不接线',sourceTags=t,waterTags=faces[0]['tags']))
    continue
 assert len(w)==1 and not faces
 water=w[0];kind=water['tags']['waterway']
 assert not (set(road['nodeIds'])&set(water['nodeIds']))
 local=unary_union([hydro[i] for i in ht.query(mid,predicate='dwithin',distance=25)])
 dryLine=substring(line,line.project(mid)-18,line.project(mid)+18)
 crossing=min(get_parts(dryLine.intersection(local)),key=lambda p:p.distance(mid))
 lo,hi=sorted(line.project(Point(c)) for c in [crossing.coords[0],crossing.coords[-1]])
 assert 0<hi-lo<12 and lo>1 and hi<line.length-1
 span=substring(line,lo-.85,hi+.85)
 assert all(local.distance(Point(x))>.65 for x in (span.coords[0],span.coords[-1])),(g,span,local)
 assert span.difference(source.buffer(.015)).is_empty
 cross=span.intersection(LineString(water['geometry']))
 assert cross.geom_type=='Point' and not cross.is_empty
 parts=[];running=0;nodes=[]
 for i,(a,b) in enumerate(zip(pts,pts[1:])):
    ll=math.dist(a,b)
    start,end=max(0,lo-.85-running),min(ll,hi+.85-running)
    running+=ll
    if end-start<.00001:continue
    parts.append(dict(index=i,a=a,b=b,start=round(start,6),end=round(end,6)))
    for pt in (a,b):
        near=min(range(len(road['geometry'])),key=lambda j:math.dist(road['geometry'][j],pt))
        assert math.dist(road['geometry'][near],pt)<.015
        node=road['nodeIds'][near]
        if not nodes or nodes[-1]!=node:nodes.append(node)
 associated=[s['id'] for s in streets if s.get('wayId')==road['id'] and LineString(s['points']).distance(span)<15]
 cutParts=[p for r in cuts if r['roadId']==rid for p in r['parts'] if any(q['index']==p['index'] and min(q['end'],p['end'])>max(q['start'],p['start']) for q in parts)]
 row=dict(id='inferred5:'+str(road['id'])+':'+str(round(lo,3)),roadId=rid,road=road['id'],water=water['id'],kind=kind,nodes=nodes,streets=associated,width=width,wetMeters=round(hi-lo,6),points=[xy6(p) for p in span.coords],parts=parts,basis='按连续道路推估，桥型未核实')
 decision={'stream':'仅沿原路推估过水路面','canal':'单列复核，非已核实桥涵','ditch':'上层渡槽，下层沿既有路通行，勿架路桥'}[kind]
 audit.append(dict(**row,g=g,town=gap['towns'],count=gap['count'],decision=decision,sourceTags=t,waterTags=water['tags'],crossXZ=xy6(cross.coords[0]),bankPoints=[xy6(crossing.coords[0]),xy6(crossing.coords[-1])],waterCutParts=cutParts,bankApproachClearanceM=[round(local.distance(Point(x)),5) for x in (span.coords[0],span.coords[-1])],roadToRawMaxErrorM=max(round(Point(c).distance(source),6) for c in span.coords)))
 print(g,kind,rid,road['id'],row['wetMeters'],[p['index'] for p in parts],[p['index'] for p in cutParts],len(associated))
 if kind=='stream':out.append(row)
assert len(out)==17
for name,content in [('crossings',out),('crossingAudit',audit)]:
 (HERE/(name+'.json')).write_text(json.dumps(content,ensure_ascii=False,indent=1),encoding='utf8')

