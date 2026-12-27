import * as T from 'three'

type Pair=[number,number]
type XYZ=[number,number,number]
type Ground=(x:number,z:number)=>number
type Joint={x:number,z:number,nx:number,nz:number}
type Porch={floor:number,height:number,gap:number,clearance:number}
const UP=2.85
const exposed=.19
function at(p:Joint,out:number,y:number):XYZ{return [p.x+p.nx*out,y,p.z+p.nz*out]}

// Closed, mitred plinths. The building keeps its rigid roof. Each course
// steps out towards the ground, ending below the local slope. All dimensions
// are for the game model, not a survey or a structural specification.
export function retainingWall(points:Pair[],datum:number,terrain:Ground,door?:Pair){
 if(points.length<3)return
 const area=points.reduce((a,[x,z],i)=>{
  const [u,v]=points[(i+1)%points.length]
  return a+x*v-z*u
 },0)
 if(!Number.isFinite(area)||Math.abs(area)<.1)return
 const ring=area>0?points:[...points].reverse()
 const edges=ring.map(([x,z],i)=>{
  const [u,v]=ring[(i+1)%ring.length]
  const length=Math.hypot(u-x,v-z)
  return {x,z,tx:(u-x)/length,tz:(v-z)/length,length}
 })
 if(edges.some(e=>e.length<.01))return
 const corners=edges.map(({x,z,tx,tz},i)=>{
  const p=edges[(i+edges.length-1)%edges.length]
  const k=Math.max(.72,1+p.tx*tx+p.tz*tz)
  return {x,z,nx:(p.tz+tz)/k,nz:-(p.tx+tx)/k}
 })
 const pts:number[]=[],colors:number[]=[],indices:number[]=[]
 const palette=[0x9b9587,0xa59c8a,0x999488,0xd2c8b1,0xd7cfbb,0x625e57,0x4d5652,0x68746d,0x393f3d,0xd2b47c,0x4e5956,0x74766b,0xb9af99,0x797467,0x847f71].map(c=>new T.Color(c))
 function quad(a:XYZ,b:XYZ,c:XYZ,d:XYZ,tint:number){
  const k=pts.length/3,color=palette[tint]
  pts.push(...a,...b,...c,...d)
  for(let v=0;v<4;v++)colors.push(color.r,color.g,color.b)
  indices.push(k,k+1,k+2,k,k+2,k+3)
 }
 let tiers=0,panels=0,samples=0,low=Infinity,footGap=-Infinity
 let nearest=-1,along=0,gap=Infinity
 for(let k=0;k<edges.length;k++){
  const {x,z,tx,tz,length}=edges[k]
  const left=corners[k],right=corners[(k+1)%edges.length]
  if(door){
   const u=Math.max(0,Math.min(length,(door[0]-x)*tx+(door[1]-z)*tz))
   const d=Math.hypot(door[0]-x-u*tx,door[1]-z-u*tz)
   if(d<gap){nearest=k;along=u;gap=d}
  }
  const steps=Math.ceil(length/1.25)
  function joint(j:number){
   return j===0?left:j===steps?right:{x:x+tx*j*length/steps,z:z+tz*j*length/steps,nx:tz,nz:-tx}
  }
  for(let j=0;j<steps;j++){
   const a=joint(j),b=joint(j+1)
   // Measure both the contact line and the toe. Extend the bottom beyond
   // the lowest height, including the midpoints of every wall interval.
   let floor=Infinity
   for(const f of [0,.25,.5,.75,1]){
    for(const d of [0,.36]){
     const A=at(a,d,0),B=at(b,d,0)
     floor=Math.min(floor,terrain(A[0]+f*(B[0]-A[0]),A[2]+f*(B[2]-A[2])))
     samples++
    }
   }
   if(!Number.isFinite(floor))return
   low=Math.min(low,floor)
   if(floor>datum+.22)continue
   const depth=Math.max(.1,datum+exposed-floor+.3)
   const count=Math.ceil(depth/UP)
   if(count>48)return
   let base=datum+exposed
   for(let r=0;r<count;r++){
    const front=.18+Math.min(.17,r*.026),lip=front+.066
    const y=base,cap=y-.20,bottom=y-UP
    // A pale coping, real horizontal tread, shadow course and staggered
    // masonry panels rather than a stretched texture over the whole slope.
    const tone=(Math.floor((j+(r%2)*2)/4)+r+k)%3
    const nearGate=door&&Math.hypot((a.x+b.x)*.5-door[0],(a.z+b.z)*.5-door[1])<2.55
    // Base courses follow each local grade break. Upper courses have
    // deep-shadow ventilation slots between the reinforced bays.
    const buried=floor>bottom-.42
    const face=buried?13+(tone%2):tone
    quad(at(a,front,bottom),at(a,front,cap-.16),at(b,front,cap-.16),at(b,front,bottom),face)
    quad(at(a,front,cap-.16),at(a,front,cap),at(b,front,cap),at(b,front,cap-.16),5)
    if(!nearGate&&steps>=5&&j>0&&j<steps-1){
     const bay=Math.max(1,Math.round(steps/6))
     const phase=Math.floor(j*bay/steps)
     const pier=phase!==Math.floor((j-1)*bay/steps)
     const pin=(f:number)=>({x:a.x+f*(b.x-a.x),z:a.z+f*(b.z-a.z),nx:tz,nz:-tx})
     if(pier){
      const v=pin(.34),u=pin(.02),rise=front+.074
      quad(at(u,rise,bottom),at(u,rise,cap),at(v,rise,cap),at(v,rise,bottom),12)
      quad(at(u,front,bottom),at(u,front,cap),at(u,rise,cap),at(u,rise,bottom),13)
      quad(at(v,rise,bottom),at(v,rise,cap),at(v,front,cap),at(v,front,bottom),13)
     }
     const mid=Math.floor((phase+.5)*steps/bay)
     if(!buried&&!pier&&j===mid&&floor<cap-1.55){
      const l=pin(.03),u=pin(.97),sill=cap-1.3
      quad(at(l,front+.013,sill),at(l,front+.013,sill+.76),at(u,front+.013,sill+.76),at(u,front+.013,sill),8)
      for(const h of [.1,.28,.46,.64]){
       quad(at(l,front+.03,sill+h),at(l,front+.03,sill+h+.065),at(u,front+.03,sill+h+.065),at(u,front+.03,sill+h),11)
      }
     }
    }
    quad(at(a,lip,cap),at(a,lip,y),at(b,lip,y),at(b,lip,cap),r?3:4)
    quad(at(a,lip,y),at(a,front-.06,y),at(b,front-.06,y),at(b,lip,y),4)
    quad(at(b,lip,cap),at(b,front-.015,cap),at(a,front-.015,cap),at(a,lip,cap),5)
    if(r===0)quad(at(a,front-.06,y),at(a,-.03,y),at(b,-.03,y),at(b,front-.06,y),4)
    base=bottom
    panels++
   }
   tiers=Math.max(tiers,count)
   footGap=Math.max(footGap,base-floor)
  }
 }
 if(!panels)return
 let porch:Porch|undefined
 if(door&&nearest>=0&&gap<2.4){
  const {x,z,tx,tz,length}=edges[nearest]
  const half=Math.min(1.34,along-.04,length-along-.04)
  const front=.46
  const joint=(u:number)=>({x:x+tx*(along+u),z:z+tz*(along+u),nx:tz,nz:-tx})
  const [u,,v]=at(joint(0),front,0)
  const floor=terrain(u,v)
  // Existing access stays at ground level. Add a service entrance to the
  // exposed lower storey only where the mapped door has enough headroom.
  const height=Math.min(2.68,datum-floor-.06)
  if(half>.68&&gap>front+.48&&height>=2.08){
   function face(l:number,r:number,y:number,top:number,d:number,color:number){
    const a=joint(l),b=joint(r)
    quad(at(a,d,floor+y),at(a,d,floor+top),at(b,d,floor+top),at(b,d,floor+y),color)
   }
   face(-half,half,-.38,height,front-.04,8)
   face(-half+.12,half-.12,-.25,height-.17,front-.025,6)
   for(let i=0;i<7;i++)face(-half+.15,half-.15,.19+i*.235,.26+i*.235,front-.01,7)
   face(-half,-half+.105,-.35,height,front,4)
   face(half-.105,half,-.35,height,front,4)
   face(-half,half,height-.13,height,front,9)
   porch={floor,height,gap,clearance:gap-front}
  }
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(pts,3))
 geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geometry.setIndex(indices)
 geometry.computeVertexNormals()
 geometry.computeBoundingBox()
 geometry.computeBoundingSphere()
 const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 geometry.addEventListener('dispose',()=>material.dispose())
 const mesh=new T.Mesh(geometry,material)
 mesh.name='分级地基'
 mesh.receiveShadow=true
 return {mesh,stats:{tiers,rise:UP,panels,samples,low,footGap,porch}}
}
