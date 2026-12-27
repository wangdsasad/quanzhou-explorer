import * as T from 'three'
import {Pen,PI,sin,cos} from '../geometry'

const paper=new T.MeshLambertMaterial({vertexColors:true,emissive:0x100602})
const trim=new T.MeshPhongMaterial({vertexColors:true,specular:0xb98d51,shininess:36})
const handle=new T.MeshPhongMaterial({vertexColors:true,specular:0x696665,shininess:24})
let wrapper:T.Material|undefined

// One continuous print, with a title on either side. Cylinder UVs progress from
// +Z towards +X, so a quarter turn puts the first title dead centre on -Z.
function printedPaper(){
 if(wrapper)return wrapper
 if(typeof document==='undefined')return paper
 const canvas=document.createElement('canvas')
 canvas.width=1024
 canvas.height=448
 const g=canvas.getContext('2d')
 if(!g)return paper
 // Compress the flame artwork onto the short drum, keeping the lettering square.
 g.scale(1,.25)
 const red=g.createLinearGradient(0,0,0,1792)
 red.addColorStop(0,'#8b0e11')
 red.addColorStop(.27,'#ea2314')
 red.addColorStop(.6,'#bb0b12')
 red.addColorStop(1,'#ef3613')
 g.fillStyle=red
 g.fillRect(0,0,1024,1792)
 // Long cut-paper flames carry over the two print joins without a seam.
 const flame=(x:number,y:number,w:number,h:number,color:string)=>{
  g.save()
  g.translate(x,y)
  g.scale(w,h)
  g.beginPath()
  g.moveTo(0,0)
  g.bezierCurveTo(.12,-.24,.74,-.45,.67,-.7)
  g.quadraticCurveTo(.74,-.66,.74,-.57)
  g.quadraticCurveTo(1,-.82,.93,-1)
  g.bezierCurveTo(1.25,-.74,.89,-.53,.88,-.41)
  g.lineTo(1.14,-.56)
  g.quadraticCurveTo(.67,-.14,.74,0)
  g.closePath()
  g.fillStyle=color
  g.fill()
  g.restore()
 }
 for(const x of [-512,0,512,1024,1536]){
  flame(x+415,0,-396,-785,'#ff9b25')
  flame(x+386,0,-387,-720,'#200f0e')
  flame(x+326,0,-343,-512,'#b4170e')
  flame(x+531,0,-288,-356,'#1c1111')
  flame(x-176,1792,341,963,'#81120f')
  flame(x-68,1792,462,864,'#ffaf24')
  flame(x-26,1792,451,812,'#231315')
  flame(x+32,1792,387,648,'#e3210e')
  flame(x+152,1792,336,483,'#fda826')
  flame(x+191,1792,316,435,'#201416')
 }
 for(const y of [0,1792]){
  const s=y?-1:1
  g.fillStyle='#1b1110'
  g.fillRect(0,y,1024,s*67)
  g.fillStyle='#ffbd49'
  g.fillRect(0,y+s*47,1024,s*9)
  g.fillRect(0,y+s*81,1024,s*4)
 }
 // Centre the actual ink bounds, independent of the platform's CJK baseline.
 g.font='900 324px "Microsoft YaHei","PingFang SC","Noto Sans CJK SC","SimHei",sans-serif'
 g.textBaseline='alphabetic'
 g.textAlign='left'
 g.lineJoin='round'
 for(const x of [256,768]){
  for(const [i,ch] of [...'加特林'].entries()){
   const m=g.measureText(ch)
   const left=m.actualBoundingBoxLeft||0,right=m.actualBoundingBoxRight||m.width
   const top=m.actualBoundingBoxAscent||278,bottom=m.actualBoundingBoxDescent||28
   const cx=(left-right)/2,cy=(top-bottom)/2
   g.save()
   g.translate(x,896+(i-1)*458)
   g.transform(1,-.045,-.083,1,0,0)
   g.scale(117/(left+right),402/(top+bottom))
   g.strokeStyle='#851510'
   g.lineWidth=38
   g.strokeText(ch,cx+4,cy+13)
   g.strokeStyle='#190e0c'
   g.lineWidth=32
   g.strokeText(ch,cx,cy)
   const ink=g.createLinearGradient(0,-146,0,146)
   ink.addColorStop(0,'#fff7cc')
   ink.addColorStop(.48,'#ffdf78')
   ink.addColorStop(1,'#ffad25')
   g.fillStyle=g.strokeStyle=ink
   g.lineWidth=5
   g.strokeText(ch,cx,cy)
   g.fillText(ch,cx,cy)
   g.restore()
  }
 }
 const print=new T.CanvasTexture(canvas)
 print.colorSpace=T.SRGBColorSpace
 print.anisotropy=4
 wrapper=new T.MeshPhongMaterial({map:print,emissiveMap:print,emissive:0x503930,
  specular:0x422b23,shininess:22})
 return wrapper
}

// Local +Y runs along the bundle. Both the mesh and the sparks use these six centres.
export const mouth=.96
export const ports=Array.from({length:6},(_,i)=>{
 const a=(i+.5)*PI/3
 return {x:.099*sin(a),z:.099*cos(a)}
})

const sleeve=new T.CylinderGeometry(1,1,1,64,1,true)
const tube=new T.CylinderGeometry(1,1,1,24,1,true)
const lip=new T.RingGeometry(.84,1,24)
const fold=new T.RingGeometry(.72,.84,24)
const bore=new T.LatheGeometry([new T.Vector2(.72,1),new T.Vector2(.69,0)],24)
// Closed, bevelled cross-section. Only the thin outer band spans the tubes.
const band=new T.LatheGeometry([
 [.135,-.024],[.145,-.024],[.149,-.02],[.149,.02],
 [.145,.024],[.135,.024],[.135,-.024]
].map(([r,y])=>new T.Vector2(r,y)),48)
const gold=0xe7a347,graphite=0x272933,ink=0x14141a,red=0xb71c15

function drum(){
 const p=new Pen()
 // Rear cap, printed firework paper and the raised shoulder of the drum.
 p.cyl(0,-.083,0,.151,.117,.042,graphite,48,0,0,handle)
 p.cyl(0,-.103,0,.099,.087,.016,ink,36,0,0,handle)
 p.cyl(0,-.112,0,.059,.059,.006,red,32,0,0,paper)
 p.primitive(sleeve,0,.107,0,.151,.322,.151,red,0,PI/2,0,printedPaper())
 for(const y of [-.051,.265]){
  p.cyl(0,y,0,.159,.159,.036,graphite,48,0,0,handle)
  p.cyl(0,y,0,.161,.161,.011,gold,48,0,0,trim)
 }
 p.cyl(0,.302,0,.147,.163,.042,ink,48,0,0,handle)
 for(let i=0;i<24;i++){
  p.at(0,0,i*PI/12)
  p.box(0,.298,.154,.023,.032,.011,0x44434a,-.26,0,0,handle)
 }
 p.at()
 // The two grip centres also drive the avatar's hands.
 const grip=new T.Vector3(-.192,-.118,.076),support=new T.Vector3(.235,.144,-.038)
 p.box(-.134,-.032,.018,.078,.12,.095,graphite,0,0,.37,handle)
 const end=(v:number):[number,number,number]=>[grip.x+.048*v,grip.y+.115*v,grip.z-.069*v]
 p.line(end(-1),end(1),.035,ink,16,1,handle)
 for(let i=-3;i<=3;i++)p.line(end(i*.202-.045),end(i*.202+.045),.037,0x363338,16,1,handle)
 p.line(end(-1.06),end(-.91),.043,graphite,16,1,handle)
 p.line(end(-.94),end(-.88),.041,gold,16,1,trim)
 // D-shaped carry loop stands clear of the wrapper on the +X side.
 for(const s of [-1,1]){
  const y=support.y+s*.105
  p.box(.175,y,support.z,.091,.036,.059,graphite,0,0,-s*.16,handle)
  p.box(.222,y-s*.021,support.z,.06,.034,.059,graphite,0,0,-s*.77,handle)
  p.cyl(support.x,y-s*.034,support.z,.032,.032,.012,gold,20,0,0,trim)
  p.cyl(.177,y,support.z-.031,.011,.011,.005,gold,12,PI/2,0,trim)
 }
 p.cyl(support.x,support.y,support.z,.027,.027,.143,ink,20,0,0,handle)
 for(let i=-3;i<=3;i++)p.cyl(support.x,support.y+i*.018,support.z,.029,.029,.01,0x3b3534,20,0,0,handle)
 return {model:p.finish(),grip,support}
}

export function gatlingModel(){
 const base=drum(),p=new Pen()
 // Each tube has an open end, a rolled kraft-paper liner and a recessed shadow.
 for(const {x,z} of ports){
  const r=.043
  p.primitive(tube,x,.625,z,.038,.592,.038,0x505560,0,0,0,handle)
  p.cyl(x,.369,z,r,r,.062,red,24,0,0,paper)
  p.cyl(x,.403,z,.04,.04,.009,gold,24,0,0,trim)
  p.cyl(x,.894,z,.04,.04,.017,red,24,0,0,paper)
  p.primitive(tube,x,.931,z,r,.058,r,graphite,0,0,0,handle)
  p.primitive(tube,x,.946,z,.044,.009,.044,gold,0,0,0,trim)
  p.primitive(lip,x,mouth,z,r,r,r,0xf0ba60,-PI/2,0,0,trim)
  p.primitive(fold,x,mouth,z,r,r,r,0xe0ae7d,-PI/2,0,0,paper)
  p.primitive(bore,x,mouth-.04,z,r,.04,r,0x512b19,0,0,0,paper)
  p.cyl(x,mouth-.04,z,.03,.03,.001,0x0f0807,24,0,0,paper)
 }
 // Keep the centre and the long spaces between the tubes open between bands.
 p.cyl(0,.331,0,.147,.147,.021,0x433a37,48,0,0,handle)
 p.primitive(sleeve,0,.338,0,.148,.008,.148,gold,0,0,0,trim)
 for(const y of [.49,.808]){
  p.primitive(band,0,y,0,1,1,1,graphite,0,0,0,handle)
  for(const s of [-1,1])p.primitive(sleeve,0,y+s*.016,0,.15,.008,.15,gold,0,0,0,trim)
  for(let i=0;i<6;i++){
   p.at(0,0,i*PI/3)
   p.box(0,y,.147,.036,.03,.01,0x57504b,0,0,0,handle)
   p.cyl(0,y,.154,.008,.008,.006,gold,10,PI/2,0,trim)
  }
  p.at()
 }
 const bundle=p.finish()
 bundle.name='加特林 · 六筒'
 base.model.add(bundle)
 return {...base,bundle}
}
