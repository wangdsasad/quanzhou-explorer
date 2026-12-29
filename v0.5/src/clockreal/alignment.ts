import {clamp,cos,sin,hypot,atan2,type Region,type Pair} from '../geometry'

// Stationing in real metres along a polyline. Positive offset is right
// facing increasing chainage. A dual carriageway uses the median as axis.
export function alignment(points:Pair[],origin:number){
 let station=0
 const segments=points.slice(1).map(([x1,z1],i)=>{
  const [x,z]=points[i],dx=x1-x,dz=z1-z,length=hypot(dx,dz)
  const start=station,a=atan2(dz,dx)
  station+=length
  return {x,z,start,length,a,c:cos(a),t:sin(a)}
 })
 const zero=segments[origin].start
 for(const seg of segments)seg.start-=zero
 function at(s:number,offset=0){
  const g=segments.find(g=>g.start+g.length>s)??segments.at(-1)!
  return {x:g.x+(s-g.start)*g.c-offset*g.t,z:g.z+(s-g.start)*g.t+offset*g.c,a:g.a}
 }
 function project(x:number,z:number){
  let best=Infinity,s=0,offset=0
  for(const g of segments){
   const dx=x-g.x,dz=z-g.z,u=dx*g.c+dz*g.t,v=dz*g.c-dx*g.t
   const d=v*v+(u-clamp(u,0,g.length))**2
   if(d<best){best=d;s=g.start+u;offset=v}
  }
  return {s,offset}
 }
 return {at,project}
}
export type Axis=ReturnType<typeof alignment>
export function clockAxis(data:Region){
 const road=(id:string)=>data.roads.find(r=>r.id===id)!
 const west=road('166164157'),north=road('548159188'),south=road('1568580743')
 const w=west.p.filter(([x])=>x>=-200).reverse()
 const east=north.p.filter(([x])=>x>=26&&x<=181).reverse()
 const median=east.map(([x,z]):Pair=>{
  const i=south.p.findIndex(([u])=>u>=x)
  const j=i<0?south.p.length-1:i
  const [x0,z0]=south.p[j-1],[x1,z1]=south.p[j]
  return [x,(z+z0+(z1-z0)*(x-x0)/(x1-x0))/2]
 })
 const axis=alignment([...w,[0,0],[21.35,8.3],...median],w.length)
 // Original art's exact endpoints. Match the measured kerbs on both sides.
 const westEnd=axis.project(-22.79-26*cos(Math.atan2(6.61,42.33)),-2.03-26*sin(Math.atan2(6.61,42.33))).s
 const eastEnd=axis.project(21.35+25.48*cos(Math.atan(.224)),8.3+25.48*sin(Math.atan(.224))).s
 const half=(s:number)=>s<0?west.w/2+.02:(north.w+south.w)/4+1.92
 const gaps:{s:number,side:number,width:number}[]=[]
 for(const road of data.roads){
  if(road===west||road===north||road===south)continue
  for(let i=0;i<road.p.length-1;i++){
   const a=axis.project(...road.p[i]),b=axis.project(...road.p[i+1])
   if(Math.abs(b.offset-a.offset)<.5)continue
   for(const side of [-1,1]){
    const t=(side*half(a.s)-a.offset)/(b.offset-a.offset)
    if(t<0||t>1)continue
    const s=a.s+(b.s-a.s)*t
    if(Math.abs(s)<160)gaps.push({s,side,width:road.w/2+.65})
   }
  }
 }
 const clear=(s:number,side:number,pad=0)=>!gaps.some(g=>side===g.side&&Math.abs(s-g.s)<pad+g.width)
 function landing(s:number,dir:number){
  const {x,z,a}=axis.at(s,dir*(s>0?2:.74))
  return {x,z,a:dir*Math.PI/2-a}
 }
 return {...axis,half,clear,westEnd,eastEnd,landing}
}
export type Corridor=ReturnType<typeof clockAxis>
