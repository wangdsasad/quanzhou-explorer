import * as T from 'three'
import {Pen,random,cos,sin} from '../geometry'
import {spray} from '../streetscape/materials'
import {terrainY} from '../terrain/height'

// Soil, exposed roots and two heights of underplanting. All foliage stamps
// join the block's existing atlas batch and stay within the approved bed.
export function treeFoot(p:Pen,seed:number,base:number,length:number,depth:number,bank=true){
 const r=random(seed+107)
 const tone=[0x534532,0x62503c,0x594736,0x4b3d30][seed%4]
 p.cyl(0,base+.128,0,.126,.209,.31,tone,8)
 for(let k=0;k<6;k++){
  const angle=k*1.0472+r()*.47,root=.23+r()*.19
  p.line([0,base+.221,0],[cos(angle)*root,base+.012,sin(angle)*root*.87],.073,tone,5,.38)
 }
 if(!bank)return
 const tufts=4+Math.floor(length*2.65)
 for(let i=0;i<tufts;i++){
  const x=((i+.52)/tufts-.5)*length*.94
  const z=(r()-.5)*depth*.62,scale=(.36+.22*r())*(Math.abs(x)<.21?.73:1)
  const h=scale*(.66+r()*.32)
  const tint=i%3===0?0xd7db93:i%3===1?0x98b175:0xb3ca7d
  for(let k=0;k<3;k++)spray(p,k===2&&i%4===1?3:1,x,base+h*.47,z,scale,h,k*1.067+i,-.48-r()*.58,r()*2,tint)
 }
 for(const side of [-1,1])for(let i=0;i<4;i++){
  const x=(r()-.5)*length*.88,z=side*depth*(.33+r()*.09)
  spray(p,3,x,base+.096,z,.18+r()*.16,.14+r()*.18,r()*4,-.96,.2+r(),0xcab178)
 }
}

const plate=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2)
let iron:T.MeshStandardMaterial|undefined
function ironwork(){
 if(iron)return iron
 const c=document.createElement('canvas');c.width=c.height=256
 const g=c.getContext('2d')!,r=random(77163)
 g.translate(128,128)
 const ring=(radius:number,colour:string)=>{
  g.beginPath();g.arc(0,0,radius,0,Math.PI*2);g.fillStyle=colour;g.fill()
 }
 ring(127,'#454440');ring(123,'#626059');ring(118,'#292d2d');ring(108,'#848075')
 ring(104,'#343937');ring(101,'#5b5e58');ring(94,'#3e4340')
 g.save();g.clip()
 for(let i=-8;i<=8;i++)for(let j=-8;j<=8;j++){
  g.save();g.translate(i*13,j*13);g.rotate((i+j)%2?.66:-.66)
  g.fillStyle='#282c2b';g.fillRect(-2,-4,5,11)
  g.fillStyle='#64635c';g.fillRect(-2,-5,4,9)
  g.restore()
 }
 g.restore()
 ring(36,'#282a29');ring(33,'#72736a');ring(29,'#464944')
 for(let i=0;i<6;i++){
  g.rotate(Math.PI/3)
  g.fillStyle='#232422';g.fillRect(-7,109,14,5)
  g.fillStyle='#908576';g.fillRect(-4,106,8,2)
 }
 for(let j=0;j<5600;j++){
  const a=r()*Math.PI*2,d=Math.sqrt(r())*124
  g.fillStyle=j%2?'#1f252445':'#c2a98852';g.fillRect(cos(a)*d,sin(a)*d,1+r()*2,1.6)
 }
 const map=new T.CanvasTexture(c)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 iron=new T.MeshStandardMaterial({map,alphaTest:.45,metalness:.38,roughness:.71,
  polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
 iron.name='球墨铸铁检修盖'
 return iron
}
export function manhole(p:Pen,x:number,z:number,angle:number,top:number){
 const slopeX=terrainY(x+.43*cos(angle),z+.43*sin(angle))-terrainY(x-.43*cos(angle),z-.43*sin(angle))
 const slopeZ=terrainY(x-.43*sin(angle),z+.43*cos(angle))-terrainY(x+.43*sin(angle),z-.43*cos(angle))
 if(Math.abs(slopeX)+Math.abs(slopeZ)>.106)return
 p.at(x,z,angle,terrainY(x,z))
 p.primitive(plate,0,top+.006,0,.86,1,.86,0xffffff,-Math.atan(slopeZ/.86),0,Math.atan(slopeX/.86),ironwork())
}
