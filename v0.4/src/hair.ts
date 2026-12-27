import * as T from 'three'
import type {Avatar} from './avatar'
import {Pen,PI,cos,sin} from './geometry'

type StrandPoint=[x:number,y:number,z:number,radius:number]

// Sweep an octagon along each lock once, then batch it into the head mesh.
function strand(p:Pen,color:number,points:StrandPoint[],depth=1,face?:'side'|'back'){
 const curve=new T.CatmullRomCurve3(points.map(([x,y,z])=>new T.Vector3(x,y,z)))
 const steps=(points.length-1)*3,n=8,vertices:number[]=[],indices:number[]=[]
 const width=new T.Vector3(1,0,0),back=new T.Vector3()
 for(let i=0;i<steps;i++){
  const t=i/steps,center=curve.getPoint(t),direction=curve.getTangent(t)
  // Keep the flat side of a ribbon visible as it swings over the tie.
  if(face==='side')width.set(-direction.y,direction.x,0)
  else if(face==='back')width.set(1,0,0)
  back.crossVectors(direction,width).normalize()
  width.crossVectors(back,direction)
  const k=Math.floor(i/3),r=T.MathUtils.lerp(points[k][3],points[k+1][3],i%3/3)
  for(let j=0;j<n;j++){
   const angle=j*2*PI/n,u=r*cos(angle),v=depth*r*sin(angle)
   vertices.push(center.x+width.x*u+back.x*v,center.y+width.y*u+back.y*v,center.z+width.z*u+back.z*v)
   const a=i*n+j,b=i*n+(j+1)%n
   if(i===steps-1)indices.push(a,b,steps*n)
   else indices.push(a,b,a+n,b,b+n,a+n)
  }
 }
 const tip=curve.getPoint(1)
 vertices.push(tip.x,tip.y,tip.z)
 const mesh=new T.BufferGeometry()
 mesh.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 mesh.setIndex(indices)
 mesh.computeVertexNormals()
 p.primitive(mesh,0,0,0,1,1,1,color)
}

// The first two points of every lock stay under the tie. Each following
// offset is relative to the central curve, in metres outwards and forwards.
const layers=[
 {width:.81,depth:.64,drop:1,tone:0,
  offsets:[[0,0],[0,0],[0,0],[.004,0],[-.01,-.004],[-.03,.012]]},
 {width:.56,depth:.48,drop:.91,tone:.105,
  offsets:[[.003,.009],[.021,.018],[.045,.029],[.062,.04],[.078,.055],[.136,.075]]},
 {width:.59,depth:.55,drop:.81,tone:-.18,
  offsets:[[-.002,-.009],[-.016,-.019],[-.041,-.028],[-.059,-.036],[-.066,-.064],[-.099,-.084]]},
 {width:.43,depth:.53,drop:.72,tone:-.09,
  offsets:[[.008,-.005],[.03,-.017],[.073,-.023],[.113,-.037],[.148,-.066],[.139,-.104]]}
]

function ponytail(p:Pen,a:Avatar,curve:StrandPoint[],side=0){
 const volume=a.hairVolume/100,spread=side?a.hairSpread/100:1
 const fall=side?.76:.8
 const fan=volume*Math.min(1,.47+a.hairLength/145)
 const single=a.hairLayers===1
 for(let j=0;j<a.hairLayers;j++){
  const layer=layers[j]
  const points=curve.map(([x,y,z,r],i):StrandPoint=>{
   if(i<2)return [x,y,z,j?r*layer.width:r]
   const scale=1+(volume-1)*Math.min(1,(i-1)*.5)
   if(side)x+=(x-side*.112)*(spread-1)*(i===2?.45:1)
   if(single)return [x,y,z,r*scale]
   const [out,forward]=layer.offsets[i-2]
   if(i>=4)y=fall+(y-fall)*layer.drop
   return [x+(side||1)*out*fan,y,z+forward*fan,r*scale*layer.width]
  })
  // Mix in display space to keep even dark hair close to the selected colour.
  const tone=layer.tone
  const color=tone===0?a.hair:new T.Color(a.hair).convertLinearToSRGB()
   .lerp(new T.Color(tone>0?0xffffff:0),Math.abs(tone)).convertSRGBToLinear().getHex()
  if(single)strand(p,color,points,side?.82:1)
  else strand(p,color,points,layer.depth,side?'side':'back')
 }
}

export function longHair(p:Pen,a:Avatar){
 if(a.cut<4||a.cut>6)return
 const length=a.hairLength/100,hair=a.hair
 // A swept fringe keeps the silhouette legible from the front as well.
 strand(p,hair,[
  [.032,.815,.029,.029],[.009,.793,.068,.042],
  [-.035,.764,.089,.034],[-.072,.737,.081,.02],[-.094,.69,.064,0]
 ],.72)
 strand(p,hair,[
  [.021,.811,.032,.026],[.057,.779,.069,.029],
  [.073,.751,.079,.023],[.091,.708,.074,0]
 ],.74)
 for(const s of [-1,1]){
  // Short temple locks frame the face independently of the tail length.
  strand(p,hair,[
   [s*.063,.788,.026,.028],[s*.087,.74,.055,.022],
   [s*.094,.667,.056,.014],[s*.08,.609,.062,0]
  ])
 }
 if(a.cut===4){
  ponytail(p,a,[
   [0,.789,-.091,.038],[0,.819,-.145,.038],[0,.842,-.21,.055],
   [.025,.791,-.275,.065],[.084,.8-length*.32,-.3,.076],
   [.092,.8-length*.65,-.288,.065],[.03,.8-length*.89,-.314,.039],
   [.042,.8-length,-.354,0]
  ])
  p.line([0,.808,-.125],[0,.82,-.147],.046,a.accent,12)
 }else if(a.cut===5){
  for(const s of [-1,1]){
   ponytail(p,a,[
    [s*.072,.756,-.039,.032],[s*.112,.776,-.066,.03],[s*.166,.79,-.089,.043],
    [s*.213,.747,-.115,.056],[s*(.243+.063*length),.76-length*.3,-.167,.067],
    [s*(.307+.064*length),.76-length*.63,-.18,.078],
    [s*(.297+.062*length),.76-length*.84,-.144,.053],
    [s*(.224+.046*length),.76-length,-.107,0]
   ],s)
   p.line([s*.104,.772,-.06],[s*.122,.78,-.071],.039,a.accent,12)
  }
 }else{
  strand(p,hair,[
   [0,.775,-.067,.082],[0,.676,-.116,.104],[0,.76-length*.48,-.18,.133],
   [.011,.76-length*.8,-.207,.112],[-.012,.76-length*.94,-.227,.066],
   [-.039,.76-length,-.216,0]
  ],.47)
  for(const s of [-1,1]){
   strand(p,hair,[
    [s*.064,.761,-.039,.042],[s*.095,.666,-.074,.047],
    [s*.122,.76-length*.5,-.126,.054],[s*.142,.76-length*.78,-.162,.042],
    [s*.105,.76-length*.93,-.199,0]
   ],.76)
   strand(p,hair,[
    [s*.078,.73,.012,.022],[s*.105,.637,.02,.028],[s*.123,.552,.087,.034],
    [s*.135,.54-length*.15,.141,.023],[s*.107,.56-length*.335,.151,0]
   ],.75)
  }
 }
}
