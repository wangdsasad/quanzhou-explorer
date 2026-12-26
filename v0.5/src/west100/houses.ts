import * as T from 'three'
import {Pen,PI,min,hypot,atan2,cos,sin,lit,type Pair,type Bounds} from '../geometry'
import type {ArcadePlan} from '../arcadePlan'
import {face} from '../streetscape/materials'
import {pot,cascading} from '../streetscape/gardens'

type Style='brick'|'arch'|'gallery'|'timber'|'terrace'|'lime'|'oyster'
type House=[style:Style,bays:number,eave:number,variant:number]
/** Runs are in the survey's bay order. One dwelling may span several shops.
 *  A run's height is an eave height in metres, not the ridge height. */
export const designs:Record<string,House[]>={
 N06:[['gallery',2,7.64,1],['terrace',2,8.51,2]],
 N07:[['brick',2,7.38,2]],
 N08:[['lime',1,8.24,1],['gallery',2,7.79,0]],
 N09:[['oyster',1,6.91,2]],
 N10:[['lime',1,7.46,0],['brick',2,7.13,3],['timber',1,6.29,2],['oyster',1,7.39,1]],
 N11:[['terrace',2,8.86,1],['gallery',1,7.51,1],['brick',2,7.73,0]],
 S05:[['brick',2,7.93,1],['arch',1,7.94,0],['terrace',2,9.82,1]],
 S06:[['gallery',2,7.76,0],['lime',1,7.23,2],['brick',2,7.97,2]],
 S07:[['timber',1,6.08,0],['arch',1,7.92,1],['brick',1,7.49,3]],
 S08:[['gallery',1,7.24,0],['brick',1,7.48,2]],
 S09:[['oyster',1,6.63,0],['lime',1,8.37,2],['brick',1,7.71,1]],
 S10:[['terrace',1,9.97,3],['timber',1,6.37,1],['gallery',1,7.41,0]]
}
const cream=0xeadac0,lime=0xdacbb3,stone=0xc3ad96,iron=0x343e3b,earth=0xa5553b,wood=0x6f402b,teal=0x26443f
const tint=[0xfff4ef,0xeacdb4,0xffe5cb,0xfffdf9]
function extrusion(p:Pen,profile:Pair[],x:number,y:number,z:number,d:number,c:number,ry=0){
 const outline=new T.Shape()
 profile.forEach(([u,v],i)=>i?outline.lineTo(u,v):outline.moveTo(u,v))
 outline.closePath()
 const g=new T.ExtrudeGeometry(outline,{depth:d,bevelEnabled:false})
 p.primitive(g,x,y,z,1,1,1,c,0,ry);g.dispose()
}
function slope(p:Pen,x:number,w:number,d:number,h:number,rich:boolean,low:boolean,detail:number){
 const lip=low?.73:.42,run=d*.5+lip,rise=(low?.226:.294)*run,a=atan2(rise,run),len=hypot(run,rise)
 const n=Math.ceil(w/2.33),k=Math.ceil(len/2.54)
 for(const side of [-1,1]){
  const z=-d/2+side*run/2
  p.box(x,h+rise/2,z,w,.134,len,0xb25434,side*a)
  if(detail)for(let j=0;j<n;j++)for(let i=0;i<k;i++){
   const v=(i+.5)/k
   face(p,3,x+w*((j+.5)/n-.5),h+rise*v+.077,-d/2+side*run*(1-v),w/n+.002,len/k+.009,0xffe0c3,side===1?0:PI,a-PI/2)
  }
  p.box(x,h-.087,-d/2+side*run,w,.154,.137,wood)
  const left=x+side*(w/2-.052)
  extrusion(p,[[-d/2,0],[0,rise],[d/2,0]],left-.046,h,-d/2,.092,low?0x9d684a:stone,PI/2)
  if(detail)for(const q of [-1,1]){
   p.line([left,h+.064,-d/2+q*run],[left,h+rise+.062,-d/2],.085,0xd28559,5)
  }
 }
 p.box(x,h+rise+.084,-d/2,w,.18,.23,0xc0643c)
 if(!rich)return
 const ends=Math.round(w/.207)
 for(let i=0;i<ends;i++){
  const u=x+w*((i+.5)/ends-.5)
  p.cyl(u,h+.051,lip-.052,.084,.084,.242,0xcd673b,6,PI/2+a)
  if(i%2===0)p.box(u,h-.187,lip/2,.104,.13,lip+.085,0x82503b,a)
 }
 p.box(x,h-.219,.102,w,.152,.224,wood)
}
function panel(p:Pen,tile:number,x:number,y:number,z:number,w:number,h:number,color:number){
 const cols=Math.max(1,Math.round(w/(tile===1?4:2.02))),rows=Math.max(1,Math.round(h/(tile===1?4:1.96)))
 for(let i=0;i<cols;i++)for(let j=0;j<rows;j++)
  face(p,tile,x+w*((i+.5)/cols-.5),y+h*((j+.5)/rows-.5),z,w/cols,h/rows,color)
}
function windowBay(p:Pen,x:number,y:number,z:number,w:number,h:number,id:number,open:number,rich:boolean){
 const frame=id===4?teal:id===7?0x776d5b:0x4a3025
 p.box(x,y,z+.039,w+.111,h+.12,.121,0x3a3027)
 face(p,id,x,y,z+.106,w,h,id===5?0xfff5db:0xffffff)
 p.box(x,y-h/2-.061,z+.095,w+.274,.122,.292,stone)
 if(!rich)return
 for(const q of [-1,1])p.box(x+q*(w/2+.04),y,z+.116,.066,h+.097,.096,frame)
 if(!open)return
 for(const side of [-1,1]){
  const yaw=-side*open*(side===1?.72:1),width=w*.44
  const u=x+side*(w*.5+cos(yaw)*width*.5),v=z+.143+Math.abs(sin(yaw))*width*.5
  p.box(u,y,v,width+.045,h,.074,teal,0,yaw)
  for(const sign of [-1,1]){
   const a=yaw+(sign===1?0:PI)
   face(p,8,u+.041*sin(a),y,v+.041*cos(a),width-.021,h-.072,0xf5f8f1,a)
  }
 }
}
function railing(p:Pen,x:number,y:number,z:number,w:number,turned:boolean,rich:boolean){
 if(turned){
  p.box(x,y+.079,z,w,.125,.23,stone)
  p.sign(x,y+.479,z,w-.04,.726,126)
  p.box(x,y+.874,z,w,.111,.254,cream)
  return
 }
 for(const h of [.093,.791,.957])p.box(x,y+h,z,w,h===.957?.056:.035,.055,iron)
 const n=Math.round(w/(rich?.174:.326))
 for(let i=0;i<=n;i++){
  const a=x+(i/n-.5)*w
  p.box(a,y+.492,z,i%4?.023:.048,.937,.035,iron)
  if(rich&&!(i%4))p.box(a,y+.74,z,.079,.098,.079,0x70563c)
 }
}
function arch(p:Pen,x:number,h:number,w:number,rich:boolean){
 const half=w/2-.304,crown:Pair[]=[[-half,0]],border:Pair[]=[]
 for(let i=0;i<=18;i++){
  const t=i/9-1,yy=.663*(Math.sqrt(1-.89*t*t)-1)-.49
  border.push([half*t,yy])
 }
 extrusion(p,[...crown,...border,[half,0]],x,h,-.313,.52,lime)
 const shape:Pair[]=[[-w/2,0],[-w/2,.29],[-w*.394,.29],[-w*.394,.53],[-w*.277,.53],[-w*.185,.679]]
 for(let j=0;j<=16;j++)shape.push([-w*.185*cos(j*PI/16),.679+.667*sin(j*PI/16)])
 shape.push([w*.277,.53],[w*.394,.53],[w*.394,.29],[w/2,.29],[w/2,0])
 extrusion(p,shape,x,h,-.108,.289,cream)
 if(rich)for(const chain of [border,shape]){
  for(let j=1;j<chain.length;j++){
   const [a,b]=chain[j-1],[u,v]=chain[j]
   p.line([x+a,h+b,.208],[x+u,h+v,.208],.056,0xceba9f,6)
  }
 }
 p.box(x,h-.017,.128,w+.036,.132,.356,0xe3cfb1)
}
function balcony(p:Pen,x:number,w:number,h:number,span:number,count:number,v:number,arched:boolean,rich:boolean,seed:number){
 const y=4.116,red=!arched&&v===0
 p.box(x,h-.13,-.41,w,.26,1.28,red?wood:stone)
 p.box(x,y-.143,-.296,w,.305,1.32,cream)
 p.box(x,y-.242,.32,w,.052,.13,stone)
 for(let j=0;j<=count;j++){
  const u=x+(j-count/2)*span
  p.box(u+(j===0?.156:j===count?-.156:0),h/2+y/2,-.344,.316,h-y,1.085,red?earth:lime)
 }
 for(let j=0;j<count;j++){
  const u=x+(j+.5-count/2)*span,inner=span-.556
  windowBay(p,u,5.398,-.921,span*.47,2.41,arched?6:v===1?5:4,0,rich)
  railing(p,u,y,.182,inner,!arched&&v===0,rich)
  if(!rich)continue
  const side=(v+j)%2===0?1:-1
  pot(p,u+side*(inner*.5-.377),y+.02,-.188,.88,'fern',seed+13)
  if(arched||!j&&v===1){
   cascading(p,u-side*(inner*.5-.367),5.072,.251,arched?1.17:.81,seed+j)
  }
  if(arched||j===0){
   p.cyl(u,h-.82,-.24,.013,.013,1.316,iron,5)
   p.cyl(u,h-1.422,-.24,.067,.154,.148,iron,8)
   p.ball(u,h-1.539,-.24,.105,.127,.105,0xffdf9b,0,lit)
  }
 }
 if(arched)arch(p,x,h,w,rich)
}
import {footageForBuilding} from '../../expansion/footage'
import {footageColor} from '../footageFacade'
function renderHouse(p:Pen,row:ArcadePlan,x:number,w:number,house:House,lod:number,seed:number,H:number){
 const shot=footageForBuilding('front:'+row.front.code)
 const [style,count,h,v]=house,d=row.house[3],span=w/count,rich=lod===2
 const arched=style==='arch',gallery=style==='gallery',low=style==='timber',tower=style==='terrace',brick=style==='brick',mix=style==='oyster'
 const flat=arched||tower||style==='lime',recess=arched||gallery?.93:0
 const tile=brick||tower&&v===1?0:low?11:mix?2:1
 const fill=tile===0?earth:tile===11?wood:tile===2?0xb39478:lime
 p.box(x,(h+H)/2,-(d+recess)/2,w-.006,h-H,d-recess,fill)
 if(flat){
  p.box(x,h,-d/2,w-.009,.154,d,0x9e9182)
  if(!arched){
   p.box(x,h+.186,.03,w,.478,.313,lime)
   p.box(x,h+.457,.043,w,.113,.392,cream)
   p.box(x,h-.197,.045,w,.177,.36,cream)
   if(tower&&lod){
    const n=Math.round(w/.94)
    for(let j=0;j<n;j++)face(p,9,x+((j+.5)/n-.5)*w,h+.181,.193,w/n-.026,.399,0xf0d3bc)
   }
  }
 }else slope(p,x,w,d,h,rich,low,lod)
 if(!lod){
  if(recess)p.box(x,(H+h)/2,-.414,w,h-H,.911,fill)
  return
 }
 panel(p,tile,x,(H+h)/2,.01-recess,w-.024,h-H-.021,shot?footageColor(shot,'wall',tint[v]):tint[v])
 p.box(x,H+.118,.06,w,.214,.359,low?wood:cream)
 if(arched||gallery)balcony(p,x,w,h,span,count,v,arched,rich,seed)
 else for(let j=0;j<count;j++){
  const u=x+span*(j+.5-count/2)
  if(brick){
   const y=H+(h-H)*.528,ht=(h-H)*.564
   for(const s of [-1,1])p.box(u,y+s*(ht/2+.13),.073,span,.136,.153,s>0?lime:cream)
   const wide=span>3.62
   for(const side of [-1,1]){
    const open=side===((v+j)%2===0?-1:1)&&wide
    windowBay(p,u+side*span*.221,y,.037,span*(wide?.263:.28),ht,open?5:v===1?6:4,open?1.14:0,rich)
   }
   face(p,9,u,4.303,.035,.72,.41)
   if(rich&&wide&&v===3)face(p,9,u+span*.418,y,.034,.46,.64)
  }else if(low){
   for(let k=-1;k<=1;k++)windowBay(p,u+k*span*.265,(h+H)/2,.017,span*.225,h-H-1.03,k===0&&v?5:6,0,rich)
   p.box(u,H+.23,.186,span,.15,.49,wood)
   if(rich)for(const s of [-1,1])p.box(u+s*span*.445,(H+h)*.5,.086,.152,h-H,.24,0x5e3622)
  }else if(mix){
   const m=(h+H)*.5+.115
   windowBay(p,u,m,.035,span*.43,h-H-1.227,v?4:6,0,rich)
   for(const s of [-1,1])p.box(u+s*span*.451,(H+h)*.5,.092,.146,h-H,.186,stone)
  }else{
   const tall=h>9,floors=shot?.params.floors?Math.max(1,Number(shot.params.floors.value)-1):tall?2:1
   for(let j=0;j<floors;j++){
    const base=4.057+(h-4.16)*j/floors,ph=(h-4.16)/floors
    const width=span*(tower?.591:.497)
    windowBay(p,u,base+ph*.439,.029,width,ph*.637,tower?7:v===1?4:5,0,rich)
    if(j===0&&(!tower||v!==1)){
     p.box(u,base+.043,.353,width+.42,.128,.901,stone)
     railing(p,u,base+.107,.742,width+.342,false,rich)
     for(const side of [-1,1])p.box(u+side*(width/2+.171),base+1.061,.372,.059,.049,.745,iron)
     if(rich){
      pot(p,u-width*.34,base+.12,.401,.66,'sansevieria',seed)
      if(v===2)cascading(p,u+width*.316,base+1.02,.752,.73,seed)
     }
    }
    if(j)p.box(u,base,.119,span,.136,.286,cream)
   }
  }
 }
 for(const side of [-1,1]){
  const edge=x+side*(w/2-.093)
  p.box(edge,(H+h)*.5,.073,.179,h-H,.157,low?wood:brick?0xb27355:stone)
  if(rich&&side===1&&v%2===1&&!arched){
   p.cyl(edge,(H+h)*.5,.198,.051,.051,h-H,0x988879,7)
   for(let k=1;k<=2;k++)p.cyl(edge,H+(h-H)*k/3,.198,.064,.064,.075,iron,7)
  }
 }
}
// At a lane mouth the end of the building, including the side of the
// arcade, can occupy more screen space than its front.
function sideWall(p:Pen,row:ArcadePlan,layout:House[],lod:number,H:number){
 const code=row.front.code
 const side=code==='S06'||code==='N11'?1:code==='S07'||code==='N09'?-1:0
 if(!side)return
 const [, ,w,d,a]=row.house, [style,,top,v]=layout[side===1?layout.length-1:0]
 const origin=p.point(0,0),length=d-row.front.inset
 p.at(...p.point(side*w/2,-d/2),a-side*PI/2)
 const y=(H+top)/2,rich=lod===2
 panel(p,1,0,y,.008,d-.01,top-H,style==='timber'?0xf5e7d4:0xebdfcd)
 p.box(0,H+.094,.056,d,.15,.126,stone)
 for(let j=-1;j<=1;j++){
  const x=j*d*.277
  if(Math.abs(j)===1&&code==='S07'){
   face(p,9,x,y,.022,.77,.53)
   continue
  }
  windowBay(p,x,y,.023,code==='S07'?1.055:1.37,min(1.67,top-H-.86),v===2?4:6,0,rich)
 }
 if(code!=='N09'){
  const u=side*row.front.inset/2
  panel(p,1,u,2.297,.011,length-.067,2.958,0xe3d3bb)
  panel(p,2,u,.409,.015,length-.065,.814,0xbfac97)
  p.box(u,.832,.026,length,.074,.103,stone)
  if(rich)for(const j of [-1,1])face(p,9,u+j*length*.318,2.84,.027,.94,.537)
 }
 if(rich){
  const pos=side*(row.front.inset+.236-d/2)
  p.cyl(pos,top/2,.108,.062,.065,top,0x9d9281,8)
  for(let i=1;i<top;i+=1.57)p.cyl(pos,i,.108,.073,.073,.076,iron,8)
 }
 p.at(...origin,a)
}
type Threshold={x:number,z:number,s:number,kind:'sansevieria'|'fern'}
// The ground props and camera blockers are laid out from the same runs
// as the visible storeys, once per survey. Streaming never adds collisions.
function lots(row:ArcadePlan,visit:(house:House,x:number,w:number,seed:number,pots:Threshold[])=>void){
 const layout=designs[row.front.code]
 if(!layout)return false
 const w=row.house[2],bays=row.bays.length
 if(layout.reduce((sum,a)=>sum+a[1],0)!==bays)throw Error('West Street bay count '+row.front.code)
 let first=0
 for(const house of layout){
  const [style,n,,v]=house,x=w*((first+n/2)/bays-.5),width=n*w/bays,pots:Threshold[]=[]
  if(row.front.inset<1&&row.front.code!=='N09'){
   if(style==='timber'||v===0||v===3)pots.push({x:x+width/2-.374,z:.312,s:.89,kind:v%2?'sansevieria':'fern'})
   if(style==='brick'&&v===3)pots.push({x:x-width/2+.412,z:.361,s:1.054,kind:'fern'})
  }
  visit(house,x,width,row.house[5]*1543+first*97,pots)
  first+=n
 }
 return true
}
export function envelope(row:ArcadePlan,walls:Bounds,upper:Bounds){
 const [x,z,,d,a]=row.house,local=new Pen().at(x,z,a)
 return lots(row,([style,,h],u,w,_,pots)=>{
  const height=h+(style==='arch'?1.35:style==='lime'||style==='terrace'?.52:1.39)
  upper.add(...local.point(u,0),w,d,a,height)
  for(const b of pots)walls.add(...local.point(b.x,d/2+b.z),.38*b.s,.38*b.s,a,.58*b.s)
 })
}
export function upperStoreys(p:Pen,row:ArcadePlan,lod:number,H:number){
 const made=lots(row,(house,x,w,seed,pots)=>{
  renderHouse(p,row,x,w,house,lod,seed,H)
  if(lod===2)for(const b of pots){
   p.shade(b.x,b.z,b.s*.96,b.s*.79)
   pot(p,b.x,.03,b.z,b.s,b.kind,seed+2)
  }
 })
 if(made&&lod)sideWall(p,row,designs[row.front.code],lod,H)
 return made
}
