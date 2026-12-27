import type * as T from 'three'

/** Local coordinates in metres. Direct dots/lines last a frame, sparks detach in world space. */
export interface FX {
 dot(x:number,y:number,z:number,color:number,size:number,opacity?:number,style?:number):void
 spark(x:number,y:number,z:number,vx:number,vy:number,vz:number,color:number,size:number,life:number,gravity?:number,drag?:number,trail?:number,style?:number,lag?:number):void
 nozzle?(x:number,y:number,z:number,flux:number,color:number):void
 line(x:number,y:number,z:number,X:number,Y:number,Z:number,color:number,width:number,opacity?:number):void
 sound(cue:'pop'|'crackle'|'bloom'|'lift'|'light'|'sizzle'|'pulse'):void
}
export interface FestivalToy {
 model:T.Group
 grip?:T.Vector3
 support?:T.Vector3
 fuse?:T.Vector3
 animate(t:number,dt:number,fx:FX,action:number):void
 interact?(ray:T.Ray):boolean
 touch?(point:T.Vector3):boolean
}
export const firstClassic=21
export const isHand=(id:number)=>id<=8||id===21||(id>=27&&id<=30)
export const isLandscape=(id:number)=>(id>=18&&id<=20)||id===26
export const duration=(id:number)=>isLandscape(id)||id===34?16:id===33?5:(id>=23&&id<=25)||id===32?8:12
