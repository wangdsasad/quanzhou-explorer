/**
 * 泉山路、北清东路沿街建筑与西湖驳岸。道路、路灯、行道树和朝天门由道路模块负责。
 * Frontage references (not surveys of individual shop occupants):
 * https://zyghj.quanzhou.gov.cn/xxgk/zdxxgk/ghcg/zxgh/201312/t20131207_2411085.htm
 * https://www.qzfz.gov.cn/zwgk/ztzl/lhzt/jwgksxqd/qyjd_66062/pm/202601/t20260123_3260078.htm
 * https://www.qzfz.gov.cn/zwgk/ztzl/ggqsyxxgk/wsjk/202211/t20221125_2805863.htm
 * https://house.leju.com/qz/24/xinxi/ (red pitched roofs, glazed balconies)
 * https://www.booking.com/hotel/cn/vienna-quanzhou-west-lake-store.html
 * https://touch.travel.qunar.com/comment/10159233968 (stone balustrade)
 * See rideNorthPlan for the OpenStreetMap source IDs and dimensional assumptions.
 */
import * as T from 'three'
import {Pen,Bounds,PI,abs,sin,cos,hypot,atan2,min,max,random,type Region} from './geometry'
import type {Area} from './area'
import {parcels,fences,aprons,type Lot,type Fence,type Use} from './rideNorthPlan'
import {decal,northTrades} from './rideNorthArt'
import {shopWindow} from './storefront'
import {ShopPicker,type Shop} from './shopPlan'

type Detail=0|1|2
const sides=[-1,1] as const
const pale=0xe9dfc9,limestone=0xc6bca9,red=0xaa462e,wine=0x752f24
const blue=0x37545b,teal=0x385650,dark=0x463d32,brass=0xe2ac61
const colours=[0xe4d6bf,0xe9d5b6,0xd49b77,0xddd6c6,0xebbda0,0xd6b597,0xe7ceb3]
const awnings=[0x883d2a,0x326358,0x924b31,0x395663,0xb15d3d,0x7f6045]
const labels:Partial<Record<Use,number>>={clinic:20,patrol:21,market:22,puming:23,office:24,
 vienna:25,restaurant:26,spahotel:27}
const cHeight=(kind:Use)=>kind==='tower'||kind==='villa'?3.11:kind==='shophouse'?3.22:3.55
function height(lot:Lot){return 4.01+(lot[5]-1)*cHeight(lot[6])}

type Run={x:number,z:number,w:number,a:number,kind:Fence}
const runs:Run[]=[]
for(const [kind,line] of fences)for(let i=1;i<line.length;i++){
 const [x,z]=line[i-1],[u,v]=line[i],w=hypot(u-x,v-z),a=atan2(v-z,u-x)
 if(w<.42)continue
 const count=Math.ceil(w/31)
 for(let j=0;j<count;j++)runs.push({x:x+(u-x)*(j+.5)/count,z:z+(v-z)*(j+.5)/count,w:w/count,a,kind})
}

// County generation runs before the camera reaches this district. Use a
// compact footprint index so it can remove just the overlapping fillers.
type Rect={x:number,z:number,c:number,s:number,hw:number,hd:number}
const occupied=new Map<number,Rect[]>()
function index(x:number,z:number,w:number,d:number,a:number){
 const r:Rect={x,z,hw:w/2,hd:d/2,c:cos(a),s:sin(a)}
 const extent=hypot(w,d)*.5+1
 for(let i=Math.floor((x-extent)/64);i<=Math.floor((x+extent)/64);i++)
  for(let j=Math.floor((z-extent)/64);j<=Math.floor((z+extent)/64);j++){
   const key=i*1000+j
   if(!occupied.has(key))occupied.set(key,[])
   occupied.get(key)!.push(r)
  }
}
for(const [x,z,w,d,a] of parcels)index(x,z,w+1.4,d+2.9,a)
for(const {x,z,w,a,kind} of runs)index(x,z,w+.2,kind==='shore'?1.28:2.14,a)
index(164.58,-1647.5,14,1.8,-1.374)
index(-93,-2386,98,74,-.96)

export function northFront(x:number,z:number,w:number,d:number):boolean{
 const r=hypot(w,d)*.5+.34
 if(z-r> -1045||z+r< -2540||x+r< -322||x-r>304)return false
 // Leave the inside of the oblique slip lanes clear of infill trees.
 if(!w&&!d&&hypot(x-232.1,z+1817)<34.2)return true
 for(let i=Math.floor((x-r)/64);i<=Math.floor((x+r)/64);i++)
  for(let j=Math.floor((z-r)/64);j<=Math.floor((z+r)/64);j++){
   const cells=occupied.get(i*1000+j)
   if(!cells)continue
   for(const q of cells){
    const u=x-q.x,v=z-q.z
    const dx=max(0,abs(u*q.c+v*q.s)-q.hw),dz=max(0,abs(v*q.c-u*q.s)-q.hd)
    if(dx*dx+dz*dz<=r*r)return true
   }
  }
 return false
}

function tiled(p:Pen,w:number,d:number,h:number,rise:number,colour:number,l:Detail,tail=false){
 const a=atan2(rise,d*.5)
 for(const s of sides){
  p.box(0,h+rise*.5,d*.25*s,w+.57,.22,hypot(d*.5,rise)+.51,colour,a*s)
  p.box(0,h-.05,s*(d*.5+.17),w+.63,.225,.28,tail?wine:pale)
  if(!l){
   p.box(0,h-.19,s*(d*.5+.16),w+.68,.086,.33,tail?brass:limestone)
   for(const q of sides)p.box(q*w*.5,h+rise*.5+.12,s*d*.25,.18,.155,hypot(d*.5,rise)+.52,pale,a*s)
  }
 }
 p.box(0,h+rise+.13,0,w+.71,.235,.42,tail?0xe7bd84:0xce6741)
 // A stepped backing closes the gables behind the sloping tiles.
 const n=l===2?2:5
 for(let i=0;i<n;i++)p.box(0,h+rise*(i+.5)/n,0,w-.06,rise/n,d*(1-(i+.5)/n),pale)
 if(tail)for(const s of sides){
  p.line([s*(w*.5-.54),h+rise+.09,0],[s*(w*.5+1.04),h+rise+1.03,0],.19,pale,6,.38)
  if(!l)p.line([s*(w*.5-.13),h+rise+.25,0],[s*(w*.5+.63),h+rise+.98,.31],.105,red,5,.31)
 }
}

function shrine(p:Pen,l:Detail,lot:Lot){
 const [x,z,w,d,a]=lot
 p.at(x,z,a)
 p.box(0,.29,0,w,.62,d,limestone)
 p.box(0,2.55,-.73,w-.8,4.03,d-1.64,0xad5137)
 const f=d*.5-1.47
 p.box(0,2.31,f,w-2.04,3.51,.19,0x913f2c)
 for(const s of sides){
  p.box(1.17*s,2.24,f+.14,2.31,3.42,.21,wine)
  p.box(4.37*s,2.37,f+.14,2.85,1.86,.21,teal)
  if(l<2){
   for(let j=-3;j<=3;j++)p.box(s*4.37+j*.38,2.38,f+.27,.059,1.87,.09,brass)
   for(const i of [2.84,6.16]){
    p.cyl(i*s,2.46,d*.5-.15,.2,.229,3.87,red,8)
    p.cyl(i*s,.72,d*.5-.15,.33,.46,.61,limestone,8)
   }
   p.ball(.33*s,2.15,f+.297,.11,.12,.1,brass)
  }
 }
 p.box(0,4.19,d*.5-.11,w-.29,.58,.51,wine)
 if(l!==2)decal(p,23,0,4.06,d*.5+.18,3.82,.88)
 tiled(p,w,d,4.59,2.18,0xca5b36,l,true)
}

function frontSign(p:Pen,id:number,x:number,y:number,z:number,w:number,h:number){
 p.box(x,y,z,w+.15,h+.15,.148,0x775239)
 decal(p,id,x,y,z+.087,w,h)
}

function shop(p:Pen,l:Detail,shops:Shop[],w:number,seed:number){
 const n=shops.length,b=w/n
 p.box(0,1.72,.047,w-.15,3.49,.12,dark)
 for(let j=0;j<n;j++){
  const x=(j-(n-1)*.5)*b,{sign:k,tile}=shops[j]
  p.box(x-b*.5+.12,1.92,.19,.26,3.94,.48,limestone)
  if(l===2){
   p.box(x,3.38,.18,b-.19,.87,.23,awnings[k%6])
   continue
  }
  shopWindow(p,tile,x,1.594,.17,b-.36,2.631)
  frontSign(p,k,x,3.44,.34,b-.22,.874)
  if(!l){
   p.box(x,.16,.46,b-.22,.27,.85,limestone)
   p.box(x,.267,.56,b-.23,.091,.81,pale)
   for(const s of sides)p.box(x+s*(b/2-.167),1.616,.212,.076,2.686,.092,0xb19d80)
   if(k%4!==0){
    const col=awnings[(k+seed)%6]
    p.box(x,2.85,.735,b-.28,.084,1.25,col,.196)
    p.box(x,2.611,1.329,b-.26,.284,.063,col)
    p.box(x,2.483,1.363,b-.26,.048,.033,brass)
    if(k%3===1)for(let m=-3;m<=3;m++)
     p.box(x+m*b*.129,2.899,.741,b*.055,.013,1.239,pale,.196)
   }
   if(k===7||k===13||k===14){
    for(const s of sides){
     p.box(x+s*b*.34,.46,.83,.74,.49,.46,0x85542f)
     for(let a=-1;a<=1;a++)p.ball(x+s*b*.34+a*.207,.774,.84,.17,.16,.17,k===7?0xd99127:k===13?0xa8423f:0xc29747)
    }
   }
  }
 }
 p.box(w*.5-.09,1.93,.19,.26,3.96,.47,limestone)
 p.box(0,4.045,.32,w+.16,.214,.76,pale)
}

function entry(p:Pen,l:Detail,kind:Use,w:number,seed:number){
 const official=kind==='clinic'||kind==='patrol'||kind==='office'
 const grand=kind==='vienna'||kind==='restaurant'||kind==='spahotel'
 const wide=min(w-.64,official?17.9:grand?22.84:10.9)
 const entry=min(w*.61,grand?12.41:7.43),sign=labels[kind]
 p.box(0,1.87,.113,w-.49,3.61,.27,blue)
 p.box(0,.23,.34,w,.49,.8,limestone)
 p.box(0,3.98,.34,w+.13,.36,.96,official?0xabb9b6:pale)
 if(l===2)return
 const n=max(2,Math.round(w/5.52))
 for(let j=0;j<n;j++){
  const u=(j+.5-n/2)*w/n
  decal(p,56+seed%4,u,1.87,.289,w/n-.32,2.92)
  p.box(u-w/(2*n)+.096,2,.27,.31,3.95,.51,official?limestone:pale)
 }
 p.box(0,1.58,.375,entry,3,.43,teal)
 decal(p,57,0,1.62,.611,entry-.26,2.76)
 p.box(0,3.25,.697,entry+1.07,.238,1.31,grand?0x8d4a36:limestone)
 for(const s of sides){
  p.box(s*entry*.5,1.61,.674,.276,3.06,.62,grand?brass:pale)
  if(!l){
   p.box(s*.93,1.59,.669,.075,2.81,.119,pale)
   p.box(s*entry*.44,1.35,.886,.12,.51,.15,brass)
  }
 }
 if(sign!==undefined)frontSign(p,sign,0,3.953,.952,wide,official?1.04:1.34)
 if(kind==='clinic'&&!l){
  p.box(w*.344,3.8,.84,1.66,1.66,.24,pale)
  p.box(w*.344,3.8,.994,.39,1.3,.123,0x26746a)
  p.box(w*.344,3.8,1.003,1.28,.39,.124,0x26746a)
 }
}

function upper(p:Pen,l:Detail,w:number,levels:number,step:number,kind:Use,seed:number,facing:boolean){
 const tower=kind==='tower',house=kind==='shophouse',hotel=kind==='vienna',villa=kind==='villa'
 const showBalcony=tower||villa||house&&seed%4===1||hotel
 const h=4.01+(levels-1)*step
 const n=max(2,Math.round(w/(tower?5.15:house?3.94:4.95))),b=w/n
 if(l===2){
  p.box(0,(h+4)*.5,.019,w-.57,h-4,.06,0x688183)
  for(let j=1;j<levels;j++)p.box(0,4+step*(j-1),.086,w,.67,.14,limestone)
  return
 }
 for(let j=1;j<levels;j++){
  const y=4+(j-.5)*step
  const tall=tower?step*.69:step*.59
  if(!facing&&l===1){
   p.box(0,y,.04,w-.85,tall,.084,blue)
   continue
  }
  for(let k=0;k<n;k++){
   const x=(k+.5-n*.5)*b,balcony=showBalcony&&(tower?k%3!==1:k%2===seed%2)
   const width=b*(balcony?.858:.704)
   decal(p,48+(seed+k+j*3)%4,x,y,.066,width,tall)
   if(l===0&&facing){
    p.box(x,y-tall*.5-.065,.148,width+.25,.135,.333,limestone)
    p.box(x,y+tall*.5+.063,.139,width+.25,.125,.32,pale)
    if(house&&(j+k+seed)%4===0){
     const ax=x+width*.31
     p.box(ax,y-tall*.5-.38,.26,.73,.453,.411,0xbcb8a9)
     p.cyl(ax-.138,y-tall*.5-.38,.475,.16,.16,.049,0x707773,8,PI/2)
     p.box(ax+.251,y-tall*.5-.374,.476,.092,.29,.023,0x706c5d)
    }
    if(house&&!balcony&&(j+k)%3===1)
     for(let a=-2;a<=2;a++)p.box(x+width*a/5,y,.195,.031,tall,.044,0x837f73)
   }
   if(balcony&&facing){
    const shallow=l===1
    p.box(x,y-tall*.5-.142,.411,width+.33,.198,.912,pale)
    p.box(x,y-tall*.5+.39,.811,width+.22,.82,.101,tower?0x6a8584:0xa89374)
    if(!shallow&&(!tower||j<=3)){
     p.box(x,y-tall*.5+.855,.827,width+.39,.092,.146,0x514d46)
     for(const s of sides)p.box(x+width*.5*s,y-tall*.5+.377,.45,.105,.915,.84,limestone)
     for(const dx of [-.33,0,.33])p.box(x+width*dx,y-tall*.5+.4,.879,.047,.847,.054,dark)
    }
   }
  }
  if(facing||tower)p.box(0,4+(j-1)*step,.094,w+.11,.17,.244,hotel?0xc4956a:pale)
 }
 if(facing)for(let i=0;i<=n;i+=tower?2:3)
  p.box(-w*.5+.15+i*(w-.3)/n,(h+4)*.5,.146,.285,h-4,.314,hotel?0xd8b17c:pale)
}

function building(p:Pen,l:Detail,lot:Lot,id:number,shops:Shop[]){
 const [x,z,w,d,a,floors,kind]=lot
 if(kind==='puming'){shrine(p,l,lot);return}
 const h=height(lot),step=cHeight(kind),seed=17+id*43,rng=random(seed)
 const house=kind==='shophouse',villa=kind==='villa',tower=kind==='tower'
 const hotel=kind==='vienna',rest=kind==='restaurant'
 const colour=house?colours[Math.floor(rng()*colours.length)]:hotel?0xebcca2:tower?0xdfc9ad:
  kind==='clinic'?0xe5e5d9:kind==='patrol'?0xd8dfdf:rest?0xc58a67:villa?0xe4bb94:0xe2d7bf
 p.at(x,z,a)
 p.box(0,h/2-.037,0,w,h+.074,d,colour)
 p.box(0,.263,0,w+.179,.563,d+.172,0x948a7a)
 p.box(0,h+.081,0,w+.34,.35,d+.31,pale)
 if(tower||villa||house&&seed%4===1||rest){
  tiled(p,w,d,h+.19,min(2.88,d*.144),rest?0xb33b25:0xbf5839,l)
 }else{
  p.box(0,h+.23,0,w-.22,.239,d-.26,0x8d8373)
  if(l<2){
   for(const s of sides){
    p.box(0,h+.48,s*(d*.5-.09),w,.61,.16,limestone)
    p.box(s*(w*.5-.09),h+.48,0,.16,.61,d,limestone)
   }
   p.box(-w*.19,h+1.071,-d*.14,min(w*.4,9.6),1.56,min(d*.52,5.53),colour)
   if(!l&&house)p.cyl(w*.23,h+1.23,-d*.18,.685,.685,1.631,0x9eaaa8,10)
  }
 }
 if(tower){
  p.box(0,h+1.45,-d*.048,w*.423,3.13,d*.42,pale)
  p.box(0,h+3.163,-d*.048,w*.463,.378,d*.49,red)
 }
 for(let k=0;k<4;k++){
  const angle=a+k*PI/2,span=k%2?d:w,off=(k%2?w:d)*.5
  p.at(x-sin(angle)*off,z+cos(angle)*off,angle)
  const lead=k===0||hotel&&k===1
  if(lead){
   if(house)shop(p,l,shops,span,seed)
   else entry(p,l,kind,span,seed)
  }
  if(l===2&&!lead)continue
  if(k%2&&!lead&&house&&l===1)continue
  if(k%2&&!lead&&house){
   for(let j=1;j<floors;j++)decal(p,49,0,4+(j-.5)*step,.06,min(3.2,span*.57),step*.53)
  }else upper(p,l,span,floors,step,kind,seed+k,lead||tower&&k===2)
  if(lead&&l<2){
   if(hotel||rest){
    const colours=hotel?0xd1a16d:0x943826
    for(const s of sides){
     const px=s*(span*.5-1.21)
     p.box(px,h*.5,.33,1.23,h,.73,colours)
     p.box(px,h-.66,.54,1.62,.37,1.05,pale)
     p.box(px,4.67,.52,1.72,.452,1.01,limestone)
    }
    if(hotel){
     frontSign(p,31,0,h-.22,.746,min(18.4,span*.58),3.179)
     // Recessed arched window surrounds and the projecting hotel portal.
     const count=Math.round(span/4.95),step=span/count
     for(let j=0;j<count;j++){
      const u=(j+.5-count*.5)*step
      p.box(u,4.72,.183,step*.87,.21,.397,0xe1ba84)
      if(!l)for(let k=0;k<7;k++){
       const a=(k+.5)*PI/7
       p.box(u+cos(a)*step*.368,6.25+sin(a)*1.05,.232,step*.19,.205,.337,
        0xf2dbb4,0,0,a-PI*.5)
      }
     }
    }
    if(rest)frontSign(p,26,0,h-.31,.75,min(20.4,span*.55),2.17)
   }
   if(kind==='clinic')frontSign(p,30,0,h-.412,.51,8.26,1.24)
   if(kind==='market')frontSign(p,22,0,h-.977,.56,9.29,2.31)
   if(house&&seed%4===3){
    p.box(0,4.284,.54,span+.17,.168,1.13,0xaf512f,.224)
    p.box(0,4.13,1.062,span+.22,.115,.17,pale)
   }
  }
 }
}

function barrier(p:Pen,l:Detail,b:Run){
 const {x,z,w,a,kind}=b
 p.at(x,z,a)
 const shore=kind==='shore',museum=kind==='museum',park=kind==='park'
 const h=shore?1.02:museum?1.97:park?1.31:1.71
 const n=max(1,Math.round(w/(shore?2.36:museum?4.29:3.26)))
 p.box(0,.17,0,w+.061,.386,shore?.33:.467,shore?limestone:0xb3a28c)
 p.box(0,h-.18,0,w+.069,.158,shore?.236:.142,shore||museum?pale:teal)
 if(museum){
  p.box(0,.943,0,w,1.364,.31,0xaa442c)
  p.box(0,1.626,0,w,.157,.437,limestone)
  p.box(0,1.841,0,w,.17,.569,wine)
 }else if(!shore){
  p.box(0,.481,0,w,.102,.157,teal)
  if(kind!=='office'&&l<2)p.box(0,.384,-.424,w,.73,.641,0x647b44)
 }
 if(l===2)return
 for(let j=0;j<=n;j++){
  const u=w*(j/n-.5)
  p.box(u,h*.5,0,shore?.211:.305,h,shore?.217:.391,pale)
  if(!l){
   p.box(u,h-.055,0,shore?.269:.447,.17,shore?.27:.492,limestone)
   if(j<n){
    const count=shore?3:museum?1:7
    for(let k=1;k<=count;k++){
     const a=u+(w/n)*k/(count+1)
     if(museum){
      p.box(a,.969,0,.838,.838,.34,0xe3ccb4,0,0,PI/4)
      p.box(a,.969,0,.592,.592,.361,0x9b422c,0,0,PI/4)
      p.box(a,.969,0,.32,.32,.376,0xf3dfba,0,0,PI/4)
     }else p.box(a,h*.5+.134,0,shore?.113:.041,h-.488,shore?.129:.05,shore?pale:0x39524a)
    }
   }
  }
 }
}

function gateway(p:Pen,l:Detail){
 p.at(164.58,-1647.5,-1.374)
 for(const s of sides){
  p.box(s*5.61,2.62,0,1.12,5.28,1.33,0xad8b6b)
  p.box(s*5.61,.54,0,1.44,1.03,1.62,limestone)
  p.box(s*5.61,5.19,0,1.65,.4,1.81,pale)
 }
 p.box(0,4.67,0,12.42,1.02,1.34,0x86643f)
 p.box(0,5.24,0,13.54,.29,1.82,pale)
 if(l<2)frontSign(p,28,0,4.68,.739,6.19,1.06)
}

const stripe=new T.PlaneGeometry()
function parking(p:Pen,l:Detail){
 if(l===2)return
 p.at(-94.68,-2386.58,-.96)
 for(const s of sides){
  for(const row of [3.18,15.92]){
   const z=s*row
   p.primitive(stripe,0,.057,z-s*2.49,57.16,.108,1,0xeee6cc,-PI/2)
   for(let j=-11;j<=11;j++){
    p.primitive(stripe,j*2.59,.057,z,.102,5.05,1,0xeee6cc,-PI/2)
    if(!l&&j<11)for(const d of sides)
     p.box((j+.5)*2.59+d*.63,.09,z-s*1.69,.48,.152,.156,0xbca668)
   }
  }
 }
}

type Draw=(p:Pen,l:Detail)=>void
type Cell={x:number,z:number,items:Draw[],mode:number,cache:(T.Group|undefined)[]}

export function rideNorth(_data:Region,_area:Area,walls:Bounds,scene:T.Scene):(x:number,z:number)=>void{
 const cells=new Map<number,Cell>()
 const group=new T.Group()
 group.name='北门以北 · 泉山路及北清东路'
 scene.add(group)
 function add(x:number,z:number,draw:Draw){
  const i=Math.floor(x/111),j=Math.floor(z/111),key=i*1000+j
  if(!cells.has(key))cells.set(key,{x:(i+.5)*111,z:(j+.5)*111,items:[],mode:-1,cache:[]})
  cells.get(key)!.items.push(draw)
 }
 const picker=ShopPicker.forTrades(northTrades)
 parcels.forEach((lot,i)=>{
  const [x,z,w,d,a]=lot
  walls.add(x-sin(a)*.25,z+cos(a)*.25,w+.177,d+.75,a,height(lot))
  const shops=lot[6]==='shophouse'?picker.row(x,z,a,w,max(1,Math.round(w/5.47)),i+73,d/2):[]
  add(x,z,(p,l)=>building(p,l,lot,i,shops))
 })
 for(const b of runs){
  walls.add(b.x,b.z,b.w+.034,b.kind==='shore'?.341:.56,b.a,b.kind==='shore'?1.04:1.94)
  add(b.x,b.z,(p,l)=>barrier(p,l,b))
 }
 for(const [id,poly] of aprons){
  const [x,z]=poly[0]
  add(x,z,(p,l)=>{
   if(l===2&&id!==91)return
   p.at()
   const shape=new T.Shape(poly.map(([u,v])=>new T.Vector2(u,-v)))
   p.primitive(new T.ShapeGeometry(shape),0,id===91?.03:.039,0,1,1,1,
    id===91?0x8c8f88:id%2?0xc2b7a6:0xb9ac98,-PI/2)
  })
 }
 add(-94.68,-2386.58,parking)
 // A low park identification tablet, within the existing fence alignment.
 add(-89,-2249,(p,l)=>{
  p.at(-89,-2249,atan2(-24,-30))
  p.box(0,.84,0,9.3,1.77,1.18,0xb7a78c)
  p.box(0,1.697,0,9.73,.242,1.43,pale)
  if(l!==2)frontSign(p,29,0,.91,.627,6.24,1.15)
 })
 for(const s of sides)walls.add(164.58+cos(-1.374)*s*5.61,-1647.5+sin(-1.374)*s*5.61,1.4,1.64,-1.374,5.33)
 add(164.58,-1647.5,gateway)
 let lastX=Infinity,lastZ=Infinity
 return (x,z)=>{
  if(hypot(x-lastX,z-lastZ)<8)return
  lastX=x;lastZ=z
  for(const cell of cells.values()){
   const d=hypot(x-cell.x,z-cell.z),mode=d<(cell.mode===0?206:173)?0:d<(cell.mode===1?404:375)?1:d<1110?2:-1
   if(cell.mode===mode)continue
   if(cell.mode!==-1)group.remove(cell.cache[cell.mode]!)
   if(mode!==-1){
    if(!cell.cache[mode]){
     const pen=new Pen()
     cell.items.forEach(draw=>draw(pen,mode))
     const baked=pen.finish()
     baked.name='北门沿线 · '+[cell.x,cell.z,mode].join('/')
     cell.cache[mode]=baked
    }
    group.add(cell.cache[mode]!)
   }
   cell.mode=mode
  }
 }
}
