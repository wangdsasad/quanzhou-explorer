import type { CanvasTexture } from 'three'
import type { Catalog } from './geometry.js'
export function paint(w:number,h:number,draw:(context:CanvasRenderingContext2D,w:number,h:number)=>void,rx?:number,ry?:number):CanvasTexture
export function makeMaterials(): Catalog
