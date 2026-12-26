import {writeFile,readFile} from 'node:fs/promises'
import {read,file,digest,dir,home,save,table} from './浏览器.mjs'
import {source,norm} from './清单.mjs'
const sha=await digest(file),get=name=>read('离线/'+name+'.json')
const assert=(v,m)=>{if(!v)throw Error(m)}
const log=async name=>(await readFile(new URL(name+'.log',dir),'utf8')).replace(/^\uFEFF/,'')
const localLog=await log('断网独立复核'),webLog=await log('网页独立复核')
const speed={offline:Number(localLog.match(/Offline startup ms (\d+)/)?.[1]),web:Array.from(webLog.matchAll(/Web startup ms (\d+)/g),m=>Number(m[1]))}
assert(localLog.includes('PASS offline smoke')&&webLog.includes('PASS web smoke')&&speed.offline>0&&speed.offline<=8000&&speed.web.length===3&&speed.web.every(n=>n<=8000),'独立启动测试未通过')
const tests=['百镇对账','逐街通行','逐栋接路','地图实走','百镇入口导航','第二入口导航','镇街楼前导航','旧地标导航','原受阻街段导航','旧版楼前导航','西街复核','联络路面','地标与楼前画面','导览核验','街景对照核验']
tests.push('主路疑点实机','东海转角')
const suites={}
for(const t of tests){
 const r=await get(t)
 assert(r.sha===sha&&r.passed,t+' 版本或检查结果不符')
 suites[t]=r
}
const byTown=await get('百镇'),roads=await get('街段'),lookup=await get('主路核对'),builds=await get('楼体'),raw=await get('路源检查')
const townMap=await get('地图入口')
const reference=await read('../expansion/region5/release13.json')
const base=await read('首包/楼体.json'),ids=new Map(builds.map(b=>[b.id,b]))
const original=await read('首包/街段.json')
const initialDoor=await read('首包/roadRouterTowns.json')
const F=await read('../tests/flight/geometry-report.json')
let hashes=[]
for(const [f,v] of Object.entries(F.sources)){
 const actual=await digest(new URL('../'+f,home))
 if(actual!==v)hashes.push(f)
}
assert(!hashes.length,'源文件与三维导出不一致 '+hashes.join(', '))
assert(lookup.sha===sha&&!lookup.summary.unproven,'接路核验不完整')
assert(raw.summary.segments===roads.filter(r=>r.fresh).length&&raw.summary.errors===0,'原道路核查')
assert(!original.some((s,i)=>s.id!==roads[i].id||Math.abs(s.length-roads[i].length)>.001||JSON.stringify(s.entry)!==JSON.stringify(roads[i].entry)),'原街段变动')
assert(townMap.every(t=>initialDoor[t.key]===t.entryId),'推荐入口变化')
const rewrites=base.filter(b=>['pos','width','depth','yaw','height','door','roadPoint','street','basis'].some(k=>JSON.stringify(ids.get(b.id)?.[k])!==JSON.stringify(b[k])))
assert(rewrites.length===0&&reference.added===builds.length-base.length,'新增前楼体有变动 '+rewrites.length)
const rank=new Map(lookup.rows)
const safe=lookup.summary,nav=suites['百镇入口导航'],local=suites['逐街通行'].info,checked=suites['逐栋接路'].info,geo=raw.summary
const surface=suites['百镇对账'].snapshot.map,app=suites['地图实走'],scene=await read('../tests/flight/scene-check.json')
const evidence={visits:scene.towns}
assert(evidence.visits.length===72&&evidence.visits.every(x=>x.ok)&&!scene.errors.length,'镇街飞行专项')
const revisit=suites['主路疑点实机'].info,corner=suites['东海转角'].info
assert(revisit.different===0&&revisit.tested===safe.total-safe.network&&revisit.reached===safe.route,'机内寻路和接路判定不符')
const seams=await get('接缝复测')
assert(!seams.summary.gaps,'接缝存在未覆盖部分')
const blank=app.rows.filter(r=>!r.probe.some(p=>p[0]==='road'||p[0]==='oldPaving'||p[0]==='sceneLink'))
assert(!blank.length,'三维入口缺路面 '+blank.map(b=>b.town))
const testByTown=new Map(nav.rows.map(r=>[norm(r.town),r]))
const stats=g=>{
 const sel=byTown.filter(g),sum=k=>sel.reduce((n,t)=>n+t[k],0)
 return {towns:sel.length,streets:sum('streets'),km:sum('km'),built:sum('rendered'),covers:sum('coveredStreets'),mapped:sum('footprint'),linked:sum('links')}
}
const groups=[0,1,2,3].map(i=>stats(t=>t.stage===i)),newer=stats(t=>!!t.stage),total=stats(()=>true)
const format=n=>n.toLocaleString('zh-CN'),pct=n=>(n*100).toFixed(2)+'%',f=n=>n.toFixed(1)
const perTown=byTown.map(t=>{const pick=roads.filter(r=>norm(r.town)===t.town),entry=testByTown.get(t.town);return {...t,connected:pick.filter(r=>rank.get(r.id)>0).length,failed:pick.filter(r=>rank.get(r.id)<0).length,verified:entry.ok,meters:entry.meters,name:entry.name,id:entry.id}})
await table('分镇验收',[['阶段','区县','镇街','街段','本地可走','可接主路','暂未接主路','总长公里','有楼街段','场景沿街楼','有底图轮廓','楼前接线','推荐入口','从钟楼导航','导航公里','入口编号'],...perTown.map(t=>[t.stage||'原有',t.district,t.town,t.streets,t.streets-t.blocked,t.connected,t.failed,t.km.toFixed(3),t.coveredStreets,t.rendered,t.footprint,t.links,t.name,t.verified?'通过':'未通过',(t.meters/1000).toFixed(3),t.id])])
const verifyList=tests.map(t=>{const r=suites[t];return {name:t,passed:r.passed,launch:r.startMs,checks:r.info||r.all}})
await save('验收汇总',{sha,bytes:nav.bytes,groups,newer,total,local,network:safe,checked,speed,verifyList,untested:surface.missingLinks,conditions:{oldWest:2,withFootprint:newer.mapped,estimated:newer.built-newer.mapped,placeBasis:geo.byBasis.place},sourceDiff:hashes})
const show=['原有 28 镇街','第一步，丰泽、鲤城、晋江补齐','第二步，洛江、台商区、石狮','第三步，南安、惠安、泉港']
const rows=groups.map((t,i)=>'| '+show[i]+' | '+t.towns+' | '+format(t.streets)+' | '+f(t.km)+' | '+format(t.built)+' | '+format(lookup.groups[i].connected)+' | '+lookup.groups[i].failed+' |')
const links=suites['联络路面'].info,visits=evidence.visits.filter(x=>x.ok).length
const msg=[
 '# 网上泉州 · 百镇离线版实机验收','',
 '[打开游戏](../../网上泉州·百镇漫游.html)　·　[逐街查看验收地图](百镇验收地图.html)　·　[八个街口前后对照](街景对照.html)　·　[按镇街查结果](离线/分镇验收.csv)','',
 '在游戏中按 **M** 打开百镇总览，按阶段、镇街或街道查找。选“设为目的地”检查连续导航，选“步行”直接落到当地。按 **V** 开启上帝飞行，按住 **Shift** 加速，**Q / E** 降低或升高，**Enter** 尝试安全降落。','',
 '## 本轮范围','',
 '按[泉州市统计局行政区划表]('+source+')核对本轮清单。台商投资区的 4 个镇乡单独统计，惠安不重复计入。仅扩建到第三步。','',
 '| 范围 | 镇街 | 街段 | 街段合计公里 | 实装沿街楼 | 可接钟楼路网 | 暂无连续路线 |','|---|---:|---:|---:|---:|---:|---:|',...rows,
 '| **本轮新增** | '+newer.towns+' | '+format(newer.streets)+' | '+f(newer.km)+' | '+format(newer.built)+' | '+format(lookup.new.connected)+' | '+lookup.new.failed+' |',
 '| **合计** | '+total.towns+' | '+format(total.streets)+' | '+f(total.km)+' | '+format(total.built)+' | '+format(safe.connected)+' | '+safe.failed+' |','',
 '街段总长按游戏坐标累计，包含分段、双幅等。沿街楼只统计街段参数中在场景里实际保留的建筑。完整地图另含旧城与底图等楼体，合计 '+format(surface.buildingIds)+' 个不同建筑编号，存在重合的类别不能相加。','',
 '## 可走范围和例外','',
 '- 断网打开根目录游戏文件，从泉州钟楼分别导航到 **100 个推荐入口**，每条路径按最长 0.5 米采样，检查起止坐标、通行与高度变化。全部通过，最长约 '+f(nav.info.longestM/1000)+' 公里。100 个推荐入口也逐一通过地图选街、步行落地、小地图实绘路面和三维射线检查。',
 '- 本地通行按每段中心折线最长 0.25 米、含折点及入口检验，共 '+format(local.count)+' 个测点。'+format(local.input)+' 段均有地面，未检出人物被挡或异常落差。独立核对三维实绘路面、地图高亮、全部已导出的道路和楼体轮廓。',
 '- 以钟楼为起点，'+format(safe.network)+' 段的入口可沿逐边检查通过的路网连接。剩余街段再单独寻路，另有 '+format(safe.route)+' 段通过。合计 '+format(safe.connected)+' 段，占 '+pct(safe.connected/safe.total)+'。逐边连通表示存在已检查的通路，游戏即时寻路仍受方向、起点和搜索条件影响。',
 '- 另有 **'+format(safe.failed)+' 段** 暂未找到连续路线，已在[验收地图](百镇验收地图.html)标红。可点“未接主路”筛选，再按街段打开游戏选择飞行或直接步行。石井镇、南埔镇的两处离岛样本保留水域。新建短接步道与沿连续道路推估的过水段仅供游戏使用。',
 '- 实机还复核了原 135 个地点、90 个原问题街段和 554 条原楼前路径的导航。原有两栋院内建筑 base-lot:1542、base-lot:1543 仍缺可信入口，继续显示待核。西街两个已被骑楼占位而未生成的推估楼，已从地图轮廓中去掉，原始编号保留。','',
 '- 针对逐边检查留下的 '+revisit.tested+' 个疑点，在最终断网游戏里逐条从钟楼操作导航，'+revisit.reached+' 个通过，'+safe.failed+' 个提示未找到可通行路线。两种方式核出的结果一致。详见[最终包逐条复查](离线/主路疑点实机.csv)。',
 '- 东海街道一处转角在半径 0.65 米的额外净空测试中触发告警。实际 1.2 米宽步道中心距楼角最小 '+corner.wall.toFixed(3)+' 米。用人物半径 0.31 米，沿中心和两侧每厘米实测，均可双向通行。见[转角报告](离线/东海转角.json)。','',
 '### 未接主路的原因','',
 '| 当前判断 | 街段数 |','|---|---:|',...Object.entries(Object.values(lookup.why).reduce((a,k)=>(a[k]=(a[k]||0)+1,a),{})).sort((a,b)=>b[1]-a[1]).map(([k,n])=>'| '+k+' | '+n+' |'),'',
 '本轮检查了 '+links.links+' 条游戏步道和 '+links.stream+' 处沿原有道路推估的过水路面。新增过水段沿用原始折点并保留水系。原图没有核实桥涵结构，原因分类描述的是游戏路网的连接限制。','',
 '## 新增建筑和影像依据','',
 '新增 '+format(newer.built)+' 栋沿街建筑分布在 '+format(newer.covers)+' 个有楼街段。'+format(newer.mapped)+' 栋沿用底图建筑轮廓，另 '+format(newer.built-newer.mapped)+' 栋依据道路、聚落或用地推估。门位、层高、立面样式和橱窗内景均为场景表达。首包后在 72 个镇街补密 '+format(reference.added)+' 栋，原 '+format(base.length)+' 栋的位置、门位、尺寸与编号保持不变。',
 '',
 '新增楼前路径和原 554 条路径共 '+format(checked.tested)+' 条。按最长 0.16 米采样，'+format(checked.probes)+' 个测点通过，逐栋检查距外墙、门外点和接入的实绘道路。楼前能走到当地道路不保证远端路网接通。全图的其它底图建筑没有逐栋核验。镇街飞行专项在 '+visits+' 个新增镇街分别抽一栋，核对飞行、落地、近景楼体和小地图。',
 '',
 '新增街段使用 [OpenStreetMap](https://www.openstreetmap.org/copyright) 数据。'+format(geo.unique)+' 个不同的原始道路编号全部回查到福建原始 PBF，最大线位舍入偏差 '+geo.maxDeviation+' 米。'+geo.byBasis.boundary+' 个新增镇街采用底图边界，'+geo.byBasis.place+' 个采用聚落位置推估归属。实拍完整性仍未通过，仅 6 个街段具有关联影像帧，本轮未新增逐栋实拍认证。','',
 '## 复核文件','',
 '[逐段通行](离线/逐街通行.csv)　·　[逐栋接路](离线/逐栋接路.csv)　·　[全部主路结果](离线/主路核对.csv)　·　[未接主路明细](离线/未接主路.csv)　·　[逐条接路步道与过水段](离线/联络路面.csv)　·　[道路源核查](离线/路源检查.csv)　·　[离线导航](离线/百镇入口导航.csv)　·　[核验记录](离线/验收汇总.json)','',
 '游戏文件 '+format(nav.bytes)+' 字节。断网检查未发现外部请求及页面报错。首轮并行测试中离线启动耗时 11.008 秒，超过项目的 8 秒标准。同一文件单独复测启动耗时 '+(speed.offline/1000).toFixed(3)+' 秒。网页版单独检查用时 '+speed.web.map(n=>(n/1000).toFixed(3)).join('、')+' 秒，桌面、回航和窄屏交互通过。耗时会随机器负载变化。见[断网独立复核](离线/断网独立复核.log)和[网页独立复核](离线/网页独立复核.log)。','',
 'SHA-256  `'+sha+'`','',
 '## 实机画面','',
 '![洛阳镇西亭街](离线/路面-洛阳镇.jpg)','',
 '![海边镇街飞行](离线/飞行-崇武镇.jpg)','',
 '![沿街店面与门口接线](离线/落地-东海街道.jpg)','',
 '![百镇总览](离线/百镇总览.jpg)',''
]
await writeFile(new URL('实机验收.md',home),msg.join('\n'))
console.log({sha,total,newer,groups,network:safe,links})
