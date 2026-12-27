import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {mergeGeometries,mergeVertices} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {createWheel} from './wheels.js'

// Metres, +Z forward, +X driver. Wheel centres are measured from the ground.
const {PI,abs,sin,cos,min,max,sqrt}=Math
const axle=1.18,tyre=.318,track=.75,arch=.36,sill=.156,end=1.978
const tau=2*PI,signs=[-1,1]
const mix=(a,b,t)=>a+(b-a)*t
const clamp=t=>min(1,max(0,t))
const seq=(a,b,n)=>Array.from({length:n+1},(_,i)=>mix(a,b,i/n))
const samples=(...parts)=>[...new Set(parts.flat().map(x=>Math.round(x*1e7)/1e7))].sort((a,b)=>a-b)
const v=p=>new T.Vector3(...p)

// Lengthwise section curves. Shape-preserving slopes keep the highlights
// continuous over the haunches without overshooting a local maximum.
function profile(rows){
 const slopes=rows.map((row,i)=>row.map((_,k)=>{
  if(!i||i===rows.length-1)return 0
  const a=rows[i-1],b=rows[i+1]
  const p=(row[k]-a[k])/(row[0]-a[0]),q=(b[k]-row[k])/(b[0]-row[0])
  return p*q<=0?0:2*p*q/(p+q)
 }))
 return (z,k=1)=>{
  const i=rows.findIndex(row=>row[0]>=z)
  if(i<=0)return rows[i<0?rows.length-1:0][k]
  const a=rows[i-1],b=rows[i],span=b[0]-a[0],t=(z-a[0])/span,u=1-t
  return mix(a[k],b[k],t*t*(3-2*t))+span*t*u*(u*slopes[i-1][k]-t*slopes[i][k])
 }
}

// [z, shoulder half-width, fender crown, height change at centreline]
const section=profile([
 [-end,.731,.774,.026],[-1.895,.812,.822,.017],[-1.68,.862,.848,.013],
 [-1.29,.882,.876,-.009],[-1.1,.874,.873,-.013],[-.89,.857,.836,0],
 [-.55,.846,.774,.022],[-.13,.842,.749,.026],[.29,.852,.788,.03],
 [.64,.862,.812,.022],[1.17,.876,.818,-.026],[1.47,.876,.794,-.042],
 [1.71,.855,.749,-.044],[1.887,.801,.694,-.026],[end,.747,.653,.018]
])
const W=z=>section(z),H=z=>section(z,2)
const fillet=.089
const radial=z=>abs(abs(z)-axle)
const threshold=z=>radial(z)>arch+.000001?sill:tyre+sqrt(max(0,arch*arch-radial(z)**2))
const waist=profile([[0,-.029],[.085,-.013],[.242,-.032],[.51,-.022],[.86,-.002],[1,0]])
function width(z,y){
 const fraction=(y-sill)/(H(z)-fillet-sill)
 const archGain=clamp((.51-radial(z))/.22)
 return W(z)+waist(fraction)*(1-.77*archGain)
}
// Wrap the bumpers around both corners. The wheel openings stay circular.
function corner(z,x,y){
 const q=abs(x)/W(z)
 return z-Math.sign(z)*clamp((abs(z)-1.555)/(end-1.555))**1.7*
  (.138*q*q+.068*q**6+.032*clamp((.333-y)/.177)**2)
}
function side(s,z,y,d=0){
 const x=width(z,y)
 return [s*(x+d),y,corner(z,x,y)]
}
function shoulder(s,z,t){
 const x=s*(W(z)-fillet+fillet*cos(t)),y=H(z)-fillet*(1-sin(t))
 return [x,y,corner(z,x,y)]
}
function deck(z,t,add=0){
 const x=t*(W(z)-fillet),a=abs(t)
 const sculpture=clamp((z-.29)/.57)*clamp((end-z)/.34)
 const valley=.047*sin(PI*a)**2+.023*sin(PI*a*2)**2*a
 const y=H(z)+section(z,3)*(1-a*a)**2-sculpture*valley+add
 return [x,y,corner(z,x,y)]
}

export function roadster(color=0x148db8){
 const root=new T.Group(),top=new T.Group(),boot=new T.Group()
 root.name='南风 Roadster';top.name='升起的帆布软顶';boot.name='折叠顶篷套'
 const material=(name,color,roughness,metalness=0,options={})=>
  new T.MeshStandardMaterial({name,color,roughness,metalness,side:T.DoubleSide,...options})
 const paint=material('珍珠车漆',color,.215,.43)
 const glass=material('隔热玻璃',0x79b2c0,.12,.23,{transparent:true,opacity:.35,depthWrite:false})
 const steel=material('抛光合金',0xdce7e9,.22,.62)
 const graphite=material('枪灰饰板',0x1c2930,.25,.29)
 const lens=material('蓝晶透镜',0x487f99,.13,.45)
 const red=material('石榴红尾灯',0xba1422,.22,.24)
 const running=material('日间灯',0xe3f9ff,.26,.14,{emissive:0xd3f5ff})
 const brake=material('制动灯带',0xff382a,.21,.16,{emissive:0xff2010})
 const trim=material('内饰与哑光饰件',0xffffff,.69,.018,{vertexColors:true})
 const navy=0x142237,black=0x11161a,rubber=0x20262b,leather=0xaa572c,sideTan=0x763418,
  weave=0xcc7843,welting=0xefad69,amber=0xff9a2d
 // Each moving assembly has its own set of batches. Interior colours share
 // one material and the glazing stays separate from the opaque surfaces.
 const batches=new Map()
 function add(m,g,at,rot){
  const geo=g.index?g.toNonIndexed():g
  for(const key in geo.attributes)if(key!=='position'&&key!=='normal')geo.deleteAttribute(key)
  if(rot)geo.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(...rot)))
  if(at)geo.translate(...at)
  if(typeof m==='number'){
   const col=new T.Color(m),arr=new Float32Array(geo.attributes.position.count*3)
   for(let i=0;i<arr.length;i+=3)col.toArray(arr,i)
   geo.setAttribute('color',new T.BufferAttribute(arr,3));m=trim
  }
  if(!batches.has(m))batches.set(m,[])
  batches.get(m).push(geo)
 }
 function finish(group){
  for(const [m,list] of batches){
   const geometry=mergeVertices(mergeGeometries(list),1e-6)
   const mesh=new T.Mesh(geometry,m)
   mesh.name=m.name;mesh.castShadow=mesh.receiveShadow=m!==glass
   group.add(mesh)
  }
  batches.clear()
 }
 function box(m,at,size,r=0,rot){
  add(m,r?new RoundedBoxGeometry(...size,1,min(r,.475*min(...size))):new T.BoxGeometry(...size),at,rot)
 }
 function oval(m,at,size,rot){
  add(m,new T.SphereGeometry(1,18,10).scale(...size),at,rot)
 }
 function tube(m,points,r=.005,segments=6,loop=false){
  const path=new T.CatmullRomCurve3(points.map(v),loop)
  const n=points.length-(loop?0:1)
  add(m,new T.TubeGeometry(path,max(3,n<10?n*2:n),r,segments,loop))
 }
 function grid(m,A,B,f,towards,smooth=false){
  const g=new T.BufferGeometry(),positions=[],indices=[],n=B.length
  A.forEach((a,i)=>B.forEach((b,j)=>{
   positions.push(...f(a,b))
   if(i&&j){const k=i*n+j;indices.push(k-n-1,k-1,k,k-n-1,k,k-n)}
  }))
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  g.setIndex(indices);g.computeVertexNormals()
  const normal=g.attributes.normal,direction=v(towards),mean=new T.Vector3()
  for(let k=0;k<normal.count;k++)mean.add(new T.Vector3().fromBufferAttribute(normal,k))
  if(mean.dot(direction)<0){
   for(let k=0;k<indices.length;k+=3)[indices[k],indices[k+1]]=[indices[k+1],indices[k]]
   g.setIndex(indices);g.computeVertexNormals()
  }
  // Different spacing of the wheel-arch stations must not bend reflections
  // on the bonnet. Sample both tangents over a constant local distance.
  if(smooth){
   const h=.0001
   A.forEach((a,i)=>B.forEach((u,j)=>{
    const da=v(f(a+h,u)).sub(v(f(a-h,u)))
    const db=v(f(a,u+h)).sub(v(f(a,u-h)))
    const axis=da.cross(db).normalize()
    if(axis.dot(direction)<0)axis.negate()
    normal.setXYZ(i*n+j,axis.x,axis.y,axis.z)
   }))
  }
  add(m,g)
 }

 const back=-1.13,front=.385
 const cuts=seq(-PI/2,PI/2,22)
 const stations=samples(seq(-end,end,50),[back,front,-.87,-.72,.26],
  signs.flatMap(k=>cuts.map(a=>k*axle+arch*sin(a))),
  signs.flatMap(k=>signs.flatMap(s=>[k*axle+s*(arch+.004),k*axle+s*(arch+.038)])))
 const crown=seq(0,PI/2,6)
 const half=seq(0,1,14),across=seq(-1,1,28)
 const lipZ=stations.filter(z=>z>=back&&z<=front)
 const opening=profile([[back,.578],[-1.05,.663],[-.87,.699],[-.43,.702],[.237,.698],[front,.623]])
 const lip=(s,z,d=0)=>deck(z,s*opening(z)/(W(z)-fillet),d)
 for(const zs of [stations.filter(z=>z<=back),stations.filter(z=>z>=front)])
  grid(paint,zs,across,deck,[0,1,0],true)
 for(const s of signs){
  grid(paint,lipZ,[0,.24,.65,1],(z,u)=>deck(z,s*mix(opening(z)/(W(z)-fillet),1,u)),[0,1,0])
  grid(paint,stations,crown,(z,t)=>shoulder(s,z,t),[s,1,0],true)
  grid(paint,stations,seq(0,1,9),(z,t)=>side(s,z,mix(threshold(z),H(z)-fillet,t)),[s,0,0])
  grid(rubber,lipZ,[0,.2,1],(z,u)=>{
   const x=.691-.123*clamp((-z-.687)/.164)
   return [s*mix(opening(z),x,u),mix(lip(s,z)[1],.238,u),z]
  },[-s,0,0])
  tube(graphite,lipZ.map(z=>lip(s,z,.004)),.014)
  tube(steel,lipZ.map(z=>lip(s,z,.013)),.005)
  for(const k of signs){
   // The front liner must clear the inside shoulder at full steering lock.
   const inner=k>0?.431:.589
   const arc=cuts.map(a=>[k*axle+arch*sin(a),tyre+arch*cos(a),a])
   arc.unshift([k*axle-arch-.004,sill,-PI/2]);arc.push([k*axle+arch+.004,sill,PI/2])
   grid(black,arc,[0,1],([z,y],t)=>[s*mix(inner,width(z,y),t),y,z],[0,-1,0])
   grid(paint,arc,[0,.009,.022,.039],([z,y,a],d)=>
    side(s,z+sin(a)*d,y+cos(a)*d,d===.009?.007:d===.022?.006:.001),[s,0,0])
   tube(rubber,arc.map(([z,y])=>side(s,z,y,.001)),.005)
   box(black,[s*(inner-.019),.422,k*axle],[.05,.533,.755],.012)
  }
  // Tapered rocker cladding, door shut line, flush lift handle and rear fuel door.
  const sillZ=seq(-.81,.81,20)
  grid(graphite,sillZ,[0,1],(z,u)=>side(s,z,.142+.049*u,.011),[s,-.5,0])
  tube(paint,sillZ.map(z=>side(s,z,.191+.025*z*z,.014)),.016)
  tube(steel,sillZ.map(z=>side(s,z,.169,.018)),.003)
  const shut=[[-.871,.736],[-.812,.635],[-.772,.417],[-.701,.27],[-.619,.242],
   [-.29,.236],[.11,.235],[.396,.24],[.46,.312],[.487,.508],[.484,.672],[.463,.724]]
  tube(black,shut.map(([z,y])=>side(s,z,y,.003)),.0036)
  for(const [z,y] of [shut[0],shut.at(-1)]){
   const seam=[side(s,z,y,.003),...crown.slice(1).map(t=>shoulder(s,z,t)),lip(s,min(front,z))]
   tube(black,seam,.0036)
  }
  const y=.672
  oval(graphite,side(s,-.626,y,.001),[.012,.027,.091])
  box(steel,side(s,-.632,y+.009,.013),[.02,.024,.143],.01)
  oval(graphite,side(s,.622,.565,.003),[.013,.028,.076])
  oval(amber,side(s,.649,.565,.014),[.006,.014,.032])
  tube(steel,[[s*.866,.563,.627],[s*.856,.562,.595],[s*.846,.565,.55]],.005)
  if(s===1)tube(graphite,seq(0,tau,26).slice(1).map(a=>side(s,-1.536+.079*cos(a),.653+.079*sin(a),.002)),.0035,5,true)
  tube(graphite,seq(.4,1.81,26).map(z=>deck(z,s*(.788-.162*(z-.4)),.002)),.0036)
  tube(graphite,seq(-1.36,-1.9,13).map(z=>deck(z,s*.734,.003)),.0036)
  // Small teardrop door mirrors on short black stalks.
  tube(graphite,[[s*.729,.782,.176],[s*.802,.84,.151],[s*.899,.847,.115]],.023,9)
  oval(graphite,[s*.895,.871,.107],[.115,.061,.087],[0,-s*.22,0])
  oval(paint,[s*.897,.886,.121],[.115,.058,.084],[0,-s*.22,0])
  oval(lens,[s*.898,.872,.046],[.094,.046,.014],[0,-s*.22,0])
 }
 box(black,[0,.184,0],[.858,.068,3.54],.021)
 box(black,[0,.184,-axle],[1.15,.064,.756],.016)
 for(const s of signs){
  box(black,[0,.354,s*1.678],[1.18,.374,.259],.035)
  const bottom=stations.filter(z=>radial(z)>arch+.001)
  for(const span of [bottom.filter(z=>z<-axle),bottom.filter(z=>abs(z)<axle),bottom.filter(z=>z>axle)]){
   grid(black,span,[.45,1],(z,t)=>{
    const [x,y,a]=side(s,z,sill)
    return [x*t,y,a]
   },[0,-1,0])
  }
 }
 box(black,[0,.223,-.163],[1.412,.044,1.307],.013)
 tube(graphite,across.map(u=>deck(front,u*.789,.003)),.003)
 tube(graphite,across.map(u=>deck(-1.9,u*.734,.003)),.0035)

 // Bumper and lamps use the same surface projection, including the returns
 // around the corners. The circular lenses are raised above their bezels.
 let plateMaterial
 if(typeof document!=='undefined'){
  const canvas=document.createElement('canvas');canvas.width=768;canvas.height=240
  const ctx=canvas.getContext('2d')
  ctx.fillStyle='#174ca2';ctx.fillRect(0,0,768,240)
  ctx.strokeStyle='#e1f4ff';ctx.lineWidth=6;ctx.strokeRect(10,10,748,220)
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 146px "Microsoft YaHei", sans-serif'
  ctx.fillStyle='#f3fbff';ctx.fillText('闽C·NF520',384,126,698)
  const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=8
  plateMaterial=material('刺桐港号牌',0xffffff,.42,.08,{map:texture})
 }
 for(const k of signs){
  const z=end*k
  const outline=[...crown.slice(0,-1).map(t=>shoulder(-1,z,t)),...across.map(u=>deck(z,u)),
   ...crown.slice(0,-1).reverse().map(t=>shoulder(1,z,t))]
  const at=(x,y,d=0)=>[x,y,corner(z,x,y)+k*d]
  grid(paint,outline,seq(0,1,13),([x,h],t)=>{
   const y=mix(sill,h,t)
   return at(x*width(z,y)/W(z),y)
  },[0,0,k])
  function stripe(m,xs,low,high,d=.009){
   grid(m,xs,[0,1],(x,t)=>at(x,mix(low(x),high(x),t),d),[0,0,k])
  }
  function line(m,xs,y,d,r){
   tube(m,xs.map(x=>at(x,y(x),d)),r)
  }
  const circle=seq(0,tau,32).slice(1)
  function bezel(m,x,y,rx,ry,depth,r){
   tube(m,circle.map(t=>at(x+rx*cos(t),y+ry*sin(t),depth)),r,7,true)
  }
  function optic(m,x,y,rx,ry,depth,bow=.004){
   grid(m,seq(0,tau,28),[.001,.45,.8,1],(a,t)=>
    at(x+rx*t*cos(a),y+ry*t*sin(a),depth+bow*(1-t*t)),[0,0,k])
  }
  const full=seq(-.695,.695,36)
  grid(black,full,[0,1],(x,t)=>[x,sill,mix(k*1.758,corner(z,x,sill),t)],[0,-1,0])
  stripe(graphite,full,x=>.14+.025*x*x,x=>.192+.044*x*x,.009)
  line(steel,full,x=>.179+.048*x*x,.014,.005)
  if(k>0){
   // A low, gently upturned intake. Slats nest inside a continuous metal lip.
   const mouth=seq(-.552,.552,36)
   const bottom=x=>.221+.246*x*x
   const upper=x=>.433+.085*x*x-.15*(x/.552)**8
   stripe(black,mouth,bottom,upper)
   for(let i=0;i<5;i++){
    const span=.531-.007*abs(i-2)
    line(graphite,seq(-span,span,26),x=>mix(bottom(x),upper(x),.13+i*.184),.018,.008)
   }
   const edge=[...mouth.map(x=>at(x,bottom(x),.019)),...mouth.slice().reverse().map(x=>at(x,upper(x),.019))]
   tube(steel,edge,.009,7,true)
   for(const s of signs){
    const x=s*.526,y=.544
    optic(graphite,x,y,.151,.102,.01)
    bezel(steel,x,y,.153,.105,.013,.009)
    optic(lens,x,y,.133,.085,.019)
    bezel(running,x,y,.12,.074,.029,.011)
    optic(graphite,x,y,.077,.054,.03)
    optic(running,x,y,.048,.038,.037,.015)
    optic(lens,x,y,.031,.023,.044,.012)
    optic(amber,s*.672,.451,.041,.016,.017)
    optic(graphite,s*.628,.308,.055,.046,.012)
    bezel(steel,s*.628,.308,.046,.039,.022,.005)
    optic(running,s*.628,.307,.03,.024,.024)
    tube(graphite,[deck(1.81,s*.56,.002),deck(1.856,s*.48,.003),deck(1.91,s*.368,.003),deck(1.934,0,.002)],.0032)
   }
  }else{
   stripe(graphite,full,x=>.15+.025*x*x,x=>.272+.171*x*x,.013)
   line(black,full,x=>.443+.047*x*x,.005,.004)
   line(black,seq(-.372,.372,24),x=>.558+.12*x*x,.005,.004)
   line(brake,seq(-.205,.205,16),x=>.792-.014*x*x,.008,.009)
   for(const s of signs){
    const x=s*.508,y=.649
    optic(graphite,x,y,.137,.117,.01)
    bezel(steel,x,y,.132,.112,.016,.007)
    optic(red,x,y,.122,.101,.021,.011)
    bezel(brake,x,y,.096,.083,.034,.017)
    optic(graphite,x,y,.066,.054,.035)
    optic(red,x,y,.051,.041,.038,.01)
    bezel(brake,x,y,.039,.032,.046,.005)
    optic(lens,s*.34,.625,.051,.025,.01)
    line(running,seq(s*.302,s*.374,6),x=>.624+.02*x*x,.019,.007)
    line(red,seq(s*.527,s*.666,10),x=>.303+.17*x*x,.023,.016)
    line(amber,seq(s*.627,s*.695,10),x=>.666+.06*x*x,.023,.01)
    // Twin rolled exhaust tips and dark baffles.
    const tip=at(s*.506,.237,.026)
    add(steel,new T.CylinderGeometry(.058,.058,.163,24,1,true),[tip[0],tip[1],tip[2]+.075],[PI/2,0,0])
    add(steel,new T.TorusGeometry(.054,.007,7,28),tip)
    add(black,new T.CircleGeometry(.052,28),[tip[0],tip[1],tip[2]-.001],[0,PI,0])
    tube(black,[at(s*.371,.576,.006),at(s*.37,.698,.006),at(s*.397,.769,.006),deck(-1.969,s*.695,.003)],.0037)
   }
  }
  // A swept pair of sails for the local badge, with enamel behind the chrome.
  const badge=k>0?.557:.692
  optic(graphite,0,badge,.066,.041,.006)
  bezel(steel,0,badge,.067,.042,.012,.004)
  for(const s of signs)tube(steel,[at(0,badge-.021,.02),at(s*.021,badge+.006,.02),at(s*.05,badge+.015,.02)],.006)
  const y=k>0?.333:.455
  box(graphite,[0,y,k*1.994],[.474,.163,.035],.015)
  if(plateMaterial){
   const plate=new T.Mesh(new T.PlaneGeometry(.439,.138),plateMaterial)
   plate.name='闽C·NF520';plate.position.set(0,y,k*2.013);plate.rotation.y=k>0?0:PI
   root.add(plate)
  }else box(0x174ca2,[0,y,k*2.013],[.439,.138,.003])
  for(const s of signs)box(running,[s*.12,y+.078,k*2.009],[.044,.007,.01],.003)
 }

 // Sculpted two-seat tub, saddle-coloured bolsters and contrasting piping.
 box(black,[0,.511,-.869],[1.18,.561,.106],.033,[-.12,0,0])
 box(rubber,[0,.776,-1.006],[1.383,.167,.312],.035)
 box(rubber,[0,.502,.341],[1.39,.539,.201],.024)
 for(const s of signs){
  const x=.36*s
  box(sideTan,[x,.335,-.375],[.505,.122,.527],.055,[.08,0,0])
  box(weave,[x,.387,-.386],[.315,.066,.445],.031,[.082,0,0])
  box(leather,[x,.656,-.693],[.441,.55,.129],.059,[-.137,0,0])
  box(weave,[x,.678,-.617],[.301,.437,.065],.032,[-.137,0,0])
  for(const a of signs){
   box(leather,[x+.202*a,.409,-.379],[.099,.123,.447],.048,[.075,0,0])
   box(leather,[x+.186*a,.668,-.613],[.117,.472,.127],.057,[-.138,-.28*a,.086*a])
   tube(welting,[[x+.141*a,.444,-.182],[x+.153*a,.443,-.491],[x+.133*a,.496,-.549],
    [x+.125*a,.782,-.602],[x+.12*a,.889,-.652]],.0038)
   tube(steel,[[x+.074*a,.91,-.733],[x+.074*a,1.034,-.745]],.012)
  }
  for(let j=0;j<6;j++){
   box(leather,[x,.538+.052*j,-.563-.0072*j],[.24,.007,.007],.003)
   box(leather,[x,.419-.0045*j,-.424+.052*j],[.244,.006,.007],.002)
  }
  box(sideTan,[x,1.046,-.762],[.305,.227,.153],.063,[-.068,0,0])
  box(leather,[x,1.039,-.726],[.284,.207,.128],.061,[-.068,0,0])
  tube(welting,[[x-.114,1.11,-.754],[x,1.122,-.757],[x+.114,1.11,-.754]],.004)
  box(graphite,[x,.882,-.955],[.41,.083,.102],.032)
  const hoop=[[-.185,.843],[-.183,1.073],[-.146,1.168],[-.082,1.2],[.082,1.2],[.146,1.168],[.183,1.073],[.185,.843]]
  tube(steel,hoop.map(([a,h])=>[x+a,h,-.954]),.025,10)
  for(const s of signs)tube(rubber,[[x+s*.178,.897,-.953],[x+s*.184,1.051,-.953]],.028,8)
  // Padded door insert, armrest, release and seat-belt receiver.
  box(leather,[s*.689,.554,-.268],[.037,.254,1.045],.018)
  box(rubber,[s*.65,.515,-.276],[.079,.057,.525],.026)
  box(steel,[s*.669,.628,-.079],[.026,.022,.127],.01)
  box(black,[s*.123,.453,-.485],[.046,.092,.061],.009)
  box(red,[s*.123,.502,-.485],[.031,.011,.032],.004)
 }
 // Dashboard, three recessed gauges, stitched wheel and a centre tunnel.
 box(rubber,[0,.697,.235],[1.382,.181,.261],.055)
 box(leather,[0,.68,.12],[1.354,.127,.079],.033)
 box(steel,[0,.623,.083],[1.316,.009,.019],.004)
 oval(graphite,[.36,.777,.207],[.248,.123,.123])
 for(const [x,y,r] of [[.36,.8,.083],[.215,.79,.058],[.505,.79,.058],[-.57,.703,.05],[.594,.703,.05],[-.17,.703,.05]]){
  const dial=y>.75,z=dial?.085:.072
  add(steel,new T.TorusGeometry(r,.006,6,24),[x,y,z])
  add(black,new T.CircleGeometry(r,24),[x,y,z+.001],[0,PI,0])
  if(dial){
   for(let j=0;j<9;j++){
    const t=-2.24+j*.56
    box(steel,[x+r*.78*sin(t),y+r*.78*cos(t),z-.003],[.004,.01,.004],0,[0,0,-t])
   }
   tube(amber,[[x,y,z-.006],[x-r*.43,y+r*.29,z-.006]],.0035)
  }else for(let j=-1;j<=1;j++)box(graphite,[x,y+j*.018,z-.003],[.069,.006,.009])
 }
 box(black,[0,.722,.064],[.222,.139,.055],.012)
 box(lens,[0,.724,.034],[.2,.116,.009],.004)
 for(let i=-1;i<=1;i++)oval(steel,[i*.066,.585,.062],[.02,.02,.012])
 box(rubber,[0,.373,-.224],[.198,.275,.904],.028)
 box(leather,[0,.518,-.443],[.192,.072,.439],.032)
 box(graphite,[0,.511,-.011],[.171,.011,.292],.005)
 tube(steel,[[0,.514,-.023],[0,.61,-.041]],.012)
 oval(leather,[0,.618,-.042],[.038,.034,.037])
 const wheel=[.36,.795,-.081],tilt=.362
 tube(graphite,[wheel,[.36,.719,.152]],.046,10)
 add(rubber,new T.TorusGeometry(.15,.016,9,40),wheel,[tilt,0,0])
 for(const a of [0,PI,-PI/2])tube(steel,[wheel,[.36+.15*cos(a),.795+.15*sin(a)*cos(tilt),-.081+.15*sin(a)*sin(tilt)]],.014,8)
 oval(graphite,[.36,.797,-.089],[.068,.058,.034],[tilt,0,0])
 oval(steel,[.36,.804,-.12],[.018,.016,.004],[tilt,0,0])

 // One shared header on the windscreen and canopy. The rear glass is
 // a real opening in the cloth, rather than a transparent overlay.
 const header=-.141,hem=-1.359
 const roofCurve=profile([
  [hem,.692,.875,.01],[-1.305,.687,.945,.027],[-1.08,.655,1.184,.078],
  [-.991,.645,1.226,.081],[-.85,.64,1.258,.078],[-.59,.633,1.268,.076],
  [-.328,.623,1.256,.068],[header,.61,1.211,.066]
 ])
 const canopy=(z,t)=>{
  const x=roofCurve(z)*t
  return [x,z===hem?deck(z,x/(W(z)-fillet))[1]:roofCurve(z,2)+roofCurve(z,3)*(1-t*t),z]
 }
 const screen=(t,u)=>{
  const foot=.25+.113*(1-t*t)
  const base=deck(foot,t*.695/(W(foot)-fillet),.007),high=canopy(header,t)
  return [mix(base[0],high[0],u),mix(base[1],high[1],u)+.017*sin(PI*u),mix(foot,header,u)]
 }
 grid(glass,across,seq(0,1,10),screen,[0,1,1])
 grid(black,seq(.13,.385,10),across,(z,t)=>deck(z,t*.947,.001),[0,1,0])
 tube(graphite,across.map(t=>screen(t,0)),.019,8)
 tube(graphite,across.map(t=>screen(t,1)),.028,9)
 for(const s of signs){
  tube(graphite,half.map(u=>screen(s,u)),.028,10)
  tube(steel,half.map(u=>{
   const [x,y,z]=screen(s,u)
   return [x+s*.019,y+.009,z+.016]
  }),.009)
  const wiper=seq(-.89,-.072,10).map(t=>screen(s*t,.042+.064*(t+.89)))
  tube(rubber,wiper,.009)
 }
 tube(rubber,[[0,1.27,header],[0,1.208,-.185]],.01)
 box(graphite,[0,1.199,-.185],[.229,.062,.036],.017)
 box(lens,[0,1.199,-.206],[.209,.047,.008],.003)
 finish(root)

 // When down the folded hood sits in a shallow zipped cover behind the hoops.
 const fold=(z,t)=>{
  const p=deck(z,t*.868)
  p[1]+=.019+.034*(1-t*t)+.007*cos(40*z)
  return p
 }
 const folds=seq(-1.34,-.984,16)
 grid(navy,folds,across,fold,[0,1,0])
 for(const z of [folds[0],folds.at(-1)]){
  grid(navy,across,[0,1],(t,u)=>{
   const [x,y]=fold(z,t)
   return [x,mix(.822,y,u),z]
  },[0,0,z<-1.1?-1:1])
  tube(graphite,across.map(t=>fold(z,t)),.008)
 }
 for(const s of signs)grid(navy,folds,[0,1],(z,u)=>{
  const [x,y]=fold(z,s)
  return [x,mix(.822,y,u),z]
 },[s,0,0])
 finish(boot)

 const lower=-1.305,upper=-1.058,pillar=-.87
 const canopyZ=samples(seq(hem,header,29),[lower,upper,pillar])
 const span=(a,b)=>canopyZ.filter(z=>z>=a&&z<=b)
 const cross=samples(across,[-.72,.72])
 for(const range of [span(hem,lower),span(upper,header)])grid(navy,range,cross,canopy,[0,1,0])
 grid(glass,span(lower,upper),cross.filter(t=>abs(t)<=.72),canopy,[0,.5,-1])
 for(const z of [lower,upper])tube(rubber,across.map(t=>canopy(z,t*.72)),.012)
 for(const s of signs){
  grid(navy,span(lower,upper),cross.filter(t=>t*s>=.72),canopy,[0,.6,-1])
  tube(rubber,span(lower,upper).map(z=>canopy(z,s*.72)),.011)
  tube(graphite,canopyZ.map(z=>canopy(z,s)),.014,7)
  const sidePanel=(z,u)=>{
   const high=canopy(z,s),base=z<=pillar?deck(z,s*.699/(W(z)-fillet)):lip(s,z)
   return [mix(base[0],high[0],u),mix(base[1],high[1],u),z]
  }
  grid(navy,span(hem,pillar),[0,.5,1],sidePanel,[s,0,0])
  grid(glass,span(pillar,header),[0,.5,1],sidePanel,[s,0,0])
  tube(rubber,half.map(u=>sidePanel(pillar,u)),.013)
  // A ruled triangular pane between the A-pillar and the door glass.
  grid(glass,seq(0,.999,9),[0,.5,1],(u,t)=>{
   const a=sidePanel(header,u),b=screen(s,u)
   return a.map((x,i)=>mix(x,b[i],t))
  },[s,0,0])
 }
 finish(top)
 root.add(boot,top)
 const wheels=[]
 for(const k of [1,-1])for(const s of [1,-1]){
  const group=createWheel(s)
  group.name=(k>0?'前轮':'后轮')+(s>0?'左':'右')
  group.position.set(s*track,tyre,k*axle)
  root.add(group);wheels.push(group)
 }
 function lamps(on){
  running.emissiveIntensity=on?2.8:.38
  brake.emissiveIntensity=on?2.45:.36
  red.emissive.setHex(on?0x8b0203:0)
 }
 function setRoof(closed){top.visible=closed;boot.visible=!closed}
 lamps(false);setRoof(false)
 return {root,paint,glass,wheels,lamps,setRoof}
}
