import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { createWheel } from './wheels.js'
import { createCabin } from './cabin.js'

// Coordinates in metres, +Z forward, +X driver's left. Ground is y = 0.
const {sin,cos,abs,PI,sqrt,pow,max,min}=Math
const lerp=(a,b,u)=>a+(b-a)*u
const seq=(a,b,n)=>Array.from({length:n+1},(_,i)=>lerp(a,b,i/n))
const v=a=>new T.Vector3(...a)
function interpolate(rows,z,i=1){
 const k=rows.findIndex(r=>r[0]>=z)
 if(k===0)return rows[0][i]
 if(k<0)return rows.at(-1)[i]
 const l=rows[k-1],r=rows[k]
 return lerp(l[i],r[i],(z-l[0])/(r[0]-l[0]))
}
export function sedan(color,variant='s1'){
 const sport=variant==='citong',ev=variant==='jinshui',stock=!sport&&!ev
 color??=sport?0xd42631:ev?0x937cc8:0x86a9b7
 const root=new T.Group(), bodies=new Map()
 root.name=sport?'刺桐 S':ev?'晋水 E':'清源 S1'
 function metal(name,color,roughness=.42,metalness=.15,props={}){
  return new T.MeshStandardMaterial({name,color,roughness,metalness,side:T.DoubleSide,...props})
 }
 const paint=metal('珍珠车漆',color,.21,.46)
 const shadow=metal('内挡泥板',0x14191c,.92,0), trim=metal('窗框及侧裙',0x20272c,.47,.13)
 const seam=metal('钣金接缝',0x1c282e,.6,.04)
 const satin=metal('拉丝银',0xc4cdd0,.29,.52)
 const chrome=metal('亮银',0xe1e4e4,.19,.64)
 const housing=metal('灯壳',0x18242a,.19,.35),lens=metal('透镜',0x557183,.145,.41)
 const whites=metal('日间灯',0xe6f8ff,.24,.15,{emissive:0xc5eaff,emissiveIntensity:.5})
 const red=metal('尾灯',0x9c1016,.23,.3), led=metal('制动灯带',0xf73427,.27,.18,{emissive:0xff160a,emissiveIntensity:.45})
 const amber=metal('转向灯',0xf5a32e,.28,.15)
 const glass=metal('隔热玻璃',0x263e4b,.115,.34,{transparent:true,opacity:.60,depthWrite:false})
 const rim=metal('高光黑',0x151d24,.235,.26)
 function batch(geo,m,at=[0,0,0],rot=[0,0,0]){
  const g=geo.index?geo.toNonIndexed():geo
  if(!g.attributes.normal)g.computeVertexNormals()
  for(const k in g.attributes)if(!['position','normal'].includes(k))g.deleteAttribute(k)
  if(rot.some(Boolean))g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(...rot)))
  g.translate(...at)
  if(!bodies.has(m))bodies.set(m,[])
  bodies.get(m).push(g)
 }
 function box(m,at,size,r=0,rot){
  batch(r?new RoundedBoxGeometry(...size,1,r):new T.BoxGeometry(...size),m,at,rot)
 }
 function pipe(m,points,d=.004,n=5){
  const list=points.map(v)
  const a=new T.BufferGeometry()
  let verts=[],index=[]
  let axis
  for(let i=0;i<list.length;i++){
   const t=list[min(i+1,list.length-1)].clone().sub(list[max(0,i-1)]).normalize()
   if(!axis)axis=abs(t.y)>.8?new T.Vector3(1,0,0):new T.Vector3(0,1,0)
   const b=t.clone().cross(axis).normalize()
   axis=b.clone().cross(t).normalize()
   for(let j=0;j<n;j++){
    verts.push(...list[i].clone().addScaledVector(axis,cos(2*PI*j/n)*d).addScaledVector(b,sin(2*PI*j/n)*d).toArray())
    if(i){let p=i*n+j,q=i*n+(j+1)%n;index.push(p-n,q-n,p,q-n,q,p)}
   }
  }
  a.setAttribute('position',new T.Float32BufferAttribute(verts,3));a.setIndex(index);a.computeVertexNormals()
  batch(a,m)
 }
 // Align normals toward the outside before baking each panel into a batch.
 function grid(m,U,V,project,normal){
  const pts=[],idx=[],g=new T.BufferGeometry(),w=V.length
  U.forEach((u,i)=>V.forEach((t,j)=>{
   pts.push(...project(u,t))
   if(i&&j){const b=i*w+j;idx.push(b-w-1,b-1,b,b-w-1,b,b-w)}
  }))
  g.setAttribute('position',new T.Float32BufferAttribute(pts,3))
  g.setIndex(idx);g.computeVertexNormals()
  const n=g.attributes.normal,dir=v(normal),sum=new T.Vector3()
  for(let i=0;i<n.count;i++)sum.add(new T.Vector3().fromBufferAttribute(n,i))
  if(sum.dot(dir)<0){
   for(let i=0;i<idx.length;i+=3)[idx[i],idx[i+1]]=[idx[i+1],idx[i]]
   g.setIndex(idx);g.computeVertexNormals()
  }
  batch(g,m)
 }
 const end=sport?1.98:ev?2.33:2.32
 const back=sport?-1.862:ev?-1.96:-1.65,front=ev?1.218:1.13
 const profile=sport?[
  [-1.98,.821,.944],[-1.91,.869,.966],[-1.79,.899,.981],[-1.62,.916,.984],
  [-1.42,.928,.976],[-1.22,.929,.961],[-1.06,.923,.949],[-.83,.895,.925],
  [-.48,.884,.907],[0,.881,.894],[.45,.886,.879],[.93,.90,.862],
  [1.24,.907,.843],[1.51,.903,.819],[1.71,.885,.796],[1.87,.859,.761],[1.98,.815,.714]
 ]:ev?[
  [-2.33,.813,.883],[-2.245,.869,.922],[-2.075,.9,.944],[-1.92,.911,.955],
  [-1.62,.918,.969],[-1.43,.919,.968],[-1.26,.916,.956],[-.85,.902,.939],
  [-.41,.896,.917],[0,.892,.899],[.48,.898,.877],[.96,.908,.858],
  [1.39,.915,.851],[1.66,.909,.834],[1.95,.888,.8],[2.14,.862,.761],[2.33,.804,.701]
 ]:[
 // depth, width at shoulder, height of deck edge
  [-2.32,.802,.913],[-2.26,.84,.943],[-2.10,.882,.961],[-1.94,.893,.965],
  [-1.69,.905,.964],[-1.38,.905,.958],[-.92,.893,.94],[-.25,.888,.915],
  [.44,.89,.888],[.94,.9,.864],[1.28,.905,.851],[1.63,.898,.834],
  [1.92,.883,.804],[2.13,.856,.78],[2.24,.836,.75],[2.32,.807,.71]
 ]
 const W=z=>interpolate(profile,z),H=z=>interpolate(profile,z,2)
 const ax=sport?1.24:ev?1.43:1.34,track=sport?.79:ev?.792:.775,arch=.373
 const dz=z=>abs(abs(z)-ax)
 const lip=z=>max(0,1-abs(dz(z)-.32)/.2)
 const edge=z=>dz(z)<=arch+.000001?.318+sqrt(max(0,arch**2-dz(z)**2)):.177
 const crease=[[0,-.066],[.175,-.044],[.211,-.018],[.24,-.011],[.31,-.023],[.48,-.021],[.692,-.012],[.824,-.006],[.856,.001],[.878,.002],[.915,-.004],[.96,-.014],[1,-.033]]
 function width(z,y){
  const rel=y/H(z)
  return W(z)+interpolate(crease,rel)+lip(z)*.009
 }
 const turn=sport?.295:.535
 const corner=(z,r)=>z-Math.sign(z)*pow(max(0,(abs(z)-(stock?1.785:end-turn))/turn),1.45)*(.091*r*r+.062*pow(r,7))
 function point(s,z,y,d=0){return [s*(width(z,y)+d),y,corner(z,1)]}
 const stations=[...new Set([...profile.map(p=>p[0]),back,front,-.69,.33,0,...[-1,1].flatMap(s=>[
  ...seq(-PI/2,PI/2,20).map(a=>s*ax+arch*sin(a)), ...[-1,1].flatMap(j=>[s*ax+j*.378,s*ax+j*.428])
 ])])].sort((a,b)=>a-b)
 const hood=(z,t,raise=0)=>{
  const ridge=max(0,1-abs(abs(t)-.66)*11)*max(0,min(1,(z-.88)*3,(end+.04-z)*5))
  return [t*width(z,H(z)),H(z)+(.054+.009*cos(z*2))*(1-t*t)+ridge*(sport?.021:ev?.004:.013)+raise,corner(z,abs(t))]
 }
 const across=[-1,-.94,-.84,-.73,-.66,-.56,-.38,0,.38,.56,.66,.73,.84,.94,1]
 for(const zone of [stations.filter(z=>z<=back),stations.filter(z=>z>=front)])grid(paint,zone,across,hood,[0,1,0])
 for(const s of [-1,1]){
  grid(paint,stations.filter(z=>z>=back&&z<=front),[s*.941,s],hood,[0,1,0])
  grid(shadow,stations.filter(z=>z>=back&&z<=front),[0,1],(z,t)=>[s*(t?.74:.94*width(z,H(z))),t?.6:H(z),z],[-s,0,0])
  box(shadow,[0,.436,s*ax],[1.34,.50,.858],.018)
  box(shadow,[0,.51,s*(end-.49)],[1.32,.396,.715])
 }
 box(shadow,[0,.192,0],[1.38,.067,2*(end-.24)],.022)
 const field=[0,.047,.101,.21,.44,.62,.745,.824,.856,.878,.915,.96,1]
 for(const s of [-1,1]){
  grid(paint,stations,field,(z,f)=>point(s,z,lerp(edge(z),H(z),f)),[s,0,0])
  for(const j of [-1,1]){
   const P=seq(-PI/2,PI/2,20).map(a=>[j*ax+arch*sin(a),.318+arch*cos(a)])
   P.unshift([j*ax-arch-.005,.177]);P.push([j*ax+arch+.005,.177])
   const pick=(i,off)=>{let [z,y]=P[i],a=PI*(i-1)/20-PI/2;return [z+off*sin(a),y+off*max(0,cos(a))]}
   const ids=P.map((p,i)=>i)
   grid(shadow,ids,[0,1],(i,t)=>{const [z,y]=P[i];return [s*lerp(.645,width(z,y),t),y,z]},[0,-1,0])
   grid(paint,ids,[0,.009,.031,.046],(i,t)=>{
    const [z,y]=pick(i,t)
    return point(s,z,y,t===.009?.011:t===.031?.009:.002)
   },[s,0,0])
   pipe(trim,P.map(([z,y])=>point(s,z,y,.001)),sport?.012:.006)
   if(sport&&j===-1){
    grid(paint,ids,[.032,.047,.069,.092],(i,t)=>{
     const [z,y]=pick(i,t)
     return point(s,z,y,max(.002,.013-(t-.032)*.18))
    },[s,0,0])
   }
  }
  const length=2*(ax-1.34)
  box(trim,[s*.847,.174,0],[.084,.064,1.98+length],.021)
  box(sport?rim:paint,[s*.863,.205,0],[.059,.06,1.936+length],.014)
  box(sport?paint:satin,[s*.894,.207,0],[.008,.011,1.823+length])
  // The door returns follow the rear wheel arch.
  for(const chain of sport?[
   [[.806,.88],[.816,.667],[.811,.427],[.77,.265],[.737,.243],[-.39,.243],[-.461,.26],[-.506,.324],[-.515,.588],[-.47,.93]]
  ]:[
   [[.86,.884],[.89,.75],[.89,.66],[.88,.47],[.85,.287],[.824,.248],[.77,.242],[-.12,.242],[-.79,.242],[-.84,.265],[-.902,.44],[-.988,.607],[-1.11,.709],[-1.19,.77],[-1.235,.962]],
   [[-.11,.94],[-.069,.725],[-.049,.48],[-.075,.241]]
  ]){
   const p=[]
   chain.slice(1).forEach(([z,y],i)=>seq(0,1,4).slice(i?1:0).forEach(q=>{
    const a=lerp(chain[i][0],z,q),b=min(H(a)-.003,lerp(chain[i][1],y,q))
    p.push(point(s,a,b,.0036))
   }))
   pipe(seam,p,.0038)
  }
  for(const z of sport?[-.314]:[.075,-.881]){
   const y=H(z)-.095,x=width(z,y)
   box(seam,[s*(x+.001),y,z],[.015,.038,.169],.007)
   if(ev)box(satin,[s*(x+.009),y+.002,z],[.005,.023,.154],.002)
   else{
    box(sport?rim:paint,[s*(x+.013),y+.006,z],[.031,.035,.184],.014)
    box(satin,[s*(x+.029),y+.008,z],[.006,.011,.146])
   }
  }
  pipe(seam,stations.filter(z=>z>=front).map(z=>hood(z,s*.84,.001)),.0038)
  pipe(seam,stations.filter(z=>z<back+.05).map(z=>hood(z,s*.84,.002)),.0035)
  pipe(seam,seq(-end,sport?-1.61:-1.553,17).map(z=>point(s,z,.629,.003)),.0027)
  pipe(seam,seq(sport?1.61:1.654,end,16).map(z=>point(s,z,lerp(.535,.642,(z-1.654)/.666),.0036)),.0026)
 }
 // Greenhouse. The painted roof, both windscreens and the side glass
 // actually share their perimeter vertices with the roof rails.
 const belt=sport?[
  [back,.992,.792],[-1.813,1.078,.787],[-1.742,1.225,.761],[-1.643,1.388,.728],
  [-1.595,1.439,.706],[-1.49,1.459,.688],[-1.31,1.47,.675],[-.96,1.481,.669],
  [-.52,1.486,.664],[-.12,1.48,.662],[.105,1.469,.663],[.24,1.445,.665],[.35,1.4,.67],
  [.57,1.256,.698],[.81,1.091,.741],[1,.968,.78],[front,.859,.798]
 ]:ev?[
  [back,.961,.814],[-1.86,.997,.788],[-1.7,1.049,.76],[-1.48,1.123,.723],
  [-1.24,1.204,.69],[-1.01,1.268,.67],[-.77,1.323,.653],[-.58,1.357,.643],
  [-.36,1.38,.638],[-.12,1.392,.638],[.06,1.39,.64],[.21,1.38,.645],
  [.34,1.36,.649],[.44,1.33,.656],[.595,1.261,.685],[.815,1.134,.723],
  [1.063,.966,.79],[front,.854,.816]
 ]:[[-1.65,.966,.78],[-1.53,1.003,.77],[-1.38,1.101,.747],[-1.18,1.225,.71],[-.914,1.352,.672],[-.78,1.399,.65],[-.63,1.42,.644],[-.38,1.432,.64],[-.10,1.435,.641],[.145,1.425,.645],[.275,1.404,.65],[.37,1.375,.657],[.55,1.269,.686],[.82,1.088,.736],[1,.968,.78],[1.13,.859,.798]]
 const Z=belt.map(p=>p[0])
 function roof(z,t,q=0){
  const crown=.049*(1-t*t)
  return [interpolate(belt,z,2)*t,interpolate(belt,z)+crown+q,z]
 }
 const flank=(s,z,t,raise=0)=>{
  const base=hood(z,s*.946),end=roof(z,s)
  return [lerp(base[0],end[0],t)+s*(.008*sin(PI*t)+raise),lerp(base[1],end[1],t),lerp(base[2],end[2],t)]
 }
 const lanes=[-1,-.924,-.891,-.72,-.46,-.25,0,.25,.46,.72,.891,.924,1]
 const panels=sport?[[back,-1.813,rim],[-1.813,-1.595,glass],[-1.595,.35,rim],[.35,1,glass],[1,front,paint]]
  :ev?[[back,-1.86,paint],[-1.86,-.77,glass],[-.77,.34,glass],[.34,1.063,glass],[1.063,front,paint]]
  :[[-1.65,-1.53,paint],[-1.53,-.78,glass],[-.78,.37,paint],[.37,1,glass],[1,1.13,paint]]
 for(const [lo,hi,m] of panels){
  const zs=Z.filter(z=>z>=lo&&z<=hi)
  if(m!==glass)grid(m,zs,lanes,roof,[0,1,0])
  else{
   grid(glass,zs,lanes.slice(2,-2),roof,[0,1,0])
   for(const s of [-1,1]){
    grid(sport?rim:paint,zs,[s*.924,s],roof,[0,1,0])
    grid(trim,zs,[s*.89,s*.924],roof,[0,1,0])
   }
   for(const z of [lo,hi])pipe(trim,lanes.slice(2,-2).map(t=>roof(z,t,.004)),.012)
  }
 }
 for(const z of [back,front])grid(paint,lanes,[0,1],(t,i)=>i?roof(z,t):hood(z,t),[0,0,Math.sign(z)])
 for(const s of [-1,1]){
  const side=(m,zs,b,t,raise=0)=>grid(m,zs,[0,.5,1],(z,k)=>flank(s,z,lerp(b(z),t(z),k),raise),[s,0,0])
  const base=()=>0,cap=()=>1
  const bottom=z=>min(.87,(.035+.013*(1-z))/max(.04,interpolate(belt,z)-H(z)))
  const top=z=>max(bottom(z),1-.045/max(.046,interpolate(belt,z)-H(z)))
  const left=sport?-1.435:ev?-1.486:-1.308,right=ev?1.01:.937
  const span=(a,b)=>[a,...Z.filter(z=>z>a&&z<b),b]
  for(const [a,b] of [[back,left],[right,front]])side(paint,span(a,b),base,cap)
  const frame=sport?[[left,.08],[-1.386,.39],[-1.255,.85],[-1.195,1],[.85,1],[right,0]]
   :ev?[[left,0],[-1.38,.53],[-1.17,.92],[-.99,1],[.91,1],[right,0]]
   :[[left,0],[-1.20,.455],[-1.03,.75],[-.90,1],[.85,1],[right,0]]
  const h=z=>max(bottom(z),min(top(z),interpolate(frame,z)))
  const bars=sport?[[-.52,-.42],[.817,right]]:[[-.153,-.067],[-.958,-.93],[.817,right]]
  const zs=[...new Set([...span(left,right),...frame.map(r=>r[0]),.91,...bars.flat().filter(z=>z<0)])].sort((a,b)=>a-b)
  side(paint,zs,base,bottom)
  side(sport?rim:paint,zs,h,cap)
  side(glass,zs,bottom,h)
  for(const [a,b] of bars){
   side(rim,span(a,b),bottom,h,.004)
  }
  for(const [f,size] of [[bottom,.018],[h,.013]]){
   pipe(trim,zs.map(z=>flank(s,z,f(z),.006)),size,6)
   pipe(sport?rim:chrome,zs.map(z=>flank(s,z,f(z),.011)),size*.55,6)
  }
  pipe(seam,seq(0,1,7).map(k=>flank(s,sport?-.47:-.11,lerp(.012,.945,k),.008)),.003)
  if(!sport)pipe(seam,seq(0,1,5).map(k=>flank(s,-1.231,k*.23,.005)),.0035)
  // Sail-mounted mirrors, painted cap and slim signal.
  side(trim,[.775,.812,.856,.899,.93],bottom,h,.009)
  box(trim,[s*.863,1.002,.792],[.18,.047,.079],.019,[0,s*.29,0])
  box(trim,[s*.965,1.045,.735],[.23,.119,.15],.045,[0,-s*.25,0])
  box(sport?rim:paint,[s*.965,1.070,.746],[.23,.088,.148],.042,[0,-s*.25,0])
  box(lens,[s*.967,1.048,.658],[.186,.081,.012],.005,[0,-s*.25,0])
  box(whites,[s*1.020,1.039,.828],[.094,.01,.009],.004,[0,-s*.25,0])
 }
 pipe(trim,[[-.67,.986,.985],[-.44,1.003,.966],[.06,1.016,.958]],.008)
 pipe(trim,[[.065,1.006,.981],[.262,1.01,.97],[.65,.983,.983]],.008)
 if(stock)box(paint,[0,1.475,-.569],[.055,.064,.145],.025,[.34,0,0])
 if(sport){
  // Curved overhanging roof spoiler with end plates and a third stop lamp.
  const wing=(t,u,drop=0)=>[t*(.692+.034*u),1.503-.045*t*t+.028*u-drop,-1.505-.283*u+.041*t*t]
  for(const depth of [0,.042])grid(rim,across,[0,1],(t,u)=>wing(t,u,depth),[0,depth?-1:1,0])
  for(const u of [0,1])grid(rim,across,[0,.042],(t,d)=>wing(t,u,d),[0,0,u?-1:1])
  for(const s of [-1,1]){
   grid(rim,[0,1],[0,.042],(u,d)=>wing(s,u,d),[s,0,0])
   box(rim,[s*.673,1.429,-1.609],[.042,.106,.219],.018,[.28,0,0])
  }
  pipe(led,seq(-.4,.4,16).map(t=>wing(t,1.035,.025)),.008)
  pipe(trim,[[.02,1.081,-1.835],[.166,1.147,-1.806],[.523,1.182,-1.789]],.009)
 }
 // Wrap trim, lamps and grilles around the rounded plan of each bumper.
 const endPoint=(j,x,y,off=0)=>[x,y,corner(j*end,min(1,abs(x)/width(j*end,y)))+j*off]
 for(const j of [1,-1]){
  const z=j*end
  grid(paint,across,field,(a,b)=>{
   const cap=hood(z,a)
   if(b===1)return cap
   const y=lerp(.177,cap[1],b)
   return endPoint(j,a*width(z,y),y)
  },[0,0,j])
  const on=(x,y,d)=>endPoint(j,x,y,d)
  const stroke=(m,p,d=.009,w=.006)=>pipe(m,p.map(([x,y])=>on(x,y,d)),w)
  function panel(m,a,d=.01){
   grid(m,a,[0,1],([x,lo,hi],t)=>on(x,lerp(lo,hi,t),d),[0,0,j])
  }
  function strip(m,x0,x1,low,high,depth){
   panel(m,seq(x0,x1,18).map(x=>[x,low(x),high(x)]),depth)
  }
  const line=(m,x0,x1,Y,d,w)=>stroke(m,seq(x0,x1,20).map(x=>[x,Y(x)]),d,w)
  const even=(arr)=>[...arr.slice(1).reverse().map(([x,l,h])=>[-x,l,h]),...arr]
  if(!stock){
   // The hatch uses a deep splitter and diffuser. The fastback has a thin
   // lower air duct and a completely painted, closed nose above it.
   const nose=j>0
   const splitter=x=>.173+.042*x*x
   strip(rim,-.767,.767,x=>.153,x=>splitter(x)+(sport?.046:.022),.018)
   line(sport?paint:satin,-.73,.73,splitter,.024,.005)
   grid(trim,seq(-.76,.76,24),[0,1],(x,k)=>on(x,.155,.017-.181*k),[0,-1,0])
   if(sport&&nose){
    panel(rim,even([[0,.204,.52],[.337,.21,.509],[.412,.212,.479],[.512,.237,.31],[.526,.266,.278]]),.012)
    line(trim,-.47,.47,x=>.23+.13*x*x,.022,.013)
    for(let n=0;n<6;n++)line(shadow,-.465+n*.022,.465-n*.022,x=>.251+.044*n+.04*x*x,.021,.009)
    for(let n=-8;n<=8;n++){
     const x=.049*n
     stroke(housing,[[x-.021,.226],[x+.019,.486]],.018,.006)
    }
    panel(trim,even([[0,.545,.669],[.2,.556,.663],[.337,.605,.653],[.411,.646,.652]]),.013)
    line(paint,-.34,.34,x=>.608+.24*x*x,.022,.007)
   }else if(nose){
    strip(trim,-.627,.627,x=>.20+.074*x*x,x=>.308-.135*x*x,.01)
    for(const y of [.23,.261])line(rim,-.524,.524,x=>y+.03*x*x,.016,.006)
    line(seam,-.636,.636,x=>.642+.106*x*x,.008,.003)
    line(whites,-.725,.725,x=>.59+.138*x*x,.022,.008)
   }else{
    line(seam,-.666,.666,x=>.419+.124*x*x,.009,.004)
    line(seam,-.716,.716,x=>.883-.052*x*x,.008,.0035)
    strip(trim,-.737,.737,x=>.171,x=>.325+.16*x*x,.014)
    if(sport){
     for(let n=-2;n<=2;n++)box(rim,[n*.146,.238,-end-.009],[.019,.136,.051],.009)
     line(rim,-.682,.682,x=>.671+.112*x*x,.018,.006)
    }else{
     line(satin,-.69,.69,x=>.236+.16*x*x,.021,.009)
     line(trim,-.66,.66,x=>.714+.052*x*x,.012,.005)
    }
   }
   for(const s of [-1,1]){
    const S=rows=>rows.map(([x,...q])=>[s*x,...q])
    if(sport&&nose){
     // Angled twin projectors, a bright brow and a tall outer air curtain.
     panel(rim,S([[.274,.603,.663],[.411,.55,.685],[.62,.573,.7],[.777,.633,.702]]),.014)
     panel(lens,S([[.357,.616,.654],[.452,.582,.659],[.611,.597,.673],[.752,.646,.675]]),.022)
     stroke(whites,S([[.305,.655],[.459,.673],[.594,.682],[.698,.69],[.773,.693]]),.034,.012)
     for(const x of [.47,.586]){
      stroke(chrome,S([[x-.033,.61],[x+.031,.623]]),.031,.023)
      stroke(whites,S([[x-.022,.613],[x+.022,.624]]),.04,.013)
     }
     stroke(amber,S([[.684,.645],[.751,.668]]),.03,.007)
     panel(trim,S([[.491,.434,.492],[.596,.245,.505],[.691,.248,.521],[.741,.292,.527]]),.016)
     for(const h of [.32,.39,.46])stroke(rim,S([[.576,h],[.716,h+.015]]),.024,.013)
     stroke(satin,S([[.565,.497],[.692,.51],[.733,.518],[.704,.293]]),.026,.007)
    }else if(nose){
     panel(housing,S([[.28,.58,.608],[.431,.549,.633],[.58,.568,.671],[.712,.609,.695],[.769,.65,.698]]),.014)
     stroke(whites,S([[.322,.603],[.489,.626],[.627,.655],[.711,.678],[.775,.69]]),.031,.011)
     for(const x of [.457,.521,.585])stroke(whites,S([[x-.012,.502+.167*x],[x+.013,.521+.167*x]]),.027,.009)
     panel(trim,S([[.615,.338,.393],[.671,.259,.504],[.714,.248,.543],[.731,.269,.55]]),.014)
     stroke(whites,S([[.658,.442],[.711,.524],[.704,.362],[.69,.308]]),.027,.008)
     stroke(amber,S([[.666,.579],[.715,.597]]),.019,.006)
    }else if(sport){
     panel(rim,S([[.205,.738,.829],[.377,.706,.855],[.578,.711,.861],[.794,.754,.851]]),.015)
     // Two separate, short light blocks per side with a dark break.
     for(const [lo,hi] of [[.241,.448],[.501,.787]]){
      const mid=(lo+hi)/2
      panel(red,S([[lo,.765,.823],[mid,.742,.841],[hi,.769,.834]]),.023)
      stroke(led,S([[lo+.011,.792],[lo+.045,.818],[mid,.817],[hi-.012,.811]]),.032,.014)
      stroke(led,S([[lo+.012,.779],[mid,.766],[hi-.034,.781]]),.03,.007)
     }
     stroke(whites,S([[.316,.724],[.431,.724]]),.024,.008)
     stroke(amber,S([[.536,.735],[.677,.753]]),.024,.008)
     // Twin polished outlets with recessed, dark interiors.
     for(const x of [.481,.607]){
      const mouth=on(s*x,.24,.032)
      batch(new T.CylinderGeometry(.05,.047,.063,20),shadow,mouth,[PI/2,0,0])
      batch(new T.TorusGeometry(.048,.006,5,24),satin,[mouth[0],mouth[1],mouth[2]-.032])
     }
    }else{
     // Separate flowing tail lamps, widening and curling up at the corners.
     const u=seq(0,1,32)
     const wave=t=>.733+.064*t+.028*sin(2*PI*t+.22)
     const x=t=>s*(.086+.701*t)
     panel(rim,u.map(t=>[x(t),wave(t)-.027-.05*t,wave(t)+.023+.02*t]),.014)
     panel(red,u.map(t=>[x(t),wave(t)-.007-.042*t,wave(t)+.011+.02*t]),.022)
     stroke(led,u.map(t=>[x(t),wave(t)+.017*t]),.032,.01)
     stroke(led,u.slice(13).map(t=>[x(t),wave(t)-.027*t]),.032,.006)
     stroke(whites,S([[.544,.665],[.61,.676],[.674,.696]]),.019,.008)
    }
    if(!nose){
     stroke(seam,S([[.614,.467],[.653,.5],[.678,.679]]),.01,.004)
     stroke(red,S([[.487,.361],[.622,.387],[.711,.413]]),.022,.014)
    }
   }
  }else if(j===1){
   // Bumper lower return and an inset protective lip.
   grid(trim,seq(-.743,.743,32),[0,1],(x,k)=>on(x,.167+.028*k,.006+.009*k),[0,0,j])
   grid(trim,seq(-.743,.743,32),[0,1],(x,k)=>on(x,.167,-.119*k+.007),[0,-1,0])
   for(const s of [-1,1]){
    grid(trim,seq(1.743,2.32,15),[0,1],(z,k)=>point(s,z,.164+.03*k,-.008+.011*k),[s,0,0])
   }
   // Upper grille and swept projector clusters.
   panel(rim,even([[0,.496,.703],[.262,.518,.695],[.386,.573,.682],[.44,.641,.675]]),.012)
   for(let n=0;n<3;n++)line(housing,-.31-n*.035,.31+n*.035,x=>.547+n*.046+x*x*.23,.019,.009)
   line(chrome,-.404,.404,x=>.518+.6*x*x,.023,.012)
   line(trim,-.41,.41,x=>.70-x*x*.114,.022,.007)
   panel(trim,even([[0,.204,.463],[.332,.209,.462],[.401,.21,.444],[.512,.235,.322],[.548,.249,.263]]),.012)
   for(let n=0;n<5;n++)line(rim,-.49+n*.021,.49-n*.021,x=>.246+n*.042+.056*x*x,.019,.009)
   line(chrome,-.53,.53,x=>.229+x*x*.074,.024,.007)
   for(const s of [-1,1]){
    const S=rows=>rows.map(([x,...q])=>[s*x,...q])
    panel(housing,S([[.347,.604,.683],[.396,.561,.69],[.503,.552,.697],[.625,.574,.699],[.713,.607,.699],[.775,.654,.692]]),.018)
    panel(lens,S([[.42,.596,.663],[.55,.589,.668],[.71,.627,.676],[.758,.66,.681]]),.024)
    stroke(whites,S([[.367,.664],[.494,.682],[.631,.684],[.715,.687],[.768,.681]]),.033,.009)
    stroke(whites,S([[.367,.664],[.413,.586],[.52,.584],[.587,.599]]),.033,.008)
    for(const x of [.49,.607]){
     const c=on(s*x,x>.55?.634:.626,.032)
     const tilt=s*x*.46
     box(chrome,c,[.075,.06,.015],.007,[0,tilt,0])
     box(lens,[c[0],c[1],c[2]+.009],[.061,.049,.012],.006,[0,tilt,0])
     box(whites,[c[0],c[1]+.004,c[2]+.016],[.042,.019,.009],.004,[0,tilt,0])
    }
    stroke(amber,S([[.705,.647],[.741,.66]]),.029,.009)
    panel(trim,S([[.476,.43,.433],[.562,.288,.444],[.66,.261,.468],[.72,.282,.478],[.746,.388,.467]]),.012)
    stroke(satin,S([[.545,.404],[.614,.412],[.688,.427],[.721,.435],[.697,.325],[.671,.291]]),.024,.009)
    stroke(lens,S([[.594,.353],[.669,.366]]),.024,.018)
   }
  }else{
   // Trunk cut, reverse lamps and low reflectors.
   line(seam,-.615,.615,x=>.48+.087*x*x,.011,.004)
   line(satin,-.45,.45,x=>.716+.175*x*x,.016,.009)
   line(seam,-.78,.78,x=>.593+.05*x*x,.009,.003)
   line(seam,-.648,.648,x=>.902-.05*x*x,.009,.0035)
   strip(trim,-.72,.72,x=>.175,x=>.282+.079*x*x,.01)
   line(satin,-.648,.648,x=>.264+.093*x*x,.017,.008)
   panel(housing,even([[0,.538,.675],[.246,.544,.669],[.29,.588,.662],[.332,.635,.646]]),.012)
   for(const s of [-1,1]){
    const S=rows=>rows.map(([x,...q])=>[s*x,...q])
    stroke(seam,S([[.596,.508],[.609,.517],[.631,.682],[.639,.876]]),.012,.004)
    panel(rim,S([[.287,.743,.792],[.357,.68,.815],[.533,.669,.841],[.703,.696,.851],[.78,.734,.848]]),.017)
    panel(red,S([[.295,.753,.786],[.367,.691,.804],[.537,.678,.835],[.693,.705,.843],[.782,.746,.835]]),.024)
    stroke(led,S([[.32,.773],[.42,.787],[.585,.804],[.688,.812],[.759,.811],[.693,.738],[.577,.722]]),.031,.011)
    stroke(whites,S([[.37,.733],[.485,.732]]),.033,.013)
    stroke(amber,S([[.695,.764],[.729,.778]]),.03,.01)
    panel(red,S([[.502,.344,.349],[.551,.33,.36],[.693,.351,.381],[.727,.378,.386]]),.014)
    box(trim,[s*.58,.223,-2.277],[.187,.048,.028],.012,[0,-s*.22,0])
   }
  }
  const badge=ev?(j===1?.51:.758):j===1?.617:.793
  box(rim,[0,badge,j*(end+.026)],[.145,.078,.021],.009)
  for(const s of [-1,1])stroke(chrome,[[s*.058,badge+.019],[s*.043,badge-.005],[0,badge-.023],[s*.026,badge+.015],[s*.058,badge+.019]],.039,.006)
  const py=stock?(j===1?.413:.605):j===1?(ev?.367:.382):.556
  box(trim,[0,py,j*(end+.021)],[.477,.163,.028],.013)
  const c=document.createElement('canvas');c.width=768;c.height=240
  const cx=c.getContext('2d')
  cx.fillStyle=ev?'#85d498':'#1a5590';cx.fillRect(0,0,768,240);cx.strokeStyle=ev?'#163125':'#ecf2f7';cx.lineWidth=6
  cx.strokeRect(10,10,748,220);cx.fillStyle=ev?'#13281c':'#eff6ff';cx.font='bold 142px Microsoft YaHei, sans-serif'
  cx.textAlign='center';cx.textBaseline='middle';cx.fillText(sport?'闽C·S0318':ev?'闽C·D07168':'闽C·Q0526',384,125,700)
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8
  const plate=new T.Mesh(new T.PlaneGeometry(.443,.14),metal('样车号牌',0xffffff,.4,.06,{map:tex}))
  plate.rotation.y=j===1?0:PI;plate.position.set(0,py,j*(end+.037));plate.name='样车号牌';root.add(plate)
 }
 for(const s of [-1,1]){
  if(!stock){
   // Continue the lamps over the rounded corners and onto the fenders.
   for(const j of [-1,1]){
    const frontLight=j>0,body=frontLight?housing:red,light=frontLight?whites:led
    const y=frontLight?.685:sport?.81:.821
    const x=frontLight?.767:.78
    const width=frontLight?.042:.053
    for(const m of [body,light]){
     const pad=m===light?.009:width,d=m===light?.034:.018
     grid(m,[0,1],[0,1],(t,k)=>{
      const h=y+pad*(k*2-1)
      return t?point(s,j*end,h,d*.55):endPoint(j,s*x,h,d)
     },[s,0,j])
     grid(m,seq(0,1,9),[0,1],(t,k)=>{
      const z=j*(end-t*(frontLight?.247:.274))
      return point(s,z,y+(frontLight?.04:.026)*t+pad*(k*2-1)*(1-t),d*.55)
     },[s,0,0])
    }
   }
   if(s===1)pipe(seam,seq(0,2*PI,24).map(a=>point(s,-ax+.073*cos(a),.804+.073*sin(a),.003)),.003)
   continue
  }
  for(const [m,coords] of [
   [red,[[-2.32,.73,.849],[-2.26,.752,.854],[-2.19,.782,.856],[-2.086,.847,.854]]],
   [led,[[-2.32,.796,.822],[-2.24,.812,.83],[-2.126,.84,.85]]],
   [housing,[[2.012,.724,.727],[2.15,.669,.73],[2.26,.649,.711],[2.32,.65,.689]]],
   [whites,[[2.074,.712,.72],[2.15,.695,.713],[2.26,.674,.693],[2.32,.674,.69]]]
  ])grid(m,coords,[0,1],([z,lo,hi],t)=>point(s,z,lerp(lo,hi,t),m===led||m===whites?.016:.009),[s,0,0])
  // Bridge the quarter panel to the front and rear lamp lenses.
  for(const [m,j,x,lo,hi,a,b] of [
    [housing,1,.769,.644,.692,.65,.689],[whites,1,.766,.67,.69,.674,.69],
    [rim,-1,.772,.729,.849,.72,.85],[red,-1,.776,.739,.838,.73,.849],[led,-1,.752,.796,.823,.796,.822]
   ]){
    const add=m===whites||m===led?.035:m===red?.025:.019
    grid(m,[0,1],[0,1],(i,t)=>i?point(s,j*2.32,lerp(a,b,t),m===led||m===whites?.016:.009):endPoint(j,s*x,lerp(lo,hi,t),add),[s,0,j])
   }
  // Fuel flap, left rear quarter.
  if(s>0){
   const flap=seq(0,2*PI,20).map(a=>point(s,-1.525+.089*cos(a),.783+.081*sin(a),.002))
   pipe(seam,flap,.003)
  }
 }
 for(const [m,list] of bodies){
  // Discard collapsed triangles at the tapered ends of the window seals.
  const raw=mergeGeometries(list),pos=raw.attributes.position,used=[]
  const va=new T.Vector3(),vb=new T.Vector3(),vc=new T.Vector3()
  for(let i=0;i<pos.count;i+=3){
   va.fromBufferAttribute(pos,i);vb.fromBufferAttribute(pos,i+1);vc.fromBufferAttribute(pos,i+2)
   if(vb.sub(va).cross(vc.sub(va)).lengthSq()>1e-18)used.push(i,i+1,i+2)
  }
  raw.setIndex(used)
  const shape=mergeVertices(raw,1e-6)
  const mesh=new T.Mesh(shape,m);mesh.name=m.name
  mesh.castShadow=m!==glass;mesh.receiveShadow=m!==glass;root.add(mesh)
 }
 const cabin=createCabin()
 if(!stock){
  const upholstery=new Map([
   [0x755443,sport?0x302e35:0xac99aa],[0xb68a68,sport?0x46434a:0xe9dfd6],
   [0xd0ac89,sport?0xed4037:0xfdf9f4],[0x55433b,sport?0x1c1e23:0x595064]
  ])
  const attr=cabin.children[0].geometry.attributes.color,tint=new T.Color()
  for(let i=0;i<attr.count;i++){
   const target=upholstery.get(tint.fromBufferAttribute(attr,i).getHex())
   if(target!==undefined){
    tint.setHex(target)
    attr.setXYZ(i,tint.r,tint.g,tint.b)
   }
  }
 }
 root.add(cabin)
 const wheels=[]
 // The factory shares its buffers with every S1. Swap materials on the
 // local rim and caliper meshes without mutating the stock wheel library.
 const gunmetal=sport?metal('枪灰合金轮圈',0x89929e,.26,.58,{vertexColors:true}):null
 const brake=sport?metal('红色制动卡钳',0xb7221a,.34,.28):null
 let aeroRim
 if(ev){
  const blade=new T.RingGeometry(.069,.194,6,1,-.29,.61)
  const pos=blade.attributes.position
  for(let i=0;i<pos.count;i++){
   const a=Math.atan2(pos.getY(i),pos.getX(i))
   const outer=i>6,r=outer?.194:.069
   const theta=outer?a:a*1.68+.215
   pos.setXYZ(i,r*cos(theta),r*sin(theta),outer?0:.003)
  }
  blade.computeVertexNormals()
  aeroRim=mergeGeometries(Array.from({length:5},(_,i)=>blade.clone().rotateZ(i*PI*.4)))
 }
 for(const j of [1,-1])for(const s of [1,-1]){
  const wheel=createWheel(s)
  wheel.position.set(s*track,.318,j*ax);wheel.name=(j>0?'前轮':'后轮')+(s>0?'左':'右')
  if(sport){
   wheel.getObjectByName('rim').material=gunmetal
   wheel.getObjectByName('caliper').material=brake
  }
  if(aeroRim){
   const fins=new T.Mesh(aeroRim,satin)
   fins.rotation.y=s*PI/2;fins.position.x=s*.111
   fins.name='低风阻轮圈饰片'
   wheel.children[0].add(fins)
  }
  root.add(wheel);wheels.push(wheel)
 }
 function lamps(on){
  red.emissive.setHex(on?0x820702:0)
  whites.emissiveIntensity=on?2.8:.28
  led.emissiveIntensity=on?2.3:.34
 }
 lamps(false)
 return {root,paint,wheels,lamps,glass}
}
