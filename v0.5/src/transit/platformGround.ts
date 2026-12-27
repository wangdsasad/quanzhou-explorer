import type {Platform} from './stations'
import {closestStreet,streetDistanceAt} from '../streets'
import {villageStops} from './villageStops'

type Surface={
 coarse?:(x:number,z:number)=>number
 sample:(x:number,z:number)=>number
 patch:(x:number,z:number)=>Float32Array|undefined
 setPatch:(x:number,z:number,heights:Float32Array)=>void
}

const courtDistance=(u:number,v:number)=>Math.max(0,-u-22,u-33,-v-19,v-33)
const courtFade=36
function overlapsCourt(x:number,z:number,c:number,s:number,left:number,right:number,top:number,bottom:number,surface:Surface){
 for(let a=left;a<=right;a+=25)for(let b=top;b<=bottom;b+=25){
  const grid=surface.patch(a,b)
  if(!grid)continue
  if(!surface.coarse)return true
  for(let j=0;j<=25;j++)for(let i=0;i<=25;i++){
   const dx=a+i-x,dz=b+j-z,u=dx*c+dz*s,v=dz*c-dx*s
   if(courtDistance(u,v)>courtFade+2)continue
   if(grid[i+26*j]!==Math.fround(surface.coarse(a+i,b+j)))return true
  }
 }
 return false
}

// Horizontal foundations are part of the game scenery. Use the same metre grid
// for the rendered terrain, the road finish, and the player's feet. Compute all
// heights against the original surface before installing any adjacent pads.
export function fitPlatforms(platforms:Platform[],surface:Surface){
 const {sample,setPatch}=surface
 const edits=new Map<number,{x:number,z:number,grid:Float32Array}>()
 const tile=(x:number)=>Math.floor(x/25)*25
 for(const stop of platforms){
  const {x,z,heading,span,directory}=stop
  const c=Math.cos(heading),s=Math.sin(heading),level=sample(x,z)
  const court=villageStops.has(stop.name)
  const west=span?span-.2:1.25,east=directory?directory+1.01:2.57
  if(!court){
   const uneven=(u:number,v:number)=>Math.abs(sample(x+u*c-v*s,z+u*s+v*c)-level)>.14
   if(![-west,0,1.9,east].some(u=>uneven(u,-1)||uneven(u,.75)))continue
  }
  const radius=court?70:15
  const left=tile(x-radius),right=tile(x+radius),top=tile(z-radius),bottom=tile(z+radius)
  // A fitted roadbed is not a fitted stop. Allow a small shelter to use
  // the same taper on an existing fine cell. Do not stamp a large village
  // courtyard over an authored surface. Sample the original before any edit.
  if(court){
   // A distant river can use one corner of the same 25 m tile without
   // touching this court. Compare only the occupied nodes in the pad and
   // its full taper, with a margin for the two adjoining triangles.
   if(overlapsCourt(x,z,c,s,left,right,top,bottom,surface))continue
  }
  // On a bend the curb normal is only valid at the stop itself. Keep
  // a margin for the floor triangles across the actual street centreline.
  const road=court?undefined:closestStreet(x,z,radius)?.street
  for(let a=left;a<=right;a+=25)for(let b=top;b<=bottom;b+=25){
   const key=a+b*131072
   let edit=edits.get(key)
   for(let j=0;j<=25;j++)for(let i=0;i<=25;i++){
    const dx=a+i-x,dz=b+j-z,u=dx*c+dz*s,v=dz*c-dx*s
    // Taper across the curb before reaching the opposite shelter. Blend
    // height *changes* where the shoulders meet, so the road has no step.
    const t=court?courtDistance(u,v)/courtFade:
     Math.hypot(Math.max(0,-u-west-1.4,u-east-1.4)/6,Math.max(0,Math.abs(v)-2)/3.25)
    if(t>=1)continue
    // Two facing platforms used to both pull on the road centreline.
    // Protect the level waiting area and end the taper on our own curb.
    const fade=court?0:Math.max(0,Math.min(1,(-v-1.6)/1.55))
    let weight=(1-t*t*(3-2*t))*(1-fade*fade*(3-2*fade))
    // The ends of a long shelter can project over the road on a turn.
    const reach=Math.min(1,Math.max(0,(-v-.8)/.65,(-u-west+.3)/1.1,(u-east+.3)/1.1))
    if(road&&reach>0&&weight>0){
     const distance=Math.min(3,streetDistanceAt(road,a+i,b+j))
     const curb=Math.max(0,(distance-1.45)/1.55)
     weight*=1-reach*(1-curb*curb*(3-2*curb))
    }
    if(!edit){
     const grid=new Float32Array(676)
     for(let k=0;k<676;k++)grid[k]=sample(a+k%26,b+Math.floor(k/26))
     edit={x:a,z:b,grid}
     edits.set(key,edit)
    }
    const k=i+j*26
    edit.grid[k]+=(level-sample(a+i,b+j))*weight
   }
  }
 }
 for(const {x,z,grid} of edits.values())setPatch(x,z,grid)
}
