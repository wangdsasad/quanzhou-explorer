import hashlib,json,csv
from pathlib import Path
from collections import Counter
here=Path(__file__).resolve().parent
root=here.parents[2]
out=here/'离线'
game=root/'网上泉州·逐街漫游.html'
sha=hashlib.sha256(game.read_bytes()).hexdigest()
base=json.loads((here/'基线'/'验收清单.json').read_text(encoding='utf-8-sig'))
def read(k):
 return json.loads((out/(k+'.json')).read_text(encoding='utf-8-sig'))
def writecsv(name,rows):
 with (out/(name+'.csv')).open('w',encoding='utf-8-sig',newline='') as f:
  csv.writer(f).writerows(rows)
files=['逐街通行','全街细查','楼前接路','全楼复核','图面核对','铺装实物','跨水实机','楼街画面','到街导航','到楼导航0-2','到楼导航1-2','专属导航']
data={k:read(k) for k in files}
assert sha!=base['sha']
for name,result in data.items():
 assert result['sha']==sha and result['label']=='离线',name+' 并非同一份离线包'
 assert not result['errors'] and not result['requests'],(name,result['errors'],result['requests'])
def keyed(rows):
 d={r['id']:r for r in rows}
 assert len(d)==len(rows)
 return d
info={k:v['info'] for k,v in data.items()}
for file in [here.parent/'巡检'/'通行返工-博物馆.json',here.parent/'钟楼复验'/'通行返工.json']:
 visual=json.loads(file.read_text(encoding='utf-8-sig'))
 assert visual['sha']==sha and visual['stable'] and not visual['errors']
bld=keyed(data['楼前接路']['rows'])
nav=keyed(data['到楼导航0-2']['rows']+data['到楼导航1-2']['rows'])
roads=keyed(data['逐街通行']['lines'])
dest=keyed(data['到街导航']['rows'])
focus=keyed(data['图面核对']['rows'])
special=keyed(data['专属导航']['rows'])
targets=[r['id'] for r in base['buildings']]
st=base['blocked']
assert set(targets)==nav.keys()==bld.keys()
assert set(st+base['outside'])==dest.keys()
assert set(targets+st)==focus.keys()
assert set(r['id'] for r in base['allPoi'])==special.keys()
assert set(base['all'])==roads.keys()
assert all(v['found'] for v in focus.values())
unresolved=[k for k in targets if not (nav[k]['ok'] and bld[k]['clear'] and focus[k]['ok'])]
streetfail=[k for k in st if not (roads[k]['clear'] and dest[k]['ok'] and focus[k]['ok'])]
again=[r for r in data['全楼复核']['rows'] if not r['ok']]
a=info['逐街通行']
g=info['图面核对']
r=info['全楼复核']
c=info['跨水实机']
e=info['铺装实物']
x=info['全街细查']
w=info['楼街画面']
meta=data['图面核对']['data']['s']
def navok(ids):
 return sum(dest[k]['ok'] for k in ids)
def num(v):
 return f'{v:,}' if v!=None else '—'
def dist(v):
 return f'{v:.2f}' if v!=None else ''
def yn(v):
 return '是' if v else '否'
def csv1():
 yield ['序号','楼栋编号','类型','原问题','已画楼体','地图点选命中','已绘接线','入口距墙米','楼前道路编号','接线米','0.16米检查数','楼前连续通过','从钟楼导航','导航米','导航线路检测点','异常']
 for i,row in enumerate(base['buildings'],1):
  k=row['id'];b=bld[k];s=nav[k];m=focus[k]
  yield [i,k,row['type'],row['why'],yn(m['isDrawn']),yn(m['hit']),yn(b['link'] and m['hasLine']),dist(b.get('wallGap')),b.get('roadId'),dist(b.get('length')),b['steps'],yn(b['clear']),yn(s['ok']),dist(s.get('meters')),s.get('steps'),'、'.join(b['reason']+[s.get('reason','')]).strip('、')]
writecsv('556栋接路与导航',csv1())
def csv2():
 yield ['序号','街段编号','镇街','名称','上版受阻点数','本版原线受阻点数','现行路线受阻点数','现行长度米','20厘米加测点数','地图高亮与点选','从钟楼导航','导航米','导航检测点数','通过方式']
 for i,k in enumerate(st,1):
  t=base['streets'][k];s=roads[k];n=dest[k]
  yield [i,k,t['town'],t['name'],s['previous'],s['old']['faults'],s['now']['faults'],dist(s['now']['length']),s['dense']['samples'],yn(focus[k]['ok'] and focus[k]['hit']),yn(n['ok']),dist(n.get('meters')),n.get('steps'),s['result']]
writecsv('90段通行与导航',csv2())
parts=[
 '# 网上泉州 · 通行与地图实机验收',
 '',
 f'本次验收使用本机 Chrome，从磁盘直接打开《网上泉州·逐街漫游.html》。浏览器禁用网络，以下 {len(files)} 组测试核对同一文件的 SHA-256。测试同时核查了页面错误和 HTTP 请求。',
 '',
 '## 逐项结果',
 '',
 '| 检查 | 结果 | 明细 |','|---|---|---|',
 f'| 上轮受阻街段 | {len(st)-len(streetfail)}/{len(st)}。原线通过 {a["originalPass"]} 段，改线通过 {a["reroutedPass"]} 段 | [逐段与导航](离线/90段通行与导航.csv) |',
 f'| 全市入库街段 | {a["streets"]-a["pending"]:,}/{a["streets"]:,}。逐米 {num(a["activeSamples"])} 点，另全量按 25 厘米采样 {num(x["probes"])} 点，加测有问题 {x["bad"]} 段 | [逐街结果](离线/逐街通行.json) · [加密检测](离线/全街细查.json) |',
 f'| 原先脱离主路网的街段 | 从钟楼到入口 {navok(base["outside"])}/{len(base["outside"])} | [128 条到街导航](离线/到街导航.csv) |',
 f'| 原未接路楼栋 | 楼前和从钟楼导航均通过 {len(targets)-len(unresolved)}/{len(targets)}。楼前按 16 厘米取样 {num(info["楼前接路"]["checked"])} 点 | [逐栋结果](离线/556栋接路与导航.csv) |',
 f'| 全量楼前到路面 | 普通楼 {r["buildings"]-sum(not b["poi"] for b in again):,}/{r["buildings"]:,}，专门建模到访点 {r["pois"]-sum(b["poi"] for b in again)}/{r["pois"]}。两类合计检测 {num(r["probes"])} 点 | [全部记录](离线/全楼复核.csv) · [异常](离线/全楼复核异常.csv) |',
 f'| 专门建模地点导航 | 从钟楼到指定到访点 {sum(t["ok"] for t in special.values())}/{len(special)} | [逐点导航](离线/专属导航.csv) |',
 f'| 图面与场景 | 比较 {num(meta["buildingParts"])} 片楼体轮廓、{num(meta["roadParts"])} 段路面。楼体坐标差异 {g["differentRings"]}，道路差异 {g["differentRoads"]}，街段高亮缺口 {g["strokeGaps"]}，标注点未命中 {g["hitMiss"]}/{g["focused"]} | [逐项选择](离线/地图逐项选择.csv) · [图面比对](离线/图面核对.json) |',
 f'| 接路铺装 | 从三维场景对 {e["tested"]:,} 片铺装逐片发射垂直射线，未命中 {e["missing"]}，疑似被盖住 {e["buried"]} | [铺装网格](离线/三维铺装射线.csv) |',
 f'| 跨水路面 | {c["ok"]}/{c["spans"]} 处。按原始连续在用道路与水系交点推估，桥型未经现场核实 | [落地与水面检查](离线/跨水路面核对.csv) |',
 '',
 '## 验收边界',
 '',
 '通行指游戏中的步行可达。从钟楼逐个选点并点击设为目的地，沿游戏返回的完整折线以不超过 40 厘米的间距检查步行碰撞、地面与高差。未将地图跳转作为导航成功。楼前候选点按建筑外墙推算，未实测每栋门址。全楼检查只检验每栋到附近道路的局部接线，钟楼长程导航只覆盖本轮目标和指定地点。专属到访点、普通楼与地图上的手工建模部件有重叠，三个表的数量不能直接相加。',
 '',
 f'浏览器另用键盘控制角色沿新铺街楼前步道走了 {w.get("walk",0):.2f} 米，抽查了手机版选楼、飞行及退出。通行结论不涵盖现实道路开放情况、机动车路线或逐栋影像复原。',
 '',
 '程序构建、结构、断网启动与界面回归均已通过。[应用组完整日志](../../tests/integration/final-acceptance.log)另列的实拍覆盖仍未通过。4,979 段中仅 6 段关联实拍帧，推估道路和建筑不计作实拍成果。',
 '',
 '## 尚待核实',
 '']
for k in unresolved:parts.append('- '+k+'　'+('、'.join(bld[k]['reason']) or nav[k].get('reason','需复核')))
if not unresolved:parts.append('本轮指定的楼栋均完成游戏内接路。')
if any(k in unresolved for k in ['base-lot:1542','base-lot:1543']):
 parts+=['','义全街与天后路之间，1542 的可用墙面朝向封闭内院，1543 全周与邻楼共墙。游戏保留原楼与定位，未把隔壁楼的外墙算作目标楼门。详见[共墙形状及来源核查](../../tests/roof/共墙与接线核查.md)。']
parts+=['','## 调整的街段','','| 街段 | 镇街 | 原长 / 米 | 现长 / 米 | 处理依据 |','|---|---|---:|---:|---|']
for t in read('实际改线'):
 k=t['id'];j=roads[k]
 parts.append(f'| {k} | {base["streets"][k]["town"]} | {j["old"]["length"]:.2f} | {j["now"]["length"]:.2f} | {t["reason"].replace("|","／")} |')
parts+=['','## 画面复核','','[钟楼路口](../钟楼复验/通行返工-钟楼.jpg) · [泉州博物馆东南侧](../巡检/通行返工-泉博东南.jpg) · [闽台缘博物馆](../巡检/通行返工-闽台缘近景.jpg) · [新铺街楼前地图](离线/丰泽街景楼地图.jpg) · [键盘步行](离线/楼前步行.jpg) · [窄屏选楼](离线/窄屏楼栋定位.jpg) · [快速飞行](离线/楼前快速飞行.jpg) · [九十九溪地图](离线/跨水地图0.jpg) · [九十九溪实景](离线/跨水实景0.jpg) · [博物馆园路](离线/博物馆支路实景.jpg)','',
 '## 文件核验','',f'- 本版 SHA-256　{sha}',f'- 旧版 SHA-256　{base["sha"]}','- [各组核验状态与数据](离线/核验状态.json)']
state={'sha':sha,'baseline':base['sha'],'unresolved':unresolved,'unresolvedStreets':streetfail,'groups':{k:{'passed':v['passed'],'info':v['info'],'issues':v['issues'],'errors':v['errors']} for k,v in data.items()}}
(here/'实机验收.md').write_text('\n'.join(parts)+'\n',encoding='utf-8')
(out/'核验状态.json').write_text(json.dumps(state,ensure_ascii=False,indent=2),encoding='utf-8')
print(sha,unresolved,streetfail,[(k,v['issues'][:2]) for k,v in data.items() if not v['passed']])
