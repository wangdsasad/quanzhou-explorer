import type {Group,Vector3} from 'three'
import type {Path} from '../../../v0.4/src/traffic/routes'
import type {Obstacle} from '../../../v0.4/src/traffic/flow'

export type Point={x:number,z:number}
export type Place='scenic'|'shops'|'city'|'centre'|'town'|'country'
export type Walk={
 path:Path,start:number,end:number,offset:number,room:number
 kind:'sidewalk'|'alley'|'verge'|'crossing'|'stop'
}
export type Person={
 id:number,root:Group,position:Vector3,style:number,seed:number,phase:number,yaw:number,
 speed:number,act:'walk'|'pair'|'shop'|'phone'|'talk'|'stop',dist2:number,
 route:Walk,s:number,sign:number,base:number,pace:number,offset:number,side:number,
 think:number,timer:number,wait:number,partner:number,reaction:number
}
export type Vehicle=Point&{dx:number,dz:number,speed:number,half:number,width:number,car:boolean}
export type CrowdContext={
 player:Point,ride:boolean,legacy:readonly Group[],vehicles:readonly Vehicle[],low:boolean,
 hour:number,parked?:Point,car?:Obstacle,heading?:number,playing?:boolean
}
