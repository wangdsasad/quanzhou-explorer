import * as T from 'three'
import type {Pen} from '../geometry'
import source from './arcades.webp'

const masonry=new T.MeshLambertMaterial({vertexColors:true})
export const windows=new T.MeshLambertMaterial({emissive:0xffdfad,vertexColors:true})
export async function prepareArcades(){
 const img=new Image()
 img.src=source
 await img.decode()
 const map=new T.Texture(img)
 map.colorSpace=T.SRGBColorSpace
 map.anisotropy=4
 map.needsUpdate=true
 masonry.map=windows.map=windows.emissiveMap=map
 masonry.needsUpdate=windows.needsUpdate=true
}

// Leave a gutter inside each swatch. The last two UVs isolate reflections
// without a wood frame for the modern kiosk and the hotel stairwell.
const panels=Array.from({length:18},(_,index)=>{
 const id=index===16?4:index===17?11:index
 const g=new T.PlaneGeometry(),uv=g.attributes.uv
 const inset=id===0?.012:.018
 const [l,t,r,b]=index===16?[.584,.079,.909,.337]:index===17?[.058,.038,.175,.459]:[inset,inset,1-inset,1-inset]
 for(let i=0;i<uv.count;i++){
  uv.setXY(i,(id%4+l+uv.getX(i)*(r-l))/4,
   1-(Math.floor(id/4)+b-uv.getY(i)*(b-t))/4)
 }
 return g
})
export function panel(p:Pen,id:number,x:number,y:number,z:number,w:number,h:number,tint=0xffffff,yaw=0,pitch=0,lit=false){
 p.primitive(panels[id],x,y,z,w,h,1,tint,pitch,yaw,0,lit?windows:masonry)
}
