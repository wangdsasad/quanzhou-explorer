from pathlib import Path
import json,csv,sys
here=Path(__file__).resolve().parent
src=here.parent.parent/('tests/poi' if '--dev' in sys.argv else 'expansion/world')
out=here/('预检' if '--dev' in sys.argv else '离线')
out.mkdir(exist_ok=True)
rows=[]
for f in ['逐栋通行','底图楼通行','专用地标通行']:
 with (src/(f+'.csv')).open('r',encoding='utf-8-sig',newline='') as file:
  for r in csv.DictReader(file):
   rows.append({'id':r['ID'],'type':r['类型'],'name':r['名称或街段'],'road':r['可达道路ID'],'entry':[float(r['候选入口X']),float(r['候选入口Z'])],'path':json.loads(r['可走折线XZ'] or '[]'),'poi':f=='专用地标通行'})
(out/'全量通行清单.json').write_text(json.dumps(rows,ensure_ascii=False,separators=(',',':')),encoding='utf-8')
print(len(rows),len(set(r['id'] for r in rows)),sum(len(r['path'])>1 for r in rows))
