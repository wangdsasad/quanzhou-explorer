"""Publish only previously walked land connections with exact endpoint identity."""
import gzip
from pathlib import Path
from shapely import Polygon,LineString,STRtree
import json,math,sys
here=Path(__file__).resolve().parent
read=lambda n:json.loads((here/(n+'.json')).read_text(encoding='utf8'))
fixes={r['id']:r for r in read('fit')}
links=[fixes.get(r['id'],r) for r in read('combined')]
base=read('../../src/roadRouterLinks')
assert len(base)==36 or base[36:]==links
base=base[:36]
assert len({r['id'] for r in base+links})==len(base)+len(links)
raw=json.loads(gzip.decompress((here/'first/surfaces.json.gz').read_bytes()))
forbidden=STRtree([LineString(p).buffer(w/2+.65,cap_style='flat') for w,_,_,p in raw['denied'] if len(p)>=2])
water=STRtree([Polygon(w[0],w[1:]).buffer(0) for n in ['../../expansion/geo/base','../../expansion/region5/base','../../public/region'] for w in read(n)['water']])
errors=[]
for r in links:
 p=LineString(r['points'])
 assert p.length<=140 and r['width']==1.2 and '推估' in r['source'] and '待核' in r['source']
 for name,obstacle in [('water',water),('forbidden',forbidden)]:
  if len(obstacle.query(p,predicate='intersects')):errors.append((r['id'],name))
print(len(links),'new paths, overlay issues',errors,flush=True)
assert not errors
test={r['id']:r for r in read('stage-links')+read('supp-links')+read('fit-links')}
for r in base+links:
 row=test[r['id']]
 assert row['walk']['ok'] and row['reverse']['ok'] and row['link']['ok']
 assert row['target']==r['points'][0] and row['reverseTarget']==r['points'][-1]
 assert abs(row['link']['metres']-LineString(r['points']).length)<1e-5
assert not read('densityCheck')['issues']
assert read('densityCheck')['paths']==len(base+links)
assert all(r['walk']['ok'] for r in read('stage-retest')+read('supp-retest')+read('fit-fit'))
print('verified',len(base),'original +',len(links),'new, total',len(base+links))
if '--write' not in sys.argv:sys.exit(0)
target=here/'../../src/roadRouterLinks.json'
payload=json.dumps(base+links,ensure_ascii=False,indent=1)+'\n'
target.write_text(payload,encoding='utf8',newline='\n')
