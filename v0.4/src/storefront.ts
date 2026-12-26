import * as T from 'three'
import type {Pen} from './geometry'
import {sheets,type Panel} from './shopPlan'

// All faces, including the older sheet, use a single material per city cell.
// Keep UVs inside the frame of each photo to avoid sampling its neighbours.
export const shopGlass=new T.MeshLambertMaterial({emissive:0xffe3c2})
const tiles=new Map<Panel,T.PlaneGeometry>()
export function prepareStorefronts(images:HTMLImageElement[]){
 for(const plane of tiles.values())plane.dispose()
 tiles.clear()
 shopGlass.map?.dispose()
 const atlas=document.createElement('canvas'),cols=8,rows=Math.ceil(sheets.flat().length/cols)
 const w=448,h=304
 atlas.width=cols*w;atlas.height=rows*h
 const ctx=atlas.getContext('2d',{alpha:false})!
 ctx.imageSmoothingQuality='high'
 sheets.forEach((names,sheet)=>{
  const image=images[sheet],n=names.length===8?2:3,sw=image.width/n,sh=image.height/(names.length/n)
  names.forEach((name,index)=>{
   const x=tiles.size%cols*w,y=Math.floor(tiles.size/cols)*h
   ctx.drawImage(image,index%n*sw,Math.floor(index/n)*sh,sw,sh,x,y,w,h)
   const plane=new T.PlaneGeometry(),uv=plane.attributes.uv
   for(let j=0;j<uv.count;j++){
    uv.setXY(j,(x+8+uv.getX(j)*(w-16))/atlas.width,1-(y+6+(1-uv.getY(j))*(h-12))/atlas.height)
   }
   tiles.set(name,plane)
  })
 })
 const map=new T.CanvasTexture(atlas)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 shopGlass.map=shopGlass.emissiveMap=map
 shopGlass.needsUpdate=true
}

export function shopWindow(p:Pick<Pen,'primitive'>,tile:Panel,x:number,y:number,z:number,w:number,h:number,angle=0){
 const plane=tiles.get(tile)
 if(plane)p.primitive(plane,x,y,z,w,h,1,0xffffff,0,angle,0,shopGlass)
}
