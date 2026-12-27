import * as T from 'three'
import {Pen,type V} from '../geometry'
import {loadAvatar,type Avatar} from '../avatar'

type State={speed:number,steer:number,accel:number,lateral:number,brake:boolean,reverse:boolean,night:boolean,driving:boolean,wet:boolean}
type Path=(t:number)=>V
const {PI,abs,sin,cos,sqrt,min,max}=Math
const mix=T.MathUtils.lerp
const sides=[-1,1] as const
const front=1.385,rear=-1.285,radius=.311
const paint=0x108498,light=0x2494a6,dark=0x085469,ink=0x141e29,chrome=0xb7c9cd

// Highlights come from the shared normals on each curved panel.
// Stamp the resulting surface into Pen's material batch, just like street props.
function panel(p:Pen,m:T.Material,color:number,n:number,h:number,f:(s:number,t:number)=>V){
 const pts:number[]=[],index:number[]=[]
 for(let j=0;j<=h;j++)for(let i=0;i<=n;i++){
  const a=j*(n+1)+i,b=a+n+1
  pts.push(...f(i/n,j/h))
  if(i<n&&j<h)index.push(a,a+1,b,a+1,b+1,b)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setIndex(index)
 g.computeVertexNormals()
 p.primitive(g,0,0,0,1,1,1,color,0,0,0,m)
 g.dispose()
}
function trim(p:Pen,curve:Path,r:number,color:number,m:T.Material,n=10){
 let a=curve(0)
 for(let i=1;i<=n;i++){
  const b=curve(i/n);p.line(a,b,r,color,6,1,m);a=b
 }
}
function plate(){
 const canvas=document.createElement('canvas')
 canvas.width=512;canvas.height=160
 const c=canvas.getContext('2d')!
 c.fillStyle='#12459f';c.fillRect(0,0,512,160)
 c.strokeStyle='#fff';c.lineWidth=6;c.strokeRect(9,9,494,142)
 c.fillStyle='#fff';c.textAlign='center';c.textBaseline='middle'
 c.font='bold 110px "Microsoft YaHei",sans-serif';c.fillText('闽C·05950',256,84,448)
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 return new T.MeshBasicMaterial({map})
}

// A soft clear-coat reflection in world space. The changing skyline is sampled
// by reflection direction without needing to render six additional city views.
function lacquer(m:T.MeshPhongMaterial,glass:boolean,day:{value:number}){
 m.customProgramCacheKey=()=>glass?'tinted-glass':'clear-coat'
 m.onBeforeCompile=shader=>{
  shader.uniforms.daylight=day
  shader.fragmentShader='uniform float daylight;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 eye=normalize(vViewPosition);
   vec3 reflected=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
   float edge=pow(1.-clamp(dot(eye,normal),0.,1.),3.);
   float stripe=smoothstep(-.12,.03,reflected.y)*(1.-smoothstep(.04,.42,reflected.y));
   float roofs=sin(20.*reflected.x+8.*reflected.z)*.04+sin(11.*reflected.z)*.06;
   float sky=smoothstep(.1+roofs,.15+roofs,reflected.y);
   vec3 light=mix(vec3(.19,.26,.31),vec3(.12,.31,.52),sky);
   light+=vec3(.32,.48,.54)*stripe;
   light*=daylight*mix(.18,1.,smoothstep(-.54,.25,reflected.y));
   outgoingLight+=light*(${glass?'.34+.75*edge':'.09+.43*edge'});
   #include <opaque_fragment>
  `)
 }
}
function contact(root:T.Group){
 const canvas=document.createElement('canvas')
 canvas.width=128;canvas.height=256
 const c=canvas.getContext('2d')!
 c.filter='blur(9px)';c.fillRect(13,19,102,218)
 const tex=new T.CanvasTexture(canvas)
 const shadow=new T.Mesh(new T.PlaneGeometry(2.24,5.12),new T.MeshBasicMaterial({map:tex,transparent:true,opacity:.49,depthWrite:false}))
 shadow.rotation.x=-PI/2;shadow.position.y=.034
 root.add(shadow)
}

function wheels(root:T.Group){
 const p=new Pen()
 const ring=(r:number,thickness:number,x:number,col:number)=>{
  const g=new T.TorusGeometry(r,thickness,8,32)
  p.primitive(g,x,0,0,1,1,1,col,0,PI/2)
  g.dispose()
 }
 const disc=(r:number,w:number,x:number,col:number)=>p.primitive(new T.CylinderGeometry(r,r,w,36),x,0,0,1,1,1,col,0,0,PI/2)
 disc(radius,.154,0,0x171a21)
 for(const s of sides){
  ring(.287,.024,s*.076,0x1d2028)
  disc(.287,.044,s*.078,0x1c2026)
  ring(.254,.003,s*.101,0x32363c)
 }
 disc(.215,.014,.099,0x424952);ring(.211,.007,.106,chrome)
 disc(.166,.006,.108,0x555d66)
 for(let j=0;j<5;j++){
  const a=j*2*PI/5
  for(const t of sides)p.box(.116,.121*cos(a)+t*.024*sin(a),.121*sin(a)-t*.024*cos(a),
    .018,.164,.026,0xbfc9cb,a-t*.21)
 }
 disc(.054,.019,.123,0x919da8);disc(.031,.005,.134,ink)
 for(let i=0;i<5;i++)p.ball(.134,.041*cos(i*2*PI/5),.041*sin(i*2*PI/5),.005,.007,.007,ink)
 const tyre=p.finish(),units:{axle:T.Group,rim:T.Group,s:number,z:number}[]=[]
 for(const s of sides)for(const z of [front,rear]){
  const axle=new T.Group(),rim=tyre.clone()
  axle.position.set(.752*s,radius,z);axle.add(rim);root.add(axle)
  rim.rotation.y=s<0?PI:0
  units.push({axle,rim,s,z})
 }
 return (angle:number,ds:number)=>{
  const k=Math.tan(angle)/2.67
  for(const {axle,rim,s,z} of units){
   const scale=1-s*.752*k
   axle.rotation.y=z===front?Math.atan2(2.67*k,scale):0
   rim.rotation.x=(rim.rotation.x+ds*scale/(radius*cos(axle.rotation.y)))%(PI*2)
  }
 }
}

// Surface stations in local coordinates. Axles remain independent of suspension.
const belt=(z:number)=>.901-.027*z-.027*z*z+.089*T.MathUtils.smoothstep(-z,1.39,2.2)
const flank=(z:number)=>.875+.014*cos(z*2.23-PI)-.026*T.MathUtils.smoothstep(abs(z),1.73,2.1)
const cap=(u:number)=>2.275-.055*u*u-.255*u**6
const sill=(z:number)=>{
 const d=min(abs(z-front),abs(z-rear))
 return d<.373?.324+sqrt(.373**2-d*d):.171+.036*(abs(z)/2)**2
}
function shell(p:Pen,metal:T.Material){
 const height=(z:number)=>belt(z)-.068
 for(const s of sides){
  const stops=[-cap(1),-.9,-.75,-.45,0,.5,.87,.98,cap(1)]
  for(const axle of [front,rear])for(let i=-18;i<=18;i++)stops.push(axle+.373*sin(i*PI/36))
  stops.sort((a,b)=>a-b)
  const rows:number[][]=[]
  for(let i=0;i<stops.length;i++){
   const z=stops[i],w=flank(z),top=height(z)
   const cut=i===0||i===stops.length-1?.218:
    abs(abs(z-front)-.373)<.0001||abs(abs(z-rear)-.373)<.0001?.324:sill(z)
   rows.push([z,w,top,cut])
  }
  const point=(u:number,t:number,dx=0):V=>{
   const [z,w,top,cut]=rows[Math.round(u*(rows.length-1))]
   return [s*(w+dx-.043*(1-t)**4+.008*sin(t*PI)-.009*sin(t*2*PI)),mix(cut,top,t),z]
  }
  panel(p,metal,paint,rows.length-1,8,point)
  panel(p,metal,ink,rows.length-1,1,(u,t)=>point(u,0,-.16*t))
  for(const axle of [front,rear]){
   const lip=(u:number):V=>{
    const a=(u-.5)*PI,z=axle+.373*sin(a)
    return [s*(flank(z)-.035),.324+.373*cos(a),z]
   }
   trim(p,lip,.014,dark,metal,36)
   panel(p,metal,ink,36,1,(u,t)=>{
    const [,y,z]=lip(u);return [s*.675,mix(.192,y,t),z]
   })
   for(const j of sides){
    const z=axle+.373*j,x=flank(z)-.043
    p.box(s*(x-.075),.255,z,.15,.164,.016,ink,0,0,0,metal)
   }
  }
  p.box(.832*s,.217,.05,.081,.087,1.91,dark,0,0,0,metal)
  p.box(.873*s,.236,.05,.008,.015,1.83,chrome,0,0,0,metal)
  for(const z of [-1.813,1.866]){
   const d=z<0?.31:.215
   p.box(.733*s,.252,z,.132,.13,d,dark,0,0,0,metal)
  }
  // Shoulder and a gentle crown over bonnet and boot.
  panel(p,metal,paint,32,8,(u,t)=>{
   const z=(2*u-1)*cap(1)
   return [s*flank(z)*(.88+.12*cos(t*PI/2)),height(z)+.068*sin(t*PI/2),z]
  })
  for(const z of [-.931,-.139,.912]){
   trim(p,t=>{
    const a=z+(z<-.8?.197:0)*(1-t)**2
    const y=mix(z<-.8?.506:.241,height(a),t)
    const v=1-(height(a)-y)/(height(a)-sill(a))
    return [s*(flank(a)-.043*(1-v)**4+.008*sin(v*PI)-.009*sin(2*v*PI)+.003),y,a]
   },.004,ink,metal)
  }
  for(const z of [-.785,.034]){
   const x=s*(flank(z)+.016),y=height(z)-.049
   p.ball(x,y,z,.011,.023,.112,dark,1,metal)
   p.ball(x+s*.009,y+.005,z,.013,.014,.084,chrome,1,metal)
  }
  trim(p,u=>{
   const z=3.88*u-1.94
   return [s*(flank(z)+.003),height(z)-.008,z]
  },.006,light,metal,28)
  // Bonnet and boot seams swept out toward the lamp shoulders.
  for(const j of sides)trim(p,u=>{
   const z=mix(j>0?1.13:-1.54,cap(1)*j,u)
   const x=mix(j>0?.652:.592,j>0?.467:.594,u)
   return [s*x,belt(z)+.032*(1-(x/(.88*flank(z)))**2)+.001,z]
  },.004,dark,metal,12)
 }
 // Crown from wing to wing. Round the corners of both bumpers in plan.
 panel(p,metal,paint,32,34,(u,t)=>{
  const a=2*u-1,z=(2*t-1)*cap(1)
  return [a*.88*flank(z),belt(z)+.032*(1-a*a),z]
 })
 for(const s of sides){
  const z=s*cap(1),w=flank(z),base=height(z)
  const nose=(u:number,t:number):V=>{
   const a=2*u-1
   return [w*a*(1-.049*(1-t)**4),mix(.218,base+.012*(1-a*a),t),s*(cap(a)-.085*(1-t)**5*(1-a*a))]
  }
  panel(p,metal,paint,40,9,nose)
  panel(p,metal,paint,40,6,(u,t)=>{
   const a=2*u-1,angle=PI*t/2
   const end=cap(a),h=.068+.020*(1-a*a)
   return [a*w*(1-.12*(1-cos(angle))),base+.012*(1-a*a)+h*sin(angle),
    s*(cap(1)+(end-cap(1))*cos(angle))]
  })
 }
 p.box(0,.247,0,1.37,.148,3.94,ink,0,0,0,metal)
}

function cabin(p:Pen,metal:T.Material,glass:T.Material){
 const seat=0x323440
 const roof=(x:number,z:number)=>1.46-.065*(z+.194)**2-.088*x*x
 const corners=(t:number)=>[mix(-1.528,-.84,t)-.078*sin(t*PI),mix(1.112,.456,t)+.058*sin(t*PI)]
 const edge=(z:number,t:number)=>mix(.785,.636,t)-.044*(z*.81)**2+.019*sin(t*PI)
 const side=(u:number,t:number):V=>{
  const [a,b]=corners(t),z=mix(a,b,u),x=edge(z,t)
  return [x,mix(belt(z)-.007,roof(x,z),t),z]
 }
 for(const s of sides){
  const at=(u:number,t:number,dx=0):V=>{
   const [x,y,z]=side(u,t);return [s*(x+dx),y,z]
  }
  // Side glass inset follows the changing width of the A and C pillars.
  const start=(t:number)=>.114-.027*sin(t*PI),end=(t:number)=>.964-.014*t
  const glassEdge=(t:number)=>t*.84+.058
  panel(p,glass,0x354956,14,10,(u,v)=>{
   const t=glassEdge(v);return at(mix(start(t),end(t),u),t)
  })
  for(const right of [false,true]){
   panel(p,metal,paint,4,12,(u,t)=>at(right?mix(end(t),1,u):u*start(t),t))
   panel(p,metal,paint,16,3,(u,t)=>at(u,right?mix(glassEdge(1),1,t):t*glassEdge(0)))
   trim(p,v=>{const t=glassEdge(v);return at(right?end(t):start(t),t)},.021,ink,metal)
   const t=glassEdge(+right)
   trim(p,u=>at(mix(start(t),end(t),u),t),.023,ink,metal,20)
   trim(p,u=>at(mix(start(t),end(t),u),t,.018),.009,chrome,metal,20)
  }
  for(const z of [-.817,-.139]){
   panel(p,metal,ink,2,8,(u,v)=>{
    const t=glassEdge(v),[a,b]=corners(t)
    return at((z+(z<-.8?.218:.014)*t+(u-.5)*(z<-.8?.038:.108)-a)/(b-a),t,.009)
   })
  }
  // Interior surfaces remain visible through the raked glazing.
  for(const z of [-.697,.198]){
   p.box(.349*s,1.032,z,.448,.318,.14,seat,-.17,0,0,metal)
   p.ball(.349*s,1.236,z-.048,.142,.117,.076,0x212731,1,metal)
  }
  p.line([s*.737,.922,.75],[s*.885,.993,.729],.036,ink,7,1,metal)
  p.ball(.921*s,1.006,.716,.085,.066,.117,paint,1,metal)
  p.ball(.925*s,.973,.716,.081,.041,.11,ink,1,metal)
  p.ball(.925*s,.999,.646,.068,.048,.009,chrome,1,metal)
  const point=(u:number,t:number):V=>{
   const [w,y,z]=side(s===1?1:0,t),a=2*u-1
   return [a*w,y+(.088*w*w*t+.059*(1-t))*(1-a*a),z+s*.106*(1-a*a)*(1-t)]
  }
  panel(p,glass,0x385266,20,12,(u,t)=>point(u,mix(.022,.978,t)))
  for(const t of [0,1])trim(p,u=>point(u,t),t?.021:.023,t?dark:ink,metal,20)
  if(s<0)for(let i=0;i<8;i++)trim(p,u=>point(mix(.052,.948,u),.136+i*.093),.0016,0x51494a,metal)
  for(const u of [0,1]){
   trim(p,t=>point(u,t),.031,paint,metal)
   trim(p,t=>point(u?.028:.972,t),.013,ink,metal)
  }
 }
 panel(p,metal,paint,16,14,(u,t)=>{
  const z=mix(-.84,.456,t),x=edge(z,1)*(u*2-1)
  return [x,roof(x,z),z]
 })
 p.box(0,.985,-.225,1.427,.091,1.782,ink,0,0,0,metal)
 p.ball(0,.973,.752,.721,.075,.269,ink,1,metal)
 p.ball(0,1.429,-.676,.037,.067,.084,dark,1,metal)
 const wheel=new T.TorusGeometry(.155,.014,6,26)
 p.primitive(wheel,.349,1.037,.612,1,1,1,ink,.196,0,0,metal)
 wheel.dispose()
 p.box(.349,1.038,.612,.29,.032,.029,ink,0,0,0,metal)
 p.box(0,1.321,.613,.218,.059,.046,ink,0,0,0,metal)
}

// Only the seated upper body is visible. Read the saved appearance once per
// entry, and keep the walker's rig free to resume immediately on dismount.
function occupant({skin,hair,shirt,glasses,cut}:Avatar){
 const p=new Pen()
 p.ball(0,1.029,.345,.196,.126,.112,shirt,2)
 p.cyl(0,1.157,.342,.063,.073,.14,skin)
 p.ball(0,1.253,.367,.096,.122,.108,skin,2)
 p.ball(0,1.315,.338,.108,.088,.12,hair,2)
 p.ball(0,1.242,.282,.099,cut===1?.152:.096,.062,hair,1)
 p.line([.159,1.114,.369],[-.111,1.023,.462],.016,ink)
 for(const s of sides){
  p.ball(.039*s,1.249,.464,.009,.008,.007,ink)
  if(glasses)p.ball(.039*s,1.249,.468,.035,.023,.009,0x25232d,1)
  p.line([.138*s,1.077,.372],[.189*s,.992,.454],.057,shirt)
  p.line([.189*s,.992,.454],[.139*s,1.095,.612],.032,skin)
  p.ball(.139*s,1.095,.612,.033,.044,.037,skin,1)
 }
 const person=p.finish()
 person.position.x=.349
 return person
}

function lighting(p:Pen,metal:T.Material,red:T.Material,stop:T.Material,white:T.Material,backup:T.Material){
 const number=plate(),face=new T.PlaneGeometry()
 for(const sign of sides){
  const back=sign<0,w=flank(cap(1)*sign),base=belt(cap(1)*sign)-.068
  const at=(x:number,y:number,d=.006):V=>[x,y,sign*(cap(x/w)+d)]
  const band=(a:number,b:number,y:number,h:number,c:number,m=metal,d=.008,curve=0)=>{
   panel(p,m,c,18,1,(u,t)=>{
    const x=mix(a,b,u)
    return at(x,y+t*h+curve*u*u,d)
   })
  }
  const y=back?.577:.438
  band(-.779,.779,.263,.116,ink)
  band(-.741,.741,.297,.018,chrome,metal,.012)
  if(!back){
   band(-.482,.482,.344,.246,ink)
   for(let i=0;i<5;i++)band(-.439,.439,.36+.047*i,.011,0x45505c,metal,.016)
   band(-.459,.459,.581,.027,chrome,metal,.015)
  }else{
   band(-.452,.452,.502,.183,dark,metal,.009)
   band(-.698,.698,.704,.022,chrome,metal,.011)
   band(-.738,.738,.742,.078,0x271c27,metal,.01)
   band(-.747,.747,.783,.025,0xae1623,red,.014)
   band(-.643,.643,.469,.009,ink)
  }
  p.box(0,y,sign*2.283,.483,.164,.024,ink,0,0,0,metal)
  p.primitive(face,0,y,sign*2.298,.445,.137,1,0xffffff,0,back?PI:0,0,number)
  // Abstract twin wave badge and low-mounted plate.
  const badgeY=back?.782:.595
  p.ball(0,badgeY,sign*2.295,.068,.045,.013,chrome,1,metal)
  p.ball(0,badgeY,sign*2.302,.052,.03,.009,ink,1,metal)
  trim(p,t=>[.081*t-.04,badgeY+.011*sin(2*PI*t),sign*2.313],.006,chrome,metal)
  for(const s of sides){
   if(back){
    band(.398*s,.834*s,.694,.132,0x4e1421,metal,.014,.014)
    band(.421*s,.827*s,.72,.09,0x931320,red,.02,.019)
    band(.41*s,.82*s,.777,.029,0xff3930,stop,.025,.016)
    band(.49*s,.624*s,.731,.023,0xa7b4bf,backup,.024)
    band(.591*s,.763*s,.382,.033,0xbf1825,red,.016,.024)
   }else{
    band(.381*s,.817*s,.511,.134,ink,metal,.012,.042)
    band(.436*s,.801*s,.548,.08,0x869baa,metal,.016,.037)
    band(.411*s,.805*s,.604,.026,0xddeeff,white,.023,.028)
    band(.462*s,.661*s,.561,.031,0xe8f3ed,white,.022,.019)
    band(.585*s,.77*s,.39,.049,ink,metal,.013)
   }
  }
 }
 p.box(0,1.028,-1.52,.332,.018,.052,0xc42b28,0,0,0,stop)
}

export function createSedan(){
 const root=new T.Group(),p=new Pen(),spin=wheels(root)
 root.name='泉州 · 三厢轿车'
 const metal=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,shininess:52,specular:0x687b87})
 const glass=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,opacity:.64,shininess:86,specular:0x808f99})
 glass.forceSinglePass=true
 const day={value:1}
 lacquer(metal,false,day);lacquer(glass,true,day)
 contact(root)
 const lamp=()=>new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
 const red=lamp(),stop=lamp(),white=lamp(),backup=lamp()
 shell(p,metal);cabin(p,metal,glass);lighting(p,metal,red,stop,white,backup)
 const body=p.finish()
 body.name='车身';body.children.forEach(o=>o.castShadow=true)
 root.add(body)
 let person:T.Group|undefined,look=''
 const beam=new T.SpotLight(0xfff7db,0,20,.48,.64,1.35)
 beam.position.set(0,.639,2.33);beam.target.position.set(0,0,7)
 root.add(beam,beam.target)
 function update(state:State,dt:number){
  const {speed,steer,accel,lateral,brake,reverse,night,driving,wet}=state
  if(driving&&!person?.visible){
   const avatar=loadAvatar(),key=JSON.stringify(avatar)
   if(key!==look){
    if(person){body.remove(person);person.children.forEach(o=>(o as T.Mesh).geometry.dispose())}
    person=occupant(avatar);body.add(person);look=key
   }
  }
  if(person)person.visible=driving
  spin(steer,speed*dt)
  const damp=(v:number,q:number)=>T.MathUtils.damp(v,q,11,dt)
  day.value=damp(day.value,night?.2:wet?.63:1)
  body.rotation.x=damp(body.rotation.x,T.MathUtils.clamp(-accel*.0044,-.018,.032))
  body.rotation.z=damp(body.rotation.z,T.MathUtils.clamp(lateral*.007,-.044,.044))
  red.color.setScalar(driving&&brake?2.4:driving&&night?1.26:.89)
  stop.color.setScalar(driving&&brake?7:driving&&night?1.25:.75)
  white.color.setScalar(driving?(night?2.1:1.16):.49)
  backup.color.setScalar(driving&&reverse?2.6:.41)
  beam.intensity=damp(beam.intensity,driving&&night?75:0)
  metal.shininess=wet?102:52
 }
 return {root,update}
}
