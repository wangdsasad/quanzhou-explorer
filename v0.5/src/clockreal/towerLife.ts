import {PI,type Pen,type Pair} from '../geometry'
import {mixSeed} from '../shopPlan'
import {face,Home,Apartments,Shophouse,windowCount,type Tower} from './towerPlan'

// Each address is stable across level changes, even if another tile was
// built first. Everything here is batched into the existing 64 m tile.
const family=(b:Tower,side:number,col:number,row:number)=>
 mixSeed(b.seed^Math.imul(73+side,3343)^Math.imul(col+1,8699)^Math.imul(row+1,29363))
const linen=[0xadc1c1,0xebdfc1,0x557486,0xa76553,0x71878e,0xe6ded2,0x486476,0x859b88]
const enamel=[0xbebbb0,0xd2d5ce,0xc8c2b3,0xa8b2b1,0xbcb9a6]

export function balconyLife(p:Pen,b:Tower,side:number,col:number,row:number,x:number,y:number,w:number,d:number){
 const id=family(b,side,col,row)
 if(w<1.68||d<.41||b.step<2.57||id%10<4)return
 const u=(id&32?1:-1)*w*.295
 if(id%10<6){
  // Recessed drying rail; pairs of angled, folded cloths held at the top.
  const high=y+Math.min(2.22,b.step-.52),z=d*.61
  p.box(x,high,z,w*.85,.038,.037,0x61655d)
  for(const k of [-1,1]){
   p.box(x+k*w*.41,high,d*.297,.032,.037,z+.04,0x656a6a)
   const n=id>>>(k===1?5:10),h=.57+(n%8)*.056
   if(k===1&&n%3===0)continue
   const at=x+k*(.28+.055*(n%5)),tint=linen[n%8],size=.36+.046*(n%6)
   if(n&8){
    p.box(at,high-.435,z,.431,.593,.052,tint,.035*k,.085*k)
    for(const s of [-1,1])p.box(at+s*.256,high-.296,z,.179,.253,.046,tint,.035*k,.085*k,s*.39)
    p.box(at,high-.069,z,.034,.154,.036,0xa29979)
   }else{
    p.box(at,high-h*.5,z,size,h,.044,tint,.033*k,.085*k)
    p.box(at,high-.091,z+.037,size,.18,.046,tint)
   }
  }
 }else if(id%10<9){
  // Mounted planter above the parapet and irregular clusters of leaves.
  const z=d-.148
  p.box(x+u,y+.689,z,.764,.189,.238,id%2?0x92563d:0xa59076)
  for(let i=0;i<3;i++){
   const r=(id>>>(8+i*3))%5
   p.ball(x+u+(i-1)*.237,y+.88+.043*r,z,.207,.164+.036*r,.187,r%2?0x506c38:0x718242)
  }
 }else{
  const top=y+b.step-.244
  p.box(x,top-.118,d*.57,w,.074,d*1.09,linen[id>>>9&7],.21)
  p.box(x,top-.261,d*1.076,w,.168,.044,b.trim)
 }
}

function condenser(p:Pen,x:number,y:number,riser:number,id:number){
 const dir=Math.sign(riser-x),fan=x-dir*.116
 p.box(x,y,.216,.923,.573,.384,enamel[id%5])
 p.box(x,y-.322,.21,1.012,.055,.483,0x515955)
 p.cyl(fan,y,.416,.232,.232,.026,0x394345,12,PI/2)
 p.cyl(fan,y,.435,.071,.071,.022,0x919591,7,PI/2)
 for(let i=-1;i<=1;i++)p.box(fan,y+i*.098,.451,i?.39:.437,.019,.021,0x848e87)
 p.box(x+dir*.253,y+.087,.413,.14,.043,.021,id&8?0x3d6471:0x974c37)
 const edge=x+dir*.472
 p.line([edge,y-.102,.194],[riser,y-.18,.167],.035,0xbdb9a4,5)
 p.line([edge,y-.174,.239],[riser,y-.25,.203],.023,0x777974,5)
}

export function residentialDetails(p:Pen,b:Tower){
 if(b.outline||b.h<7.8||b.step<2.3||![Home,Apartments,Shophouse].includes(b.style))return
 const top=b.plain?b.h:b.top
 // Place equipment in the outside bay below the sill. Existing street
 // fronts keep all their authored windows, shutters, shop signs and doors.
 for(const side of b.existing?[2]:[0,2]){
  const f=face(b,side,b.inset),n=windowCount(f.w,b.style)
  if(f.w<6.1||n<2)continue
  const dir=family(b,side,0,0)&1?1:-1
  const riser=dir*(f.w*.5-.353)
  const low=Math.max(b.base-.29,b.shoulder)
  if(top-low<2.35)continue
  p.at(f.x,f.z,f.a)
  p.cyl(riser,(low+top)*.5,.152,.06,.06,top-low,0xa7a69d,6)
  p.line([riser,top-.21,.158],[riser,top-.21,-.066],.064,0x938f80,6)
  p.box(riser,low+.12,.146,.203,.265,.198,0x7d7e75)
  const max=Math.max(2,Math.min(6,Math.ceil(b.rows*.55)))
  let mounted=0
  for(let row=0;row<b.rows-1;row++){
   const y=b.base+b.step*row,id=family(b,side,1,row)
   if(y<b.shoulder-.01||y+b.step>top+.02)continue
   if(!(row%3))p.box(riser,y+.174,.135,.161,.081,.186,0x636b69)
   if(mounted>=max||id%10>=6)continue
   // Reserve the central balcony of three- and four-bay elevations.
   if(!b.plain&&n===2&&dir===1)continue
   condenser(p,riser-dir*.635,y+.404,riser,id);mounted++
  }
  if(b.existing||n<3||b.step<2.8)continue
  // Stone sills, short sun hoods and occasional security grilles on
  // the outer stack only. Keep the openings between the structural ribs.
  const bay=f.w/n,w=bay*(b.style===Apartments?.681:.545),u=-dir*(f.w-bay)*.5
  const h=b.step*(b.style===Apartments?.594:.536)
  for(let r=0;r<Math.min(5,b.rows-1);r++){
   const id=family(b,side,n-1,r),y=b.base+b.step*(r+.531)
   if(y-h*.5<b.shoulder||y+h*.5>top)continue
   p.box(u,y-h*.5-.094,.106,w+.276,.115,.272,b.frame)
   if(r<2&&id%4===1){
    for(let j=-2;j<=2;j++)p.box(u+j*w*.198,y,.199,.028,h+.088,.034,0x6f7773)
    for(const j of [-1,1])p.box(u,y+j*h*.31,.199,w+.104,.032,.042,0x737e78)
   }else if(id%5===2){
    p.box(u,y+h*.5+.131,.276,w+.32,.064,.586,id%3?0x71858a:0x965944,.24)
   }
  }
 }
}

export function parapet(p:Pen,b:Tower,ring:Pair[],close:boolean){
 for(let i=0;i<ring.length;i++){
  const [x,z]=ring[i],[u,v]=ring[(i+1)%ring.length],len=Math.hypot(u-x,v-z)
  if(len<.075)continue
  p.at((x+u)*.5,(z+v)*.5,Math.atan2(v-z,u-x))
  p.box(0,b.h+.153,0,len+.061,.348,.185,b.frame)
  if(close)p.box(0,b.h+.354,0,len+.094,.071,.237,b.trim)
 }
 if(!b.roofPad||b.h<10)return
 const [x,z,r]=b.roofPad,s=Math.min(1,r/7.6)
 const h=b.h,high=Math.min(2.64,h*.115)*Math.sqrt(s)
 p.at(x,z,b.a)
 p.box(-2.02*s,h+high*.5,0,4.28*s,high,4.69*s,b.color)
 p.box(-2.02*s,h+high,0,4.48*s,.133,4.92*s,b.frame)
 p.box(-2.02*s,h+high*.58,2.36*s,3.23*s,high*.53,.083,0x414d4d)
 if(s<.63)return
 const count=r>8?4:2
 p.box(3.24*s,h+.093,0,2.04*s,.195,count*1.84*s,0x666f6b)
 for(let i=0;i<count;i++){
  const z=(i-(count-1)*.5)*1.83*s
  p.box(3.24*s,h+.674,z,1.836*s,.986,1.62*s,0xbdbfbb)
  p.cyl(3.24*s,h+1.18,z,.56*s,.56*s,.06,0x404747,10)
  if(close){
   p.cyl(3.24*s,h+1.224,z,.112,.112,.055,0xa0a5a1,7)
   p.box(4.17*s,h+.683,z,.05,.622,1.31*s,0x788583)
  }
 }
 for(const dx of [.91,1.28]){
  p.box(dx*s,h+.194,0,.136,.225,s*8.8,0x959d9b)
  p.box((dx+2.24)*.5*s,h+.202,-3.96*s,(2.24-dx)*s,.208,.15,0x939691)
 }
 if(close)for(let i=-2;i<=2;i++)p.box(-2.02*s,h+high*(.58+i*.096),2.42*s,3.3*s,.046,.117,b.trim)
}
