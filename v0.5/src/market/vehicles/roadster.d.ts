import type {Group,MeshStandardMaterial} from 'three'
export function roadster(color?:number):{
 root:Group
 paint:MeshStandardMaterial
 glass:MeshStandardMaterial
 wheels:Group[]
 lamps:(on:boolean)=>void
 setRoof:(closed:boolean)=>void
}
