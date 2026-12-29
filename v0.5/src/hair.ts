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
  if(a.tailHeight)for(const point of points)point[1]+=a.tailHeight*.001
  if(single)strand(p,color,points,side?.82:1)
  else strand(p,color,points,layer.depth,side?'side':'back')
 }
}

export function longHair(p:Pen,a:Avatar){
 if(a.cut<4||a.cut>6)return
 const length=a.hairLength/100,hair=a.hair,rise=a.tailHeight*.001
 // A swept fringe keeps the silhouette legible from the front as well.
 if(!a.fringe){
  strand(p,hair,[
   [.032,.815,.029,.029],[.009,.793,.068,.042],
   [-.035,.764,.089,.034],[-.072,.737,.081,.02],[-.094,.69,.064,0]
  ],.72)
  strand(p,hair,[
   [.021,.811,.032,.026],[.057,.779,.069,.029],
   [.073,.751,.079,.023],[.091,.708,.074,0]
  ],.74)
 }
 if(!a.sidelocks)for(const s of [-1,1]){
  // Short temple locks frame the face independently of the tail length.
  strand(p,hair,[
   [s*.063,.788,.026,.028],[s*.087,.74,.055,.022],
   [s*.094,.667,.056,.014],[s*.08,.609,.062,0]
  ])
 }
 if((a.cut===4||a.cut===5)&&a.curl){
  for(const s of a.cut===4?[0]:[-1,1])waves(p,a,s)
 }else if(a.cut===4){
  ponytail(p,a,[
   [0,.789,-.091,.038],[0,.819,-.145,.038],[0,.842,-.21,.055],
   [.025,.791,-.275,.065],[.084,.8-length*.32,-.3,.076],
   [.092,.8-length*.65,-.288,.065],[.03,.8-length*.89,-.314,.039],
   [.042,.8-length,-.354,0]
  ])
  p.line([0,.808+rise,-.125],[0,.82+rise,-.147],.046,a.accent,12)
 }else if(a.cut===5){
  for(const s of [-1,1]){
   ponytail(p,a,[
    [s*.072,.756,-.039,.032],[s*.112,.776,-.066,.03],[s*.166,.79,-.089,.043],
    [s*.213,.747,-.115,.056],[s*(.243+.063*length),.76-length*.3,-.167,.067],
    [s*(.307+.064*length),.76-length*.63,-.18,.078],
    [s*(.297+.062*length),.76-length*.84,-.144,.053],
    [s*(.224+.046*length),.76-length,-.107,0]
   ],s)
   p.line([s*.104,.772+rise,-.06],[s*.122,.78+rise,-.071],.039,a.accent,12)
  }
 }else{
  if(a.curl){
   for(let i=-3;i<=3;i++){
    const x=i*.028,fall=length*(1-.055*Math.abs(i))
    const path:StrandPoint[]=[]
    for(let j=0;j<=15;j++){
     const t=j/15,wave=(a.curl/100)*Math.sin(t*length*16+i*.65)*t
     path.push([x*(.93+t*.8)+.028*wave,.756-t*fall,-.065-.137*Math.min(1,4*t)+.043*wave,
      .045*(1-t**4)])
    }
    strand(p,hair,path,.72)
   }
  }else strand(p,hair,[
   [0,.775,-.067,.082],[0,.676,-.116,.104],[0,.76-length*.48,-.18,.133],
   [.011,.76-length*.8,-.207,.112],[-.012,.76-length*.94,-.227,.066],
   [-.039,.76-length,-.216,0]
  ],.47)
  for(const s of [-1,1]){
   if(!a.curl)strand(p,hair,[
    [s*.064,.761,-.039,.042],[s*.095,.666,-.074,.047],
    [s*.122,.76-length*.5,-.126,.054],[s*.142,.76-length*.78,-.162,.042],
    [s*.105,.76-length*.93,-.199,0]
   ],.76)
   if(!a.sidelocks)strand(p,hair,[
    [s*.078,.73,.012,.022],[s*.105,.637,.02,.028],[s*.123,.552,.087,.034],
    [s*.135,.54-length*.15,.141,.023],[s*.107,.56-length*.335,.151,0]
   ],.75)
  }
 }
}

// Each curled lock has its own phase and taper. Both ends of the band remain
// fixed to the head, even when the length, fan angle or curl is edited.
function waves(p:Pen,a:Avatar,s:number){
 const L=a.hairLength/100,w=a.hairVolume/100,c=a.curl/100,fan=a.hairSpread/100
 const y=(s?.776:.819)+a.tailHeight/1000
 const root:StrandPoint=s?[s*.105,y,-.063,.027]:[0,y,-.138,.036]
 const tie=new T.Color(a.hair).lerp(new T.Color(0x29162d),.84).getHex()
 if(s)p.line([s*.074,y-.012,-.047],[s*.114,y+.007,-.074],.034,tie,12)
 else p.line([0,y-.014,-.113],[0,y+.004,-.156],.044,tie,12)
 for(let k=0;k<a.hairLayers;k++){
  const phase=[0,1.25,-.83,2.2][k]+s*.29
  const offset=[0,.053,-.048,.095][k]*Math.min(w,1.24)
  const drop=[1,.91,.83,.74][k],size=[.042,.033,.035,.021][k]*w*(a.hairLayers===1?1.35:1)
  const color=new T.Color(a.hair).multiplyScalar([1,.83,.62,1.08][k]).getHex()
  const path:StrandPoint[]=[root]
  if(s)path.push([s*(.13+.007*k),y+.016+.007*k,-.091,.023],
   [s*(.17+.014*k),y+.009+.009*k,-.117,.026*w])
  else path.push([.012*k,y+.021,-.201,.042],[.02*k,y+.006,-.256,.039*w])
  const n=Math.ceil(11+8*L)
  for(let j=1;j<=n;j++){
   const t=j/n,q=t*(1.32+L*1.48)*2*PI+phase
   const u=Math.sin(Math.min(1,t*2.5)*PI*.5),amp=u*c*Math.min(1,L/.63)
   const bend=amp*(.029+.019*t)*sin(q)
   const f=(.168*fan*Math.min(fan,1)+.015*L)*Math.sin(t*2.1)+offset*u
   const x=s?s*(.181+.017*k*(1-u)+f+bend+.011*c*Math.sin(PI*t*.93)):offset*u+.046*sin(5*t)+bend
   const z=(s?-.12-.063*u:-.27-.048*u)+amp*.039*cos(q)+[0,.042,-.046,.004][k]*u
   const h=y+.006+(1-u)*.008*k-L*t*drop+amp*.014*cos(q)
   path.push([x,h,z,size*(.78+.32*u)*(1-.88*t**3)*(1+amp*.1*sin(q))])
  }
  const [x,h,z]=path[n+2]
  path.push([x+(s||1)*.041*c*cos(phase),h-.022,z+.028*c,0])
  strand(p,color,path,.77,s?'side':'back')
  if(k===1||k===3||k===0&&a.streak){
   // The fine outer strand shares the root, then separates along the waves.
   const thread=new T.Color(color).lerp(new T.Color(a.streakColor),a.streak*.01).getHex()
   strand(p,thread,path.map(([x,y,z,r],i)=>{
    const f=i/(path.length-1)
    return [x+(s||1)*c*.046*sin(PI*f*3.45),y+.02*sin(PI*f),z+r*.63+.018*sin(4*f),r*.26]
   }),.88)
  }
 }
}

function bangs(p:Pen,a:Avatar){
 const {fringe:f,hair}=a
 const length=a.fringeLength/100
 const light=new T.Color(hair).lerp(new T.Color(a.streakColor),a.streak/100).getHex()
 if(f<2)return
 // The cut tips clear the eyes at 100% length except for the two over-eye styles.
 const lock=(root:number,mid:number,tip:number,end:number,r:number,color=hair,z=.125)=>{
  const h=.818-(.818-end)*length
  const z0=Math.sqrt(Math.max(.25,1-(mid/.134)**2))
  strand(p,color,[[root,.842,.017,.019],[root*.68+mid*.32,.818,.065,r*.82],
   [mid,.779,.099*z0,r],[mid*.65+tip*.35,.75+.36*(h-.709),z*z0,r*.76],
   [tip,h,z*Math.sqrt(Math.max(.27,1-(tip/.122)**2))+.005,0]],.44)
 }
 if(f===2){
  for(const s of [-1,1]){
   lock(s*.03,s*.075,s*.083,.674,.029)
   lock(s*.02,s*.052,s*.065,.702,.027)
   lock(s*.012,s*.026,s*.016,.715,.023,light,.128)
  }
  lock(-.013,-.01,.004,.698,.021,hair,.132)
  lock(.004,.018,.044,.725,.017,hair,.133)
  lock(-.011,-.052,-.091,.703,.009,light,.135)
  if(!a.hat)strand(p,hair,[[.009,.829,.064,.009],[.017,.861,.059,.005],[.037,.878,.045,.003],[.056,.885,.054,0]],.7)
 }else if(f===3){
  for(let i=-3;i<=3;i++)lock(i*.012,i*.023,i*.024,.702+(i%2)*.003,.024,i===1?light:hair)
 }else if(f===4||f===5){
  const s=f===4?1:-1
  lock(-s*.034,-s*.061,-s*.092,.682,.035)
  for(let i=0;i<4;i++)lock(s*(.034-.017*i),s*(.068-.023*i),s*(.087-.023*i),
   .665-.015*i,.037,i===2?light:hair,.137+.003*i)
 }else{
  for(const s of [-1,1]){
   lock(s*.026,s*.069,s*.095,.658,.034)
   lock(s*.01,s*.041,s*.088,.717,.032,light)
  }
 }
}

export function hairModules(p:Pen,a:Avatar){
 // Keep the fringe separate from the back so a helmet can cover the parting.
 if(a.cut===3&&a.tipMix)for(let i=-3;i<=3;i++){
  const x=i*.025
  strand(p,a.hair,[[x*.7,.791,-.09,.028],[x,.712,-.134+.004*i*i,.025],
   [x,.665,-.125+.004*i*i,.023],[x*.91,.608+.004*i*i,-.094,0]],.7)
 }
 const locks=p.finish()
 locks.name='hair-modules'
 bangs(p,a)
 const side=a.sidelocks
 if(side>=2)for(const s of [-1,1]){
  const end=[0,0,.609,.51,.333,.467][side],wave=side===5?.026:0
  const path:StrandPoint[]=[[s*.052,.797,.037,.024],[s*.087,.75,.067,.021]]
  for(let j=0;j<=9;j++){
   const t=j/9
   path.push([s*(.088+.012*Math.sin(4.15*t)+wave*sin(9*t)),.72+(.001+end-.72)*t,
    .073+Math.max(0,.67-end)*.29*t,.013*(1-t**2)])
  }
  strand(p,a.hair,path,.8)
 }
 // A short parting streak is also available on close crops with no fringe.
 if(a.streak&&a.fringe<2){
  const tint=new T.Color(a.hair).lerp(new T.Color(a.streakColor),a.streak/100).getHex()
  strand(p,tint,[[.004,.849,-.041,.006],[.027,.861,.005,.01],[.047,.826,.057,.013],[.058,.767,.089,0]],.36)
 }
 const front=p.finish()
 front.name='front-locks'
 if(a.hat===2)front.scale.set(.92,1,.84)
 locks.add(front)
 const dye=new T.Color(a.tipColor),temp=new T.Color()
 const length=a.cut>=4?a.hairLength/100:a.cut===2?.3:.15
 locks.traverse(part=>{
  if(!(part instanceof T.Mesh))return
  const {position,color}=part.geometry.attributes
  for(let j=0;j<position.count;j++){
   const y=position.getY(j),t=(.824-y)/length
   const mix=a.tipMix*.01*T.MathUtils.smoothstep(t,.28,.94)
   temp.fromBufferAttribute(color,j).lerp(dye,mix)
   color.setXYZ(j,temp.r,temp.g,temp.b)
  }
 })
 return locks
}
