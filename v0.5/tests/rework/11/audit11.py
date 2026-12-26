"""Independent geometric audit against the 14-team restrictions and the final 12-team elevations."""
from pathlib import Path
import gzip,json,math
from shapely.geometry import LineString,Polygon,Point
from shapely.ops import substring
from shapely import STRtree
HERE=Path(__file__).resolve().parent
def read(k):return json.loads((HERE/(k+'.json')).read_text('utf-8-sig'))
def save(k,x):(HERE/(k+'.json')).write_text(json.dumps(x,ensure_ascii=False,indent=1),encoding='utf8')
def audit():
 links=read('../links11');real={r['id']:r for r in read('../../../src/roadRouterLinks')}
 s=json.loads(gzip.decompress((HERE/'../14/current.json.gz').read_bytes()))
 areas=s['denied']
 barrier=STRtree([LineString(r[3]).buffer(r[0]/2+.8,cap_style='flat') for r in areas])
 layers=read('../../../expansion/world/layers5')
 source=read('../../../expansion/region5/roadMeta')
 old=read('../../../expansion/geo/base')['roads'];new=read('../../../expansion/region5/base')['roads']
 def key(r):return tuple(r[3][0]+r[3][-1])+(len(r[3]),)
 look={key(r):i for i,r in enumerate(old+new)}
 legacy={}
 for row in read('../../../expansion/region5/ways'):
  if row['baseIndex']==2423:legacy[2423]=row
 street=read('../../../expansion/geo/streets')
 tags=read('../../../expansion/geo/street_attributes')
 pair,=[(r,t) for r,t in zip(street,tags) if r['points']==old[3485][3]]
 legacy[3485]=dict(tags=pair[1],wayId=pair[1]['sourceWayIds'][0],highway=pair[1]['highway'],access=pair[1]['access'])
 props=read('../../../src/roadRouterAccess')
 bridges=STRtree([LineString(p).buffer(w/2+.8,cap_style='flat') for j,(w,_,b,p) in enumerate(old+new) if b or (j+props['start'] in props['raised'] if j<len(old) else source[j-len(old)]['tunnel'] or int(float(source[j-len(old)]['layer'] or '0')))])
 ids={v['id'] for v in read('../../../验收/主路返工/基线/remaining') if v['reason']=='最近候选穿越受限道路'}
 assert ids=={i for a in links for i in a['streetIds']}
 result=[]
 for link in links:
  k=link['id'];l=LineString(link['points'])
  assert real[k]['points']==link['points'] and real[k]['streetIds']==link['streetIds']
  layer=next((v for v in layers if v['id']==k),None)
  sep=bool(link.get('separated'))
  assert bool(layer)==sep and bool(real[k].get('separated'))==sep
  ix=barrier.query(l,predicate='intersects')
  assert bool(len(ix))==sep,k
  roadHits=[]
  extra=[]
  spanGap=None
  if layer:
   assert layer['points']==link['points'] and abs(layer['rise']-5.8)<1e-4
   assert 0<layer['rise']/layer['ramp']<=.35
   first=layer['start']+layer['ramp'];last=layer['end']-layer['ramp']
   slab=substring(l,first,last)
   approaches=[substring(l,0,first),substring(l,last,l.length)]
   elevated=LineString(layer['deck'])
   otherStructures=[LineString(b['deck']) for b in layers if b['id']!=k]
   spanGap=round(min(elevated.distance(m) for m in otherStructures),3)
   assert spanGap>3
   assert not len(bridges.query(elevated,predicate='intersects')),k
   for i in ix:
    r=areas[i];poly=barrier.geometries[i];j=look[key(r)]
    assert all(not p.intersects(poly) for p in approaches)
    assert slab.intersects(poly)
    m=source[j-len(old)] if j>=len(old) else legacy[j]
    roadHits.append(dict(baseIndex=j,wayId=m.get('wayId'),highway=m.get('highway'),name=m.get('name'),access=m.get('access'),roadWidth=r[0],widthIncludingSides=r[0]+1.6,clearanceFromRampsM=round(min(poly.distance(p) for p in approaches),3)))
   for other in real.values():
    if k!=other['id'] and LineString(other['points']).distance(elevated)<1.6:extra.append(other['id'])
  result.append(dict(id=k,entryCount=len(link['streetIds']),meters=round(l.length,3),separated=sep,traffic=roadHits,otherLayerDistanceM=spanGap,otherPathsNearDeck=extra))
 save('clearance',result)
 print('confirmed',len(result),len(ids),round(sum(v['meters'] for v in result),2))
 for v in result:
  if v['separated']:print(v['id'],[(m['baseIndex'],m['wayId'],m['highway'],m['clearanceFromRampsM']) for m in v['traffic']],v['otherPathsNearDeck'])
if __name__=='__main__':audit()

