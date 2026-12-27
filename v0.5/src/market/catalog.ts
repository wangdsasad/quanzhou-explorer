// 金币面额。与仓库的《经济规则》一起复核，不能再乘 10。
import {cars} from './garage.ts'
export type Kind='show'|'skin'|'bike'|'car'
export type Product={id:string,name:string,kind:Kind,price:number,copy:string,tag:string}
export const products:Product[]=[
 {id:'portrait',name:'刺桐留影',kind:'show',price:80,tag:'拍立得合影 · 13 秒',copy:'拍立得和刺桐花一起绽放。开演前可调整位置，演出结束后可保存合影。'},
 {id:'brick',name:'红砖厝之夜',kind:'show',price:240,tag:'双侧花火 · 16 秒',copy:'簪花精灵在燕尾脊两侧依次亮起。找一块平坦空地，退后欣赏整座红砖厝。'},
 {id:'lotus',name:'海丝金莲',kind:'show',price:480,tag:'大型景观 · 20 秒',copy:'银河瀑布垂下银色花雨，金莲在幕前盛开。适合开阔的夜景广场。'},
 {id:'retro',name:'刺桐红',kind:'bike',price:1200,tag:'复古圆灯',copy:'奶白滚边和复古前灯，骑进西街拍一张红砖骑楼合影。'},
 {id:'green',name:'早市青',kind:'bike',price:1200,tag:'藤编菜篮',copy:'薄荷绿车身，前篮装了一束蔬菜。换车后按 E 骑行。'},
 {id:'blue',name:'海风蓝',kind:'bike',price:1200,tag:'运动款',copy:'蓝色切面外壳搭配双列头灯。保留熟悉的骑行速度与操控。'},
 {id:'swift',name:'轻骑速送',kind:'bike',price:1800,tag:'保温箱',copy:'窄车身配亮黄保温箱，为穿街送货准备。所有车型都可接西街跑腿。'},
 {id:'cargo',name:'大箱快送',kind:'bike',price:2400,tag:'前篮与尾箱',copy:'亮色前罩、前篮和宽大的尾箱。更换配送造型，不影响每单报酬。'},
 {id:'tea',name:'茶行绿',kind:'bike',price:2400,tag:'茶行货架',copy:'后座改成长货架，绑好茶行的纸箱，沿老街送货。'},
 ...cars.map(({id,name,price,tag,copy}):Product=>({id,name,kind:'car',price,tag,copy})),
 {id:'berry',name:'杨梅红',kind:'skin',price:600,tag:'四果汤发射器',copy:'换上杨梅红外壳和同色飞溅特效。原有单发、连发与瞄准方式不变。'},
 {id:'ice',name:'石花冰',kind:'skin',price:600,tag:'四果汤发射器',copy:'冰蓝外壳配清凉的发射特效。没有弹药消耗，可随时换回原装。'},
 {id:'bike',name:'街坊电动车',kind:'bike',price:0,tag:'初始座驾',copy:'从钟楼出发的第一辆车。可骑行、巡航、接跑腿单，永久免费。'},
 {id:'plain',name:'原味四果汤',kind:'skin',price:0,tag:'四果汤发射器',copy:'按住 J 瞄准、松开发射，用 L 切换连发。可以随时换回这款原装外观。'}
]
export const productById=(id:string)=>products.find(p=>p.id===id)
