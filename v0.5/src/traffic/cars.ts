import * as T from 'three'

// Metres, ground origin, forward +Z. These dimensions also define the window
// outlines, so changing detail never changes a car's roofline or wheelbase.
const bodies=[
 // half length, half width, axle, tyre radius, belt, roof, rear/front glass foot & roof
 [2.255,.886,1.326,.312,.918,1.45,-1.60,-.91,.27,1.05], // sedan
 [1.970,.856,1.235,.302,.908,1.52,-1.73,-1.37,.34,1.14], // hatch
 [2.240,.904,1.331,.344,1.004,1.69,-1.94,-1.50,.47,1.26], // SUV
 [2.165,.860,1.361,.312,.990,1.84,-1.99,-1.87,.81,1.53] // minivan
]
export const paints=[0xf2f1ea,0xb2b9bf,0x28496b,0x404852,0x6a9ba6,0xa13a45]
export const CAR_SHAPES=bodies.length, CAR_PAINTS=paints.length

type Point=[number,number,number]
const sides=[-1,1] as const
const tyre=0x1d2127,trim=0x222b35,silver=0xbac7cc

export function trafficCar(shape:number,paint:number,night:boolean,lod:number):T.BufferGeometry{
 const [end,w,axle,r,belt,height,back,roofBack,roofFront,front]=bodies[shape]
 const near=lod===0,far=lod===2,van=shape===3,tall=shape>=2
 const body=paint<0?0xffffff:paints[paint],glass=0x375062
 const parts:number[]=[],positions:number[]=[],colors:number[]=[],rgb=new T.Color()
 // The first two vertices are the lower edge of a face. Gradient tints give
 // the windows a sky reflection without a texture, transparency or extra pass.
 function face(color:number,a:Point,b:Point,c:Point,d?:Point,lo=1,hi=lo){
  rgb.setHex(color)
  function push(v:Point,k:number){
   if(paint<0)parts.push(color===body?1:color===0xc9d9de?2:color===0x951d31?3:0)
   positions.push(v[0],v[1],v[2])
   colors.push(rgb.r*k,rgb.g*k,rgb.b*k)
  }
  push(a,lo);push(b,lo);push(c,hi)
  if(d){push(a,lo);push(c,hi);push(d,hi)}
 }
 const foot=tall?.222:.178
 const tip=end-(van?.118:.182),nose=w-.161,shoulder=w-.074
 const sill=(z:number)=>belt-(van?.006:.026)*z
 const edge=(z:number)=>sill(z)-.096
 const roofW=shoulder-(van?.062:.141),roofY=height-.048
 const corner=shoulder-.119
 const base=(s:number,z:number):Point=>[s*shoulder,sill(z),z]
 const top=(s:number,z:number):Point=>[s*roofW,roofY,z]
 const inset=(s:number,z:number):Point=>[s*(roofW-.073),height,z-Math.sign(z)*.077]
 for(const s of sides){
  const side=(y:number,z:number,dx=0):Point=>[s*(w+dx),y,z]
  const rim=(z:number)=>side(edge(z),z)
  face(body,rim(-tip),rim(tip),base(s,tip),base(s,-tip),.91,1.08)
  face(body,top(s,roofBack),top(s,roofFront),inset(s,roofFront),inset(s,roofBack))
  const windowAt=(t:number,u:number):Point=>{
   const z0=back+(front-back)*t,z1=roofBack+(roofFront-roofBack)*t
   return [s*(shoulder+(roofW-shoulder)*u),sill(z0)+(roofY-sill(z0))*u,z0+(z1-z0)*u]
  }
  const band=(a:number,b:number,color:number)=>{
   const pane=color===glass
   face(color,windowAt(a,0),windowAt(b,0),windowAt(b,1),windowAt(a,1),pane?.49:.88,pane?1.55:1)
  }
  if(far)band(0,1,glass)
  else{
   const split=van?.69:.531
   band(0,.087,body)
   if(tall){
    band(.087,.287,glass);band(.287,.324,trim);band(.324,split,glass)
   }else band(.087,split,glass)
   band(split,split+.046,trim);band(split+.046,.954,glass);band(.954,1,body)
  }
  // Contour the flanks around the tyres. The far silhouette uses a flat
  // flank and a disc instead of an arch, rim spokes and an inboard wall.
  let last=-tip
  for(const dir of sides){
   const z=dir*axle,R=r+.042
   const wheel=(x:number,radius:number,t:number):Point=>
    side(r+radius*Math.cos(t),z+radius*Math.sin(t),x)
   if(!far){
    const start=z-R
    face(body,side(foot,last),side(foot,start),rim(start),rim(last),.68,1)
    const count=near?6:4
    let prev=side(foot,start)
    for(let i=0;i<=count+1;i++){
     const p=i<=count?wheel(0,R,Math.PI*(i/count-.5)):side(foot,z+R)
     if(i>0&&i<=count)face(body,prev,p,rim(p[2]),rim(prev[2]),.84,1)
     face(0x141922,prev,p,side(r,z,-.015))
     prev=p
    }
    last=z+R
   }
   const count=near?12:far?6:8
   for(let i=0;i<count;i++){
    const a=i*2*Math.PI/count,b=(i+1)*2*Math.PI/count
    const p=wheel(.003,r,a),q=wheel(.003,r,b)
    if(!far||Math.cos(a)+Math.cos(b)<0)face(tyre,p,q,wheel(-.186,r,b),wheel(-.186,r,a))
    if(far){
     face(tyre,p,q,side(r,z,.009),undefined,1,10)
    }else{
     const outer=wheel(.008,r*.678,a),next=wheel(.008,r*.678,b)
     face(tyre,p,q,next,outer,1,1.28)
     face(near&&i%2?0x55606c:silver,outer,next,side(r,z,.014),undefined,1,.62)
    }
   }
   if(near){
    const hub=(i:number)=>wheel(.017,.057,Math.PI*i/3)
    for(let i=1;i<=4;i++)face(0x394451,hub(0),hub(i),hub(i+1))
   }
  }
  face(body,side(foot,last),side(foot,tip),rim(tip),rim(last),.68,1)
  if(!far){
   const t=axle-r-.047
   face(tall?trim:body,side(foot,-t,.002),side(foot,t,.002),side(foot+.069,t,.005),side(foot+.069,-t,.005),.55,.85)
  }
  if(near){
   const center=back+(front-back)*(van?.717:.554)
   const line=(y:number,dz:number):Point=>side(y,center+dz,.003)
   face(body,line(foot+.07,-.005),line(foot+.07,.005),line(edge(center),.005),line(edge(center),-.005),.41)
   for(const z of [Math.max(-.917,center-.781),center+.052]){
    const h=edge(z)-.055
    face(silver,side(h,z,.006),side(h,z+.15,.006),side(h+.027,z+.15,.006),side(h+.027,z,.006))
   }
   const y=sill(front)+.046,z=front-.203
   const a=side(y,z,-.118),b=side(y,z,.063),c=side(y+.093,z,.044),d=side(y+.086,z,-.101)
   face(trim,a,b,c,d)
   const cap=side(y+.057,z+.117,.005)
   face(body,c,d,cap);face(body,b,c,cap);face(trim,a,b,cap);face(trim,d,a,cap)
  }
 }
 face(body,inset(-1,roofBack),inset(1,roofBack),inset(1,roofFront),inset(-1,roofFront))
 face(tyre,[-w,foot,-tip],[w,foot,-tip],[w,foot,tip],[-w,foot,tip])
 for(const sign of sides){
  const ahead=sign===1,glassZ=ahead?front:back,roofZ=ahead?roofFront:roofBack
  const z=sign*end,t=sign*tip,high=edge(z),deck=sill(z)-(ahead&&!van?.06:.025)
  const at=(x:number,y:number,d=0):Point=>[x,y,z+sign*d]
  face(glass,base(-1,glassZ),base(1,glassZ),top(1,roofZ),top(-1,roofZ),.5,1.76)
  face(body,top(-1,roofZ),top(1,roofZ),inset(1,roofZ),inset(-1,roofZ))
  face(body,base(-1,glassZ),base(1,glassZ),base(1,t),base(-1,t))
  face(body,base(-1,t),base(1,t),at(corner,deck),at(-corner,deck))
  face(body,at(-corner,deck),at(corner,deck),at(nose,high),at(-nose,high))
  face(body,at(-nose,foot),at(nose,foot),at(nose,high),at(-nose,high),.72,1)
  const lens=ahead?(night?0xfff4cd:0xc9d9de):(night?0xff2914:0x951d31)
  const power=night?(ahead?5:4):1
  for(const s of sides){
   const a:Point=[s*w,edge(t),t],b=at(s*nose,high)
   face(body,[s*w,foot,t],at(s*nose,foot),b,a,.73,1)
   face(body,a,b,at(s*corner,deck),base(s,t))
   const inner=ahead?.347:.435
   const low=high-(tall?.162:.121)
   face(lens,at(s*inner,low+.018,.007),at(s*nose,low,.007),at(s*nose,high-.017,.007),at(s*(inner-.071),high-.017,.007),power)
   if(!far)face(lens,at(s*nose,low,.007),[s*(w+.004),high-.076,t],[s*(w+.004),high-.017,t],at(s*nose,high-.017,.007),power)
  }
  const width=ahead?.553:nose-.037
  const low=foot+.032,hi=foot+(ahead?.2:.106)
  face(trim,at(-width,low,.005),at(width,low,.005),at(width-.064,hi,.005),at(.064-width,hi,.005))
  if(ahead&&!far){
   face(trim,at(-.24,high-.153,.006),at(.24,high-.153,.006),at(.32,high-.015,.006),at(-.32,high-.015,.006))
   face(silver,at(-.29,high-.046,.009),at(.29,high-.046,.009),at(.32,high-.012,.009),at(-.32,high-.012,.009))
  }
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 if(paint<0)geometry.setAttribute('part',new T.Uint8BufferAttribute(parts,1))
 geometry.computeVertexNormals()
 return geometry
}
