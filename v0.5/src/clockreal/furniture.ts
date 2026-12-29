import * as T from 'three'
import {Pen,cos,sin,PI,clamp} from '../geometry'
import {mixSeed,type Panel} from '../shopPlan'
import type {StreetBuilding} from '../streets'
import {terrainY} from '../terrain/height'
import {spray} from '../streetscape/materials'
import {inXinhua} from '../infillRoads'
import {manhole,treeFoot} from './verge'
import {trimOpening,finishOf} from './shopFinish'
import type {Lamp} from './lamps'
import type {Span} from './pavement'
import {shoulder} from '../roads/section'

export type Opening={x:number,z:number,a:number,width:number,high:number,base:number,tile:Panel}
export type Front={x:number,z:number,b:StreetBuilding}
export type Plant={x:number,z:number,y:number,seed:number,a:number,overstory?:number}
export type Constraints={
 clear:(x:number,z:number,pad:number,own:Span)=>boolean
 occupied:(x:number,z:number,r:number)=>boolean
}
type Warm=T.MeshBasicMaterial
const palette=[0x49594b,0x893c2c,0x375157,0x74533d,0x745b41,0x7c644c]
const stones=[0xb4aa97,0xbdb19e,0xabaa9f,0xaaa399,0xbcb5a4]
const seedOf=(x:number,z:number)=>mixSeed(Math.round(x*100)*911+Math.round(z*100))
const sameLevel=(x:number,z:number,a:number,width:number)=>Math.abs(terrainY(x+cos(a)*width*.5,z+sin(a)*width*.5)-terrainY(x-cos(a)*width*.5,z-sin(a)*width*.5))<.23
export function shopDetail(p:Pen,o:Opening,warm:Warm,lights:Lamp[]){
 const {x,z,a,width:w,base,high:h,tile}=o
 if(w<1.28||w>9.5||h<1.55||h>4.61||!sameLevel(x,z,a,w))return
 const seed=seedOf(x,z),tone=palette[seed%palette.length],kind=finishOf(tile)
 if(kind==='wall')return
 const y=terrainY(x,z)+base
 p.at(x,z,a,y)
 trimOpening(p,tile,w,h,0,tone)
 if(kind==='shutter')return
 if(seed%4===1&&w>2.15){
  p.box(0,h-.04,.247,w-.035,.065,.531,0x50463c)
  p.box(0,h-.087,.381,w*.72,.032,.069,0xffffff,0,0,0,warm)
  lights.push({x:x-.52*sin(a),z:z+.52*cos(a),ground:y,h:y+h-.132,color:seed%3===1?0xffd6a6:0xffb678,power:16+seed%7})
 }
}

// Decorations use only the opaque portions of retained, inferred rectangles.
// Preserve original sign slots, door positions and all observed overrides.
export function homeDetail(p:Pen,{x,z,b}:Front,warm:Warm,lights:Lamp[]){
 const a=-b.yaw,w=b.w,seed=seedOf(x,z),y=terrainY(x,z)
 if(w<3.6||b.h<3.6||!sameLevel(x,z,a,w))return
 const shop=/retail|commercial|shop|商|店/.test(b.kind),mill=/industrial|warehouse|factory|厂|仓/.test(b.kind)
 const trim=palette[seed%palette.length],side=seed%2?1:-1
 const level=clamp(b.h/Math.max(1,b.floors),2.86,4.1)
 const end=Math.min(13,b.h-.19),edge=side*(w*.5-.174)
 p.at(x,z,a,y)
 if(seed%4!==0){
  p.cyl(edge,end/2,.227,.053,.053,end,0x827f72,7)
  for(let i=.58;i<end;i+=2.96){
   p.box(edge,i,.123,.086,.05,.26,0x565248)
   p.cyl(edge,i,.227,.066,.066,.061,0x67655b,7)
  }
  p.line([edge,.32,.227],[edge,.168,.411],.056,0x686658,7)
 }
 if(mill){
  p.box(0,Math.min(b.h-.22,4.63),.414,Math.min(w-.3,5.34),.112,.823,0x556566,.127)
  return
 }
 if(shop){
  const cap=Math.min(3.89,level-.066),span=Math.min(w-.24,12.4)
  if(cap>3&&seed%3!==2){
   p.box(0,cap,.531,span,.083,1.049,trim,.147)
   p.box(0,cap-.149,1.041,span,.181,.033,trim)
   for(const s of [-1,1])p.line([s*span*.41,cap+.411,.037],[s*span*.41,cap-.05,.973],.016,0x413f38)
   p.box(0,cap-.09,.52,span*.67,.031,.072,0xffffff,0,0,0,warm)
   lights.push({x:x-sin(a)*.69,z:z+cos(a)*.69,ground:y,h:y+cap-.22,color:seed%4===1?0xffedd0:0xffc48a,power:19+seed%8})
  }
 }
 // Avoid entrance height. HVAC, drains and sill pots vary by building.
 if(b.floors>=2&&b.h>=5.67&&seed%5<3){
  const cx=-side*(w*.5-.74),cy=level+.42
  p.box(cx,cy,.351,.841,.513,.362,0xccc8b7)
  p.box(cx-.088,cy,.539,.517,.429,.018,0x64665f)
  for(let i=-3;i<=3;i++)p.box(cx-.088,cy+i*.056,.563,.544,.019,.036,0xb6b7ac)
  for(const s of [-1,1])p.box(cx+s*.31,cy-.299,.27,.045,.052,.585,0x514839)
  p.line([cx+.371,cy,.295],[cx+.46,cy+.45,.125],.026,0xded6b8)
 }
 if(!shop&&b.floors>=2&&seed%3===2){
  const u=side*w*.215,v=level+.71
  p.box(u,v,.314,.926,.216,.346,0x98583b)
  p.box(u,v+.114,.314,.956,.053,.369,0xc07e57)
  for(let i=-3;i<=3;i++)spray(p,i%2?1:3,u+i*.129,v+.25,.348,.41,.39+(i*i%4)*.048,i,-.31,i*.81)
 }
}
function pole(p:Pen,x:number,z:number,ground:number,a:number,side:number,urban:boolean,warm:Warm,lights:Lamp[]){
 const h=urban?7.33:5.9,metal=urban?0x525d57:0x646862
 p.at(x,z,a,ground)
 p.cyl(0,h*.5,0,.047,.102,h,metal,8)
 p.cyl(0,.31,0,.136,.175,.62,0x65675f,8)
 p.cyl(0,.649,0,.14,.14,.055,0xaaa182,8)
 p.line([0,h-.03,0],[0,h+.21,-1.17*side],.044,metal)
 p.line([0,h-.61,0],[0,h+.128,-.791*side],.023,metal)
 p.box(0,h+.218,-1.312*side,.39,.133,.851,metal,.035*side)
 p.box(0,h+.146,-1.312*side,.325,.041,.661,0xffffff,0,0,0,warm)
 const nx=-sin(a)*side,nz=cos(a)*side
 lights.push({x:x-1.312*nx,z:z-1.312*nz,h:ground+h+.09,ground,color:urban?(seedOf(x,z)%3?0xffd395:0xffedd0):0xffc687,power:urban?76:54,aim:[-nx*2.47,-nz*2.47]})
 p.lightPool(0,-side*1.87,8,8.7,.042)
}

export function roadDetail(p:Pen,row:Span,guard:Constraints,warm:Warm,lights:Lamp[],plants:Plant[],roadOnly=false){
 const {x,z,c,s,length,half,urban,walk}=row
 if(walk||length<1.2||half<1.6||half>16)return
 const seed=seedOf(x,z),a=Math.atan2(s,c),wide=half>=4.42
 const line=(d:number,v:number)=>({x:x+c*d-s*v,z:z+s*d+c*v})
 const stepCount=Math.ceil(length/1.485),step=length/stepCount
 // On rural roads retain grass verges. Only broad streets receive tactile
 // strips, drains and a kerb. The curb is broken at every protected access.
 if(urban&&half>=2.27&&row.deck?.section.family!=='express')for(const side of [-1,1]){
  for(let i=0;i<stepCount;i++){
   const along=(i+.5)*step-length*.5,off=(half+.126)*side
   const at=row.from+length*.5+along
   if(row.deck&&!row.deck.open.some(([lo,hi])=>at>=lo&&at<hi))continue
   const q=line(along,off)
   if(!guard.clear(q.x,q.z,.51,row))continue
   const lo=line(along-step*.5,off),hi=line(along+step*.5,off)
   const h0=terrainY(lo.x,lo.z),h1=terrainY(hi.x,hi.z)
   if(Math.abs(h1-h0)>step*.175)continue
   const grade=Math.atan2(h1-h0,step),n=Math.hypot(h1-h0,step)
   p.at(q.x,q.z,a,(h0+h1)*.5)
   p.box(0,.041,0,n-.009,.112,.217,stones[(seed+i)%5],0,0,grade)
   p.box(0,.099,-side*.065,n-.011,.012,.052,0xc5bdad,0,0,grade)
   if((i+seed)%13===4&&wide){
    p.box(0,.026,-side*.325,.614,.021,.297,0x4b5150,0,0,grade)
    for(let j=-3;j<=3;j++)p.box(j*.076,.04+j*.076*Math.tan(grade),-side*.325,.033,.012,.232,0x232827,0,0,grade)
   }
   if(!wide)continue
   // The trial has one continuous tactile course on its clipped sidewalk.
   if(import.meta.env.VITE_REAL_WORLD==='on'&&Math.abs(half-6.85)<.02){
    const edge=line(along,half)
    if(inXinhua(edge.x,edge.z))continue
   }
   const back=line(along,side*(half+1.35))
   if(!guard.clear(back.x,back.z,.46,row)||Math.abs(terrainY(back.x,back.z)-(h0+h1)*.5)>.097)continue
   p.box(0,.042,side*.733,n-.014,.082,1.22,0xa7a49a,0,0,grade)
   p.box(0,.089,side*.827,n-.025,.017,.322,0xc4a568,0,0,grade)
   for(let j=-1;j<=1;j++)p.box(0,.103,side*(.827+j*.087),n-.094,.014,.026,0xd2b36e,0,0,grade)
  }
 }
 if(urban&&row.kind===1&&half>=2.5&&length>=10.2&&seed%3===1){
  const q=line(((seed%19)/31-.32)*length,(seed%2?1:-1)*Math.min(half-1.12,2.41))
  if(guard.clear(q.x,q.z,.61,row))manhole(p,q.x,q.z,a,row.top??0)
 }
 if(roadOnly||half<2.14||length<6.8||row.deck&&row.deck.section.side!=='none')return
 const lampSide=seed%2?1:-1
 for(let slot=0;slot<3;slot++){
  const light=slot===0
  if(light&&row.deck)continue
  if(slot===2&&(!urban||!wide||length<13))continue
  if(light&&(!urban&&seed%4||length<11.8)||!light&&half<2.32)continue
  const side=slot===1?-lampSide:lampSide
  const n=light||slot===2?1:urban&&wide&&length>=26?3:length>=21&&urban?2:1
  for(let i=0;i<n;i++){
   const d=(light?.128:slot===2?-.3:(i+.39)/n-.5)*length
   const station=row.from+length*.5+d
   if(row.deck&&!row.deck.open.some(([lo,hi])=>station-1.26>=lo&&station+1.26<=hi))continue
   const at=line(d,(half+(row.deck?shoulder.garden:light?.604:wide?1.926:1.181))*side)
   const radius=light?.59:wide&&urban?1.39:1.14
   if(guard.occupied(at.x,at.z,light?6.7:4.26)||!guard.clear(at.x,at.z,radius,row))continue
   const h=terrainY(at.x,at.z)
   if(Math.abs(h-terrainY(at.x-s*side*radius,at.z+c*side*radius))>.121||!sameLevel(at.x,at.z,a,1.64))continue
   if(light)pole(p,at.x,at.z,h,a,side,urban,warm,lights)
   else{
    const local=seedOf(at.x,at.z)
    plants.push({x:at.x,z:at.z,y:h+(urban?.125:0),seed:local,a:a+(seed%29)*.174})
    p.at(at.x,at.z,a,h)
    const span=wide?2.46:1.71
    if(urban){
     p.box(0,.063,0,span,.125,1.089,stones[local%5])
     p.box(0,.132,0,span-.176,.025,.923,0x493b2c)
    }
    treeFoot(p,local,urban?.145:.01,span-.18,.923,urban||local%3===0)
    p.shade(0,0,2.96,2.58,.038)
   }
  }
 }
}
