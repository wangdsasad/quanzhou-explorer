import * as T from 'three'
import {Pen} from '../geometry'
import {panel} from '../junction/materials'
import {mixSeed} from '../shopPlan'

// Choose joinery once per building. Neighbouring windows share the same
// surround; only light, blinds and small details vary between rooms.
const frames={
 timber:[6,5,4,6,5],arcade:[4,5,4,11,6],home:[4,11,5,11,4],shop:[11,4,11,5,4]
}
export type FrontStyle=keyof typeof frames
export function windowType(style:FrontStyle,seed:number){
 const options=frames[style]
 return options[mixSeed(seed)%options.length]
}

// One continuous stone reveal with a shaded inner return. The outer ring is
// just behind the wall and the glass is set back from the chamfered edge.
function reveal(){
 const pos:number[]=[],idx:number[]=[]
 for(const [i,[x,y,z]] of [[.57,.553,-.022],[.57,.553,.104],[.545,.535,.141],[.493,.493,.141],[.493,.493,.038]].entries()){
  const pts=[[-x,-y],[x,-y],[x,y],[-x,y]]
  for(const [u,v] of pts)pos.push(u,v,z)
  if(!i)continue
  for(let j=0;j<4;j++){
   const a=4*i+j,b=4*i+(j+1)%4
   idx.push(a-4,b-4,b,a-4,b,a)
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setIndex(idx)
 const flat=g.toNonIndexed()
 flat.computeVertexNormals()
 g.dispose()
 return flat
}
const surround=reveal()
const washes=[0xfff9eb,0xf8ede1,0xe2e9e7,0xfff6e6,0xd7d8ce]
export function upperWindow(p:Pen,x:number,y:number,z:number,w:number,h:number,
 tile:number,stone:number,seed:number,rich:boolean,shutters=false){
 const k=mixSeed(seed)
 panel(p,tile,x,y,z+.049,w,h,washes[k%washes.length],0,0,true)
 if(!rich)return
 p.primitive(surround,x,y,z,w,h,1,stone)
 p.box(x,y-h*.551,z+.109,w*1.232,.107,.31,stone)
 if(shutters){
  // Fold the leaves forward so that the neighbouring bay stays clear.
  for(const side of [-1,1]){
   const angle=.27+(k>>>(side>0?7:11))%5*.055
   const a=-side*(Math.PI*.5-angle),leafW=w*.38
   const xx=x+side*(w*.575+Math.sin(angle)*leafW*.5),zz=z+.122+Math.cos(angle)*leafW*.5
   p.box(xx,y,zz,leafW,h*1.014,.052,0x344e48,0,a)
   for(const s of [-1,1])panel(p,7,xx+s*.029*Math.sin(a),y,zz+s*.029*Math.cos(a),leafW*.966,h*.99,0xe9e9d4,a+(s===1?0:Math.PI))
  }
 }else if(k%7===2&&tile!==11){
  const drop=h*(.22+.059*(k%4))
  panel(p,9,x,y+(h-drop)*.5,z+.076,w*.977,drop,0xe2cfae)
  p.box(x,y+h*.5-drop,z+.084,w,.044,.046,0x614533)
 }
}
