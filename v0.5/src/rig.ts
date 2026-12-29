import {cast,type Avatar} from './avatar'
import {Group,Mesh,MathUtils,Vector3} from 'three'

// Metres in player space. Scale only the articulated segments, keeping the
// ground, scooter saddle, handlebar and prop origins in world metres.
export const standard={thigh:.421,shin:.402,arm:.293,forearm:.254,hip:.094,collar:.444}
export function skeleton(a:Avatar){
 const torso=a.torso/100,width=a.width/100,legs=a.legs/100,arms=a.arms/100
 const thigh=standard.thigh*legs,shin=standard.shin*legs
 const arm=standard.arm*arms,forearm=standard.forearm*arms
 return {torso,width,legs,arms,thigh,shin,arm,forearm,
  reach:arm+forearm,step:thigh+shin,hip:standard.hip*a.hips/100,
  collar:standard.collar*torso,shoulder:cast[a.template].shoulder*width}
}

// Fit the finished clothing once, including piping and neckwear. The head has
// its own pivot so stretching the body never stretches the face or hairstyle.
export function fitOutfit(body:Group,head:Group,a:Avatar,rig:ReturnType<typeof skeleton>){
 const shoulder=rig.shoulder/cast[a.jacket].shoulder,waist=a.waist/100,hip=a.hips/100
 if(shoulder===1&&waist===1&&hip===1&&rig.torso===1)return
 head.removeFromParent()
 const normal=new Vector3()
 body.traverse(part=>{
  if(!(part instanceof Mesh))return
  const {position,normal:n}=part.geometry.attributes
  for(let k=0;k<position.count;k++){
   const y=position.getY(k)
   const breadth=y<.19?MathUtils.lerp(hip,waist,MathUtils.smoothstep(y,.05,.19)):
    y<.45?MathUtils.lerp(waist,shoulder,MathUtils.smoothstep(y,.19,.45)):
    MathUtils.lerp(shoulder,1,MathUtils.smoothstep(y,.45,.54))
   const depth=1+(breadth-1)*.48
   // Below the waistband the cloth follows the hips without stretching the skirt.
   const height=y<.068?y+.068*(rig.torso-1):y*rig.torso
   position.setXYZ(k,position.getX(k)*breadth,height,position.getZ(k)*depth)
   normal.set(n.getX(k)/breadth,n.getY(k)/(y<.068?1:rig.torso),n.getZ(k)/depth).normalize()
   n.setXYZ(k,normal.x,normal.y,normal.z)
  }
 })
 head.position.y*=rig.torso
 body.add(head)
}
