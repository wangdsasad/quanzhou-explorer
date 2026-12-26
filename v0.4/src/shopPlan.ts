import type {House} from './geometry'
import type {ArcadePlan} from './arcadePlan'

// Each row follows the order of one source sheet. The last eight panels are
// the original two-column sheet and remain available to compatible trades.
export const sheets=[
 ['wrap','ice','zongzi','pastry','noodle','roast','dried','drink','wok'],
 ['antique','flower','china','lantern','book','herb','silk','incense','tea'],
 ['espresso','fruit','inn','souvenir','cafe','headdress','teahouse','mart','music'],
 ['barber','hardware','repair','optics','tailor','laundry','stationery','utensils','frames'],
 ['brick','blue','garage','red','shutters','court','steel','green','arch'],
 ['kitchen','teashop','grocery','closed','bakery','mansion','goods','diner']
] as const
export type Panel=typeof sheets[number][number]
export type Shop={sign:number,tile:Panel,finish:number}

// Indices are also the horizontal and hanging sign IDs in the lettering atlas.
const catalog:[string,Panel[]][]=[
 ['西街茶铺',['teashop']],['古早味',['dried','pastry','wok','zongzi','wrap']],
 ['面线糊',['noodle','kitchen','diner']],['润饼菜',['wrap','wok']],
 ['刺桐花事',['flower']],['泉州好礼',['souvenir','china','lantern','frames']],
 ['元妙书局',['book']],['老巷咖啡',['cafe','espresso']],
 ['四果汤',['ice','drink']],['土笋冻',['kitchen','diner','wok']],
 ['闽南茶庄',['tea','teashop','teahouse']],['春生药房',['herb']],
 ['海丝绸缎',['silk','tailor']],['阿嬷的店',['dried','grocery','fruit','goods','utensils']],
 ['花生汤',['ice','kitchen','drink']],['红砖小馆',['diner','noodle','roast','wok']],
 ['钟楼肉粽',['zongzi']],['小城故事',['souvenir','book','cafe','frames']],
 ['山海陶坊',['china']],['桐花客栈',['inn','court','arch']],
 ['簪花围',['headdress','flower']],['炸醋肉',['wok','kitchen','diner']],
 ['沙茶面',['noodle','diner','kitchen']],['芋头饼',['pastry','bakery','wrap']],
 ['手作花灯',['lantern']],['清源茶室',['teahouse','tea','teashop']],
 ['巷口冰室',['drink','ice']],['小西埕',['souvenir','antique','headdress']],
 ['南音阁',['music']],['承天香铺',['incense']],
 ['水丸汤',['diner','kitchen','noodle']],['旧时光',['antique','frames','book','cafe']]
]
export const shops=catalog.map(([name])=>name)
// The original window slots 64–71 are now available for neighbourhood signs.
export const services:[string,Panel][]=[
 ['理发店','barber'],['五金水暖','hardware'],['单车修理','repair'],['眼镜行','optics'],
 ['裁缝铺','tailor'],['洗衣店','laundry'],['文具店','stationery'],['日用百货','utensils']
]
type Choice={sign:number,tiles:Panel[]}
const cityChoices=catalog.map(([,tiles],sign)=>({sign,tiles})).slice(1)
export const districtChoices:Choice[]=[
 ...cityChoices.filter(({sign})=>[1,2,3,4,7,8,9,10,11,12,13,14,15,18,21,22,23,25,26,30].includes(sign)),
 ...services.map(([,tile],i)=>({sign:i+64,tiles:[tile]}))
]
const fixed:Record<number,Panel[]>={
 104:['drink'],105:['diner','wok'],106:['kitchen','noodle'],107:['mart','grocery'],
 108:['espresso','cafe'],109:['bakery'],110:['drink','teahouse'],111:['roast'],
 112:['wok','kitchen'],113:['cafe','espresso']
}
const homes:Panel[]=[...sheets[4],'closed','mansion']
export function mixSeed(seed:number){
 let v=Math.imul(seed^(seed>>>16),0x7feb352d)
 v=Math.imul(v^(v>>>15),0x846ca68b)
 return (v^(v>>>16))>>>0
}

// Plan against world-space neighbours once, before any cell streams in.
// Neither camera traversal order nor detail changes consume random numbers.
export class ShopPicker{
 private grid=new Map<number,(Shop&{x:number,z:number})[]>()
 private choices:Choice[]
 constructor(choices:Choice[]=cityChoices){this.choices=choices}
 static forTrades(trades:[string,Panel][]){
  return new ShopPicker(trades.map(([,tile],sign)=>({sign,tiles:[tile]})))
 }
 row(x:number,z:number,a:number,w:number,n:number,seed:number,offset=0){
  const c=Math.cos(a),s=Math.sin(a)
  return Array.from({length:n},(_,j)=>{
   const u=w*((j+.5)/n-.5)
   return this.pick(x+c*u-s*offset,z+s*u+c*offset,Math.imul(seed,127)+j)
  })
 }
 pick(x:number,z:number,seed:number,requested?:number):Shop{
  const radius=24,i=Math.floor(x/radius),j=Math.floor(z/radius),key=i*10000+j
  const neighbours=[]
  for(let u=i-1;u<=i+1;u++)for(let v=j-1;v<=j+1;v++){
   for(const store of this.grid.get(u*10000+v)??[]){
    const d=Math.hypot(x-store.x,z-store.z)
    if(d<radius)neighbours.push({...store,d})
   }
  }
  const home=requested===-1
  // Keep named landmarks and the quest tea shop. If two nearby anonymous
  // shops were given the same stock name, give the second a different trade.
  const reuse=requested!==undefined&&requested>0&&requested<32&&neighbours.some(n=>n.sign===requested)
  const flexible=requested===undefined||reuse
  const hash=mixSeed(seed),start=hash%this.choices.length
  let best=-Infinity,sign=-1,tile:Panel='brick'
  for(let k=0;k<(flexible?this.choices.length:1);k++){
   const choice=this.choices[(start+k)%this.choices.length]
   const id=flexible?choice.sign:requested!
   const pool=flexible?choice.tiles:home?homes:fixed[id]??catalog[id][1]
   for(let t=0;t<pool.length;t++){
    const candidate=pool[((flexible||home?hash>>>9:0)+t)%pool.length]
    let score=radius
    for(const n of neighbours){
     if(n.tile===candidate||!home&&n.sign===id)score=Math.min(score,n.d)
    }
    if(score>best){best=score;sign=id;tile=candidate}
    if(best===radius)break
   }
   if(best===radius)break
  }
  let finish=(hash>>>20)%3
  for(let t=0;t<2&&neighbours.some(n=>n.finish===finish&&n.d<6);t++)finish=(finish+1)%3
  const store={sign,tile,finish}
  const cell=this.grid.get(key)??[]
  cell.push({...store,x,z});this.grid.set(key,cell)
  return store
 }
}

export function planShops(rows:Map<House,ArcadePlan>,ordinary:Map<House,number>){
 const result=new Map<House,Shop[]>(),picker=new ShopPicker()
 function shop(h:House,u:number,v:number,seed:number,sign?:number){
  const [x,z,,,a]=h,c=Math.cos(a),s=Math.sin(a)
  return picker.pick(x+c*u-s*v,z+s*u+c*v,seed,sign)
 }
 for(const [h,row] of rows){
  const {style,inset}=row.front
  const special=['hotel','westWing','eastWing','kiosk'].includes(style)
  result.set(h,special?[]:row.bays.map(({x,sign},j)=>shop(h,x,h[3]/2-inset,h[5]*37+j,sign)))
 }
 for(const [h,id] of ordinary){
  const [,,w,d,,kind]=h,count=Math.max(1,Math.round(w/5.05)),front=d/2-(kind===2?1.35:0)
  const bays=Array.from({length:count},(_,j)=>{
   const requested=kind>3?-1:id===16&&j===0?0:undefined
   return shop(h,w*((j+.5)/count-.5),front,id*13+j+20000,requested)
  })
  result.set(h,bays)
 }
 return result
}
