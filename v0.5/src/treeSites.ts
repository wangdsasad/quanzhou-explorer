import type {Object3D} from 'three'

// Stream owners publish world-space planting points, never a second collider.
// A non-realistic edition has no sink and still draws its original meshes.
export type TreeSite={x:number,z:number,h:number,source:'map'|'old'|'infill'|'verge'|'grove'|'court'|'garden',
 coast?:boolean,base?:number,axis?:number,room?:number}
export type TreeBatch=(owner:Object3D,sites:TreeSite[])=>void
