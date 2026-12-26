"""Join the 149 frozen IDs to the 55 approved links and 8 exported decks."""
from audit11 import *
from collections import Counter
import csv
def summary():
 baseline=[r for r in read('../../../验收/主路返工/基线/remaining') if r['reason']=='最近候选穿越受限道路']
 links=read('../links11')
 physical={r['id']:r for r in read('proposedPhysical')}
 trips={r['id']:r for r in read('proposedWalk')}
 byId={i:r for r in links for i in r['streetIds']}
 assert len(trips)==len(baseline)==len(byId)==149
 assert all(r['ok'] and not r['hits'] for r in physical.values())
 assert all(r['ok'] for r in trips.values())
 assert all(r['entry']==trips[r['id']]['entry'] for r in baseline)
 layer={v['id']:v for v in read('../../../expansion/world/layers5') if v['id'].startswith('network:rw11-')}
 scene=read('../../../expansion/world/sceneGeometry')['roads']
 visuals=[s for s in scene if s['id'].startswith('network:rw11-')]
 spans=[s for s in visuals if s.get('kind')=='overpass']
 assert len(spans)==len(layer)==8
 for s in spans:
  v=layer[s['id']]
  assert s['points']==v['deck'] and s['heights']==v['heights'] and s['width']==v['width']
 full=next((n for n in ['../14/all','../14/all-partial'] if (HERE/(n+'.json')).exists()),None)
 compared={r['id']:r for r in read(full) if r['id'] in trips} if full else {}
 for i,r in compared.items():
  assert r['from']==[16.7,8.06] and r['to']==trips[i]['entry'] and not r['ferries']
  assert r['ok'],r
 elev=read('levelCheck')
 assert len(elev)==110 and all(r['largest']<.54 for r in elev)
 checks=dict(baselineCount=len(baseline),branches=len(links),linksAtGrade=sum(not r.get('separated') for r in links),overpasses=len(layer),physicalSamples=sum(a['steps'] for a in physical.values()),linkMetres=round(sum(a['metres'] for a in physical.values()),3),heightSamples=sum(r['steps'] for r in elev),maxStepMeters=max(r['largest'] for r in elev),ownRouteSamples=sum(r['steps'] for r in trips.values()),ownRouteCount=len(trips),mergedReport=full,mergedConfirmed=len(compared),mergedSamples=sum(r['steps'] for r in compared.values()),unresolved=[i for i,r in trips.items() if not r['ok']],deckMapChecks=len(spans),groupCounts=Counter(r['town'] for r in baseline))
 save('summary11',checks)
 with (HERE/'byId.csv').open('w',encoding='utf-8-sig',newline='') as stream:
  out=csv.writer(stream)
  out.writerow(['原入口ID','区县','镇街','原X','原Z','基线组号','接线ID','接线形式','接线长度米','钟楼至原入口通过','逐段样点','正式合并复核通过','正式路线米','正式复核样点','依据'])
  for r in baseline:
   i=r['id'];link=byId[i];k=link['id'];trip=trips[i];real=compared.get(i,{})
   out.writerow([i,r['district'],r['town'],*r['entry'],r['branch'],k,'分层天桥' if k in layer else '地面绕行',round(physical[k]['metres'],3),trip['ok'],trip['steps'],real.get('ok','待复核'),round(real.get('metres',0),3) if real else '',real.get('steps',''),link['source']])
 print(checks)
if __name__=='__main__':summary()
