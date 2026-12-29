import * as T from 'three'
import type {Bounds,Pair,Block} from '../geometry'
import {relief} from '../terrain/height'
import type {StreetContext,worldStreets} from './world'
import type {Span} from './pavement'
import type {neighborhoodMap} from './neighborhoodMap'

// The red byte is a habitat ID. Green is coverage for the receiving
// terrain shader. Blue controls the dark, moist understory colour.
export const Lawn=1,Field=2,Shade=3,Meadow=4,Wet=5
const ink=['#000000','#20ff24','#40ff76','#60fffe','#80ff52','#a0ffad']
const scale=4,span=128,N=span*scale
type Region={left:number,top:number,right:number,bottom:number,rings:Pair[][],path?:Path2D}
function bounds(rings:Pair[][]):Region{
 let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity
 for(const [x,z] of rings[0]??[]){
  left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,z);bottom=Math.max(bottom,z)
 }
 return {left,top,right,bottom,rings}
}
function polygon(r:Region){
 if(r.path)return r.path
 const p=new Path2D()
 for(const ring of r.rings){
  if(!ring.length)continue
  p.moveTo(...ring[0])
  for(let j=1;j<ring.length;j++)p.lineTo(...ring[j])
  p.closePath()
 }
 return r.path=p
}

export function meadowMask(scene:T.Scene,context:StreetContext,walls:Bounds,
 map:ReturnType<typeof neighborhoodMap>,roads:ReturnType<typeof worldStreets>['groundRoads']){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=N
 const ctx=canvas.getContext('2d',{willReadFrequently:true,alpha:false})!
 const pixels=new T.CanvasTexture(canvas),origin=new T.Vector2(Infinity,Infinity)
 pixels.flipY=false;pixels.generateMipmaps=false;pixels.minFilter=T.LinearFilter
 const county=scene.getObjectByName('泉州 · 百镇漫游')!
 const surfaces=new Set<T.MeshLambertMaterial>()
 for(const m of county.children)if(m instanceof T.Mesh&&m.material instanceof T.MeshLambertMaterial&&
  m.geometry instanceof T.ShapeGeometry&&Math.abs(m.position.y+.048)<.001)surfaces.add(m.material)
 const strips:T.Mesh[]=[]
 for(const group of scene.children)if(group.userData.stripCount)for(const m of group.children)
  if(m instanceof T.Mesh&&m.userData.linkIds)strips.push(m)
 const shore=county.getObjectByName('OSM coastline · narrow nearshore band')
 if(shore instanceof T.Mesh)strips.push(shore)
 let parks:Region[]|undefined,water:Region[]|undefined
 let data:Uint8ClampedArray|undefined
 function transform(){ctx.setTransform(scale,0,0,scale,-origin.x*scale,-origin.y*scale)}
 function disk(x:number,z:number,r:number){
  ctx.beginPath();ctx.arc(x,z,r,0,Math.PI*2);ctx.fill()
 }
 function box(x:number,z:number,c:number,s:number,w:number,d:number){
  ctx.setTransform(c*scale,s*scale,-s*scale,c*scale,(x-origin.x)*scale,(z-origin.y)*scale)
  ctx.fillRect(-w/2,-d/2,w,d)
 }
 function inView(p:Region){
  return p.right>=origin.x-4&&p.bottom>=origin.y-4&&p.left<=origin.x+span+4&&p.top<=origin.y+span+4
 }
 // Project only the actual approach slabs. This also works with the
 // worker-provided terrain subdivisions and with the synchronous fallback.
 function excludeStrips(){
  const X=origin.x-1,Z=origin.y-1,R=X+span+2,B=Z+span+2
  ctx.beginPath()
  for(const mesh of strips){
   const g=mesh.geometry as T.BufferGeometry
   if(!g.boundingBox)g.computeBoundingBox()
   const {min,max}=g.boundingBox!
   if(max.x<X||max.z<Z||min.x>R||min.z>B)continue
   const p=g.attributes.position.array,it=g.index?.array
   if(!it)continue
   for(let j=0;j<it.length;j+=3){
    const a=it[j]*3,b=it[j+1]*3,c=it[j+2]*3
    if(p[a]<X&&p[b]<X&&p[c]<X||p[a]>R&&p[b]>R&&p[c]>R||
       p[a+2]<Z&&p[b+2]<Z&&p[c+2]<Z||p[a+2]>B&&p[b+2]>B&&p[c+2]>B)continue
    ctx.moveTo(p[a],p[a+2]);ctx.lineTo(p[b],p[b+2]);ctx.lineTo(p[c],p[c+2]);ctx.closePath()
   }
  }
  ctx.fill();ctx.lineWidth=.63;ctx.stroke()
 }
 function update(x:number,z:number){
  const u=24*Math.round(x/24),v=24*Math.round(z/24)
  if(origin.x===u-span/2&&origin.y===v-span/2)return
  origin.set(u-span/2,v-span/2)
  parks??=context.area.parks.map(bounds);water??=context.area.water.map(bounds)
  ctx.resetTransform()
  ctx.fillStyle=ink[Field];ctx.fillRect(0,0,N,N)
  transform()
  const reservations:Path2D[]=[],bare:Path2D[]=[]
  map.regions(u,v,span/2+2,(type,p)=>{
   if(!type){reservations.push(p);return}
   // Keep tilled rows, quarries, beach and exposed rock clear. Orchards
   // can have a short understory, while marshes get taller clumps.
   const code=[0,Lawn,0,0,Shade,0,Meadow,0,0,0,Wet][type]??0
   if(!code)bare.push(p)
   ctx.fillStyle=ink[code];ctx.fill(p,'evenodd')
  })
  // A residential verge may soften a plot, but cannot cover fields,
  // exposed rock or paved commercial / industrial land.
  map.visit(u,v,112,p=>{
   if(p.type===0&&p.zone!==6&&p.zone!==3){
    ctx.fillStyle=ink[Lawn];disk(p.x,p.z,Math.min(34,Math.max(p.w,p.d)*.5+14))
   }
  })
  ctx.fillStyle=ink[0]
  for(const p of bare)ctx.fill(p,'evenodd')
  const parkPlots=parks.filter(inView)
  ctx.fillStyle=ink[Lawn]
  for(const park of parkPlots)ctx.fill(polygon(park),'evenodd')
  // The West Lake landmark reservation extends across the island. Only
  // restore mapped park soil around it, never the pavilion or its stairs.
  ctx.fillStyle=ink[0]
  for(const p of reservations)ctx.fill(p,'evenodd')
  const island=context.area.sites[2]
  const nearIsland=island&&Math.hypot(u-island[0],v-island[1])<245
  if(nearIsland){
   ctx.save();ctx.beginPath();ctx.arc(island[0],island[1],151,0,Math.PI*2);ctx.clip()
   ctx.fillStyle=ink[Lawn]
   for(const park of parkPlots)ctx.fill(polygon(park),'evenodd')
   ctx.restore()
  }
  // Look up the existing tree positions in the same grid as road decks.
  // In parks only, shade beds interrupt the short-cut lawn under crowns.
  const decks:Span[]=[]
  const shade=new Path2D()
  roads(u,v,span/2+15,p=>decks.push(p),p=>{
   if(parkPlots.length&&Math.abs(p.x-u)<68&&Math.abs(p.z-v)<68){
    shade.moveTo(p.x+p.pad,p.z);shade.arc(p.x,p.z,p.pad,0,Math.PI*2)
   }
  })
  if(parkPlots.length){
   ctx.save();ctx.clip(shade);ctx.fillStyle=ink[Shade]
   for(const park of parkPlots)ctx.fill(polygon(park),'evenodd')
   ctx.restore()
  }
  ctx.lineJoin=ctx.lineCap='round'
  // Grow damp-bank vegetation on dry soil. Repaint the water last.
  ctx.lineWidth=5.4;ctx.strokeStyle=ink[Wet]
  for(const lake of water)if(inView(lake))ctx.stroke(polygon(lake))
  map.visit(u,v,112,p=>{
   if(p.type===4){ctx.fillStyle=ink[Shade];disk(p.x,p.z,2.6)}
  })
  ctx.fillStyle=ctx.strokeStyle=ink[0]
  // Apply authored exclusions again over the shaded / wet margins.
  if(!nearIsland)for(const p of reservations)ctx.fill(p,'evenodd')
  else{
   const [x,z,a]=island,c=Math.cos(a),s=-Math.sin(a)
   box(x,z,c,s,39.8,39.8);box(x,z,c,s,14.1,98.8)
   transform()
  }
  ctx.lineWidth=.94
  for(const lake of water)if(inView(lake)){
   const p=polygon(lake);ctx.fill(p,'evenodd');ctx.stroke(p)
  }
  excludeStrips()
  for(const station of context.platforms){
   if(Math.abs(station.x-u)>94||Math.abs(station.z-v)>94)continue
   disk(station.x,station.z,station.span*.5+2.55);disk(...station.door,3.25)
  }
  if(relief)for(const trail of [relief,relief.branch]){
   ctx.beginPath()
   for(const [x,z] of trail.path)ctx.lineTo(x,z)
   ctx.lineWidth=6.6;ctx.stroke()
  }
  // Road envelopes include the sidewalk and the pavement's end caps.
  for(const p of decks){
   const pad=p.walk?.64:p.urban?2.58:1.94
   box(p.x,p.z,p.c,p.s,p.length+2*(pad+Math.min(1.7,p.half)),2*(p.half+pad))
  }
  map.visit(u,v,124,p=>{
   const {x,z,a,w,d,type:t,zone:q}=p,c=Math.cos(a),s=Math.sin(a)
   if(t===4)return
   if(t<=2){
    const apron=t===0?Math.max(p.seed*.01,7.87):5.6
    const back=t===0?7.93:1.86,side=t===0?(q===6?6.1:q===3?4.5:2.06):1.55
    const mid=(apron-back)/2
    box(x-s*mid,z+c*mid,c,s,w+2*side,d+apron+back+.48)
    // The original side courts stop well before the corners.
    if(!t)box(x,z,c,s,w+10.2,Math.min(11.8,d+.28))
   }else{
    box(x,z,c,s,w+.97,d+1.21)
    if(t===3||t===5||t===11){
     const reach=t===3?2.6:4.4,m=(d+reach)/2
     box(x-s*m,z+c*m,c,s,t===11?2.7:w+2,reach+.54)
    }
   }
  })
  const known=new Set<Block>()
  for(let i=Math.floor(origin.x/12);i<=Math.floor((origin.x+span)/12);i++)
   for(let j=Math.floor(origin.y/12);j<=Math.floor((origin.y+span)/12);j++)
    for(const b of walls.around(i*12+6,j*12+6)){
     if(known.has(b))continue
     known.add(b)
     box(b.x,b.z,b.c,b.s,b.u*2+.62,b.v*2+.62)
    }
  data=ctx.getImageData(0,0,N,N).data
  pixels.needsUpdate=true
 }
 function at(x:number,z:number){
  const i=Math.floor((x-origin.x)*scale),j=Math.floor((z-origin.y)*scale)
  if(!data||i<0||j<0||i>=N||j>=N)return 0
  const k=(j*N+i)*4
  return data[k+1]===255?Math.round(data[k]/32):0
 }
 // Most tiles along a street are entirely paved. Reject them once,
 // before generating thousands of random roots and colour samples.
 function hasSoil(x:number,z:number,size:number){
  if(!data)return false
  const left=Math.max(0,(x-origin.x)*scale),top=Math.max(0,(z-origin.y)*scale)
  const endX=Math.min(N,(x+size-origin.x)*scale),endY=Math.min(N,(z+size-origin.y)*scale)
  for(let j=top;j<endY;j++){
   let offset=(j*N+left)*4+1
   for(let i=left;i<endX;i++,offset+=4)if(data[offset]===255)return true
  }
  return false
 }
 return {at,hasSoil,update,origin,pixels,surfaces,reset(){origin.x=Infinity}}
}
