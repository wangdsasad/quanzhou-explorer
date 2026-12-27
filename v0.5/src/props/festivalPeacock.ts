import * as T from 'three'
import {Pen,PI,cos,sin,random} from '../geometry'
import {Burn} from './festivalBurn'
import type {FestivalToy} from './festivalTypes'

const paper=new T.MeshLambertMaterial({vertexColors:true,emissive:0x070c16})
const gilding=new T.MeshPhongMaterial({vertexColors:true,specular:0xffda86,shininess:38})
const navy=0x103270,gold=0xf8bd48
let print:T.Material|undefined

// Origin at the lower hinge of the fan. All three rows of feathers, the
// lettering and the border use the same centre of curvature.
function peacockPrint(){
 if(print)return print
 if(typeof document==='undefined')return paper
 const canvas=document.createElement('canvas')
 canvas.width=1536
 canvas.height=768
 const g=canvas.getContext('2d')
 if(!g)return paper
 g.translate(768,768)
 const indigo=g.createRadialGradient(0,-80,12,0,-80,685)
 indigo.addColorStop(0,'#053f68')
 indigo.addColorStop(.58,'#113377')
 indigo.addColorStop(1,'#051749')
 g.fillStyle=indigo
 g.fillRect(-768,-768,1536,768)
 const oval=(x:number,y:number,w:number,h:number,color:string,angle=0)=>{
  g.beginPath()
  g.ellipse(x,y,w,h,angle,0,2*PI)
  g.fillStyle=color
  g.fill()
 }
 g.lineCap='round'
 g.lineJoin='round'
 for(let row=0;row<3;row++){
  const count=[17,14,11][row]
  for(let i=0;i<count;i++){
   const a=2.84*(i/(count-1)-.5),side=Math.abs(a)>.72
   const radius=(side?650:446)-row*(side?150:89)
   g.save()
   g.rotate(a)
   g.scale(1-row*.11,radius/500)
   // Two-tone vanes and fine gold barbs down the shaft.
   g.fillStyle=i%2?'#078978':'#05849b'
   g.strokeStyle='#053462'
   g.lineWidth=6
   g.beginPath()
   g.moveTo(0,-24)
   g.bezierCurveTo(-6,-215,-137,-484,0,-557)
   g.bezierCurveTo(137,-484,6,-215,0,-24)
   g.fill()
   g.stroke()
   for(let j=0;j<10;j++){
    const y=-168-j*29,w=15+3.8*j
    g.strokeStyle=j%3?'#44c8ad':'#ffcf68'
    g.lineWidth=j%3?2:3
    g.beginPath()
    g.moveTo(-w,y-51)
    g.quadraticCurveTo(-w*.72,y-19,0,y)
    g.quadraticCurveTo(w*.73,y-19,w,y-51)
    g.stroke()
   }
   g.strokeStyle='#f7b54c'
   g.lineWidth=4
   g.beginPath();g.moveTo(0,-46);g.lineTo(0,-439);g.stroke()
   oval(0,-466,44,69,'#094354')
   oval(0,-473,39,60,'#ffc34c')
   oval(0,-471,33,48,'#c86824')
   oval(0,-461,30,41,'#49e1c2')
   oval(0,-454,25,33,'#143d92')
   oval(0,-449,15,22,'#071945')
   oval(-8,-462,5,6,'#fff0a9')
   g.restore()
  }
 }
 // Printed peacock in profile, with a scalloped wing and a slender crest.
 for(let j=-1;j<2;j++){
  g.strokeStyle='#ffc253';g.lineWidth=5
  g.beginPath();g.moveTo(17,-293);g.lineTo(7+j*27,-354+6*j*j);g.stroke()
  oval(7+j*27,-354+6*j*j,10,16,'#ffd870',j*.4)
  oval(7+j*27,-354+6*j*j,6,11,'#095b9e',j*.4)
 }
 g.fillStyle='#ffc155'
 g.beginPath();g.moveTo(30,-281);g.lineTo(96,-252);g.lineTo(28,-254);g.fill()
 const breast=g.createLinearGradient(-74,-80,86,-232)
 breast.addColorStop(0,'#122377');breast.addColorStop(.65,'#1172bf');breast.addColorStop(1,'#09bfc4')
 g.fillStyle=breast;g.strokeStyle='#ffe799';g.lineWidth=7
 g.beginPath()
 g.moveTo(-47,-9)
 g.bezierCurveTo(-139,-116,14,-168,-15,-253)
 g.bezierCurveTo(-41,-326,61,-332,58,-269)
 g.bezierCurveTo(27,-222,17,-189,79,-125)
 g.bezierCurveTo(121,-76,98,-24,48,-9)
 g.closePath();g.fill();g.stroke()
 oval(24,-280,23,14,'#fff4ca',.1)
 oval(27,-280,9,11,'#07112d')
 oval(30,-283,3,3,'#ffffff')
 oval(-37,-88,63,92,'#f8c85a',.73)
 oval(-37,-88,57,84,'#092467',.73)
 for(let j=0;j<4;j++)oval(-65+21*j,-90+11*j,9,53-j*6,j%2?'#06a3a1':'#41d2b0',.74)
 for(const r of [734,752]){
  g.strokeStyle='#f5b444';g.lineWidth=r===752?10:3
  g.beginPath();g.arc(0,0,r,PI,2*PI);g.stroke()
 }
 g.fillStyle='#e6a83b';g.fillRect(-767,-21,1534,7)
 g.font='900 176px "Microsoft YaHei","PingFang SC","Noto Sans CJK SC","SimHei",sans-serif'
 for(const [i,ch] of [...'孔雀开屏'].entries()){
  const m=g.measureText(ch),x=((m.actualBoundingBoxLeft||0)-(m.actualBoundingBoxRight||m.width))/2
  const y=((m.actualBoundingBoxAscent||151)-(m.actualBoundingBoxDescent||14))/2
  g.save()
  g.rotate((i-1.5)*.343)
  g.translate(0,-623)
  g.strokeStyle='#ffbf54';g.lineWidth=29;g.strokeText(ch,x,y)
  g.strokeStyle='#bd1019';g.lineWidth=21;g.strokeText(ch,x,y)
  g.fillStyle='#fff0c6';g.fillText(ch,x,y)
  g.restore()
 }
 const texture=new T.CanvasTexture(canvas)
 texture.colorSpace=T.SRGBColorSpace
 texture.anisotropy=4
 print=new T.MeshPhongMaterial({map:texture,emissiveMap:texture,emissive:0x424256,
  specular:0x212434,shininess:13})
 return print
}

const outline=new T.Shape()
outline.absarc(0,0,1,0,PI,false)
outline.closePath()
const shell=new T.ExtrudeGeometry(outline,{depth:1,bevelEnabled:false,curveSegments:40})
const face=new T.ShapeGeometry(outline,40)
const {position,uv}=face.attributes
for(let i=0;i<position.count;i++)uv.setXY(i,.5+.5*position.getX(i),position.getY(i))
const rim=new T.CylinderGeometry(1,1,1,18)
const outlets=[0,-1,1,-2,2].map(side=>{
 const tier=Math.abs(side),a=side*.306
 return {tier,side:Math.sign(side),a,x:.514*sin(a),y:.011+.485*cos(a)}
})
const ease=(t:number,a:number,b:number)=>T.MathUtils.smoothstep(t,a,b)

export function makePeacock():FestivalToy{
 const p=new Pen(),rng=random(52119)
 // Foil wraps around both edges of the blue paper spine.
 p.primitive(shell,0,.011,-.124,.5,.469,.248,gold,0,0,0,gilding)
 p.primitive(shell,0,.011,-.105,.501,.471,.21,navy,0,0,0,paper)
 for(const side of [-1,1]){
  p.primitive(shell,0,.011,side*.091-.002,.502,.472,.004,gold,0,0,0,gilding)
  p.primitive(face,0,.016,side*.125,.49,.454,1,navy,0,side<0?PI:0,0,peacockPrint())
 }
 p.box(0,.011,0,1,.022,.252,gold,0,0,0,gilding)
 p.box(0,.009,0,1.001,.012,.253,navy,0,0,0,paper)
 for(const {x,y,a} of outlets){
  p.primitive(rim,x-.009*sin(a),y-.009*cos(a),0,.027,.016,.027,0xb18557,0,0,-a,paper)
  p.primitive(rim,x,y,0,.019,.003,.019,0x241b17,0,0,-a,paper)
 }
 const model=p.finish()
 const fuse=new T.Vector3(.129,.511,-.074)
 const cord=new T.CubicBezierCurve3(new T.Vector3(0,.493,0),new T.Vector3(-.003,.566,-.026),
  new T.Vector3(.084,.565,-.064),fuse)
 const tube=new T.TubeGeometry(cord,12,.0065,6,false)
 p.primitive(tube,0,0,0,1,1,1,0xa88b59,0,0,0,paper)
 tube.dispose()
 const wick=p.finish()
 model.add(wick)
 return {model,fuse,animate(t,dt,fx){
  wick.visible=t<.09
  for(const {tier,side,x,y} of outlets){
   const silver=!tier,outer=tier===2
   const start=silver?.04:outer?3.22:2.08
   const end=silver?11.38:outer?10.83:11.09
   const flame=ease(t,start,start+.54)*(1-ease(t,end-.62,end))
   if(flame<=0)continue
   const pressure=(.38+.62*flame)*(.975+.029*sin(t*5.8+tier)+.019*sin(t*13.6+x))
   const vx=side*(outer?2.27:1.67)*pressure,vy=(silver?7.31:outer?4.61:6.13)*pressure
   const color=silver?0xeaf5ff:0xffba46
   const rate=(silver?472:194)*flame
   const flicker=.91+.08*sin(59*t+13*x)+.11*rng()
   fx.nozzle?.(x,y,0,rate,color)
   fx.dot(x,y,0,color,.33*flame,.58*flicker,Burn.Hot)
   fx.line(x,y,0,x+vx*.035*flicker,y+vy*.035*flicker,0,silver?0xffffff:0xffefa5,
    (silver?.044:.036)*flame,.98)
   // Stratify the birth times over the frame. The hot, narrow silver core
   // keeps its colour as it rises. The four outer showers cool into long gold tails.
   const n=Math.floor(dt*rate*flicker+rng())
   for(let i=0;i<n;i++){
    const angle=rng()*2*PI,speed=.53+.48*Math.sqrt(rng())
    const spread=(silver?.72:outer?.46:.53)*Math.sqrt(rng())*pressure
    const c=silver?(rng()<.32?0xfff9e9:color):rng()<.23?0xffdf8b:rng()<.3?0xff9219:color
    const size=.046+.052*rng()**2
    fx.spark(x,y,0,vx*speed+spread*cos(angle),vy*speed,spread*sin(angle),c,size,
     (silver?.6:.83)+.48*rng(),9.8,(silver?.44:.32)+.28*rng(),
     silver?1.2+1.5*rng():4.1+2.4*rng(),silver?Burn.Silver:Burn.Long,(i+rng())*dt/n)
   }
   for(let i=Math.floor(dt*flame*(silver?16:3.7)+rng());i>0;i--){
    fx.spark(x,y,0,.27*vx+rng()*.24-.12,.26*vy+.46*rng(),.28*rng()-.14,
     color,.54+.48*rng(),1.37+.94*rng(),-1.08,2.8,0,Burn.Smoke,rng()*dt)
   }
  }
 }}
}
