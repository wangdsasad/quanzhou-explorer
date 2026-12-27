import type {Group,MeshStandardMaterial} from 'three'
export function sedan(color?:number,variant?:'s1'|'citong'|'jinshui'):{
 root:Group
 paint:MeshStandardMaterial
 glass:MeshStandardMaterial
 wheels:Group[]
 lamps:(on:boolean)=>void
}
