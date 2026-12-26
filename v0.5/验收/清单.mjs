// 2025 年底泉州市行政区划，表 1-1。仅本轮三个阶段。
export const source='https://tjj.quanzhou.gov.cn/zwgk/zfxxgk/fdzdgknr/tjxx/ndsj/202612/P020261218357626985669.pdf#page=26'
const districts=[
 ['丰泽区',1,'丰泽街道 东湖街道 泉秀街道 华大街道 清源街道 东海街道 城东街道 北峰街道 临海街道'],
 ['鲤城区',1,'开元街道 鲤中街道 海滨街道 临江街道 江南街道 浮桥街道 金龙街道 常泰街道'],
 ['晋江市',1,'青阳街道 梅岭街道 西园街道 罗山街道 新塘街道 灵源街道 安海镇 磁灶镇 陈埭镇 东石镇 深沪镇 金井镇 池店镇 内坑镇 龙湖镇 永和镇 英林镇 紫帽镇 西滨镇'],
 ['洛江区',2,'万安街道 双阳街道 河市镇 马甲镇 罗溪镇 虹山乡'],
 ['泉州台商投资区',2,'张坂镇 洛阳镇 东园镇 百崎回族乡'],
 ['石狮市',2,'湖滨街道 凤里街道 灵秀镇 宝盖镇 蚶江镇 永宁镇 祥芝镇 鸿山镇 锦尚镇'],
 ['南安市',3,'溪美街道 柳城街道 美林街道 仑苍镇 英都镇 金淘镇 诗山镇 码头镇 罗东镇 梅山镇 洪濑镇 康美镇 丰州镇 官桥镇 水头镇 石井镇 东田镇 翔云镇 蓬华镇 九都镇 洪梅镇 省新镇 霞美镇 乐峰镇 眉山乡 向阳乡'],
 ['惠安县',3,'螺城镇 崇武镇 东岭镇 辋川镇 涂寨镇 螺阳镇 黄塘镇 山霞镇 净峰镇 东桥镇 紫山镇 小岞镇'],
 ['泉港区',3,'山腰街道 前黄镇 后龙镇 峰尾镇 南埔镇 界山镇 涂岭镇']
]
const old8=new Set('清源街道 东海街道 临江街道 梅岭街道 陈埭镇 安海镇 深沪镇 金井镇'.split(' '))
export const towns=districts.flatMap(([district,s,names])=>names.split(' ').map(town=>({district,town,stage:s===1&&!old8.has(town)?0:s})))
export const norm=name=>String(name).replace('百崎乡','百崎回族乡').replace('小乍镇','小岞镇').replace('张阪镇','张坂镇')
export const dict=Object.fromEntries(towns.map(t=>[t.town,t]))
export const districtName=(s)=>s==='台商投资区'?'泉州台商投资区':s
export const recent=towns.filter(t=>t.stage!==0)
if(towns.length!==100||Object.keys(dict).length!==100||recent.length!==72)throw Error('目标清册错误')
