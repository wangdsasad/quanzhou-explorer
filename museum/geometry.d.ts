import type { BufferGeometry, Color, Group, Material, Matrix4, Object3D } from 'three'

export type XYZ = [number,number,number]
export type Catalog = Record<string,Material>
type Ink = number|Color
export const unitUV: number[]
export const PI: number, TAU: number
export const sin: typeof Math.sin, cos: typeof Math.cos, sqrt: typeof Math.sqrt
export const abs: typeof Math.abs, pow: typeof Math.pow
export const mix: (a:number,b:number,t:number)=>number
export const clamp: (x:number,lo:number,hi:number)=>number
export function rng(seed:number):(a?:number,b?:number)=>number
export const rand: ReturnType<typeof rng>
export function choose<T>(list:T[]):T
export function tint(color:Ink,f:number):Color
export class Batch {
  constructor(parent:Object3D,materials:Catalog,name:string,shadows?:boolean,receive?:boolean)
  parent: Group
  quad(a:XYZ,b:XYZ,c:XYZ,d:XYZ,color:Ink,m?:string,uv?:number[]):void
  floor(x:number,y:number,z:number,w:number,d:number,c:Ink,m?:string,angle?:number,uv?:number[]):void
  face(x:number,y:number,z:number,w:number,h:number,c:Ink,m?:string,angle?:number,uv?:number[]):void
  box(x:number,y:number,z:number,w:number,h:number,d:number,c:Ink,m?:string,angle?:number):void
  addGeo(geo:BufferGeometry,c:Ink,m?:string,mat?:Matrix4):void
  rod(a:XYZ,b:XYZ,r:number,c:Ink,n?:number,m?:string,r2?:number):void
  column(x:number,y:number,z:number,r:number,h:number,c:Ink,n?:number,m?:string,r2?:number):void
  blob(x:number,y:number,z:number,w:number,h:number,d:number,c:Ink,n?:number,m?:string,angle?:number):void
  pipe(points:XYZ[],r:number,c:Ink,n?:number,m?:string,closed?:boolean,segments?:number):void
  annulus(x:number,y:number,z:number,r:number,R:number,c:Ink,m?:string,n?:number,start?:number,end?:number,stretch?:number):void
  lathe(x:number,z:number,profile:[number,number][],c:Ink,m?:string,n?:number):void
  flush():Group
}
