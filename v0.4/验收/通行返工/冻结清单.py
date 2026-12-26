from pathlib import Path
import hashlib,csv,json,collections
here=Path(__file__).resolve().parent
root=here.parent.parent
D=here/'基线'
out=D/'验收清单.json'
def read(path):return json.loads(path.read_text(encoding='utf-8-sig'))
def table(file):
    with (D/file).open(encoding='utf-8-sig',newline='') as f:return list(csv.DictReader(f))
raw=read(D/'修后-全街一米.json')
assert hashlib.sha256((root.parent/'网上泉州·逐街漫游.html').read_bytes()).hexdigest()==raw['sha']
if out.exists():raise SystemExit('Baseline already exists')
b=table('未验证通行楼栋.csv')
fail={s['id']:s for s in raw['details']}
allold=table('逐栋通行.csv')+table('底图楼通行.csv')
assert len(fail)==90 and len(b)==len(set(r['ID'] for r in b))==556
assert set(fail)=={r['路段ID'] for r in table('未打通街段.csv')}
rows={c['id']:c for g in ['lc','fz','jn','js'] for c in read(root/'expansion'/g/'corridors.json')}
assert len(rows)==4979
old={'sha':raw['sha'],'blocked':list(fail),'all':list(rows),'streets':{k:{p:v[p] for p in ('name','entry','roadId','town','points','width')} for k,v in rows.items()},'buildings':[{ 'id':r['ID'],'type':r['类型'],'name':r['名称或街段'],'entry':[float(r['候选入口X']),float(r['候选入口Z'])],'to':[float(r['最近接点X']),float(r['最近接点Z'])],'why':r['最近直线问题']} for r in b],'allBuildings':[r['ID'] for r in allold],'allPoi':read(D/'修后-专属点位.json'),'outside':[s['id'] for s in read(D/'connectivity.json')['outside']]}
out.write_text(json.dumps(old,ensure_ascii=False,separators=(',',':')),encoding='utf8')
print(raw['sha'],len(fail),len(rows),len(b),len(allold),len(set(old['allBuildings'])),len(old['allPoi']))
print(collections.Counter((x['类型'],(x['阻挡来源'][:32].split(',')[0] or 'unknown')) for x in b).most_common(13))
print('max line distance',max(float(x['直线米']) for x in b))
