import * as T from 'three'
import {Pen,lit,random,type V} from '../geometry'

// Local game scenery only. All footprints use the same reference frame as
// the shelter. The way through the gate (13,9) ends in front of the hall.
type Block=[x:number,z:number,width:number,depth:number,height:number]
export const courtHouses:Block[]=[
 [-11,13,11.4,7.4,3.85],[2,23,9.4,6.6,3.46],
 [25,17,10.8,7,3.75],[13,28,10,6,4.18]
]
const trees:V[]=[[-17.8,4,5.4],[-4,7.6,6.25],[5.6,13.4,5.1],
 [-11.7,25,5.7],[19.5,4,5.5],[29,7.5,6.2],[22.5,26.3,5.7]]
const beds:Block[]=[[-9,3.6,6.6,1.25,.63],[6.8,9,4.9,1.18,.68],[19.2,9,4.9,1.18,.68]]
const posts=[10.45,15.55]
export const courtObstacles:Block[]=[
 ...courtHouses,...beds,
 ...posts.map((x):Block=>[x,9,1.02,1.02,4.2]),
 ...trees.map(([x,z,h]):Block=>[x,z,1.18,1.18,h*.62])
]

const ivory=0xf0dfbd,stone=0xaaa99e,slate=0x525859,wood=0x702f23,deep=0x46271f
const red=0xc63023,bronze=0xce9236
const face=new T.PlaneGeometry()
const plaques=new Map<string,T.MeshBasicMaterial>()
function inscription(name:string){
 const old=plaques.get(name)
 if(old)return old
 const canvas=document.createElement('canvas')
 canvas.width=512;canvas.height=128
 const g=canvas.getContext('2d')!
 g.fillStyle='#163e3c';g.fillRect(0,0,512,128)
 g.strokeStyle='#d5aa5d';g.lineWidth=4;g.strokeRect(5,5,502,118)
 g.lineWidth=1.5;g.strokeRect(12,12,488,104)
 g.fillStyle='#ffdf8a'
 g.textBaseline='middle';g.textAlign='center'
 g.font='bold 84px KaiTi, STKaiti, "Microsoft YaHei", sans-serif'
 g.fillText([...name].join(' '),256,68,388)
 for(const x of [34,478]){
  g.beginPath();g.moveTo(x-9,64);g.lineTo(x,48);g.lineTo(x+9,64);g.lineTo(x,80);g.fill()
 }
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 // Stations stream in and out. Reuse one small texture per named gateway.
 const material=new T.MeshBasicMaterial({map})
 plaques.set(name,material)
 return material
}

// Rounded apron with no outgoing road. A pale stone path leads from the
// waiting area around the end of the screen and straight under the arch.
const courtShape=new T.Shape()
courtShape.moveTo(-10,1)
courtShape.lineTo(14,1)
courtShape.absarc(14,8.7,7.7,-Math.PI/2,Math.PI/2,false)
courtShape.lineTo(-10,16.4)
courtShape.absarc(-10,8.7,7.7,Math.PI/2,Math.PI*1.5,false)
courtShape.closePath()
const apron=new T.ShapeGeometry(courtShape,14)
function ground(p:Pen){
 // The rotated shape's Y axis points towards the road (-Z).
 p.primitive(apron,0,.006,0,1,1,1,0x71797b,-Math.PI/2)
 for(const i of [-1,1]){
  for(let j=0;j<7;j++)p.box(2+(j-3)*3.5,.009,-8.7+4.8*i,1.8,.006,.105,ivory)
  for(let j=0;j<6;j++){
   const a=(j+.5)*Math.PI/6
   p.box(2+i*(12+4.8*Math.sin(a)),.009,-8.7+4.8*Math.cos(a),1.25,.006,.105,ivory,0,i*a)
  }
 }
 p.box(1.5,.01,-3.8,13.8,.008,.14,0xf0bb4f)
 p.box(6.8,.006,-1.8,16.2,.017,3.55,0xb5afa1)
 p.box(13,.005,12.45,3.8,.015,25.5,0xa19987)
 for(let i=0;i<9;i++)p.box(-.4+1.8*i,.014,-1.8,1.77,.007,3.32,i%2?0xd2cabc:0xccc4b6)
 for(let i=0;i<20;i++)for(const side of [-1,1]){
  p.box(13+side*.86,.013,.6+1.24*i,1.69,.009,1.21,[0xd6cbbc,0xc9bfb0,0xddd3c3][(i+side+3)%3])
 }
 // Lateral paths to the neighbouring homes.
 for(const [x,z,w,d] of [[-11,4,2.45,11],[2,9.6,2.5,18],[25,8,2.6,11],[19.6,11.85,12.9,2.15],[7.4,16.4,11.2,2.12]]){
  p.box(x,.002,z,w,.013,d,0xc4b7a3)
 }
}

// Red pantiles, light cornice and a split, upturned swallowtail ridge.
function roof(p:Pen,x:number,z:number,y:number,w:number,d:number,rise:number,tile:number){
 const run=d/2,slope=Math.atan2(rise,run),span=Math.hypot(run,rise),high=y+rise
 for(const s of [-1,1]){
  p.box(x,y+rise/2,z+s*run/2,w,.17,span,tile,s*slope)
  p.box(x,y-.045,z+s*run,w+.07,.19,.13,ivory)
  p.box(x,y-.19,z+s*(run-.065),w,.14,.19,deep)
  const rows=Math.round(w/.38)
  for(let i=0;i<=rows;i++){
   const u=x+(i/rows-.5)*(w-.12)
   p.line([u,high+.09,z],[u,y+.085,z+s*run],.054,i%5===0?0xdc8657:0xb55a3a,6)
  }
  for(const k of [-1,1]){
   const u=x+k*(w*.5-.09)
   p.box(u,y+rise/2+.11,z+s*run/2,.22,.17,span,ivory,s*slope)
  }
 }
 p.box(x,high+.105,z,w-.12,.29,.39,ivory)
 p.box(x,high+.29,z,w-.08,.13,.42,0x993923)
 for(const k of [-1,1]){
  const end=x+k*(w/2-.12)
  const a:V=[end-k*.96,high+.24,z],b:V=[end-k*.24,high+.56,z]
  p.line(a,b,.2,ivory,7,.93)
  for(const s of [-1,1]){
   const c:V=[end+k*.24,high+.95,z+s*.24]
   p.line(b,c,.13,0xa7432b,7,.69)
   p.line(c,[end+k*.45,high+1.4,z+s*.44],.098,0xb84f30,6,.09)
  }
 }
}
function lantern(p:Pen,x:number,y:number,z:number){
 p.cyl(x,y+.39,z,.022,.022,.46,deep,6)
 p.ball(x,y,z,.24,.31,.24,red,1)
 for(const dy of [-.27,.27])p.cyl(x,y+dy,z,.146,.146,.082,bronze)
 p.cyl(x,y-.42,z,.046,.028,.25,red,6)
}
function gate(p:Pen,name:string,color:number){
 for(const x of posts){
  p.box(x,.16,9,1,.32,1,slate)
  p.box(x,.45,9,.78,.29,.78,stone)
  p.box(x,2.27,9,.58,3.55,.58,ivory)
  p.box(x,2.24,8.692,.32,2.9,.044,0x9b3728)
  for(const [y,w] of [[.68,.75],[3.6,.8],[3.82,1.1],[4.05,1.32]]){
   p.box(x,y,9,w,.16,w*.88,stone)
  }
  lantern(p,x,3.14,8.33)
 }
 p.box(13,4.06,9,7.4,.47,1.12,wood)
 p.box(13,4.62,9,6.6,.75,1.54,color)
 for(let i=-4;i<=4;i++){
  p.box(13+i*.77,4.85,9,.3,.21,2.58,wood)
  p.box(13+i*.77,4.7,9,.23,.14,2.18,ivory)
 }
 const plaque=inscription(name)
 for(const s of [-1,1]){
  p.box(13,4.27,9+s*.84,3.78,1,.19,bronze)
  p.primitive(face,13,4.27,9+s*.957,3.64,.91,1,0xffffff,0,s<0?Math.PI:0,0,plaque)
 }
 roof(p,13,9,5.08,8.12,3.02,.88,0xb24c32)
 p.shade(13,9,7.9,2.65)
}

function home(p:Pen,[x,z,w,d,h]:Block,brick:number,tile:number,trim:number,festive:boolean){
 const front=z-d/2
 p.box(x,h/2,z,w,h,d,brick)
 p.box(x,.32,z,w+.1,.64,d+.09,stone)
 p.box(x,h-.32,z,w+.15,.32,d+.12,ivory)
 for(const k of [-1,1])p.box(x+k*(w/2-.15),h/2,z,.32,h,d+.09,ivory)
 // Exposed horizontal brick courses alternating with granite bands.
 for(let i=0;i<9;i++)p.box(x,.79+i*.27,front-.017,w-.63,.03,.04,0xd69a75)
 for(const side of [-1,1]){
  const u=x+side*w*.305
  p.box(u,1.79,front-.07,1.8,1.86,.15,ivory)
  p.box(u,1.79,front-.17,1.57,1.61,.09,trim)
  p.box(u,1.79,front-.24,1.31,1.41,.08,0x364642)
  for(const k of [-1,0,1]){
   p.box(u+k*.33,1.79,front-.3,.055,1.44,.06,ivory)
   p.box(u,1.79+k*.36,front-.31,1.38,.051,.064,ivory)
  }
  p.box(u,.86,front-.23,1.97,.15,.48,stone)
  p.box(x+side*1.04,1.42,front-.1,.23,2.84,.25,ivory)
  p.box(x+side*.45,1.35,front-.08,.875,2.7,.15,wood)
  for(const dy of [.66,1.95])p.box(x+side*.45,dy,front-.18,.68,.97,.08,deep)
  p.ball(x+side*.21,1.31,front-.245,.077,.077,.072,bronze)
  if(festive)lantern(p,x+side*1.57,2.41,front-.61)
 }
 p.box(x,2.85,front-.21,2.88,.25,.58,ivory)
 p.box(x,3.09,front-.36,3.38,.18,1.1,trim,-.2)
 p.box(x,2.86,front-.55,1.24,.14,.06,bronze,0,0,0,lit)
 const rise=d*.235
 // Stepped masonry closes the gable ends beneath the tiled roof.
 for(let i=0;i<8;i++)p.box(x,h+i*rise/8,z,w,rise/7,d*(1-i/8),brick)
 roof(p,x,z,h+.03,w+1.12,d+1.26,rise,tile)
 p.shade(x,z,w+.8,d+.75)
}

export function villageCourt(p:Pen,name:string,index:number){
 const rnd=random(index+731)
 const trim=[0x226052,0x24495b,0x893a2d,0x36504b][index%4]
 ground(p)
 gate(p,name,trim)
 courtHouses.forEach((h,i)=>home(p,h,[0xbd5d42,0xb44c35,0xcd7353,0xa74e39][(i+index)%4],
  (i+index)%3===0?0x78483c:0x993d2c,trim,i===3||i===index%3))
 for(const [x,z,h] of trees){
  p.cyl(x,.16,z,.57,.59,.32,stone,10)
  p.cyl(x,h*.31,z,.117,.24,h*.62,0x644126,8)
  for(let j=0;j<4;j++){
   const a=j*2.4+rnd()*.45,dx=j?Math.cos(a)*1.13:0,dz=j?Math.sin(a)*1.13:0
   if(j)p.line([x,h*.37,z],[x+dx,h*.67,z+dz],.11,0x71503a,6,.5)
   p.ball(x+dx,h*(j?.69:.91),z+dz,1.54,1.17+rnd()*.35,1.47,
    [0x739949,0x4e823d,0x367355,0x659145][(j+index)%4],1)
  }
  p.shade(x,z,4,3.6)
 }
 for(const [x,z,w,d] of beds){
  p.box(x,.23,z,w,.46,d,0xa75b46)
  p.box(x,.49,z,w+.08,.14,d+.06,ivory)
  for(let i=0;i<9;i++){
   const u=x+(i-4)*(w-.68)/8
   p.ball(u,.7,z,.55,.33+rnd()*.24,.47,i%2?0x508747:0x6a973e)
   if(i%3===0)p.ball(u,1.02,z-.15,.16,.17,.16,index%2?0xe7824d:0xe77589)
  }
 }
}
