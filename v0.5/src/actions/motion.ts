export type Vec=[number,number,number]
// Coordinates are metres, with the avatar facing +Z. Right is -X. Hand
// targets and elbow poles are chest-local. Feet are offsets from contact.
export const rest={
 hip:[0,0,0], chest:[.016,0,0], head:[0,0,0],
 right:[-.25,-.094,0], left:[.25,-.094,0],
 elbowR:[-.45,-1,-.7], elbowL:[.45,-1,-.7],
 footR:[0,0,0], footL:[0,0,0],
 // Pitch of each foot, whole-body turn. Palm aim weights and droop.
 feet:[0,0,0], palms:[0,0,0],
 // Right/left grip weights and forearm roll.
 fists:[0,0,0]
} satisfies Record<string,Vec>
export type Pose=typeof rest
export type Channel=keyof Pose
export const channels=Object.keys(rest) as Channel[]
export type Frame={at:number,pose:Pose}
export type Clip={id:string,name:string,mode:'once'|'loop'|'hold',frames:Frame[]}
export type Sample={pose:Pose,weight:number,breath:number}
export const modeNames={once:'单次',loop:'循环',hold:'保持'}
export const duration=(clip:Clip)=>clip.frames.at(-1)!.at
export const frame=(at:number,pose:Partial<Pose>={}):Frame=>({at,pose:{...rest,...pose}})
const smooth=(t:number)=>t<=0?0:t>=1?1:t*t*(3-2*t)
function blend(out:Pose,a:Pose,b:Pose,t:number){
 for(const k of channels)for(let i=0;i<3;i++)out[k][i]=a[k][i]+(b[k][i]-a[k][i])*t
 return out
}
export function sample(clip:Clip,seconds:number,out:Pose=structuredClone(rest)){
 const frames=clip.frames
 let j=1
 while(j<frames.length-1&&seconds>frames[j].at)j++
 const a=frames[j-1],b=frames[j]
 return blend(out,a.pose,b.pose,smooth((seconds-a.at)/(b.at-a.at)))
}

// The game, wardrobe and editor all sample the same timeline. A short blend
// carries the previous target through a switch, even mid-transition.
export class ActionPlayer {
 clip?:Clip
 time=0
 paused=false
 private age=0
 private fade=0
 private outgoing?:Sample
 private live:Sample={pose:structuredClone(rest),weight:0,breath:0}
 play(clip:Clip){
  this.outgoing=this.live.weight?structuredClone(this.live):undefined
  this.clip=clip;this.time=this.age=this.fade=0;this.paused=false
  this.tick(0)
 }
 stop(hard=false){
  if(!this.clip)return
  if(hard||!this.live.weight){
   this.clip=this.outgoing=undefined;this.live.weight=this.time=this.fade=0
   this.paused=false
  }else if(!this.fade){
   this.fade=.32;this.outgoing=structuredClone(this.live);this.paused=false
  }
 }
 get stopping(){return this.fade>0}
 seek(t:number){
  if(!this.clip)return
  this.time=Math.max(0,Math.min(duration(this.clip),t))
  this.age=this.time+.36;this.paused=true;this.fade=0;this.outgoing=undefined
  this.tick(0)
 }
 tick(dt:number,repeat=false):Sample|undefined{
  const c=this.clip
  if(!c)return
  if(this.paused&&dt)return this.live
  if(this.fade){
   this.fade=Math.max(0,this.fade-dt)
   if(!this.fade){this.stop(true);return}
   this.live.weight=this.outgoing!.weight*smooth(this.fade/.32)
   return this.live
  }
  this.age+=dt;this.time+=dt
  const length=duration(c)
  if(this.time>=length&&!this.paused){
   if(c.mode==='loop'||repeat&&c.mode==='once')this.time%=length
   else if(c.mode==='hold')this.time=length
   else{this.stop(true);return}
  }
  const p=sample(c,this.time,this.live.pose),u=smooth(this.age/.32)
  if(this.outgoing&&u<1)blend(p,this.outgoing.pose,p,u)
  else this.outgoing=undefined
  const end=c.mode==='once'?smooth((length-this.time)/.38):1
  this.live.weight=(u+(this.outgoing?.weight??0)*(1-u))*end
  this.live.breath=Math.sin(this.age*2.35)*.005
  return this.live
 }
}
