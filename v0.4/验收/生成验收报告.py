from pathlib import Path
from collections import Counter
import hashlib,json,csv,sys
qa=Path(__file__).resolve().parent
root=qa.parent
def read(filename):
    return json.loads((qa/filename).read_text(encoding='utf-8-sig'))
def digest(f):return hashlib.sha256(f.read_bytes()).hexdigest()
def n(number): return f'{number:,}'
name='网上泉州·逐街漫游.html'
file=root.parent/name
sha=digest(file)
road=read('街段与建筑.json')
geo=road['summary']
loader=read('场景全量抽检.json');seen=loader['summary']
angles=read('建筑朝向复核.json')
walk=read('离线街景.json')
photo=read('涂门街门面实测.json')
shots=read('实拍关联实机.json')
panel=read('地图面板复核.json')
cov=read('../tests/coverage-report.json')
warn=[]
for k,r in zip(['离线街景','门面','来源街道','面板'],[walk,photo,shots,panel]):
    if r['sha256']!=sha or not r['sameBuild']:warn.append(k+'与当前文件不一致')
    if r.get('errors') or r.get('requests') or r.get('issues') or r.get('passed')==False: warn.append(k+'存在测试失败项')
for p,v in loader.get('startedWith',{}).items():
    if digest(root/p)!=v: warn.append('场景测试后文件变更 '+p)
if seen['changed'] or not seen['full'] or seen['accepted']!=seen['seenIds']:warn.append('全量分块复核未对齐')
if seen.get('fail') or seen['input']!=seen['accepted']+seen['skippedBuildings']:warn.append('场景抽检仍有失败项')
if angles['loaded']!=seen['seenIds'] or angles['total']!=seen['input'] or angles['loadedPairsIntersecting']:warn.append('模型朝向或重叠复核未通过')
if geo['segments']!=seen['corridors'] or geo['buildings']!=seen['input'] or geo['segments']!=walk['count'] or geo['segments']!=walk['inAppCount']:warn.append('街段或模型总数不同步')
if panel['results'].get('renderedCount',{}).get('retained')!=seen['accepted']:warn.append('面板保留数不同步')
if cov['realFootage']['buildings']!=geo['buildings'] or cov['realFootage']['corridorsWithEvidence']!=geo['linkedSegments']:warn.append('应用覆盖表需刷新')
if shots['summary']['unbound'] or shots['summary']['rejected']:warn.append('有挂接画面的建筑未通过渲染或丢失证据')
photos=photo.get('facades',[])
if len(photos)<7 or any(not v.get('screen') or not (qa/'立面照片'/v['screen']).is_file() for v in photos):warn.append('立面实机照片待补齐')
lines=[line for row in shots['checks'] for line in row.get('sight',[])]
obstructed=[r['id'] for r in lines if not r['frontSide'] or r['obstacles']]
if {r['id'] for r in lines}!={v['id'] for v in photos} or obstructed:warn.append('入口到立面视线需重查')
if len(walk['windows'])<56 or walk['streetTowns']!=28 or walk['legacy']!={'count':43,'problems':[]} or not walk['previousPreserved']:warn.append('实机或旧版复核未通过')
if warn and '--partial' not in sys.argv:
    print(warn)
    sys.exit(1)
places=road['towns']
locations={x['town']:x for x in loader['perTown']}
tests={x['town']:x for x in walk['windows'] if x.get('groundScreen')}
cat=panel['results']['catalog']
l=walk['landingProbes']
mid=walk['centerline']
missing_floor=sum(p['noFloor'] for r in mid['examples'] for p in r['faults'])
walls=sum(p['wall'] for r in mid['examples'] for p in r['faults'])
if sum(len(r['faults']) for r in mid['examples'])!=mid['blocked']:raise ValueError('受阻点数量不符')
sources=shots['summary']
sites=sorted({v['town'] for v in shots['checks'] if v['town']})
kept=min(t['streetsWithAccepted'] for t in locations.values())
blank='、'.join(t['town'] for t in places if not t['shots'])
src_by_id={};corr={}
for g in ['fz','lc','js','jn','broadcast','media']:
    folder=root/'expansion'/g
    if (folder/'evidence.json').exists():
        for f in read('../expansion/'+g+'/evidence.json'):
            src_by_id[f['id']]=f
    if (folder/'corridors.json').exists():
        for c in read('../expansion/'+g+'/corridors.json'):
            corr[c['id']]=c
baisha=next(c for c in corr.values() if c['roadId']=='osm-road-js-c984f57dfca55922')
fulin=next(c for c in corr.values() if c['roadId']=='osm-road-js-26a711a293f811b0')
manor=next(b for b in fulin['buildings'] if b['id']=='js-r2-e-5aa03c6f391de373')
assert not baisha.get('sourceIds') and baisha['id'] not in {c['id'] for c in shots['checks']}
assert manor['sourceIds']==['jn-longhu-20231124-0100'] and 'jn-longhu-20231124-0120' in fulin['sourceIds']
assert shots['summary']['streets']==geo['linkedSegments'] and shots['summary']['linked']==geo['linkedBuildings']
assert cat['unbound']==cov['realFootage']['unlinkedEvidence']==geo['uniqueShots']-geo['uniqueLinkedShots']
shops=[c for c in shots['checks'] if c['town']=='城东街道' and c['name']=='通源街']
assert len(shops)==3
with (qa/'路中线抽测受阻点.csv').open('w',encoding='utf-8-sig',newline='') as f:
    w=csv.writer(f);w.writerow(['镇街','道路','路段ID','沿线抽样序号','沿线位置百分比','受阻点X','受阻点Z','无有效地面','有碰撞阻挡','整段受阻点数','整段抽测点数','实际入口X','实际入口Z','入口与原点偏差米'])
    for r in mid['examples']:
        cc=corr.get(r['id'],{})
        for p in r['faults']:
            w.writerow([cc.get('town'),cc.get('name'),r['id'],p['index'],round((p['index']-.5)*100/r['samples'],2),round(p['x'],5),round(p['z'],5),'是' if p['noFloor'] else '否','是' if p['wall'] else '否',r['stops'],r['samples'],r.get('x'),r.get('z'),round(r.get('rawError',0),1)])
frs=Counter(x.get('kind') for x in src_by_id.values())
retained_per_street=Counter()
retained_models=set()
with (qa/'按场景建筑对账.csv').open(encoding='utf-8-sig') as f:
    for item in csv.DictReader(f):
        if item['抽检中已载入']=='是':
            retained_per_street[item['街段编号']]+=1
            retained_models.add(item['建筑编号'])
faults={r['id']:r['stops'] for r in mid['examples']}
worklist=[]
for c in corr.values():
    bs=c['buildings']
    refs=set(c.get('sourceIds',[])).union(*(b.get('sourceIds',[]) for b in bs))
    sources=Counter(src_by_id[k]['kind'] for k in refs)
    street=c['id']
    seen_here=retained_per_street[street]
    observed=sum(b.get('basis')=='observed' and b['id'] in retained_models and any(src_by_id[k]['kind']=='frame' for k in b.get('sourceIds',[])) for b in bs)
    related=sum(b['id'] in retained_models and bool(b.get('sourceIds')) for b in bs)
    obstacles=faults.get(street,0)
    tasks=[]
    if obstacles:tasks.append('检查沿线受阻点')
    if not sources['frame']:tasks.append('补正片时码与道路定位' if sources['preview'] else '补可定位的沿街实拍')
    if not bs:tasks.append('查明沿线是否有建筑')
    elif seen_here<len(bs):tasks.append('核对模型避让原因')
    if bs and observed<len(bs):tasks.append('逐栋核对门牌、开间、层高和外观')
    if tasks:worklist.append([c['district'],c['town'],c['name'],street,c['roadId'],len(bs),seen_here,
                      len(bs)-seen_here,sources['frame'],sources['preview'],related,observed,obstacles,'、'.join(tasks),' | '.join(sorted(refs))])
with (qa/'逐街返工清单.csv').open('w',encoding='utf-8-sig',newline='') as f:
    w=csv.writer(f)
    w.writerow(['区市','镇街','地图名称','街段编号','底图路源编号','录入栋数','加载栋数','避让栋数','正片时码数','预览时码数','加载楼栋引用画面数（栋）','加载楼栋标注整栋实拍数','路中受阻点数','待核工作','用于本段的资料编号'])
    w.writerows(sorted(worklist,key=lambda r:(r[0],r[1],-r[12],-r[6],r[2],r[3])))
duration=walk['readyMs']/1000
photo_names={'js-r2-e-b350671daab1b30e':'龙西小学教学楼样式','js-r2-e-0c18e90b0f112c28':'东埔弧形玻璃转角','js-r2-e-12f518082f371ec7':'东埔低层红瓦楼','js-r2-e-5aa03c6f391de373':'福林红砖洋楼'}
photo_rows=[]
for v in photos:
    if not v.get('screen'):continue
    oldshot='早期抽测/改动前立面/'+v['screen']
    oldlink='[改动前]('+oldshot+')' if (qa/oldshot).is_file() else '无同机位照片'
    photo_rows.append(f"| {v['town']} | {photo_names.get(v['id'],v['name']+'店面样式')} | {v['id']} | {v['entryDistance']:.1f} 米 | [查看实机](立面照片/{v['screen']}) | {oldlink} |")
data=['# 网上泉州 · 第二轮验收报告','',
      '**逐街逐栋实拍覆盖未通过。** 当前地图可用于查看路网和已建模型。实拍资料、底图轮廓、局部样式和推估建筑在本报告中分开计算。','',
      '[打开离线地图](../../'+name+')　[按镇街查缺口](镇街明细.md)　[逐街返工清单](逐街返工清单.csv)　[实拍纠错记录](实拍抽查.md)','',
      '按 M 打开全屏地图。在地点卡上选择「飞到此处」可快速查看建筑。点击「逐街」可按地名或道路查找，核对楼栋编号、尺寸、层数、开间、墙色、屋顶和证据。底图中的路段编号不等于整条街。','',
      '有关专属地点导航和道路通行，以[地图与飞行巡检](巡检/地图与飞行巡检.md)的逐米检查为准。下文每段五点的抽样保留用于版本对比。','']
if warn:data.extend(['**仍有复核项**　'+'、'.join(warn),''])
data+=['## 覆盖与缺口','',
      '| 检查项目 | 本版结果 |','|---|---|',
      f"| 道路 | {geo['townsWithMultipleEntries']} 个镇街均有多个入口。底图 {n(geo['geoRoadIds'])} 个路源中收入 {n(geo['roadIds'])} 个，共 {n(geo['uniqueCoveredNames'])} 个不同的具名道路名称 |",
      f"| 沿街建筑 | {n(geo['segments']-geo['noBuildings'])} 段有直接归属楼栋，{n(seen['streetsWithAccepted'])} 段有通过渲染筛选的新增楼栋。每个镇街至少 {kept} 段实际有新增楼栋 |",
      f"| 逐栋数据 | 录入 {n(geo['buildings'])} 栋，使用底图轮廓 {n(geo['footprintIds'])} 栋，推估 {n(geo['inferred'])} 栋。底图本身仅有 {n(geo['geoFootprints'])} 个轮廓，不能据此推算真实全域建筑总数 |",
      f"| 分块加载 | 关闭程序补景后逐格检出 {n(seen['seenIds'])} 栋，其中 {n(seen['retained']['footprint'])} 栋依据轮廓，{n(seen['retained']['inferred'])} 栋为推估。另有 {n(seen['skippedBuildings'])} 条被避让，未计为实际加载 |",
      f"| 斜排建筑 | 按三维渲染朝向独立重算已加载的新楼矩形，发现 {angles['loadedPairsIntersecting']} 对相交。详见[朝向复核记录](建筑朝向复核.json) |",
      f"| 有时码的画面 | {geo['townsWithTimedSources']} 个镇街，来自 {geo['uniqueSourcePages']} 个节目页。共 {cat['frame']} 条正片和 {cat['preview']} 条预览，{geo['uniqueLinkedShots']} 条已在街道或建筑中引用，{geo['uniqueShots']-geo['uniqueLinkedShots']} 条仍待对应 |",
      f"| 画面与模型 | {geo['townsWithLinkedSources']} 个镇街的 {geo['linkedSegments']} 个街段有画面引用。{geo['linkedFootprints']} 栋具名底图楼有局部画面依据，{geo['linkedEstimates']} 栋推估楼使用片区画面参考，{geo['linkedObserved']} 栋标为整栋实拍 |",'',
      f"已绑定画面的镇街为{'、'.join(sites)}。仍没有可核时码的镇街为{blank}。其余只有镇街级画面的区域，可在面板查看资料和定位限制。",'',
      f"收录的街段中，{n(geo['noBuildings'])} 段没有归属本段的新增模型。{cov['realFootage']['corridorsWithFrameReference']} 段引用正片，{cov['realFootage']['corridorsWithPreviewReference']} 段引用预览，{n(cov['realFootage']['corridorsWithoutFrameReference'])} 段尚未关联正片。部分画面只能证实片区样式。",'',
      '公开视频搜索记录可查[跨平台检索](../expansion/media/search_log.json)和[地方节目检索](../expansion/broadcast/search_log.md)。只有标题、路线文字或无法播放的线索未计入实拍。已看到但缺少门牌的画面仍可在镇街资料中查看。参见[华大学生街定位复核](../expansion/media/huada-location.md)和[兰峰城市花园与大山后社区定位复核](../expansion/broadcast/site-check.md)。','',
      '实拍纠错样例请看[锡兰世家门面实机](实机/涂门街锡兰世家门面.jpg)。涂门街这一处可确认的是匾额、门头与圆木装饰。建筑宽深、层数和其他墙面仍含底图简化或推估。邻近街区的相似样式不能证明门牌位置。','',
      '## 有画面引用的街段','',
      '点道路名称可查看关闭示意补景后的入口截图。楼栋计数只覆盖当前街段，截图中的远景可能来自其他街段或旧底图。','',
      '交叉审校后已撤销两处过宽的对应关系。白沙二级渔港的两帧只留在东石镇资料中，附近居民路没有挂上渔港影像。福林洋楼只使用 01:00 的立面画面，01:20 的步道仅作片区环境参考。东埔两栋样式楼为并排展示，真实相邻关系未经证实。','',
      '通源街三段共用同街两帧作为店面风格参考，不能证明拍摄者经过全部三段。下表中的画面引用包含街道和片区级参考。详见[丰泽审校意见](../expansion/fz/final-review.md)与[晋江西南审校意见](../expansion/js/final-review.md)。两份意见针对更正前的清册，处理结果以此报告与本次实机复核为准。','',
      '| 镇街 | 道路 | 路段编号 | 录入楼栋 | 通过渲染筛选 | 直接引用画面的楼栋 |','|---|---|---|---:|---:|---:|',
      *[f"| {v['town']} | [{v['name']}](实拍关联抽检/{v['screen']}) | {v['id']} | {v['requested']} | {v['accepted']} | {len(v['linkedBuildings'])} |" for v in shots['checks']],'',
      '## 立面检查','',
      '以下照片用地图内置拍照模式在街段入口附近拍摄。四栋晋江样式楼各有画面参考，通源街的店面只引用街段整体风格。入口距离按入口至模型中心计算。照片可用来核对渲染效果，真实外观依据请查[原始节目与时码](按实拍时码对账.csv)。','',
      f"从入口至各样式楼正面中点检查 {len(lines)} 条平面视线，其中 {len(obstructed)} 条有同街新增楼栋遮挡或处在背面。这个检查只涉及该街段自己的模型。树木、旧底图和邻街遮挡另看实机照片。",'',
      '| 镇街 | 样式 | 模型编号 | 入口距离 | 当前画面 | 返工对照 |','|---|---|---|---:|---|---|',
      *photo_rows,'',
      '## 断网与通行测试','',
      f"- 本机 Chrome 离线测试从打开到可操作约 {duration:.1f} 秒。{n(l['count'])} 个入口中 {n(l['invalid'])} 个不可用，{n(l['moved'])} 个采用了附近安全落点。",
      f"- 每镇街抽两段，合计 {len(walk['windows'])} 段步行、{walk['streetTowns']} 个镇街航拍落地，另复测旧版 {walk['legacy']['count']} 个地点和骑行。页面脚本错误 {len(walk['errors'])} 条，联网请求 {len(walk['requests'])} 次。",
      f"- 通源街三处入口复测均有有效地面且无碰撞阻挡，入口实际落点最大偏差为 {max(s['landingError'] for s in shops):.2f} 米。这三段合计 15 个中线样点，受阻 {sum(faults.get(s['id'],0) for s in shops)} 个。涂门街与连到旧居的短路仍缺连续的装饰人行铺面。",
      f"- 每段沿线取五点，共抽测 {n(mid['probes'])} 个路中点。其中 {n(mid['blocked'])} 个点受阻，涉及 {n(mid['problemSegments'])} 段。{missing_floor} 点无有效地面，{walls} 点有碰撞阻挡，二者重合 {missing_floor+walls-mid['blocked']} 点。入口可用不保证整段连续可走。见[受阻点坐标和原因](路中线抽测受阻点.csv)。",
      '- [电脑面板](实机/街段与参数.png)与[手机面板](实机/手机街段与参数.png)均查验了实际可见范围、资料类型和底图建筑参数。旧版入口保留原文件。','',
      '## 逐镇街场景复核','',
      '点镇街名可看实机步行截图。截图可能同时显示旧底图建筑和示意补景，表中的分块加载数只计算本轮新增楼栋。','',
      '| 镇街 | 入口 | 有新楼的街段 | 录入楼栋 | 分块加载 | 正片和预览 | 有画面引用的街段 |','|---|---:|---:|---:|---:|---:|---:|']
for t in places:
    town=t['town'];m=locations[town];img=tests[town]['groundScreen']
    data.append(f"| [{town}](实机/{img}) | {t['entryCount']} | {m['streetsWithAccepted']} | {t['buildings']} | {m['seen']} | {t['shots']} | {t['linkedSegments']} |")
data+=['','## 复查文件','',
       '[逐街段](按路段对账.csv) · [逐建筑轮廓](按底图建筑对账.csv) · [逐场景楼栋](按场景建筑对账.csv) · [逐时码](按实拍时码对账.csv) · [实拍关联实机](实拍关联实机.json) · [离线实机](离线街景.json) · [分块加载](场景全量抽检.json) · [面板复核](地图面板复核.json) · [实拍覆盖](../tests/coverage-report.json)','',
       '底图来源为 [OpenStreetMap 贡献者](https://www.openstreetmap.org/copyright)与 [Geofabrik 福建数据](https://download.geofabrik.de/asia/china/fujian.html)。片源链接、时间及可观察部分写在逐时码表中。没有将原始节目、受限内容或配乐打包进地图。','',
       '离线文件 SHA-256 为 `'+sha+'`。']
(qa/'验收报告.md').write_text('\n'.join(data)+'\n',encoding='utf-8')
print(sha,warn,geo['segments'],geo['buildings'],seen['accepted'],geo['linkedSegments'],geo['linkedBuildings'],blank)
