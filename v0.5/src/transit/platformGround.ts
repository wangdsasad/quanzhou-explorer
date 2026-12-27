import type {Platform} from './stations'
import {villageStops} from './villageStops'

type Surface={
 sample:(x:number,z:number)=>number
 patch:(x:number,z:number)=>Float32Array|undefined
 setPatch:(x:number,z:number,heights:Float32Array)=>void
}

// Horizontal foundations are part of the game scenery. Use the same metre grid
// for the rendered terrain, the road finish, and the player's feet. Compute all
// heights against the original surface before installing any adjacent pads.
export function fitPlatforms(platforms:Platform[],surface:Surface){
 const {sample,patch,setPatch}=surface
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
  // Preserve the previously surveyed fine-grid patches and their seams.
  let surveyed=false
  for(let a=left;a<=right;a+=25)for(let b=top;b<=bottom;b+=25)if(patch(a,b))surveyed=true
  if(surveyed)continue
  for(let a=left;a<=right;a+=25)for(let b=top;b<=bottom;b+=25){
   const key=a+b*131072
   let edit=edits.get(key)
   for(let j=0;j<=25;j++)for(let i=0;i<=25;i++){
    const dx=a+i-x,dz=b+j-z,u=dx*c+dz*s,v=dz*c-dx*s
    // Taper across the curb before reaching the opposite shelter. Blend
    // height *changes* where the shoulders meet, so the road has no step.
    const t=court?Math.max(0,-u-22,u-33,-v-19,v-33)/36:
     Math.hypot(Math.max(0,-u-west-1.4,u-east-1.4)/6,Math.max(0,Math.abs(v)-2)/3.25)
    if(t>=1)continue
    const weight=1-t*t*(3-2*t)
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
