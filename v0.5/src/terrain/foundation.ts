import * as T from 'three'
import {retainingWall} from './terraces'
import {relief,terrainY} from './height'

// Resolve a proxy by its actual corners, never a mutable index or just an id.
// Only buildings with a large grade difference enter this sparse list.
type Pair=[number,number]
type Plot={ids:string[],points:Pair[],low:number,high:number,datum:number,bounds:T.Box3}
let plots:Plot[]|undefined
type TierReport=NonNullable<ReturnType<typeof retainingWall>>['stats']
const installed=new WeakMap<T.Object3D,Set<string>>()
const checked=new Map<string,{ids:string[],low:number,high:number,datum:number,matches:number,vertices:number,error:number,terrace?:TierReport}>()
export function plotStats(){return Array.from(checked.values())}
function findPlots(){
 const entries=new Map<string,Plot>()
 for(const [id,points] of relief?.benches??[]){
  const code=JSON.stringify(points)
  const same=entries.get(code)
  if(same){same.ids.push(id);continue}
  const bounds=new T.Box3()
  let low=Infinity,high=-Infinity
  for(let j=0;j<points.length;j++){
   const [x,z]=points[j],[a,b]=points[(j+1)%points.length]
   const n=Math.max(1,Math.ceil(Math.hypot(a-x,b-z)))
   for(let i=0;i<n;i++){
    const y=terrainY(x+(a-x)*i/n,z+(b-z)*i/n)
    high=Math.max(high,y);low=Math.min(low,y)
   }
   bounds.expandByPoint(new T.Vector3(x,0,z))
  }
  if(high-low<2.5)continue
  bounds.min.y=-1;bounds.max.y=600;bounds.expandByScalar(1.35)
  entries.set(code,{ids:[id],points,low,high,datum:high-.45,bounds})
 }
 return [...entries.values()]
}
function inside(x:number,z:number,ps:Pair[]){
 let hit=false
 for(let i=0,j=ps.length-1;i<ps.length;j=i++){
  const [a,b]=ps[j],[u,v]=ps[i]
  if((b>z)!==(v>z)&&x<(u-a)*(z-b)/(v-b)+a)hit=!hit
  const f=Math.max(0,Math.min(1,((x-a)*(u-a)+(z-b)*(v-b))/((u-a)**2+(v-b)**2||1)))
  if((x-a-f*(u-a))**2+(z-b-f*(v-b))**2<1.4)return true
 }
 return hit
}

// A county cell merges meshes by material. Match at least three corners
// at roof height before holding the structure rigid. Keep sidewalks,
// paint, bridges and ground probes on the terrain. Drop the wall bottoms
// below the lowest edge sample to prevent a gap on the downhill side.
export function rigidHeights(mesh:T.Mesh,pos:T.BufferAttribute){
 const g=mesh.geometry
 if(!g.boundingBox)g.computeBoundingBox()
 if(g.boundingBox!.max.y<1.5)return
 const candidates=(plots??=findPlots()).filter(p=>p.bounds.intersectsBox(g.boundingBox!))
 if(!candidates.length)return
 let fixes:Map<number,number>|undefined
 for(const {ids,low,high,datum,points,bounds} of candidates){
  const matches=new Set<number>(),local:number[]=[]
  const a=bounds.min,b=bounds.max
  for(let j=0;j<pos.count;j++){
   const x=pos.getX(j),z=pos.getZ(j)
   if(x<a.x||x>b.x||z<a.z||z>b.z)continue
   const y=pos.getY(j)
   if(y>=1.5){
    const corner=points.findIndex(([u,v])=>(x-u)**2+(z-v)**2<1.22)
    if(corner>=0)matches.add(corner)
   }
   if(y>.34||y<=.0001)local.push(j)
  }
  if(matches.size<3)continue
  const code=ids[0]+'/'+points[0].join(',')
  const row=checked.get(code)??{ids,low,high,datum,matches:0,vertices:0,error:0}
  row.matches=Math.max(row.matches,matches.size)
  fixes??=new Map()
  for(const j of local){
   const x=pos.getX(j),z=pos.getZ(j),y=pos.getY(j)
   if(y<=.0001){
    // The shallow box skirt of the old county LOD is 12 cm wider on
    // each side. Its bottom belongs at the datum along with its top.
    if(high-low>10&&Math.abs(y+.035)<.001&&points.some(([u,v],i)=>matches.has(i)&&Math.abs(Math.hypot(x-u,z-v)-.17)<.01)){
     fixes.set(j,datum)
     continue
    }
    // Exact wall feet only. A merge can also contain the ground plane.
    if(points.some(([u,v],i)=>matches.has(i)&&(x-u)**2+(z-v)**2<.0025))fixes.set(j,low-.35)
   }else if(inside(x,z,points)){
    fixes.set(j,datum)
    row.vertices++
    row.error=Math.max(row.error,Math.abs(Math.fround(y+datum)-y-datum))
   }
  }
  if(high-low>10){
   // One foundation per physical ring and streamed cell. A material can
   // repeat its roof or the same footprint can have several map identities.
   const owner=mesh.parent??mesh
   const built=installed.get(owner)??new Set<string>()
   if(!built.has(code)){
    const door=ids.map(id=>relief?.gates?.[id]).find(p=>p!==undefined)
    const structure=retainingWall(points,datum,terrainY,door)
    if(structure){
     structure.mesh.userData.foundationIds=ids
     mesh.add(structure.mesh)
     built.add(code)
     installed.set(owner,built)
     row.terrace=structure.stats
    }
   }
  }
  checked.set(code,row)
 }
 return fixes
}
