import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { createWheel } from './wheels.js'

const {PI,abs,cos,sin,min,max}=Math
const sides=[-1,1],axle=1.19,track=.79,radius=.365
const mix=(a,b,t)=>a+(b-a)*t
const range=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n))
const vec=p=>new T.Vector3(...p)
const dark=0x202831,black=0x111920,gray=0x424e56,stone=0xebe4cb,steel=0xb8c5c7
const teal=0x126163,sea=0x398e88,orange=0xe7662f,leather=0xa57249

// Keep the lights, glazing and resprayable panels independent. Everything
// else, including the interior and the roof load, shares vertex colours.
function coachwork(root){
 const batches=new Map(),tint=new T.Color(),up=new T.Vector3(0,1,0)
 const stock=new T.MeshStandardMaterial({name:'车身附件',vertexColors:true,roughness:.59,metalness:.12,side:T.DoubleSide})
 function add(g,m,at,rot){
  if(rot)g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(...rot)))
  if(at)g.translate(...at)
  if(!g.attributes.normal)g.computeVertexNormals()
  const mat=typeof m==='number'?stock:m
  if(!batches.has(mat))batches.set(mat,{positions:[],normals:[],colors:[],indices:[]})
  const {positions,normals,colors,indices}=batches.get(mat)
  const start=positions.length/3,{position,normal,color}=g.attributes
  if(mat===stock)tint.setHex(m)
  for(let i=0;i<position.count;i++){
   positions.push(position.getX(i),position.getY(i),position.getZ(i))
   normals.push(normal.getX(i),normal.getY(i),normal.getZ(i))
   if(mat===stock){
    if(color)colors.push(color.getX(i),color.getY(i),color.getZ(i))
    else colors.push(tint.r,tint.g,tint.b)
   }
  }
  for(let i=0,n=g.index?.count??position.count;i<n;i++)indices.push(start+(g.index?g.index.getX(i):i))
 }
 function box(m,at,size,r=0,rot){
  add(r?new RoundedBoxGeometry(...size,1,min(r,.48*min(...size))):new T.BoxGeometry(...size),m,at,rot)
 }
 function rod(m,a,b,r,n=7){
  const p=vec(a),q=vec(b),d=q.clone().sub(p)
  const g=new T.CylinderGeometry(r,r,d.length(),n)
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(up,d.normalize()))
  add(g,m,p.lerp(q,.5).toArray())
 }
 function line(m,path,r=.006,n=5){
  for(let i=1;i<path.length;i++)rod(m,path[i-1],path[i],r,n)
 }
 function ring(m,at,r,tube,rot,n=28){
  add(new T.TorusGeometry(r,tube,6,n),m,at,rot)
 }
 function panel(m,points,indices){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3))
  g.setIndex(indices??points.slice(2).flatMap((_,i)=>[0,i+1,i+2]))
  add(g,m)
 }
 function grid(m,u,v,point){
  const indices=[],pts=[],n=v.length
  for(const a of u)for(const b of v){
   const i=pts.length
   if(i>=n&&i%n)indices.push(i-n-1,i-1,i,i-n-1,i,i-n)
   pts.push(point(a,b))
  }
  panel(m,pts,indices)
 }
 function finish(){
  for(const [mat,batch] of batches){
   const g=new T.BufferGeometry()
   for(const attr of ['position','normal','color']){
    const array=batch[attr+'s']
    if(array.length)g.setAttribute(attr,new T.Float32BufferAttribute(array,3))
   }
   g.setIndex(batch.indices)
   const mesh=new T.Mesh(g,mat)
   mesh.name=mat.name
   mesh.receiveShadow=mesh.castShadow=!mat.transparent
   root.add(mesh)
  }
 }
 return {add,box,rod,line,ring,panel,grid,finish}
}

// Two-door coast road runabout. Metres, +Z towards the grille, +X driver's side.
export function taohai(color=0xedaf39){
 const root=new T.Group()
 root.name='讨海 4×4'
 const {add,box,rod,line,ring,panel,grid,finish}=coachwork(root)
 const material=(name,color,roughness,metalness,extra)=>new T.MeshStandardMaterial({
  name,color,roughness,metalness,side:T.DoubleSide,...extra
 })
 const paint=material('珍珠车漆',color,.26,.36)
 const glass=material('隔热玻璃',0x29465a,.14,.27,{transparent:true,opacity:.59,depthWrite:false})
 const silver=material('拉丝铝',0xd7e0e1,.28,.59)
 const lampsFront=material('日间灯',0xfff3d1,.24,.13,{emissive:0xffedc0})
 const lampsRear=material('制动灯带',0xff4536,.24,.15,{emissive:0xff1810})
 const amber=material('琥珀示宽灯',0xf8981d,.3,.18,{emissive:0xff6904})

 // A continuous stamped flank above the two real cut-outs. Shape the belt
 // with a highlight just above the door handles, then return into the sill.
 const cross=[[.345,.802],[.403,.82],[.486,.838],[.691,.843],[.875,.85],
  [.935,.85],[.952,.846],[.961,.841],[1.01,.841],[1.046,.829],[1.068,.795]]
 const width=(y,z)=>{
  const i=max(1,cross.findIndex(p=>p[0]>=y)),a=cross[i-1],b=cross[i]
  const corner=max(0,(abs(z)-1.633)/.117)
  return mix(a[1],b[1],(y-a[0])/(b[0]-a[0]))-.074*corner**2
 }
 const arch=.418,ends=1.75
 const side=(s,z,y,lift=0)=>[s*(width(y,z)+lift),y,z]
 const stations=[-ends,-1.733,-1.695,-1.633,-.56,0,.56,1.633,1.695,1.733,ends]
 const cut=range(18,t=>PI*(t-.5))
 for(const s of sides)stations.push(...cut.map(a=>s*axle+arch*sin(a)))
 stations.sort((a,b)=>a-b)
 function bottom(z){
  const d=abs(abs(z)-axle)
  return d>arch+.00001?.345:radius+Math.sqrt(max(0,arch*arch-d*d))
 }
 box(black,[0,.393,0],[1.25,.218,3.42],.058)
 box(gray,[0,.318,0],[.95,.095,2.55],.045)
 for(const j of sides){
  box(black,[0,.614,j*axle],[1.29,.38,.95],.06)
  rod(black,[-track,radius,j*axle],[track,radius,j*axle],.064,12)
  grid(paint,(j>0?cross.slice(0,-1):cross).map(p=>p[0]),[-1,1],(y,s)=>side(s,j*ends,y))
 }
 for(const s of sides){
  grid(paint,stations,cross.map(p=>p[0]),(z,y)=>side(s,z,y>=.875?y:mix(bottom(z),.875,(y-.345)/.53)))
  for(const j of sides){
   // The moulded flare wraps around an inset black liner.
   const arc=(angle,r,x)=>[s*x,radius+cos(angle)*r,j*axle+sin(angle)*r]
   grid(black,cut,[.593,.927],(a,x)=>arc(a,arch-.008,x))
   grid(dark,cut,[[.408,.924],[.418,.94],[.465,.94],[.484,.923],[.497,.828]],(a,[r,x])=>arc(a,r,x))
   grid(gray,cut,[.419,.429],(a,r)=>arc(a,r,.941))
   for(const sign of sides){
    box(dark,[s*.885,.349,j*axle+sign*.451],[.109,.055,.085],.012)
    box(black,[s*.776,.49,j*axle+sign*.45],[.28,.29,.065])
   }
   for(const a of [-1.22,-.61,0,.61,1.22]){
    const [x,y,z]=arc(a,.449,.94)
    rod(gray,[x,y,z],[x+s*.005,y,z],.011,6)
   }
   box(black,[s*.785,.306,j*axle-.409],[.227,.198,.022],.008,[.08,0,0])
  }
  box(dark,[s*.851,.367,0],[.156,.098,1.52],.022)
  box(steel,[s*.902,.383,0],[.078,.017,1.23],.008)
  for(let i=-7;i<=7;i++)box(black,[s*.923,.418,i*.082],[.054,.006,.021])
 }
 // Bonnet with two raised shoulders, end reveal and latch straps.
 const deck=(z,f,dy=0)=>[width(1.068,z)*f,1.068+dy+.023*(1-f*f)
  +.017*max(0,1-abs(abs(f)-.69)/.092),z]
 const across=[-1,-.9,-.78,-.72,-.66,-.59,-.38,0,.38,.59,.66,.72,.78,.9,1]
 grid(paint,[.752,.827,1.61,1.652,1.701,1.733,ends],across,deck)
 grid(paint,across,[0,1],(f,t)=>t?deck(ends,f):[width(1.046,ends)*f,1.046,ends])
 line(dark,across.slice(1,-1).map(f=>deck(ends,f,-.002)),.004)
 grid(paint,[-ends,-1.72,-1.68,-1.55],across,(z,f)=>[f*width(1.068,z),1.068,z])
 for(const s of sides){
  line(black,[.806,1.4,1.61,1.652,1.701,1.733,ends].map(z=>deck(z,.83*s)),.005)
  box(dark,[s*.84,1.012,1.498],[.03,.1,.051],.009)
  rod(steel,[s*.856,1.034,1.46],[s*.856,1.034,1.536],.009)
  box(dark,[s*.854,.923,.93],[.016,.049,.13],.008)
  box(amber,[s*.866,.922,.938],[.015,.031,.093],.006)
  // Half-height inner door panels, sills and a narrow double sea-stripe.
  box(dark,[s*.781,.778,-.4],[.062,.558,2.348],.018)
  box(leather,[s*.746,.928,.025],[.014,.064,1.044])
  box(gray,[s*.716,.831,.025],[.085,.05,.5],.018)
  const seam=coords=>line(black,coords.map(([z,y])=>side(s,z,y,.002)),.005)
  seam([[.729,1.068],[.729,1.046],[.729,.963],[.729,.93],[.729,.867],
   [.716,.516],[.699,.45],[.65,.43],[-.386,.43],[-.437,.448],[-.467,.508],
   [-.467,.865],[-.467,.935],[-.467,.96],[-.467,1.046],[-.467,1.068]])
  for(const y of [.58,.848]){
   box(dark,side(s,.718,y,.008),[.018,.052,.101],.007)
   rod(gray,side(s,.727,y-.036,.022),side(s,.727,y+.036,.022),.014)
  }
  box(black,side(s,-.298,.9,.008),[.019,.071,.2],.009)
  box(gray,side(s,-.298,.91,.025),[.047,.033,.176],.014)
  if(s>0)seam(range(20,t=>[-1.509+.081*cos(2*PI*t),.898+.081*sin(2*PI*t)]))
  box(teal,[s*.85,.928,-.778],[.023,.088,.245],.011)
  const badge=(u,v)=>[s*.864,.928+v,-.778-s*u]
  for(const n of sides){
   const x=n*.066
   line(stone,[badge(x+.014,-.028),badge(x+.014,.028),badge(x-.023,-.009),badge(x+.024,-.009)],.005)
   rod(stone,badge(-.016,n*.016),badge(.016,-n*.016),.0045)
  }
  const sweep=[[-.719,.589,.657],[-.522,.55,.603],[-.264,.524,.577],[.696,.524,.577]]
  grid(teal,sweep,[0,1],([z,b,t],v)=>side(s,z,mix(b,t,v),.003))
  grid(stone,sweep,[0,1],([z,,t],v)=>side(s,z,t+.01+.014*v,.003))
  for(let i=0;i<3;i++){
   const z=-.457+i*.093
   panel(stone,[[z,.532],[z+.029,.532],[z-.049,.64],[z-.078,.64]].map(([u,y])=>side(s,u,y,.005)))
  }
 }

 // Interlocking window frames. All four faces use the same roof and belt
 // corners; the rounded rubber gasket sits slightly proud of the glass.
 const belt=t=>mix(1.068,1.732,t),half=t=>mix(.795,.735,t)
 const front=t=>mix(.787,.494,t),rear=t=>mix(-1.633,-1.576,t)
 function windowPanel(point,dx){
  const outer=[],rim=[],inner=[]
  for(const [u,v,a] of [[1,1,0],[0,1,PI/2],[0,0,PI],[1,0,3*PI/2]]){
   const x=u?1:-1,y=v?1:-1
   for(let i=0;i<=4;i++){
    const angle=a+PI*i/8
    const border=(edge,h,radius)=>point(u-x*(edge+radius*dx)+cos(angle)*radius*dx,
     v-y*(h+radius*.075)+sin(angle)*radius*.075,.002)
    outer.push(point(u,v,0))
    rim.push(border(dx*1.03,.068,1))
    inner.push(border(dx*1.42,.104,.7))
   }
  }
  for(let i=0;i<outer.length;i++){
   const j=(i+1)%outer.length
   panel(paint,i%5===4?[outer[i],outer[j],rim[j],rim[i]]:[outer[i],rim[j],rim[i]])
   panel(dark,[rim[i],rim[j],inner[j],inner[i]])
  }
  panel(glass,[point(.5,.5,0),...inner,inner[0]])
 }
 const pane=(j,x,t,lift=0)=>[x*half(t),belt(t),(j>0?front(t):rear(t))+lift*j]
 for(const j of sides)windowPanel((u,v,d)=>pane(j,u*2-1,v,d),.044)
 for(const s of sides){
  const flank=(z,t,d=0)=>[s*(half(t)+d),belt(t),z]
  windowPanel((u,t,d)=>flank(mix(-.46,front(t),u),t,d),.052)
  windowPanel((u,t,d)=>flank(mix(rear(t),-.46,u),t,d),.055)
  grid(dark,[0,1],[-.504,-.426],(t,z)=>flank(z,t,.005))
  line(black,[flank(-.46,0,.011),flank(-.46,1,.011)],.005)
  line(black,[flank(-1.636,.052,.004),flank(.757,.052,.004)],.014)
  rod(dark,flank(.609,.12),[s*.956,1.227,.544],.033)
  box(dark,[s*.946,1.272,.521],[.224,.159,.122],.041,[0,-s*.18,0])
  box(paint,[s*.947,1.292,.536],[.224,.119,.109],.035,[0,-s*.18,0])
  box(0x7c9ba9,[s*.943,1.273,.455],[.19,.129,.013],.006,[0,-s*.18,0])
  box(amber,[s*.989,1.25,.586],[.094,.013,.014],.005,[0,-s*.18,0])
  const wipe=(x,t)=>pane(1,x,t,.015)
  line(black,[wipe(s*.47+.24,.055),wipe(s*.47-.043,.132),wipe(s*.47-.38,.145)],.009)
  line(gray,[wipe(s*.47+.302,.109),wipe(s*.47-.413,.146)],.008)
 }
 line(black,[pane(-1,.5,.09,.015),pane(-1,.11,.178,.015),pane(-1,-.32,.16,.015)],.009)
 box(dark,[0,1.73,-.546],[1.517,.046,2.145],.022)
 box(stone,[0,1.769,-.546],[1.556,.097,2.19],.047)
 box(stone,[0,1.809,-.553],[1.386,.052,2.006],.026)
 // Cabin and +X steering wheel.
 for(const s of sides){
  const x=s*.395
  box(dark,[x,.691,.012],[.562,.227,.546],.069)
  box(leather,[x,.788,.026],[.514,.083,.492],.04)
  box(dark,[x,1.035,-.205],[.544,.615,.153],.063,[-.137,0,0])
  box(leather,[x,1.037,-.155],[.407,.56,.096],.046,[-.137,0,0])
  for(const j of sides){
   rod(steel,[x+j*.088,1.30,-.243],[x+j*.088,1.428,-.243],.011)
   box(orange,[x+j*.173,1.057,-.091],[.009,.43,.01],0,[-.137,0,0])
  }
  box(dark,[x,1.436,-.256],[.33,.212,.156],.062)
  box(leather,[x,1.431,-.193],[.291,.17,.052],.024)
  box(gray,[x,1.212,-1.17],[.455,.232,.162],.049)
 }
 box(dark,[0,.846,-.868],[1.258,.239,.54],.074)
 box(leather,[0,1.043,-1.087],[1.247,.294,.134],.06,[-.146,0,0])
 box(black,[0,.922,.659],[1.492,.296,.301],.038)
 box(teal,[0,.978,.508],[1.417,.125,.031],.012)
 box(black,[0,1.063,.476],[.298,.177,.037],.016)
 box(0x507a8d,[0,1.063,.454],[.247,.138,.012],.006)
 box(dark,[0,.649,.064],[.216,.283,.883],.047)
 rod(gray,[0,.762,.31],[0,.887,.289],.014)
 box(leather,[0,.877,.289],[.064,.06,.083],.024)
 rod(black,[.395,1.068,.582],[.395,1.153,.435],.038)
 ring(dark,[.395,1.154,.435],.157,.017,[.34,0,0])
 for(const p of [[.243,1.154,.435],[.547,1.154,.435],[.395,1.01,.384]])rod(gray,[.395,1.154,.435],p,.017)
 rod(dark,[.395,1.154,.404],[.395,1.154,.466],.052,12)
 rod(black,[0,1.648,.491],[0,1.557,.388],.013)
 box(gray,[0,1.556,.387],[.248,.076,.042],.018)

 // Black tubular basket with a strapped canvas roll, insulated fish box
 // and two rod tubes along the outside. Keep the front roof edge visible.
 for(const x of [-.622,.622]){
  for(const z of [-1.35,.159])box(dark,[x,1.863,z],[.108,.086,.137],.019)
  for(const y of [1.903,2.003])rod(dark,[x,y,-1.418],[x,y,.236],.021)
  for(const z of [-1.4,-.897,-.287,.217])rod(dark,[x,1.897,z],[x,2.009,z],.017)
 }
 for(const z of [-1.4,-1.14,-.881,-.625,-.354,-.073,.217]){
  box(gray,[0,1.896,z],[1.285,.044,.08],.017)
  if(z===-1.4||z===.217)rod(dark,[-.622,2.002,z],[.622,2.002,z],.019)
 }
 box(teal,[-.112,2.054,-.889],[.888,.269,.731],.049)
 box(stone,[-.112,2.193,-.889],[.91,.071,.755],.026)
 for(const z of [-1.263,-.516])box(gray,[-.112,2.12,z],[.174,.073,.018],.008)
 for(const x of [-.385,.159]){
  box(orange,[x,2.233,-.889],[.038,.01,.77])
  for(const z of [-1.272,-.506])box(orange,[x,2.073,z],[.038,.321,.011])
 }
 rod(sea,[-.535,2.046,-.145],[.415,2.046,-.145],.146,16)
 for(const x of [-.374,.218]){
  rod(stone,[x-.028,2.046,-.145],[x+.028,2.046,-.145],.151,16)
  box(leather,[x,2.018,-.001],[.073,.067,.028],.011)
 }
 for(const [x,y] of [[.465,1.984],[.542,2.065]]){
  rod(leather,[x,y,-1.49],[x,y,.336],.048,12)
  for(const z of [-1.481,.305])rod(black,[x,y,z-.041],[x,y,z+.041],.053,12)
  for(const z of [-1.2,-.079])rod(stone,[x,y,z-.022],[x,y,z+.022],.052,12)
 }
 // Circular projector housings and vertical grille vanes.
 box(black,[0,.828,1.739],[1.462,.39,.109],.052)
 for(let i=-4;i<=4;i++){
  const h=.267-.024*abs(i)/4
  box(gray,[i*.093,.826,1.802],[.043,h,.037],.017)
  box(steel,[i*.093,.827,1.821],[.011,h-.023,.004])
 }
 rod(black,[0,.838,1.81],[0,.838,1.842],.1,8)
 ring(silver,[0,.838,1.845],.079,.007,undefined,8)
 for(const s of sides){
  const x=s*.557
  rod(dark,[x,.839,1.775],[x,.839,1.818],.166,32)
  ring(silver,[x,.839,1.822],.144,.009)
  rod(0x435767,[x,.839,1.819],[x,.839,1.829],.129,28)
  ring(lampsFront,[x,.839,1.832],.108,.015)
  rod(0x95b3b9,[x,.839,1.829],[x,.839,1.84],.073,20)
  rod(lampsFront,[x,.839,1.84],[x,.839,1.848],.052,20)
  box(amber,[x,.651,1.79],[.18,.034,.041],.015)
  // Twin gull wings on the grille boss.
  line(stone,[[0,.819,1.85],[s*.029,.85,1.85],[s*.056,.857,1.85]],.009)
 }
 for(const j of sides){
  const z=k=>j*k
  box(dark,[0,.477,z(1.752)],[1.758,.257,.248],.063)
  box(gray,[0,.347,z(1.735)],[1.113,.124,.237],.044)
  box(steel,[0,.329,z(1.81)],[.871,.096,.127],.025,[j*.25,0,0])
  for(let i=-3;i<=3;i++)box(dark,[i*.112,.329,z(1.878)],[.059,.017,.017])
  for(const s of sides){
   box(black,[s*.67,.491,z(1.865)],[.253,.158,.042],.021)
   if(j>0){
    rod(gray,[s*.67,.491,1.883],[s*.67,.491,1.897],.067,16)
    rod(lampsFront,[s*.67,.491,1.897],[s*.67,.491,1.907],.044,16)
   }else box(lampsRear,[s*.67,.495,-1.89],[.152,.042,.013],.006)
   box(black,[s*.411,.471,z(1.873)],[.203,.094,.018],.009)
   for(const y of [.451,.491])box(gray,[s*.411,y,z(1.886)],[.161,.009,.018])
   ring(orange,[s*.492,.339,z(1.864)],.047,.012,[.11,0,0],14)
  }
  // Vector plate, readable from both ends, including in a headless preview.
  box(black,[0,.495,z(1.879)],[.485,.174,.032],.014)
  box(0x19559c,[0,.495,z(1.897)],[.449,.142,.009])
  const plate=(x,y)=>[j*x,.495+y,z(1.904)]
  line(0xdbe3ed,[[-.217,-.064],[.217,-.064],[.217,.064],[-.217,.064],[-.217,-.064]].map(p=>plate(...p)),.002,4)
  const glyphs={
   闽:['0011','0207','20505747','1343451513','2226','1646','3546'],
   C:['5140100106174756'],T:['0050','2027'],4:['400454','4047'],0:['104051564717060110']
  }
  // Stroke coordinates on a five-by-seven grid.
  const draw=(x,glyph)=>{
   for(const strokes of glyphs[glyph]){
    const path=strokes.match(/../g).map(([u,v])=>plate(x+(+u-2.5)*.009,.043-v*.012))
    line(0xf5f8ef,path,.0048,4)
   }
  }
  draw(-.179,'闽');draw(-.106,'C')
  rod(stone,plate(-.06,.006),plate(-.06,-.006),.006)
  for(const [i,c] of [...'T404'].entries())draw(-.011+.064*i,c)
 }

 // Tall double-lens tail lights flank the side-hinged rear carrier.
 for(const s of sides){
  const x=s*.644
  box(black,[x,.842,-1.756],[.173,.398,.086],.042)
  box(0x941e1c,[x,.848,-1.794],[.145,.353,.037],.018)
  for(const y of [.754,.953]){
   box(lampsRear,[x,y,-1.817],[.112,.104,.016],.008)
   box(0xa81d1b,[x,y,-1.828],[.064,.061,.009])
  }
  box(amber,[x,.852,-1.819],[.115,.042,.018],.008)
  box(stone,[x,.792,-1.832],[.072,.016,.008])
  line(black,[[s*.511,1.07,-1.754],[s*.511,.668,-1.754],[s*.462,.615,-1.754],[0,.615,-1.754]],.005)
 }
 box(black,[0,1.679,-1.591],[.405,.056,.042],.019)
 box(lampsRear,[0,1.678,-1.613],[.363,.03,.012],.006)
 box(black,[-.388,.901,-1.779],[.192,.072,.055],.018)
 for(const y of [.738,.985])box(gray,[.49,y,-1.768],[.129,.044,.044],.011)

 // Matching spare, with a rigid canvas-coloured shell over the hub and
 // a seabird-and-swell device picked out on the back.
 const spare=[.063,1.002,-1.876],scale=radius/.318
 const tyre=createWheel(1).getObjectByName('tyre').geometry.clone()
 add(tyre.scale(scale,scale,scale),dark,spare,[0,PI/2,0])
 rod(dark,[spare[0],spare[1],-1.718],[spare[0],spare[1],-1.955],.253,32)
 rod(teal,[spare[0],spare[1],-1.955],[spare[0],spare[1],-1.996],.258,36)
 ring(stone,[spare[0],spare[1],-1.998],.239,.008)
 for(const s of sides)line(stone,[[spare[0],1.04,-2],[spare[0]+s*.062,1.107,-2],[spare[0]+s*.143,1.121,-2]],.016)
 for(const y of [.949,.894])line(stone,range(16,t=>[spare[0]+.264*(t-.5),y+.015*sin(t*4*PI),-2]),.009)
 finish()

 const wheels=[]
 for(const j of [1,-1])for(const s of [1,-1]){
  const wheel=createWheel(s)
  wheel.scale.setScalar(scale)
  wheel.position.set(s*track,radius,j*axle)
  wheel.name=(j>0?'前轮':'后轮')+(s>0?'左':'右')
  root.add(wheel);wheels.push(wheel)
 }
 function lamps(on){
  lampsFront.emissiveIntensity=on?2.8:.26
  lampsRear.emissiveIntensity=on?2.3:.31
  amber.emissiveIntensity=on?1.2:.22
 }
 lamps(false)
 return {root,paint,glass,wheels,lamps}
}
