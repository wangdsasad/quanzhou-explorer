import * as T from 'three'
import {Pen,PI,sin,cos,lit,clamp,random,type V} from '../geometry'
import type {FestivalToy,FX} from './festivalTypes'
import {Burn,jet} from './festivalBurn'

// All of the miniature stage sets face -Z. Keep the rigid scenery in batches
// and move only the parts that actually turn, hop or open during the show.
const tau=2*PI, gold=0xffb934, pearl=0xfff0bd, silver=0xe6faff, fire=0xff7018
const jade=0x09847b,ink=0x172744,red=0xd83139,brass=0xe29632
const paint=new T.MeshLambertMaterial({vertexColors:true,emissive:0x231609,emissiveIntensity:.32})
const oval=new T.SphereGeometry(1,12,8)
const smooth=(a:number,b:number,t:number)=>T.MathUtils.smoothstep(t,a,b)
const frac=(n:number)=>n-Math.floor(n)
// Avoid counting the same beat twice at exact frame boundaries.
const cross=(t:number,dt:number,m:number)=>t+1e-8>=m&&t-dt+1e-8<m
const count=(t:number,dt:number,rate:number)=>Math.floor(t*rate)-Math.floor(Math.max(0,t-dt)*rate)
const spectrum=[0xff4668,0xff9233,0xffdf45,0x4bef98,0x49dfff,0x8673ff,0xff70db]
function band(p:Pen,y:number,r:number,h:number,c:number){
 p.cyl(0,y,0,r,r,h,c,32,0,0,paint)
}
// The local mouth is shared between each metal tube and its spark source.
function nozzle(p:Pen,x:number,y:number,z:number,dx:number,dy:number,dz:number,
                r:number,len:number,mat:T.Material=paint){
 const point=(s:number):V=>[x+dx*s,y+dy*s,z+dz*s]
 p.line(point(-len),point(-.24*r),r,0x992d26,10,1,mat)
 p.line(point(-1.08*r),point(0),r*1.15,brass,12,1,mat)
 p.line(point(-.1*r),point(.04*r),r*.83,0x231a1a,12,1,mat)
}
function spray(fx:FX,rng:()=>number,x:number,y:number,z:number,n:number,c:number,s:number){
 for(let i=0;i<n;i++){
  const a=tau*rng(),v=s*(.38+.9*rng()),up=rng()*1.55-.55,r=Math.sqrt(1-up*up)*v
  fx.spark(x,y,z,r*cos(a),up*v,r*sin(a),i%4?c:pearl,.07+rng()*.11,.25+.48*rng(),9.8,.82,4,Burn.Hot)
 }
}

// Truncating the twenty triangles leaves 12 pentagons, 20 hexagons and 90 seams.
function football():FestivalToy{
 const p=new Pen(),rng=random(1509)
 band(p,.045,.37,.09,ink);band(p,.102,.345,.041,brass)
 p.cyl(0,.147,0,.234,.305,.075,jade,24,0,0,paint)
 for(let i=0;i<12;i++)p.ball(.303*cos(i*tau/12),.14,.303*sin(i*tau/12),.022,.024,.022,pearl,0,lit)
 const model=p.finish()
 const ico=new T.IcosahedronGeometry(1,0),pos=ico.getAttribute('position')
 const vertices:T.Vector3[]=[],corners:T.Vector3[]=[],seams:[number,number][]=[]
 const faces:number[][]=[],rings:number[][]=[],pairs=new Map<number,number>()
 function vertex(i:number){
  const v=new T.Vector3().fromBufferAttribute(pos,i)
  const j=vertices.findIndex(u=>u.distanceToSquared(v)<.00001)
  if(j>=0)return j
  rings.push([])
  return vertices.push(v)-1
 }
 function corner(i:number,j:number){
  const key=100*i+j
  if(pairs.has(key))return pairs.get(key)!
  const n=corners.push(vertices[i].clone().lerp(vertices[j],1/3).normalize())-1
  pairs.set(key,n);rings[i].push(n)
  return n
 }
 for(let i=0;i<pos.count;i+=3){
  const a=vertex(i),b=vertex(i+1),c=vertex(i+2)
  faces.push([corner(a,b),corner(b,a),corner(b,c),corner(c,b),corner(c,a),corner(a,c)])
 }
 ico.dispose()
 for(let i=0;i<vertices.length;i++){
  const n=vertices[i],r=rings[i],u=corners[r[0]].clone().projectOnPlane(n),v=n.clone().cross(u)
  const angle=(k:number)=>Math.atan2(corners[k].dot(v),corners[k].dot(u))
  faces.push(r.sort((a,b)=>angle(a)-angle(b)))
 }
 const seen=new Set<number>()
 for(const face of faces){
  const center=new T.Vector3(),tris:number[]=[]
  for(const id of face)center.add(corners[id])
  center.normalize()
  for(let i=0;i<face.length;i++){
   const a=face[i],b=face[(i+1)%face.length],key=100*Math.min(a,b)+Math.max(a,b)
   if(!seen.has(key)){seen.add(key);seams.push([a,b])}
   const l=corners[a],r=corners[b]
   tris.push(center.x,center.y,center.z,l.x,l.y,l.z,r.x,r.y,r.z)
  }
  const panel=new T.BufferGeometry()
  panel.setAttribute('position',new T.Float32BufferAttribute(tris,3));panel.computeVertexNormals()
  p.primitive(panel,0,0,0,.33,.33,.33,face.length===5?ink:0xfffbee,0,0,0,paint)
  panel.dispose()
 }
 for(const [a,b] of seams){
  const edge=(k:number):V=>[corners[k].x*.33,corners[k].y*.33,corners[k].z*.33]
  p.line(edge(a),edge(b),.0028,0x22426a,4,1,paint)
 }
 // The pair on the lower half sweeps the pavement, a separate centre cup
 // takes over with white crackles while the spinning ball winds down.
 const ports=.297
 for(const s of [-1,1])nozzle(p,s*ports,-.19,0,s*.52,.07,-s*.85,.041,.155)
 nozzle(p,0,.391,0,0,1,0,.046,.12)
 const ball=p.finish();model.add(ball);ball.position.y=.494
 return {model,animate(t,dt,fx){
  const coast=clamp(t-7.94,0,1.86)
  const spin=18.7*(Math.min(t,7.94)-.68*(1-Math.exp(-t/.68))+coast*(1-coast/3.72))
  let hop=0
  for(const start of [3.58,5.21,7.43]){
   const air=clamp(t-start,0,.36)
   hop+=4.9*air*(.36-air)
   if(cross(t,dt,start+.36))fx.sound('pop')
  }
  const y=.494+hop
  ball.position.y=y;ball.rotation.y=-spin
  const hot=smooth(0,.46,t)*(1-smooth(7.81,8.7,t))
  if(hot>0)for(const s of [-1,1]){
   const x=s*cos(spin),z=s*sin(spin),v=hot*(5.35+.57*sin(5.62*t))
   jet(fx,t,dt,rng,x*ports,y-.19,z*ports,(.52*x+.85*z)*v,.4-hop*7,(.52*z-.85*x)*v,
    .176,hot*347,.44,t<3.2?silver:gold)
  }
  if(t>7.55){
   const a=smooth(7.55,8.42,t)*(1-smooth(11.23,11.76,t))
   const pulse=.6+.4*Math.max(0,cos((t-8.51)*8.76))
   if(a)jet(fx,t,dt,rng,0,y+.391,0,0,(3.1+2.9*pulse)*a,0,.39,a*466,.61,t<9.75?gold:silver,t<9.75?'fine':'crackle')
   for(const beat of [8.52,9.24,9.96,10.68,11.4])if(cross(t,dt,beat)){
    fx.sound('pop')
    spray(fx,rng,0,y+.391,0,beat<9.9?24:73,beat<9.9?gold:silver,3.38)
   }
  }
 }}
}

function sunflower():FestivalToy{
 const p=new Pen(),rng=random(1604)
 band(p,.042,.292,.084,jade);band(p,.09,.27,.029,brass)
 p.cyl(0,.177,0,.227,.164,.153,0x139468,16,0,0,paint)
 band(p,.256,.237,.029,0xfdd35b)
 p.line([0,.22,0],[0,1.13,0],.044,0x68bd36,10,.81,paint)
 for(const side of [-1,1]){
  p.primitive(oval,side*.19,.485,0,.272,.099,.062,0x4eba30,0,.05,-side*2.46,paint)
  p.line([0,.322,-.029],[.391*side,.65,-.029],.014,0xc6ee71,6,.32,paint)
  for(let i=0;i<3;i++){
   const x=side*(.11+i*.069),y=.41+i*.059
   p.line([x,y,-.061],[x+side*.011,y+.078,-.052],.006,0xbbd75c,4,.37,paint)
  }
 }
 const leaves=[-1,1]
 for(const s of leaves)nozzle(p,s*.345,.614,-.055,s*.67,.74,0,.026,.16)
 const model=p.finish(),height=1.11
 for(let k=0;k<2;k++)for(let i=0;i<16;i++){
  const a=(i+k*.5)*PI/8,r=k?.288:.32
  p.primitive(oval,r*cos(a),r*sin(a),-.04*k,.196,.07,.047,k?0xffd932:0xff8a16,0,0,a,paint)
 }
 for(let i=0;i<3;i++){
  const a=i*tau/3,x=cos(a),y=sin(a)
  nozzle(p,x*.417,y*.417,-.083,y*.95+x*.31,-x*.95+y*.31,0,.034,.18)
 }
 p.cyl(0,0,-.047,.225,.225,.133,0xbb5719,32,PI/2,0,paint)
 p.ball(0,0,-.093,.214,.214,.058,0x74321a,2,paint)
 for(let j=0;j<86;j++){
  const a=j*2.39996,r=.198*Math.sqrt(j/86)
  p.ball(r*cos(a),r*sin(a),-.152+.036*j/86,.015,.015,.009,j%3?0xda7b24:0xffbc39,0,paint)
 }
 const head=p.finish();head.position.set(0,height,-.075);model.add(head)
 return {model,animate(t,dt,fx){
  const hot=smooth(0,.72,t)*(1-smooth(10.51,11.71,t))
  // Each of the three brass mouths turns with the head. The tangent jet
  // trails it as the wheel accelerates, leaving the disc and seeds visible.
  const run=(u:number)=>12.6*(u-.89*(1-Math.exp(-u/.89)))-4.17*Math.max(0,u-10.5)**2
  const angle=run(t)
  head.rotation.z=angle
  if(hot)for(let i=0;i<3;i++){
   const a=angle+i*tau/3,x=cos(a),y=sin(a)
   const v=(3.72+.33*cos(7.24*t+i)+.79*smooth(6.1,8,t))*hot
   jet(fx,t,dt,rng,.417*x,height+.417*y,-.158,v*(y*.95+x*.31),v*(-x*.95+y*.31),-.19,
     .178,hot*191,.38,t>9.48?pearl:gold)
   // Interpolate the launch angles between frames, especially on slow GPUs.
   const n=count(t,dt,58)
   for(let j=0;j<n;j++){
    const lag=(j+rng())*dt/n,b=run(Math.max(0,t-lag))+i*tau/3,X=cos(b),Y=sin(b),speed=v*(.64+rng()*.45)
    fx.spark(.417*X,height+.417*Y,-.158,speed*(Y*.96+X*.27),speed*(Y*.27-X*.96),rng()-.7,
      rng()<.2?pearl:fire,.069+rng()*.083,.175+rng()*.192,9.8,1.06,4,Burn.Hot,lag)
   }
  }
  // A pair of stationary fountains opens below the wheel.
  const lift=smooth(1.1,1.91,t)*(1-smooth(9.52,10.96,t))
  if(lift)for(const s of leaves){
   const power=(.89+.13*sin(8.51*t+s))*lift
   jet(fx,t,dt,rng,.345*s,.614,-.055,2.24*power*s,2.91*power,-.12,.153,
    136*lift,.59,t<8.7?pearl:gold)
  }
  if(cross(t,dt,1.41)||cross(t,dt,9.55))fx.sound('crackle')
 }}
}

function monsters():FestivalToy{
 const p=new Pen(),rng=random(1791),violet=0x7951bd,mint=0x53e4b1
 p.box(0,.105,0,1.648,.21,.62,ink,0,0,0,paint)
 p.box(0,.186,0,1.682,.051,.648,brass,0,0,0,paint)
 for(let i=-3;i<=3;i++)p.box(i*.111,.088,-.317,.066,.052,.016,spectrum[i+3],0,0,0,lit)
 p.ball(0,.47,0,.391,.342,.274,violet,2,paint)
 p.ball(0,.435,-.121,.255,.209,.211,mint,2,paint)
 p.ball(0,.697,-.132,.335,.154,.252,ink,1,paint)
 p.ball(0,.632,-.164,.341,.087,.251,0xed6772,2,paint)
 for(const s of [-1,1]){
  p.ball(s*.33,.47,0,.152,.13,.172,violet,1,paint)
  p.ball(s*.256,.28,-.127,.143,.083,.173,0x9f76ee,1,paint)
  for(let j=-1;j<=1;j++)p.ball(s*.254+j*.059,.294,-.276,.032,.039,.048,pearl,1,paint)
  p.line([s*.207,.66,-.29],[s*.225,.762,-.302],.039,0xffedcc,7,.07,paint)
 }
 for(const s of [-1,1]){
  const x=s*.653
  p.cyl(x,.268,-.123,.084,.106,.126,red,12,0,0,paint)
  p.cyl(x,.33,-.123,.091,.091,.033,brass,12,0,0,paint)
  nozzle(p,s*.366,.589,.133,s*.39,.92,0,.066,.216)
 }
 nozzle(p,0,.728,-.447,0,.47,-.88,.047,.116)
 const model=p.finish()
 p.ball(0,0,0,.422,.328,.272,violet,2,paint)
 p.ball(0,-.1,-.166,.364,.152,.184,0x9b77e2,2,paint)
 for(const s of [-1,1]){
  p.line([s*.274,.16,0],[s*.406,.386,.027],.105,brass,8,.54,paint)
  p.line([s*.406,.386,.027],[s*.373,.489,.027],.059,0xffdf84,8,.06,paint)
  p.ball(s*.164,.025,-.239,.121,.136,.061,0xfff3ce,2,paint)
  p.ball(s*.143,.012,-.294,.056,.083,.022,ink,1,paint)
  p.ball(s*.121,.046,-.318,.017,.018,.013,0xffffff,0,lit)
  p.line([s*.054,.109,-.281],[s*.244,.206,-.216],.033,ink,7,.72,paint)
  p.ball(s*.068,-.123,-.343,.023,.014,.01,ink,1,paint)
  for(let j=0;j<2;j++)p.line([s*(.09+j*.11),-.196,-.266],[s*(.09+j*.095),-.28,-.246],.033,pearl,8,.06,paint)
 }
 const head=p.finish();head.position.y=.922;model.add(head)
 // The two tin targets slide on posts in the plinth. A hit fires the
 // little charge in the centre of the plate before it retracts.
 const targets=[-1,1].map(s=>{
  const x=s*.653
  p.cyl(0,.5,0,.026,.026,1,0x8996a1,8,0,0,paint)
  const post=p.finish();post.position.set(x,.27,-.123);post.scale.y=.238
  p.cyl(0,0,0,.184,.184,.067,brass,24,PI/2,0,paint)
  p.cyl(0,0,-.039,.169,.169,.012,s===1?mint:0xff7964,24,PI/2,0,paint)
  for(const k of [-1,1]){
   p.line([k*.095,.102,0],[k*.157,.242,.012],.059,brass,6,.09,paint)
   p.ball(k*.066,.049,-.057,.046,.047,.018,pearl,1,paint)
   p.ball(k*.061,.048,-.074,.022,.027,.011,ink,1,paint)
  }
  p.cyl(0,-.073,-.054,.076,.076,.012,pearl,14,PI/2,0,paint)
  p.cyl(0,-.073,-.068,.057,.057,.018,red,14,PI/2,0,paint)
  nozzle(p,0,-.073,-.09,0,0,-1,.031,.034)
  const plate=p.finish();plate.position.set(x,.525,-.123)
  model.add(post,plate)
  return {post,plate,x,side:s,after:-1,struck:false,ready:false}
 })
 const hitAt=new T.Vector3()
 return {model,interact(ray){
  for(const target of targets)if(target.ready&&!target.struck){
   hitAt.copy(target.plate.position);hitAt.z-=.083
   if(ray.distanceSqToPoint(hitAt)<.077){
    target.struck=true;return true
   }
  }
  return false
 },animate(t,dt,fx){
  const pulse=Math.max(0,sin(t*7.45))**4
  const active=smooth(0,.65,t)*(1-smooth(10.82,11.53,t))
  const open=active*(.3+.7*pulse)
  head.position.y=.922+.14*open;head.rotation.x=.29*open
  if(open>.23)jet(fx,t,dt,rng,0,.728,-.447,.18*sin(t*3),1.56*open,-2.32*open,
   .43,92*open,.35,fire)
  for(const g of targets){
   const age=t-(g.side===1?.42:1.29)
   const cycle=frac(age/2.69)
   const height=smooth(0,.095,cycle)*(1-smooth(.76,.96,cycle))*active
   const at=g.plate.position
   if(g.struck){
    g.struck=false;g.after=t
    spray(fx,rng,g.x,at.y-.073,at.z-.09,67,gold,2.61)
    fx.sound('pop')
   }
   const retract=g.after<0?1:1-smooth(.005,.19,t-g.after)+smooth(.59,.81,t-g.after)
   const rise=age>0?height*retract:0
   at.y=.525+.71*rise
   g.post.scale.y=at.y-g.post.position.y
   g.ready=rise>.23&&t-g.after>.61&&t<10.95
   const beat=frac((t+(g.side<0?.527:0))/1.29)
   const pulse=smooth(.02,.09,beat)*(1-smooth(.31,.43,beat))
   if(active&&pulse>0){
    const speed=(t>8.4?5.27:4.58)*(.63+.37*pulse)*active
    jet(fx,t,dt,rng,g.side*.366,.589,.133,g.side*.39*speed,.92*speed,0,.16,
      active*(88+319*pulse),.61,0xff9831,t>8.41?'crackle':'fine')
    if(beat<.26)jet(fx,t,dt,rng,g.side*.366,.589,.133,g.side*1.94,5.17,-.03,.18,
      26,.69,g.side<0?0xff5b19:gold,'pearl')
   }
  }
  if(cross(t,dt,.6)||cross(t,dt,3.02)||cross(t,dt,8.58))fx.sound('crackle')
 }}
}

function waterfall():FestivalToy{
 const p=new Pen(),rng=random(1819),height=(x:number)=>2.815+.228*((Math.abs(x)-1.5)/1.5)**2
 for(const x of [-3,0,3]){
  p.cyl(x,.038,0,.156,.19,.076,ink,16,0,0,paint)
  p.cyl(x,1.55,0,.032,.045,3.05,0x923537,12,0,0,paint)
  for(const s of [-1,1])p.line([x,.035,s*.352],[x,.56,0],.018,brass,6,1,paint)
  for(const y of [.14,.54,2.83,3.04])p.cyl(x,y,0,.058,.058,.067,brass,12,0,0,paint)
  p.ball(x,3.178,0,.124,.132,.124,red,2,paint)
  p.cyl(x,3.303,0,.035,.102,.05,pearl,10,0,0,paint)
  for(let j=0;j<8;j++){
   const a=tau*j/8
   p.line([x+.101*cos(a),3.096,.101*sin(a)],[x+.101*cos(a),3.25,.101*sin(a)],.008,brass,5,1,lit)
  }
 }
 for(let j=0;j<48;j++){
  const x=j/8-3,X=x+.125,c=x+.0625,h=height(c)
  p.line([x,height(x),0],[X,height(X),0],.021,brass,8,1,paint)
  p.line([c,h-.014,0],[c,h-.113,0],.008,red,5,1,paint)
  p.cyl(c,h-.167,0,.029,.029,.14,j%2?red:0x8c2830,8,0,0,paint)
  p.cyl(c,h-.216,0,.031,.031,.024,gold,8,0,0,lit)
  p.cyl(c,h-.24,0,.024,.024,.01,ink,8,0,0,paint)
 }
 const model=p.finish()
 const strands=Array.from({length:48},(_,i)=>{
  const x=(i+.5)/8-3
  return {x,y:height(x)-.245,seed:tau*rng(),on:.3*(x+3)+rng()*.17,off:13.58+Math.abs(x)*.39+rng()*.36}
 })
 return {model,animate(t,dt,fx){
  if(cross(t,dt,1.21)||cross(t,dt,8.33))fx.sound('crackle')
  for(const {x,y,seed,on,off} of strands){
   const power=smooth(on,on+.124,t)*(1-smooth(off-.3,off,t))
   if(!power)continue
   const strength=(1.19+.24*cos(8*t+seed))*power
   // All falling particles leave a real cup under the sagging cable. Their
   // drift is shared across neighbours, with independent silver/gold glints.
   jet(fx,t,dt,rng,x,y,0,.17*sin(t*1.97+x*.28),-strength,.061*cos(t*1.08+seed),
    .196,44*power,.965,sin(seed*11.52+t*2)>.69?pearl:silver,'willow')
  }
 }}
}

function forest():FestivalToy{
 const p=new Pen(),rng=random(1923)
 p.box(0,.088,0,1.97,.176,.612,ink,0,0,0,paint)
 p.box(0,.168,0,2,.038,.635,brass,0,0,0,paint)
 const trunks=spectrum.map((color,i)=>{
  const x=(i-3)*.27,y=.43+.068*(3-Math.abs(i-3))
  p.cyl(x,y/2+.115,0,.119,.119,y-.12,color,10,0,0,paint)
  for(const h of [.225,y-.056,y+.043])p.cyl(x,h,0,.128,.128,.033,brass,10,0,0,paint)
  p.cyl(x,y+.063,0,.101,.101,.012,0x4f3524,12,0,0,paint)
  p.cyl(x,y+.07,0,.077,.077,.014,ink,12,0,0,paint)
  p.box(x,.096,-.313,.138,.037,.014,color,0,0,0,lit)
  return {x,y:y+.078,color,offset:i*.267}
 })
 const model=p.finish()
 // Dense silver lift, coloured stars, then a row of palm-like sprays.
 // The small comets have a calculated break point using the same drag and
 // gravity as their particle, so the glitter opens right at the moving tip.
 const gravity=9.8,drag=.46
 function shell(fx:FX,x:number,y:number,vx:number,vy:number,vz:number,age:number,
                dt:number,c:number){
  const apex=Math.log1p(drag*vy/gravity)/drag
  if(cross(age,dt,0))fx.spark(x,y,0,vx,vy,vz,c,.251,apex+.1,gravity,drag,8,Burn.Bead,Math.max(0,age))
  if(cross(age,dt,apex)){
   const tr=(1-Math.exp(-drag*apex))/drag
   const X=x+vx*tr,Y=y+vy*tr-gravity*(apex-tr)/drag,Z=vz*tr
   spray(fx,rng,X,Y,Z,59,c,2.01)
   for(let j=0;j<17;j++){
    const a=tau*rng(),v=.79+rng()*1.2
    fx.spark(X,Y,Z,v*cos(a),.52+rng()*1.7,v*sin(a),gold,.121,1.16+rng()*.44,6.2,.65,6,Burn.Long,age-apex)
   }
  }
 }
 return {model,animate(t,dt,fx){
  const volley=smooth(3.63,5.51,t),sweep=smooth(7.25,9.15,t)
  for(const {x,y,color,offset} of trunks){
   const age=t-offset
   if(age<=0)continue
   const hot=smooth(0,.19,age)*(1-smooth(13.8+Math.abs(x)*.64,14.71+Math.abs(x)*.53,t))
   const pressure=.89+.085*sin(6.25*t-6*x)+.068*sin(11.6*t+x)
   const spread=.061+.069*volley
   if(hot>0){
    const vy=(6.46+3.15*volley-1.31*Math.abs(x))*pressure
    jet(fx,t,dt,rng,x,y,0,x*(.81+volley*1.31),vy,0,spread,
      (194-77*volley)*hot,.87,volley>.4?gold:silver)
    jet(fx,t,dt,rng,x,y,0,x*(1.33+1.33*sweep),vy+2.41,.23*sin(x*21),spread,
      41*hot,1.17,color,'pearl')
    if(volley>0)jet(fx,t,dt,rng,x,y,0,x*2.68,vy+.72,-.34,.18,
     93*volley*hot,1.07,pearl,t>11.45?'crackle':'willow')
   }
   for(let j=0;j<5;j++){
    const since=t-3.1-j*2.38-offset*.68
    if(since< -1e-8||since>1.51)continue
    const vx=x*(j%2===0?2.53:1.95),vy=12.41-1.37*Math.abs(x)+.46*sin(j+x)
    shell(fx,x,y,vx,vy,.46*cos(j+x*4),since,dt,color)
    if(x===0&&cross(since,dt,.96))fx.sound('bloom')
   }
  }
  if(cross(t,dt,.47)||cross(t,dt,3.38))fx.sound('lift')
 }}
}

// Petals hinge from the bowl. The curved shell, rolled rim and the small
// brass outlet are stamped into the SAME part, so its flame follows the tip.
const lotusSkin=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,emissive:0x250f0f})
function bowlPetal(p:Pen,r:number,h:number,c:number){
 const pts:number[]=[],index:number[]=[]
 for(let i=0;i<=10;i++){
  const u=i/10,w=(r+.07)*.32*Math.pow(sin(PI*u),.78)+.003
  for(let j=-3;j<=3;j++){
   const v=j/3,z=r*u
   pts.push(w*v,h*(.29*u+.71*u*u)+.057*(1-v*v)*sin(PI*u),z)
   const k=pts.length/3-1
   if(i&&j>-3)index.push(k-8,k-1,k,k-8,k,k-7)
  }
 }
 const leaf=new T.BufferGeometry()
 leaf.setAttribute('position',new T.Float32BufferAttribute(pts,3));leaf.setIndex(index);leaf.computeVertexNormals()
 p.primitive(leaf,0,0,0,1,1,1,c,0,0,0,lotusSkin);leaf.dispose()
}
function lotus():FestivalToy{
 const p=new Pen(),rng=random(2044)
 band(p,.043,.57,.086,jade);band(p,.104,.585,.048,brass)
 for(let i=0;i<12;i++){
  p.at(0,0,-i*PI/6,.12)
  bowlPetal(p,.883,.108,i%2?0x39bca1:0x148a7e)
 }
 p.at()
 p.cyl(0,.31,0,.158,.193,.33,0xb05625,18,0,0,paint)
 for(let j=0;j<14;j++){
  const a=tau*j/14
  p.ball(.128*sin(a),.48,.128*cos(a),.036,.094,.036,pearl,1,lit)
 }
 nozzle(p,0,.566,0,0,1,0,.077,.13)
 const model=p.finish()
 const rotation=new T.Euler(0,0,0,'YXZ'),matrix=new T.Matrix4()
 const tip=new T.Vector3(),aim=new T.Vector3()
 const ranks=[0,1].map(layer=>{
  const length=layer?.531:.647,height=layer?.183:.169
  const source=new T.Vector3(0,height+.046,length-.01)
  const axis=new T.Vector3(0,.716,.698).normalize()
  bowlPetal(p,length,height,layer?0xffad9c:0xd9436a)
  nozzle(p,source.x,source.y,source.z,axis.x,axis.y,axis.z,.031,.157,lotusSkin)
  const part=p.finish().children[0] as T.Mesh
  const petals=new T.InstancedMesh(part.geometry,lotusSkin,8)
  petals.instanceMatrix.setUsage(T.DynamicDrawUsage)
  petals.frustumCulled=false
  model.add(petals)
  return {layer,source,axis,petals}
 })
 function arrange(t:number,dt:number,fx?:FX){
  for(const {layer,source,axis,petals} of ranks){
   for(let i=0;i<8;i++){
    const a=(i+layer*.5)*PI/4
    const age=t-(layer?3.54:1.18)-.14*i
    const open=smooth(0,1.26,age),angle=(layer?1.147:.903)-open*(layer?.726:.816)
    const radius=layer?.105:.174
    matrix.makeRotationFromEuler(rotation.set(-angle,a,0))
    matrix.setPosition(radius*sin(a),layer?.263:.178,radius*cos(a))
    petals.setMatrixAt(i,matrix)
    if(!fx||age<.55)continue
    const hot=smooth(.55,1.45,age)*(1-smooth(12.8+layer*.91,13.63+layer*.89,t))
    if(!hot)continue
    tip.copy(source).applyMatrix4(matrix)
    aim.copy(axis).transformDirection(matrix)
    const surge=.91+.1*sin(3.18*t+a)+.036*cos(t*7.66)
    aim.multiplyScalar((layer?9.65:6.52)*surge*hot)
    const {x,y,z}=tip
    jet(fx,t,dt,rng,x,y,z,aim.x,aim.y,aim.z,.089,hot*(layer?82:78),
      layer?.96:.84,layer?pearl:gold,t>10.3?'willow':'fine')
    if(t>5.58)jet(fx,t,dt,rng,x,y,z,aim.x*1.07,aim.y*1.07,aim.z*1.07,.091,
      hot*14,1.05,layer?0xffab44:0xff4e3a,'pearl')
   }
   petals.instanceMatrix.needsUpdate=true
  }
 }
 arrange(0,0)
 return {model,animate(t,dt,fx){
  arrange(t,dt,fx)
  const stem=smooth(0,.59,t)*(1-smooth(14.44,15.49,t))
  const swell=smooth(4.78,9.6,t)
  if(stem){
   const speed=(4.42+5.89*swell+.51*sin(t*5.79))*stem
   jet(fx,t,dt,rng,0,.566,0,0,speed,0,.139,stem*348,.97,gold,t>10.45?'crackle':'fine')
   if(t>6.21)jet(fx,t,dt,rng,0,.566,0,0,1.094*speed,0,.119,52*stem,1.19,pearl,'pearl')
  }
  if(cross(t,dt,2.3)||cross(t,dt,4.52)||cross(t,dt,10.51))fx.sound('crackle')
 }}
}

export function makeShow(id:number):FestivalToy{
 switch(id){
  case 15:return football()
  case 16:return sunflower()
  case 17:return monsters()
  case 18:return waterfall()
  case 19:return forest()
  case 20:return lotus()
  default:throw new RangeError('未知景观烟花 '+id)
 }
}
