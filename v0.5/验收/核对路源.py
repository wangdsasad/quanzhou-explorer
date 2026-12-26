"""核对百镇街段与归档福建 OSM 道路的坐标、名称与通行标签。"""
from pathlib import Path
import sys,os,json,csv,hashlib,osmium
from collections import defaultdict,Counter
from shapely.geometry import LineString,Point
from shapely import points,distance
here=Path(__file__).resolve().parent
src=here.parent/'expansion'/'region5'
version='预检' if '--dev' in sys.argv else '离线'
out=here/version
out.mkdir(exist_ok=True)
load=lambda f:json.loads(Path(f).read_text(encoding='utf-8-sig'))
pbf=Path(os.getenv('TEMP'))/'qz-osm'/'fujian-latest.osm.pbf'
assert hashlib.sha256(pbf.read_bytes()).hexdigest()==load(src.parent/'geo'/'sources.json')['pbf']['sha256']
towns=load(src/'towns.json')
ways=load(src/'ways.json')
draft='--ways' in sys.argv
rows=ways if draft else load((here.parent/'tests/poi/region5/draft' if '--draft' in sys.argv else src)/'corridors.json')
targets={int(r['wayId']) for r in rows}
paths={}
class Raw(osmium.SimpleHandler):
 def way(self,w):
  if w.id not in targets:return
  pts=[((n.lon-118.5865803)*101020,(24.9153194-n.lat)*110770) for n in w.nodes if n.location.valid()]
  if len(pts)>1:paths[w.id]=(LineString(pts),dict(w.tags))
Raw().apply_file(str(pbf),locations=True,idx='flex_mem')
origin={w['roadId']:w for w in ways}
idx=defaultdict(list)
errors=[]
def already_bad(tags):
 return tags.get('foot') in ('no','private') or tags.get('access') in ('private','no','military') or tags.get('highway') in ('motorway','motorway_link','trunk','trunk_link','proposed','construction','raceway','abandoned') or tags.get('motorroad')=='yes'
outrows=[]
for r in rows:
 fid=int(r['wayId']);tag=r.get('id',r['roadId']);town=r['town']
 geom=LineString(r['points'])
 meta=origin.get(r.get('originRoadId',r['roadId']))
 reasons=[]
 ref=paths.get(fid)
 if ref is None:
  errors.append((tag,town,'PBF来源不存在'));continue
 raw,tags=ref
 # Project all supplied waypoints plus one point every 40 metres against the source way.
 pts=list(geom.coords)+[geom.interpolate(k).coords[0] for k in range(20,int(geom.length),40)]
 maximum=float(max(distance(raw,points(pts))))
 if maximum>.25:reasons.append('离开来源中心线')
 if not meta or (meta.get('wayId'),meta.get('town'),meta.get('district'))!=(fid,town,r['district']):reasons.append('未匹配来源分段')
 if not draft:
  if already_bad(tags):reasons.append('通行标签冲突')
  if r.get('nameBasis')=='OSM' and r['name'].strip() not in [v.strip() for k,v in tags.items() if k in ('name','name:zh','name:zh-Hans','official_name','alt_name','ref')]:reasons.append('命名无对应')
 if reasons:errors.append((tag,town,'、'.join(reasons),fid,round(maximum,4)))
 item=dict(id=tag,district=r['district'],town=town,name=r.get('name',''),wayId=fid,kind=tags.get('highway'),basis=r.get('townBasis',''),meters=round(geom.length,2),worst=round(maximum,4),issue='、'.join(reasons))
 idx[town].append(item)
 outrows.append(item)
stats=[]
for t in towns:
 name=t['town'];rs=idx[name]
 stats.append(dict(district=t['district'],town=name,basis=t['townBasis'],ways=len({r['wayId'] for r in rs}),segments=len(rs),km=round(sum(r['meters'] for r in rs)/1000,2),bad=sum(bool(r['issue']) for r in rs)))
key='备选路源' if draft else '路源检查'
if '--draft' in sys.argv:key='草稿路源'
result=dict(segments=len(rows),unique=len(targets),found=len(paths),maxDeviation=max(r['worst'] for r in outrows),errors=len(errors),byBasis=dict(Counter(t['townBasis'] for t in towns)))
(out/(key+'.json')).write_text(json.dumps(dict(summary=result,towns=stats,failures=errors),ensure_ascii=False,indent=1),encoding='utf8')
with (out/(key+'.csv')).open('w',encoding='utf-8-sig',newline='') as fp:
 w=csv.writer(fp);w.writerow(['街段编号','区县','镇街','路名','OSM way','道路类别','归属依据','长度米','最大采样偏差米','异常']);w.writerows(r.values() for r in outrows)
print(result,errors[:4])
print('非复用来源独立道路较少的镇街',[(s['town'],s['ways'],s['segments']) for s in sorted(stats,key=lambda x:x['ways'])[:7]])
sys.exit(1 if errors else 0)
