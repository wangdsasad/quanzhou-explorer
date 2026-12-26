import {read,save,digest,dir,home,file,root,opt} from './浏览器.mjs'
import {writeFile,readFile} from 'node:fs/promises'
const get=n=>read('离线/'+n+'.json'),first=n=>read('首批822088/'+n+'.json')
const [e,m,old,cross,faces,delta,shots,at,clock,overlay,copy,base,city,drill]=await Promise.all(['证据核对','覆盖核算','../首测/原有实拍','分组交叉检查','看立面','同街逐栋复核','近景飞检','实拍实机','直达','原位复核','对照页校验','../首测/近景飞检','三地清点','地块射线'].map(get))
const sha=await digest(file),problems=[],fmt=n=>n.toLocaleString('en-US'),ok=(v,err)=>{if(!v)problems.push(err)}
const tests={}
for(const title of ['原位复核','实装街线','地块射线','三地清点','实拍实机','直达','看立面','近景飞检','核查地图测试','电脑宽屏']){
 let r=await get(title)
 ok(r.passed&&sha===r.sha,title+' 未通过或非最终包')
 tests[title]={passed:r.passed,sha:r.sha,info:r.info}
}
const web=await get('对照页检查')
ok(web.passed&&web.links.length===e.buildings.length&&!copy.problems.length,'对照页')
ok(base.passed&&base.sha==='d8936a05c900888faca18f4b12b8cd495b5f362bd1a568ddbe252988c180b3a7','原始版本')
ok(e.errors.length===0&&m.errors.length===0,'影像或分区冲突')
for(const [name,expected] of Object.entries(e.hashes))ok(await digest(new URL('expansion/footage/'+name,root))===expected,name+' 已变动')
ok(cross.every(t=>t.required===t.count&&['absent','other','duplicates','mismatch'].every(k=>!t[k].length)),'街段和模型任务表错位')
ok(delta.rows.length===57&&!delta.mistakes.length&&!delta.extra.length,'二次复核不全')
const facesBy=new Map(faces.rows.map(t=>[t.id,t])),observed=new Map(shots.rows.map(t=>[t.id,t])),controls=new Map(base.rows.map(t=>[t.id,t]))
for(const b of e.buildings){
 const id=b.buildingId,f=facesBy.get(id),c=controls.get(id),v=observed.get(id)
 const keys=Object.keys(b.params).sort()
 for(const x of [f,v])ok(x&&x.render?.status==='drawn'&&JSON.stringify([...x.render.applied].sort())===JSON.stringify(keys)&&!x.render.pending?.length,'已绘参数或实绘状态 '+id)
 ok(c&&v&&f&&JSON.stringify(c.view)===JSON.stringify(v.view)&&JSON.stringify(f.view)===JSON.stringify(v.view)&&c.err<.03&&v.err<.03,'机位 '+id)
}
const t=m.totals,typed=e.buildings.flatMap(t=>Object.values(t.params)),visible=typed.filter(t=>t.method==='visible').length,est=typed.filter(t=>t.method==='estimate').length
const gallery=await get('核查地图清点')
ok(visible+est===t.fields&&faces.info.applied===t.fields&&shots.info.applied===t.fields,'参数总数')
ok(gallery.sha===sha&&gallery.stats.units===t.targets&&gallery.stats.marked===t.union,'覆盖地图')
ok(at.info.total===clock.info.matched&&at.info.total===t.targets+t.batch,'地图入口')
const prev=await first('全量轮廓'),d=await get('全量轮廓')
const stable=JSON.stringify(prev)===JSON.stringify(d)
const graph=await first('全城连通'),extra=await first('余项导航'),street=await first('逐街通行'),walk=await first('逐栋接路')
ok(stable&&graph.passed&&extra.passed&&street.passed&&walk.passed,'已验收路面、轮廓、路径或原总账有差异')
for(const [path,check] of Object.entries(graph.inputs))ok(await digest(new URL(path,root))===check,'路网源变化 '+path)
const lots=await get('地块复测')
ok(lots.length===15&&overlay.info.different.length===15&&lots.every(t=>t.ratio>.97&&!t.conflicts.length&&t.newDeg<=.01&&!t.error),'轮廓纠偏')
const oldBound=new Set((await get('../首测/三地街段')).flatMap(s=>s.legacy)),orphan=old.filter(t=>!oldBound.has(t.id))
const usedTowns=m.towns.filter(t=>t.batch).length,hostTowns=m.towns.filter(t=>t.targets).length
const recs=e.frames.filter(r=>e.streets.some(t=>t.frameIds.includes(r.id))),perHost={}
for(const host of [...new Set(recs.map(t=>new URL(t.video.url).hostname))]){
 const arr=recs.filter(t=>new URL(t.video.url).hostname===host)
 perHost[host]=[new Set(arr.map(t=>t.video.url)).size,new Set(arr.map(t=>t.video.url+'@'+t.time)).size]
}
const archive={sha,initial:base.sha,prior:graph.sha,currentBytes:faces.bytes,tests,stable,sourceStats:perHost,scope:t,visible,est,problems}
await save('桌面验收',archive)
console.log(sha,t.targets,visible,est,perHost,problems.slice(0,6))
if(problems.length){process.exitCode=1}else{
const ff=fmt,mk=(t)=>'| '+t.district+' | '+[t.all,t.road,t.attachment,t.union,t.missing,t.n,t.existing,t.targets,t.fields].map(ff).join(' | ')+' |'
const report=[
'# 网上泉州 · 丰泽、鲤城、晋江实拍复核',
'',
'[三地实拍核查地图](离线/三地实拍核查地图.html)　·　[立面实机前后对照](离线/立面实机对照.html)　·　[打开电脑离线游戏](../../../网上泉州·百镇漫游.html)',
'',
'**第三步内的实拍补充已接入，三地全覆盖仍未通过。** 合并新旧记录后，'+ff(t.all)+' 段里有 '+t.union+' 段能关联正片或正片里的楼体，约占 '+(100*t.union/t.all).toFixed(2)+'%。仍有 '+ff(t.missing)+' 段、'+ff(t.modelMissing)+' 个沿街模型没有正片关联。第四步未启动。',
'',
'电脑打开游戏后按 **M → 实拍复核**，选区县或输入街名、楼名，进入楼体详情点 **看立面**。按 **M** 返回原卡片，按 **V** 退出飞行。也可直接用核查地图筛选“缺证”，在街段详情里打开游戏。对照页同时展示初始版和本版同一机位截图，点击可看大图，展开参数可查看来源及时间点。原片链接需联网。',
'',
'## 为什么之前只显示 6 段',
'',
'上版的 '+old.length+' 条资料中有 '+old.filter(r=>r.kind==='frame').length+' 个正片时间点、'+old.filter(r=>r.kind==='preview').length+' 条预览。'+orphan.length+' 条没有对应街段，其中 '+orphan.filter(r=>r.kind==='frame').length+' 条是正片。另有多个镜头拍的是同一段，最终只有 6 个不同街段关联正片。预览没有计入正片。旧记录仍有按村名、地址推定的位置，不能当作精准楼址。',
'',
'本批有 '+e.metrics.videos+' 个实际采用的公开视频页面，来自哔哩哔哩、央视网和晋江市政府网站的晋江电视台等报道。按原页和时间去重后，'+e.metrics.locations+' 个时间点用于定位。另有 '+e.caution.filter(s=>s.startsWith('未关联')).length+' 个没有明确对应位置的时间点没有计入。'+t.batch+' 段中有 '+(t.batch-t.added)+' 段原来已有记录，所以净增 '+t.added+' 段。36 个镇街里本批有 '+usedTowns+' 个取得关联，'+hostTowns+' 个有楼体或局部参数。龙湖镇只保留旧的村级关联，[福林复查](../../tests/footage/14/fulin-second.md)未将侨史馆移植到附近的推估楼。',
'',
'| 区域 | 总街段 | 本批见路 | 本批只见楼 | 累计关联段 | 缺证段 | 沿街模型 | 本批对上沿街模型 | 本批楼体及局部 | 参数 |',
'|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|',
...['丰泽区','鲤城区','晋江市'].map(name=>mk(m.regions.find(t=>t.district===name))),mk(t),
'',
'镜头可能只拍到一处路口或门头。实际有楼体参数的街段共 '+t.withItem+' 个。'+t.targets+' 项含 '+t.existing+' 个沿街模型、'+t.other+' 个独立底图对象、'+t.facades+' 处旧城立面及构件、'+t.special+' 个专门建模的地标。以上包含同一街排的不同分件，不能按整栋复原计数。'+visible+' 个参数在画面中可辨，'+est+' 个为画面估计。没有经过比例尺实测的楼高和尺寸。未见的背面、楼层和店铺仍有游戏推估。',
'',
'三地 '+ff(t.all)+' 段中有 2,174 段带沿街参数楼。'+ff(t.n)+' 个沿街模型中，'+ff(t.footprint)+' 个有底图轮廓，'+ff(t.estimated)+' 个位置为推估。本批分别取到 '+t.fromOutline+' 和 '+t.fromEst+' 个。后者只涉及安海三里街商铺的一段拱窗。与原有 '+t.oldModel+' 个沿街位置推估合并，全表共有 '+t.modelUnion+' 个关联。',
'',
'## 退回与复测',
'',
'- 逐栋回查了 '+delta.total+' 栋同街待核轮廓，'+delta.accepted+' 栋有可独立验证的局部，'+delta.unknown+' 栋继续列为缺证。[逐栋原因与原片时码](离线/同街逐栋复核.csv)。',
'- 丰泽通源街 284 号按 [2022 年车载视频 03:27.500](https://www.bilibili.com/video/BV1Fa411271M/?t=207) 取东南侧面。画面能辨认多排窄窗，游戏沿用原来的 7.2 米推估体量，窗带经过压缩。只取墙色与窗高比例，不能代表今天的酒店装修和实测层数。',
'- 鲤城濠沟墘首层与 [31 路 01:49.600](https://www.bilibili.com/video/BV1z8u369EBV/?t=109) 比对，原有树冠遮住门面，现已调整相机。东街按南北两排分别处理，[15:16 的黄色站棚](https://www.bilibili.com/video/BV1kvANzyEn5/?t=916) 只支持上部窗间墙和窗下带的判断。晋江梧林将 [02:23 枪楼广场的白天画面](https://www.jinjiang.gov.cn/xxgk/jjyw/202302/t20230215_2847333.htm) 与临塘、南北侧院落分开比对。',
'- 水心禅寺第一次取景会裁掉翘角，且只有压线。对照 38 秒和 41 秒的画面重新检查。可查看[修前](首批822088/实测-base-lot_477.jpg)、[电脑默认取景](离线/实测-base-lot_477.jpg)与[16∶9 取景](离线/实测-1280x720-base-lot_477.jpg)。彩饰只做有证据的一侧，数量、纹样和厚度为估计。梧林枪楼取白天墙面色，保留原来阴影与夜景的依据。',
'- 电脑 Chrome 断网核对 '+at.info.total+' 张地图卡片和 '+clock.info.matched+' 个直达链接。逐个点击 '+t.targets+' 次看立面并复查 M 返回，按 V 退出后玩家原位不变。'+t.fields+' 个参数均在近景渲染清单中。另用飞行操作拍摄了 '+t.targets+' 组同机位对照，区分实际可见与图像估计。',
'- 游戏地图与三维场景的 '+ff(overlay.info.buildings)+' 个建筑编号、'+ff(overlay.info.parts)+' 个分片逐一对上。对照本批前的游戏，只有指定 '+lots.length+' 个底图对象改变轮廓。对比 OSM 原始外环，长轴最大偏差 '+Math.max(...lots.map(x=>x.newDeg)).toFixed(3)+'°。鞋纺城等局部因避让既有道路或相邻建筑做了裁剪。'+drill.info.parts+' 个分片逐个检查射线和阻挡，另查 '+drill.info.release+' 个从旧轮廓腾出的落点。灵源体育场南看台原探点落在露天平台，实测平台顶高 0.608 米，已另查三排座席及计分板。',
'- 路网全测使用首批 '+graph.sha.slice(0,8)+' 版。以钟楼为起点，'+ff(graph.info.verified)+' 段由路网逐边核验，余下 '+extra.info.ok+' 段用游戏导航实测，包括 '+extra.info.island+' 个乘船入口。另以 0.25 米间隔检验 '+ff(street.info.input)+' 段，并双向检查 '+ff(walk.info.tested)+' 条楼前接线。最终版重新逐项核对全部街线、入口、建筑轮廓、路面、楼前接线和路网输入，结果与该次全测一致。以上只描述游戏内通行。',
'',
'## 复查表',
'',
'[分镇街统计](离线/三地分镇街核算.csv)　·　[街段总表](离线/街段总表.csv)　·　[沿街楼总表](离线/楼体总表.csv)　·　[缺证街段](离线/待取证街段.csv)　·　[缺证楼体](离线/待取证楼体.csv)',
'',
'[街段证据](离线/街段证据.csv)　·　[逐帧核查](离线/逐帧核对.csv)　·　[楼体参数](离线/单楼参数.csv)　·　[地图实测](离线/地图实测.csv)　·　[近景逐项](离线/看立面逐项.csv)',
'',
'[游戏实拍地图](离线/实拍地图.jpg)　·　[电脑宽屏第一组](离线/宽屏末测0.jpg)　·　[电脑宽屏第二组](离线/宽屏末测1.jpg)　·　[通源街历史窗带](离线/实测-fz-r2-b-777a2c14766e7415.jpg)　·　[梧林修养楼](离线/实测-jn-r2-building-osm-way-1355176874-p01-jn.jpg)',
'',
'[轮廓复测](离线/地块复测.csv)　·　[射线与阻挡](离线/地块射线.csv)　·　[逐街通行](首批822088/逐街通行.csv)　·　[楼前接路](首批822088/逐栋接路.csv)　·　[桌面测试汇总](离线/桌面验收.json)',
'',
'最终离线版 SHA-256 为 `'+sha+'`。']
await writeFile(new URL('实机验收.md',home),report.join('\n')+'\n')
}
