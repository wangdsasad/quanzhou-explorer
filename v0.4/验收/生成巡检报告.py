from pathlib import Path
import csv,json,hashlib
from collections import Counter
qa=Path(__file__).resolve().parent
out=qa/'巡检'
root=qa.parent
world=root/'expansion/world'
def read(p):return json.loads(p.read_text(encoding='utf-8-sig'))
def tab(p):
    with p.open(encoding='utf-8-sig',newline='') as f:return list(csv.DictReader(f))
def report(name):return read(out/('修后-'+name+'.json'))
app=root.parent/'网上泉州·逐街漫游.html'
sha=hashlib.sha256(app.read_bytes()).hexdigest()
old=read(out/'修前-全街一米.json')
roof,street,mapui,flight,routes=map(report,['博物馆','全街一米','全城地图','飞行检查','专属点导航'])
for item in [roof,street,mapui,flight,routes]:
    assert item['sha']==sha and item.get('stable',True) and not item['errors'] and not item.get('issues') and not item.get('requests'), list(item.keys())
original=read(out/'修前-博物馆.json')
assert original['sha']==old['sha']
assert old['samples']==street['samples']
assert street['streets']==mapui['summary']['streets']==4979
pois=report('专属点位')
assert len(pois)==mapui['summary']['total']==flight['poi']['total']==len(routes['entries'])
assert {p['id'] for p in pois}=={p['id'] for p in routes['entries']}
ledger=tab(root/'tests/poi/catalog.csv')
assert {p['id'] for p in pois}=={p['点位 ID'] for p in ledger}
s=routes['summary']
local=tab(world/'逐栋通行.csv')
special=tab(world/'专用地标通行.csv')
assert {p['id'] for p in pois}=={p['ID'] for p in special}
q=read(qa/'离线街景.json')
assert q['sha256']==sha and q['passed']
count=Counter(r['类型'] for r in local)
assert read(qa/'场景全量抽检.json')['summary']['seenIds']==count['街景楼']
def connected(rows):return sum(r['局部连续可走']=='是' for r in rows)
def meters(val):return f'{val:,.0f}'
different=[e for e in routes['entries'] if not e['navOk'] or e['walkFailures']]
lines=['# 网上泉州 · 地图、屋面与飞行巡检','',
'[打开新版离线地图](../../../网上泉州·逐街漫游.html)　[专属点清单](../../tests/poi/catalog.csv)　[从钟楼规划路线](修后-从钟楼导航.csv)　[道路复核缺口](修后-全街一米.csv)','',
'## 快速查看','',
'按 **M** 打开全屏图。搜索“泉州博物馆”，点击“飞到此处”可直接看馆区屋顶。选“设为目的地”可从所在位置规划路线，地图也支持右键或长按设路标。点击“逐街”可查看街段、楼栋参数和影像来源。','',
'按 **V** 开关上帝飞行。WASD 平移，Q 降、E 升。拖动环顾，滚轮调速，Shift 加速，按住空格慢飞，松开移动键悬停。Enter 尝试在附近安全降落，P 拍照。原航拍保留 G，隐藏界面改用 U。','',
'## 同区位实机复验','',
'泉州博物馆的底图平顶楼与手工模型重叠。现保留手工建筑，排除重复通用几何和碰撞。近、中、远景及两个斜侧面均在离线网页中重新检查。','',
'|检查|实机图|','|---|---|',
'|泉州博物馆西南侧|[修前](修前-泉博西南.jpg) · [修后](修后-泉博西南.jpg) · [东南侧](修后-泉博东南.jpg)|',
'|切换视距|[正面](修后-泉博正面.jpg) · [中景](修后-泉博中景.jpg) · [远景](修后-泉博远景.jpg) · [闽台缘](修后-闽台缘近景.jpg)|',
'|全屏地图|[钟楼街区](修后-钟楼地图.jpg) · [全域](修后-全域地图.jpg) · [手机](修后-手机地图.jpg)|',
'|路线和落点|[到泉博路线](修后-泉博路线.jpg) · [小地图](修后-导航小地图.jpg) · [步行到锡兰世家](修后-地图步行到锡兰.jpg)|',
'|上帝飞行|[从地图飞到泉博](修后-地图飞抵泉博.jpg) · [跨区到晋江](修后-地图飞抵晋江.jpg) · [安全降落](修后-安全降落.jpg)|','',
'## 路线能否走通','',
f'共 {len(pois)} 个专属点位及 {street["streets"]:,} 个街段。专属点位包括地标、建筑组、定制立面及任务点。地图标记落在模型位置，导航指向附近的可到访点。入口与建筑样式可能来自推估。','',
f'从泉州钟楼开局，经新地图搜索并逐项设为目的地，{s["found"]} 项返回路线，{len(pois)-len(different)} 项通过复核。沿返回路线以不超过 0.4 米的间隔检查，共 {s["probes"]:,} 个采样位置，按游戏内步行半径 0.31 米复核阻挡、地面和相邻高差。半径 0.65 米的额外裕量检查另列在 CSV 中，不代表骑行通过。未开展所有起终点组合的逐条人控实走。','',
'|中心线逐米检查|修前|修后|','|---|---:|---:|']
for label,k in [('采样位置','samples'),('有受阻点的街段','problemSegments'),('受阻位置','faults'),('无有效地面','noFloor'),('半径 0.65 米碰撞','blocked'),('路幅内两侧均未找到候选点','noSide')]:
    lines.append(f'|{label}|{old[k]:,}|{street[k]:,}|')
lines+=['',f'同一批街段共约 {street["meters"]/1000:,.1f} 公里，逐条包含端点，间距不超过 1 米。无地面与碰撞可能重合。局部受阻时，行人可能沿路侧绕行。侧向抽样也不能证明路径连续。{q["landingProbes"]["count"]:,} 个街段入口中有 {q["landingProbes"]["invalid"]} 个不可落地。','',
'## 楼前与附近道路','',
'对场景中的建筑入口或外墙候选点，另用场景检测脚本查找能到附近道路的局部路径。单个楼前接点可达，无法证明全城任意地点间都能通行。街景楼、独立轮廓、地标和普通底图楼分类可能有交集，不加总。','',
'|范围|检查记录|找到局部通路|仍待核查|','|---|---:|---:|---:|']
for k,arr in [(name,[r for r in local if r['类型']==name]) for name in count]+[('专属地点',special)]+([('底图楼',tab(world/'底图楼通行.csv'))] if (world/'底图楼通行.csv').exists() else []):
    lines.append(f'|{k}|{len(arr):,}|{connected(arr):,}|{len(arr)-connected(arr):,}|')
lines+=['','[逐栋通行](../../expansion/world/逐栋通行.csv) · [专属地点](../../expansion/world/专用地标通行.csv) · [仍待核查的建筑](../../expansion/world/未验证通行楼栋.csv) · [原实拍覆盖报告](../验收报告.md)','',
'尚未完成全部道路与建筑连通，也未完成逐街逐栋实拍复原。通行检测只对应当前地图中加载的模型与路网。','',f'离线 HTML 的 SHA-256 为 `{sha}`。']
(out/'地图与飞行巡检.md').write_text('\n'.join(lines)+'\n',encoding='utf-8')
print(s,street['problemSegments'],street['faults'],lines[-8:-5])
