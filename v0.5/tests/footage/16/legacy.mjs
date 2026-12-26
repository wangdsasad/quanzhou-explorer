import {readFile,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const base='验收/实拍复核/首测/',out='tests/footage/16/'
const read=async file=>JSON.parse(await readFile(file,'utf8'))
const files=await read(out+'legacy-source-index.json')
const original=await read(base+'原有实拍.json')
const streets=await read(base+'三地街段.json')
const models=await read(base+'三地楼体.json')
const observations=[
 ['夜市招牌密集，店前雨棚与车辆遮挡楼高。','未见可复核整栋门牌或路口关系。','片段可供夜市氛围参照，无法划出楼界。','局部招牌与摊点不足以对应实际建筑边号。','没有可用于独立复查的完整楼面与交叉口。'],
 ['沿河白石栏杆、树荫及河堤清楚，不能唯一对应河段或街道。','普照溪流域概况牌特写，只是区域信息，画面未交代具体岸线。'],
 ['红瓦坡顶、燕尾脊和院落可见，缺少可核的建筑名和入口方位。','乡村展示墙与局部楼身，村名及建筑边界不足。','航拍见长条厂区和中间直路，没有确定道路起讫的第二锚点。'],
 ['高架旁有黑白竖带长楼、白色重复屋面和路口，尚无可按角点对齐的保留轮廓。'],
 ['市场内部摊台与照明，不见外墙、楼层和邻街关系。'],
 ['训练开口近景为浅绿外墙和白框，不能确认为永久独立楼栋。'],
 ['微公园内有消防设施和红色数字标志，背景房屋被树冠遮挡。'],
 ['市场摊位采访，只能证实室内环境。'],
 ['住宅仰拍可见封闭阳台，未见楼号和地面定位点。'],
 ['两层红砖楼、绿色镂空女儿墙、浅色柱廊。旧模型在距村名点约 256 米的无名生活路，属样式参考。','沿围墙和入口铺地，不能从该段反推村内巷道。','绿色栏杆和灰白圆柱可与前镜头比对，但不能证明旧模型原址。'],
 ['“恒山森林人家”石碑可识别，未见与道路交叉关系相符的楼面。'],
 ['物流院内的集装箱和条形库房缺少独立地块边界。','两栋连廊厂房屋顶光伏、广场停车位可见，未确认与实机保留轮廓一一对应。'],
 ['入口短镜头被人群遮挡，招牌、周边路口和整体轮廓不够清楚。'],
 ['社区巷道未见可定位到单一巷口的标志。'],
 ['堤角和远处岸线可见，不足以区分具体沿岸住宅。','防波堤、灯标和远岸只有港区级关系。'],
 ['公路养护机械及隔离带，具体桩号或交叉口未核。'],
 ['夜间球场旁的道路及摊点，缺具体路名。','数栋浅墙坡顶小楼并排，可作类型参考。旧路距标签约 424 米，不能按相对顺序绑定。','东埔村景观牌近景，不含实际楼面。','弧形蓝玻璃与前场圆牌可见，旧体量的坐标与相邻房屋次序未核。'],
 ['粉色浅墙、竖排字与深色窗带，能辨教学楼外观。旧模型依村域位置估算，缺校舍轮廓。'],
 ['通源街旧引用同时指向三段，单帧未证实三段边界。','夜间连续店面不足以区分独立门面，本轮不重复分配给三条街段。'],
 ['高层仰拍有树冠遮挡，节目涉及两处小区，未区分具体楼号。','垃圾分类桶近景，未见完整楼身，不能据片名在两个小区之间任选楼栋。'],
 ['公开播放器 22 秒见浅色方形门柱、水平连梁及门侧蓝牌，未见可核实的拱弧。与旧记录“高拱门楼”表述不一致，且校园面中心不能替代校门实测坐标。停止于平台公开画质。'],
 ['旧预览指向公园鱼池与绿化，不能当作沿街楼证据。'],
 ['街轴高处预览，缺门牌和单体轮廓。','钟楼与街向关系的预览；新正片的独立时码另计。','沿街店铺预览无法划分整栋边界。'],
 ['锡兰世家旧记录为预览。新证据另按正文视频核对入口局部，不改变旧记录等级。']
]
const seen=new Set([1,2,3,4,5,6,7,8,9,10,11,12,14,15,16,17,19,20])
const refs=(rows,id)=>rows.filter(t=>t.legacy.includes(id)).map(t=>t.id)
const records=files.flatMap(({entries},i)=>entries.map(({id},j)=>{
 const old=original.find(e=>e.id===id)
 assert.ok(old&&observations[i][j],id)
 const reread=seen.has(i)
 const status=reread?'已在公开正片复看':old.kind==='preview'?'仅旧预览':i===0||i===18||i===13?'泉州广电渠道出现滑动验证，停止该渠道，保留旧记录':'对照原索引，本次未复看'
 return {...old,streetIds:refs(streets,id),modelIds:refs(models,id),status,reread,review:observations[i][j]}
}))
assert.equal(records.length,42)
assert.equal(new Set(records.map(t=>t.id)).size,42)
const lines=records.map(t=>[t.id,t.kind,t.status,t.street,t.time,t.streetIds.join(' / '),t.modelIds.join(' / '),t.review,t.url])
const csv=rows=>'\ufeff'+rows.map(row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n')+'\r\n'
await writeFile(out+'legacy.csv',csv([['旧编号','原等级','复查方式','拍摄场景','节目时码','原引用街段','原引用楼栋','未关联或不升格原因','原片网页'],...lines]))
await writeFile(out+'legacy.json',JSON.stringify(records,null,2))
console.log({total:records.length,reread:records.filter(t=>t.reread).length,streetRefs:records.filter(t=>t.streetIds.length).length,buildingRefs:records.filter(t=>t.modelIds.length).length})
