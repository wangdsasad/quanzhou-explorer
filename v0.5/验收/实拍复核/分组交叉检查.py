from pathlib import Path
import csv,json,sys
from collections import Counter
home=Path(__file__).parent
src=home.parent.parent/'tests'/'footage'
dest=home/('预检' if '--dev' in sys.argv else '离线')
dest.mkdir(exist_ok=True)
def get(path):return json.loads(path.read_text(encoding='utf-8-sig'))
def rows(path):
 if path.suffix=='.json':return get(path)
 with path.open('r',encoding='utf-8-sig',newline='') as stream:return list(csv.DictReader(stream))
streets=get(home/'首测'/'三地街段.json')
models=get(home/'首测'/'三地楼体.json')
def group(t):
 if t['district']=='鲤城区':return '12'
 if t['district']=='丰泽区':return '11'
 if t['town'] in ('安海镇','深沪镇','金井镇','东石镇','磁灶镇','永和镇','英林镇','内坑镇','龙湖镇'):return '14'
 return '13'
results=[]
for g,sfile,sid,bfile,bid,street,town in [('11','streets.csv','id','buildings.csv','id','street','town'),('12','街段.csv','街段','逐栋.csv','楼体','街段','街道'),('13','streets.csv','街段ID','buildings.csv','楼ID','街段ID','镇街'),('14','streets.json','streetId','buildings.json','buildingId','streetId','town')]:
 for b in (False,True):
  expected={r['id']:r for r in (models if b else streets) if group(r)==g}
  collected=rows(src/g/(bfile if b else sfile))
  key=bid if b else sid
  seen=Counter(r[key] for r in collected)
  absent=sorted(set(expected)-set(seen));other=sorted(set(seen)-set(expected))
  duplicates=[k for k,n in seen.items() if n!=1]
  mismatch=[]
  for r in collected:
   e=expected.get(r[key])
   if e and (e['town']!=r[town] or b and e['street']!=r[street]):mismatch.append(r[key])
  results.append(dict(group=g,kind='楼' if b else '段',required=len(expected),count=len(collected),absent=absent,other=other,duplicates=duplicates,mismatch=mismatch))
for r in results:print(r['group'],r['kind'],r['required'],r['count'],*[len(r[s]) for s in ['absent','other','duplicates','mismatch']])
(dest/'分组交叉检查.json').write_text(json.dumps(results,ensure_ascii=False,indent=2),encoding='utf-8')
if any(r['absent'] or r['other'] or r['duplicates'] or r['mismatch'] for r in results):sys.exit(1)
