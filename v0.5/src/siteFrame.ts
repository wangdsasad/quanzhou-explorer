import {Group} from 'three'

// Alignment in metres in the landmark's local XZ plane. The outer landmark
// group keeps the surveyed origin, yaw, camera, entrance and LOD thresholds.
export function siteFrame(x:number,z:number,heading:number){
 const c=Math.cos(heading),s=Math.sin(heading)
 return {
  attach(parent:Group){
   const child=new Group()
   child.position.set(x,0,z)
   child.rotation.y=-heading
   parent.add(child)
   return child
  },
  local(u:number,v:number):[number,number]{
   return [(u-x)*c+(v-z)*s,(v-z)*c-(u-x)*s]
  }
 }
}
