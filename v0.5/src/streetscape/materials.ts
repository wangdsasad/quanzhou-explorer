import * as T from 'three'
import {Pen} from '../geometry'
import facades from './masonry.webp'
import vegetation from './foliage.webp'

// One opaque atlas and one cut-out atlas. Even a dense crown uses a single
// draw in its cell. Local geometry is baked into Pen, with no update loop.
export const wall=new T.MeshLambertMaterial({vertexColors:true})
export const leaf=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,alphaTest:.40})
leaf.userData.leaves=true
const map=async (mat:T.MeshLambertMaterial,url:string,fill:number)=>{
 const img=new Image()
 img.src=url
 await img.decode()
 const tex=new T.Texture(img)
 tex.colorSpace=T.SRGBColorSpace
 tex.anisotropy=4
 tex.needsUpdate=true
 mat.map=tex
 mat.emissiveMap=tex
 mat.emissive.setScalar(fill)
 mat.needsUpdate=true
}
export async function prepare(){
 await Promise.all([map(wall,facades,.067),map(leaf,vegetation,.09)])
}
export function atlas(g:T.BufferGeometry,id:number,plant=false){
 const uv=g.getAttribute('uv'),nx=plant?2:4,ny=plant?2:3,pad=plant?.009:.016
 for(let i=0;i<uv.count;i++){
  uv.setXY(i,(id%nx+pad+uv.getX(i)*(1-pad*2))/nx,1-(Math.floor(id/nx)+pad+(1-uv.getY(i))*(1-pad*2))/ny)
 }
 return g
}
const panels=Array.from({length:12},(_,i)=>atlas(new T.PlaneGeometry(),i))
const sprays=Array.from({length:4},(_,i)=>atlas(new T.PlaneGeometry(),i,true))
export function face(p:Pen,tile:number,x:number,y:number,z:number,w:number,h:number,tint=0xffffff,yaw=0,rx=0){
 p.primitive(panels[tile],x,y,z,w,h,1,tint,rx,yaw,0,wall)
}
export function spray(p:Pen,tile:number,x:number,y:number,z:number,w:number,h:number,yaw:number,rx:number,rz:number,tint=0xffffff){
 p.primitive(sprays[tile],x,y,z,w,h,1,tint,rx,yaw,rz,leaf)
}
