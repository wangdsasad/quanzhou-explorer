import * as T from 'three'
import {Pen,PI,type V} from '../geometry'
import {fingers} from './rules'

// Palm starts at the wrist. The same thumb-first bit masks drive the
// selector, the reveal and the actual 3D fingertips.
export function sign(n:number,skin:number){
 const p=new Pen(),bits=fingers[n]
 p.ball(0,.031,0,.048,.045,.028,skin,2)
 for(let j=1;j<=4;j++){
  const x=(j-2.5)*.021
  if(bits[j]==='1'){
   const tip:V=[x*1.76,[0,.126,.142,.132,.108][j],.006]
   p.line([x,.05,0],tip,.0118,skin,10,.83)
   p.ball(...tip,.0099,.011,.01,skin,1)
  }else{
   p.ball(x,.065,.006,.012,.02,.023,skin,2)
   p.line([x,.067,.015],[x,.041,.031],.011,skin,10)
  }
 }
 const thumb:V=n?[n===1?-.051:-.081,n===1?.129:.079,.01]:[.011,.05,.049]
 p.line([-.036,.026,.011],thumb,.0175,skin,12,.73)
 p.ball(...thumb,.013,.014,.013,skin,2)
 return p.finish()
}
export function handDrawing(n:number){
 const bits=fingers[n]
 let paths='<path d="M13 20Q13 16 17 16H31Q35 16 35 21V29Q34 37 26 38H22Q15 38 12 31Z"/>'
 for(let j=1;j<=4;j++){
  const x=12+j*5
  paths+=bits[j]==='1'?'<path d="M'+x+' 21L'+(x+(j-2.5)*2)+' '+[0,7,4,6,10][j]+'"/>':
   '<path d="M'+x+' 21v3"/>'
 }
 return '<svg viewBox="0 0 44 42" aria-hidden="true">'+paths+'<path d="'+
  (n?'M16 30L7 18':'M15 30L24 27')+'"/></svg>'
}

// Original paper wrap. Each half-turn of the bottle shows the same artwork.
function paper(){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=768
 const c=canvas.getContext('2d')!
 const blue='#064897',gold='#f7bd4a',white='#fffef5'
 c.fillStyle=white;c.fillRect(0,0,768,768)
 function band(y:number,h:number,color:string){
  c.fillStyle=color;c.fillRect(0,y,768,h)
 }
 band(0,24,gold);band(32,11,blue)
 band(704,64,blue);band(746,22,gold)
 // Waves below the type and a six-armed ice crystal above it.
 for(let j=0;j<3;j++){
  c.fillStyle=['#94e2fa','#148bd1',blue][j]
  const y=538+j*47
  c.beginPath();c.moveTo(0,y)
  c.bezierCurveTo(179,y-124,435,y+110,768,y)
  c.lineTo(768,741);c.lineTo(0,741);c.fill()
 }
 c.save();c.translate(384,153)
 c.strokeStyle=blue;c.lineCap='round';c.lineWidth=15
 for(let k=0;k<6;k++){
  c.rotate(PI/3)
  c.beginPath();c.moveTo(0,0);c.lineTo(0,-86)
  c.moveTo(-28,-67);c.lineTo(0,-43);c.lineTo(28,-67);c.stroke()
 }
 c.fillStyle=gold;c.beginPath();c.arc(0,0,16,0,2*PI);c.fill();c.restore()
 const fonts='"Microsoft YaHei","PingFang SC","Noto Sans CJK SC",sans-serif'
 c.textAlign='center';c.textBaseline='middle';c.lineJoin='round'
 c.font='900 240px '+fonts;c.fillStyle=c.strokeStyle='#042f75';c.lineWidth=7
 c.strokeText('雪花',384,387,472);c.fillText('雪花',384,387,472)
 c.font='bold 81px '+fonts;c.fillStyle=white;c.fillText('啤 酒',384,691)
 // Soft shade printed at the two edges keeps the cylinder round in low light.
 const shade=c.createLinearGradient(0,0,768,0)
 shade.addColorStop(0,'#001a5266');shade.addColorStop(.36,'#001a5200')
 shade.addColorStop(.64,'#001a5200');shade.addColorStop(1,'#001a5266')
 c.fillStyle=shade;c.fillRect(0,0,768,768)
 const texture=new T.CanvasTexture(canvas)
 texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4
 texture.wrapS=T.RepeatWrapping;texture.repeat.x=2
 return new T.MeshBasicMaterial({map:texture,toneMapped:false})
}

// Origin at the lower grip. The neck follows +Y up to the open rolled lip.
export const spout=new T.Vector3(0,.372,0)
export function beerBottle(){
 const bottle=new T.Group()
 const profile=[
  [0,-.053],[.037,-.061],[.046,-.064],[.052,-.061],[.055,-.052],
  [.055,-.046],[.054,-.04],[.054,.186],[.053,.201],[.048,.217],
  [.034,.236],[.028,.247],[.024,.261],[.02,.336],[.02,.344],
  [.022,.346],[.022,.35],[.02,.353],[.02,.358],[.024,.361],
  [.024,.368],[.022,spout.y],[.015,spout.y],[.014,.368],[.014,.342],[0,.338]
 ]
 const glass=new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),64)
 // Tint the thick heel and rim. Two long reflections also read in the dark
 // streets where the sun is below the roofline and there is no environment map.
 const colors:number[]=[],tint=new T.Color(),glint=new T.Color(0xccfff1)
 for(let j=0;j<=64;j++){
  const x=Math.sin(j*PI/32)
  const reflection=.76*Math.exp(-((x+.63)**2)*175)+.39*Math.exp(-((x-.8)**2)*106)
  for(const [k,[,y]] of profile.entries()){
   tint.setHex(k>=23?0x032417:y<-.04?0x08422a:y>.343?0x0b643a:0x087449)
   tint.multiplyScalar(1-.51*x*x)
   if(k>=2&&k<23)tint.lerp(glint,reflection*(y<-.04?.31:y<.2?.62:.84))
   if(k===5||k===9||k===21)tint.lerp(glint,.24)
   colors.push(tint.r,tint.g,tint.b)
  }
 }
 glass.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 const body=new T.Mesh(glass,new T.MeshPhongMaterial({
  vertexColors:true,emissive:0x022214,specular:0xaceacb,shininess:88
 }))
 body.castShadow=body.receiveShadow=true
 const label=new T.Mesh(new T.CylinderGeometry(.0546,.0546,.134,64,1,true,-PI/2),paper())
 label.position.y=.116
 const foil=new Pen()
 foil.cyl(0,.29,0,.023,.0247,.032,0x1358a4,32)
 for(const [y,r] of [[.272,.025],[.308,.0232]]){
  foil.cyl(0,y,0,r,r,.005,0xffcb52,32)
 }
 foil.cyl(0,.295,0,.0236,.0238,.006,0xfff6da,32)
 bottle.add(body,label,foil.finish())
 return bottle
}
export function flow(parent:T.Object3D){
 // Two draw calls for the stream and all airborne droplets. Everything is
 // sampled analytically from the round clock, including on replay or skip.
 const group=new T.Group(),segments=10
 const liquid=new T.MeshBasicMaterial()
 const jets=new T.InstancedMesh(new T.CylinderGeometry(1,1,1,10),liquid,segments*2)
 const spray=new T.InstancedMesh(new T.SphereGeometry(1,8,6),liquid,128)
 jets.frustumCulled=spray.frustumCulled=false
 group.visible=false;group.add(jets,spray);parent.add(group)
 const honey=new T.Color(0xf59a23),gold=new T.Color(0xffca54),shine=new T.Color(0xfff7c2)
 const foam=new T.Color(0xfffdf2),cream=new T.Color(0xffe5a1)
 const up=new T.Vector3(0,1,0),a=new T.Vector3(),b=new T.Vector3(),axis=new T.Vector3()
 const stamp=new T.Object3D()
 function add(mesh:T.InstancedMesh,color:T.Color){
  stamp.updateMatrix()
  mesh.setMatrixAt(mesh.count,stamp.matrix)
  mesh.setColorAt(mesh.count++,color)
 }
 function droplet(x:number,y:number,z:number,r:number,vx:number,vy:number,c:T.Color){
  stamp.position.set(x,y,z);stamp.scale.set(r,r*(1.28+Math.abs(vy)*.68),r)
  stamp.rotation.set(0,0,Math.atan2(-vx,vy))
  add(spray,c)
 }
 function froth(x:number,y:number,z:number,r:number,c:T.Color){
  stamp.position.set(x,y,z);stamp.scale.setScalar(r);stamp.rotation.set(0,0,0)
  add(spray,c)
 }
 const {sin,cos}=Math
 // A round little bubble and its pin highlight for the final hiccup.
 const soap=new T.MeshBasicMaterial({color:0xfff7cd,transparent:true,opacity:.93,depthWrite:false})
 const hoops=new T.InstancedMesh(new T.TorusGeometry(1,.095,5,24),soap,3)
 hoops.frustumCulled=false;group.add(hoops)
 return (from:T.Vector3,to:T.Vector3,t:number)=>{
  const seconds=t*1.13,hiccup=seconds+.97-2.704
  group.visible=seconds>=0&&seconds<1.44||hiccup>=0&&hiccup<.496
  if(!group.visible)return
  jets.count=spray.count=hoops.count=0
  const d=to.x>from.x?1:-1
  if(hiccup>=0){
   for(let j=0;j<3;j++){
    const u=(hiccup-j*.073)/.35
    if(u<=0||u>=1)continue
    const x=to.x-d*(.021+.212*u+.047*sin(u*5+j*3)),y=to.y+.032+u*(.278-.044*j)
    const z=to.z+.076,r=(.047-j*.01)*Math.sqrt(sin(u*PI))
    stamp.position.set(x,y,z);stamp.scale.setScalar(r);stamp.rotation.set(0,0,0)
    stamp.updateMatrix();hoops.setMatrixAt(hoops.count++,stamp.matrix)
    droplet(x-r*.48,y+r*.49,z,r*.166,0,0,shine)
   }
   hoops.instanceMatrix.needsUpdate=true
  }else{
   // A short pour bridges the actual gap, even with unequal arm lengths.
   const head=Math.min(1,t/.068),tail=T.MathUtils.clamp((t-.91)/.09,0,1)
   const arc=Math.min(.095,from.distanceTo(to)*.46)
   function point(v:T.Vector3,u:number){
    const edge=u*(1-u)
    v.lerpVectors(from,to,u)
    v.y+=edge*arc*(1+.081*sin(23*u-t*39))
    v.z+=edge*arc*.15*sin(13*u-25*t)
   }
   point(a,tail)
   for(let j=1;j<=segments&&head>tail;j++){
    const u=tail+(head-tail)*j/segments
    point(b,u)
    axis.subVectors(b,a)
    const len=axis.length()
    const r=(.012+.0013*sin(18*u-35*t)+.001*cos(39*u-43*t))*Math.min(1,10*(head-tail))
    stamp.position.lerpVectors(a,b,.5)
    stamp.quaternion.setFromUnitVectors(up,axis.normalize())
    stamp.scale.set(r,len+.003,r);add(jets,honey)
    stamp.position.z+=r*.715
    stamp.scale.set(r*.46,len+.003,r*.46)
    add(jets,cos(9*u-21*t)>.1?shine:gold)
    a.copy(b)
   }
   // A small collar on the rim and a second patch on the lower lip. The
   // latter stays with the moving face and breaks up as the bottle retreats.
   const build=T.MathUtils.smoothstep(seconds,.038,.124)
   const fade=1-T.MathUtils.smoothstep(seconds,1.12,1.411)
   for(let j=0;j<25;j++){
    const rim=j<9,centre=rim?from:to,angle=2.4*j+2.3*t
    const size=rim?Math.min(1,head*2)*(1-tail):build*fade
    if(!size)continue
    const x=centre.x+d*((rim?.014:.031)*cos(angle)-(rim?0:.008))
    const y=centre.y+(rim?.016:.022)*sin(angle)-(rim?0:.013)
    const z=centre.z+(rim?.011:.025)+.009*cos(3.7*j)
    const r=(rim?.008:.013)*size*(1+.28*sin(4*j+27*t))
    froth(x,y,z,r,j%3?foam:cream)
    froth(x-r*.52,y+r*.47,z+r*.61,r*.37,foam)
   }
   // Three swallow beats followed by the last burst of fizz on release.
   for(let beat=0;beat<4;beat++){
    const start=beat===0?.108:beat===1?.42:beat===2?.8:1.097
    for(let j=0;j<24;j++){
     const k=j+beat*26,life=.204+.089*(.5+.5*cos(k*13))
     const age=seconds-start-.041*(.5+.5*sin(k*2.38))
     if(age<0||age>life)continue
     const vx=d*(-.389+.787*sin(2.4*k)),vy=.433+1.14*(.5+.5*cos(8.7*k))
     const u=age/life,r=(.009+.005*cos(k*3.8))*Math.sqrt(1-u*u)
     const x=to.x+age*vx,y=to.y+.003+age*(vy-5.42*age),z=to.z+.025+age*(.43+.37*sin(3.1*k))
     if(j%2===0)froth(x,y,z,r*1.28,j%3?foam:cream)
     else droplet(x,y,z,r,vx,vy-10.84*age,j%3?gold:shine)
    }
   }
  }
  for(const mesh of [jets,spray])if(mesh.count){
   mesh.instanceMatrix.needsUpdate=true
   mesh.instanceColor!.needsUpdate=true
  }
 }
}
