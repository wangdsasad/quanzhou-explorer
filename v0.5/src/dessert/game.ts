// Also used by the food painter. Rows follow the 6-column counter from back to front.
export const ingredients=[
 '马蹄爆珠','哈密瓜','西米','小丸子','石花膏','布丁',
 '葡萄干','西瓜','带馅芋圆','珍珠','椰果','烧仙草',
 '菠萝','木瓜','芋圆','花生阿达子','薏米','小麦',
 '芒果','火龙果丁','彩色椰果','芋泥','绿豆','红豆'
]
export const snacks=['醋肉','菜粿','浮粿','五香卷','紫菜丸','芋头饼','炸枣','春卷','海蛎饼','鸡卷']
export const bases=['蜂蜜水','奶茶','椰奶','鲜牛奶']
export const sizes=['小碗','中碗','大碗'],ice=['去冰','少冰','正常冰','多冰']
export const sugar=['未压','少糖','半糖','全糖'],spices=['原味','微辣','香辣']
export const heat=['小火','中火','大火']
export const prices=[80,50,60,80,60,60,50,50,80,80]
export const bowlPrices=[60,80,100]
export const capacity=(size:number)=>size+4
export const limits=[40,30,20,10]
export const criteria=['选料与碗型','汤底与冰量','炸物火候','调味']
export interface Order {
 guest:number
 size:number
 items:number[]
 base:number
 pumps:number
 ice:number
 snack:number
 spice:number
}
export function orderFor(number:number,prior?:Order,random=Math.random):Order{
 if(number===1)return {guest:3,size:0,items:[8,4,18,23],base:1,pumps:0,ice:1,snack:0,spice:1}
 const pick=(n:number)=>Math.floor(random()*n)
 const other=(n:number,prev=0)=>(prev+1+pick(n-1))%n
 const size=pick(3),base=other(4,prior?.base)
 const available=ingredients.map((_,i)=>i)
 const items=Array.from({length:capacity(size)},()=>available.splice(pick(available.length),1)[0])
 return {guest:other(5,prior?.guest),size,items,base,pumps:base===0?1+pick(3):0,ice:pick(4),
  snack:other(snacks.length,prior?.snack),spice:pick(3)}
}

export type Station='prep'|'cook'|'result'
export function newDish(){
 return {size:0,items:[] as number[],base:-1,pumps:0,ice:-1,water:0,pouring:false,plate:[false,false],
  snack:-1,heat:1,doneness:0,frying:false,spice:0}
}
export type Dish=ReturnType<typeof newDish>
// Rates are relative to medium heat. The 60–90% band lasts six seconds at 1×.
export const goldenStart=.6,goldenEnd=.9,frySeconds=20
export const heatRate=[.75,1,1.25]
export const fryProgress=(d:Dish)=>Math.round(d.doneness*1e8)/1e6
export const cookState=(p:number)=>p<goldenStart?'未熟':p<=goldenEnd?'金黄':p<1?'过火':'焦了'
export function advance(d:Dish,seconds:number,flowSeconds=seconds){
 if(d.frying){
  d.doneness=Math.min(1,d.doneness+seconds*heatRate[d.heat]/frySeconds)
  if(d.doneness>=1)d.frying=false
 }
 if(d.pouring){
  d.water=Math.min(1,d.water+flowSeconds/(1.55+.24*d.size))
  if(d.water>=1)d.pouring=false
 }
}
export function resetDrink(d:Dish){
 d.plate[1]=d.pouring=false;d.base=-1;d.water=d.pumps=0
}
export function startSnack(d:Dish,index:number){
 // Re-frying the same undercooked snack preserves time already spent on it.
 if(d.snack!==index||d.doneness>=goldenStart)d.doneness=0
 d.plate[0]=false;d.snack=index;d.frying=true
}
export function nextStep(d:Dish){
 if(d.items.length<capacity(d.size))return '还差 '+(capacity(d.size)-d.items.length)+' 种配料'
 if(d.snack<0)return '点选一种炸物下锅'
 if(!d.frying&&d.doneness<goldenStart)return '炸物未熟，点「回锅」继续炸到金黄'
 if(d.frying&&d.doneness>=goldenStart)return '点击起锅，锁定火候'
 if(d.base<0)return '点饮料桶接汤底，或按蜂蜜泵'
 if(d.base===0&&!d.pumps)return '先按蜂蜜泵'
 if(d.water<1)return d.pouring?'正在接取'+bases[d.base]:d.base===0?'点水龙头补满水':'点出水口继续接饮料'
 if(d.ice<0)return '选择冰量'
 if(d.frying)return '指针进入绿色区域时起锅'
 if(!d.plate[0]&&!d.plate[1])return '将炸物和四果汤拖到木餐盘'
 if(!d.plate[0])return '把沥油区的炸物拖到木餐盘'
 if(!d.plate[1])return '把四果汤拖到木餐盘'
 return ''
}
export function evaluate(order:Order,d:Dish){
 const matches=d.items.filter(i=>order.items.includes(i)).length
 const selection=(order.size===d.size?6:0)+Math.round(34*matches/Math.max(order.items.length,d.items.length))
 const drink=(d.base===order.base?(order.base===0&&d.pumps!==order.pumps?13:21):0)+(d.ice===order.ice?9:0)
 const distance=Math.max(0,60-fryProgress(d),2*(fryProgress(d)-90))
 const fry=d.snack===order.snack?Math.max(0,20-Math.ceil(distance)):0
 const spice=d.spice===order.spice?10:0
 const points=[selection,drink,fry,spice],score=points.reduce((sum,n)=>sum+n,0)
 const grade=score>=95?'S':score>=85?'A':score>=70?'B':'C'
 // Keep the original rounding for each component, then convert to coins.
 const ready=!d.frying&&d.doneness>=goldenStart
 const bowl=ready?Math.round(bowlPrices[order.size]/10*(selection+drink)/70)*10:0
 const snack=ready&&d.snack===order.snack?Math.round(prices[order.snack]/10*(fry+spice)/30)*10:0
 let comment='好呷！炸得刚刚好！'
 if(score<95){
  if(selection<40)comment='下次再对一下碗和配料哦。'
  else if(order.base!==d.base)comment='我要的是'+bases[order.base]+'呀！'
  else if(order.pumps!==d.pumps)comment='下次记得压'+order.pumps+'泵蜂蜜哦。'
  else if(order.ice!==d.ice)comment='我点的是'+ice[order.ice]+'哦。'
  else if(d.snack!==order.snack)comment='我要的是'+snacks[order.snack]+'呀！'
  else if(fry<20)comment=d.doneness<goldenStart?'再多炸一下就好啦。':'有点焦，下次早些起锅。'
  else comment='下次记得选'+spices[order.spice]+'哦。'
 }
 return {grade,points,score,bowl,snack,amount:bowl+snack,comment}
}
export type Rating=ReturnType<typeof evaluate>
