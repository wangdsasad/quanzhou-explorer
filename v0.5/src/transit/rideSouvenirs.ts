import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {Pen,PI,cos,sin,lit} from '../geometry'
import type {RideInk,RideOptions} from './ride'

const flax=0xe3b776,honey=0xb27133,leather=0x813f26,brass=0xe5b65e
const loop=new T.TorusGeometry(1,.043,5,30)
const patch=new T.PlaneGeometry()

function handle(p:Pen,z:number,y:number,color:number,thickness:number,width=1){
 const path=new T.CatmullRomCurve3([[-.103,0],[-.1,.085],[-.07,.146],[0,.16],[.07,.146],[.1,.085],[.103,0]]
  .map(([x,h])=>new T.Vector3(x*width,h,0)))
 p.primitive(new T.TubeGeometry(path,18,thickness,6,false),0,y,z,1,1,1,color)
}

// Elliptical bamboo pannier with a rolled rim and exposed woven stays.
function marketBasket(p:Pen){
 p.primitive(new T.CylinderGeometry(.153,.115,.173,26),0,.1,0,1,1,.752,0xb45a20)
 for(let i=0;i<14;i++){
  const size=.121+.003*i
  p.primitive(loop,0,.019+i*.013,0,size,size*.74,.145,i%3?flax:0xda9a52,PI/2)
 }
 for(let j=0;j<28;j++){
  const a=PI*j/14,x=cos(a),z=sin(a)
  p.line([.12*x,.015,.089*z],[.164*x,.191,.121*z],.004,honey)
 }
 for(const y of [.184,.193])p.primitive(loop,0,y,0,.163,.123,.17,y>.19?flax:honey,PI/2)
 handle(p,0,.19,honey,.01,1.56)
 // Tangerines and folded leaves. Keep the handle clear of the fruit.
 for(let i=0;i<7;i++){
  const x=i===6?0:.101*cos(PI*i/3),z=.06*sin(PI*i/3),y=i===6?.235:.19+.008*cos(PI*i)
  p.ball(x,y,z,.046,.041,.046,i%2?0xffae32:0xeb7d21,2)
  p.line([x,y+.036,z],[x+.004,y+.053,z],.003,0x6d5c29)
  p.ball(x+.021,y+.051,z,.026,.007,.012,0x407049,1,undefined,.65*sin(i))
 }
}

function travelBag(p:Pen,ink:RideInk,retro:boolean){
 const edging=retro?leather:0x154e51,canvas=retro?0xbd6542:0xefe0be
 p.primitive(new RoundedBoxGeometry(.32,.296,.158,2,.032),0,.15,0,1,1,1,canvas)
 p.primitive(new RoundedBoxGeometry(.325,.069,.162,1,.017),0,.038,0,1,1,1,edging)
 for(const sign of [-1,1]){
  handle(p,sign*.067,.274,edging,.0085)
  for(const s of [-1,1]){
   p.box(s*.103,.173,sign*.079,.022,.228,.006,edging)
   p.cyl(s*.103,.254,sign*.084,.004,.004,.006,brass,10,PI/2)
  }
 }
 // A small block-print of the twin pagodas stitched onto the tote.
 const label=ink.art(384,256,c=>{
  c.fillStyle=retro?'#fff0cd':'#f8ecca';c.fillRect(0,0,384,256)
  c.strokeStyle='#c09555';c.lineWidth=5;c.strokeRect(9,9,366,238)
  c.fillStyle='#de6638';c.beginPath();c.arc(202,100,54,0,PI*2);c.fill()
  c.fillStyle=retro?'#753826':'#175357'
  for(const [x,h] of [[117,29],[267,51]]){
   c.fillRect(x-3,h,6,36)
   for(let j=0;j<5;j++){
    const y=h+24+j*23,w=29+j*5
    c.fillRect(x-w*.53,y,w*1.06,25)
    c.beginPath();c.moveTo(x-w,y-4);c.quadraticCurveTo(x,y+11,x+w,y-4)
    c.lineTo(x+w*.68,y+9);c.lineTo(x-w*.68,y+9);c.fill()
   }
  }
  c.fillRect(51,183,282,4)
  c.font='bold 31px serif';c.textAlign='center';c.fillText('QUANZHOU',192,226)
 })
 p.primitive(patch,0,.193,.081,.166,.112,1,0xffffff,0,0,0,label)
}

// The knot and its tassel hang from the rail, separate from the swaying straps.
function charm(scene:T.Scene,side:number,festival:boolean){
 const p=new Pen(),silk=festival?0xc52c21:0x0a8178
 p.cyl(0,0,0,.022,.022,.021,brass,12,PI/2,PI/2)
 p.line([0,-.011,0],[0,-.197,0],.0037,silk)
 p.ball(0,-.084,0,.013,.015,.013,brass,1)
 p.ball(0,-.155,0,.012,.015,.012,silk,1)
 if(festival){
  p.ball(0,-.221,0,.052,.046,.052,0xe03924,2,lit)
  for(let j=-2;j<=2;j++){
   const y=.014*j,r=.052*Math.sqrt(1-(j*.014/.046)**2)
   p.primitive(loop,0,-.221+y,0,r,r,.026,brass,PI/2)
  }
  for(const y of [-.176,-.266])p.cyl(0,y,0,.023,.023,.012,brass,12)
 }else{
  // A red flower, framed by a brass ring.
  p.primitive(loop,0,-.224,0,.048,.048,.048,brass)
  for(let i=0;i<5;i++){
   const a=2*PI*i/5
   p.ball(.023*sin(a),-.224+.023*cos(a),.005,.013,.015,.009,0xd73823,1)
  }
  p.ball(0,-.224,.012,.012,.012,.008,brass,1)
 }
 p.cyl(0,-.281,0,.006,.011,.022,brass)
 for(let j=-3;j<=3;j++)p.line([.002*j,-.29,0],[.005*j,-.365+.002*Math.abs(j),0],.0025,silk)
 const knot=p.finish()
 knot.position.set(side*1.036,2.014,.434);scene.add(knot)
 return (t:number,sway:number)=>{
  knot.rotation.z=sway*(.144*cos((t-1.25)*PI/4.35)+.05*sin(t*5.43))
  knot.rotation.x=sway*.045*sin(t*3.34)
 }
}

export function souvenirs(scene:T.Scene,p:Pen,o:RideOptions,ink:RideInk){
 const seed=[...o.line].reduce((a,c)=>a+c.charCodeAt(0),o.variant)
 const side=seed%2?-1:1
 p.at(side*.84,.402,side*.31,.499)
 if(seed%3===0)marketBasket(p)
 else travelBag(p,ink,seed%3===1)
 p.at()
 return charm(scene,-side,o.retro||o.area==='old'||seed%3===0)
}
