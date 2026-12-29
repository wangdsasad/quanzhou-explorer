import * as T from 'three'
import {surface} from './geometry'
import {installPassages} from './sceneLinksLayers'
import {createArcade} from './sceneLinksArcade'
import raw from './sceneLinksData.json?raw'

export type LinkTile={key:string,geometry:T.BufferGeometry,ids:string[],tiled:boolean}
type Court={id:string,path:[number,number][],sill?:[number,number]}|null
type Strip=[id:string,x:number,z:number,u:number,v:number,width:number,kind:'building'|'router'|'street',top?:number]
type Tile={positions:number[],colors:number[],indices:number[],ids:Set<string>,uv?:number[]}

// Repeat the same four stone shades on one quad per straight approach. The
// new doorways do not need separate geometry for every joint and kerb.
function approachMaterial(){
  const w=64,h=256,pixels=new Uint8Array(w*h*4)
  const shades=[0xd2be9e,0xd7c6ab,0xdacbb4,0xd6c5ad]
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const rgb=x<4||x>=60||y%64===0?0xa79480:shades[Math.floor(y/64)]
    const k=(y*w+x)*4
    pixels[k]=rgb>>16;pixels[k+1]=rgb>>8;pixels[k+2]=rgb;pixels[k+3]=255
  }
  const map=new T.DataTexture(pixels,w,h)
  map.colorSpace=T.SRGBColorSpace
  map.wrapT=T.RepeatWrapping
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter
  map.generateMipmaps=true;map.needsUpdate=true
  const material=surface(new T.MeshLambertMaterial({map,depthFunc:T.LessDepth}))
  material.name='镇街楼前石板'
  return material
}

/** The exporter has already clipped each strip against pavement, ground, water
 * and obstacles. No collider, walk mask, terrain height or road graph is added. */
export function installSceneLinks(scene:T.Scene,courtyard?:Court,prepared?:{tiles:LinkTile[],count:number}):void{
  installPassages(scene)
  scene.add(createArcade())
  const {tiles,count}=prepared??createLinkTiles(courtyard)
  if(!count)return
  const material=surface(new T.MeshLambertMaterial({vertexColors:true,depthFunc:T.LessDepth}))
  let approach:T.MeshLambertMaterial|undefined
  material.name='浅色石板与收边'
  const group=new T.Group()
  group.name='楼前步道与接路铺装'
  for(const {key,geometry,ids,tiled} of tiles){
    const mesh=new T.Mesh(geometry,tiled?(approach??=approachMaterial()):material)
    mesh.name='接路石板 · '+key
    mesh.userData.linkIds=ids
    mesh.receiveShadow=true
    group.add(mesh)
  }
  group.userData.stripCount=count
  scene.add(group)
}

// No WebGL objects or materials leave the rendering thread. Both paths use
// the very same stone strips, corner bevels, normal and index calculations.
export function createLinkTiles(courtyard?:Court){
  const strips=JSON.parse(raw) as Strip[]
  // Only the new, pack-checked part of the approach needs paving. The
  // original road and network slabs remain in the shared flat export.
  if(courtyard){
    // Complete the final metre to the sill without moving the safe spawn.
    const [x,z]=courtyard.sill??courtyard.path[0],[u,v]=courtyard.path[1]
    strips.push([courtyard.id,x,z,u,v,1.5,'building'])
  }
  const result:LinkTile[]=[]
  const tiles=new Map<string,Tile>()
  const edge=new T.Color(0xa79480),stone=[0xd2be9e,0xd7c6ab,0xdacbb4,0xd6c5ad].map(v=>new T.Color(v))
  let prev:{id:string,u:number,v:number,y:number,c:number,s:number,r:number}|undefined
  for(const [id,x,z,u,v,width,kind,y=-.009] of strips){
    const n=Math.hypot(u-x,v-z)
    if(n<.001||width<=0)continue
    const regional=kind==='building'&&id.startsWith('q5-'),scale=regional?1792:768
    const key=(regional?'镇街 ':'')+Math.floor((x+u)/scale)+','+Math.floor((z+v)/scale)
    if(!tiles.has(key))tiles.set(key,{positions:[],colors:[],indices:[],ids:new Set(),uv:regional?[]:undefined})
    const tile=tiles.get(key)!
    tile.ids.add(id)
    const c=(u-x)/n,s=(v-z)/n,r=width*.5,inner=Math.max(.02,r-.066)
    // Bevel the exposed outside corner only between consecutive, adjoining
    // strips. Gaps clipped at a wall, existing sidewalk or pool stay open.
    if(prev&&prev.id===id&&prev.u===x&&prev.v===z&&prev.y===y){
      const cross=prev.c*s-prev.s*c,side=-Math.sign(cross)
      if(Math.abs(cross)>.0001){
        const k=tile.positions.length/3,shade=stone[id.length%stone.length]
        tile.positions.push(x,y,z,x-prev.s*prev.r*side,y,z+prev.c*prev.r*side,x-s*r*side,y,z+c*r*side)
        if(tile.uv)tile.uv.push(.5,.125,0,.125,0,.125)
        else for(const color of [shade,edge,edge])tile.colors.push(color.r,color.g,color.b)
        tile.indices.push(k,cross>0?k+2:k+1,cross>0?k+1:k+2)
      }
    }
    prev={id,u,v,y,c,s,r}
    const slab=(a:number,b:number,l:number,h:number,color:T.Color)=>{
      const index=tile.positions.length/3
      for(const [along,side] of [[a,l],[a,h],[b,h],[b,l]]){
        tile.positions.push(x+c*along-s*side,y,z+s*along+c*side)
        if(tile.uv)tile.uv.push(side>0?1:0,along/(4*.78))
        else tile.colors.push(color.r,color.g,color.b)
      }
      tile.indices.push(index,index+1,index+2,index,index+2,index+3)
    }
    if(tile.uv){slab(0,n,-r,r,stone[0]);continue}
    slab(0,n,-r,-inner,edge);slab(0,n,inner,r,edge)
    const count=Math.max(1,Math.round(n/(kind==='building'?.78:1.18))),step=n/count
    for(let j=0;j<count;j++){
      const a=j*step,b=(j+1)*step
      if(j)slab(a,a+.016,-inner,inner,edge)
      slab(j?a+.016:a,b,-inner,inner,stone[(j+id.length)%stone.length])
    }
  }
  for(const [key,tile] of tiles){
    const geometry=new T.BufferGeometry()
    geometry.setAttribute('position',new T.Float32BufferAttribute(tile.positions,3))
    if(tile.uv)geometry.setAttribute('uv',new T.Float32BufferAttribute(tile.uv,2))
    else geometry.setAttribute('color',new T.Float32BufferAttribute(tile.colors,3))
    geometry.setIndex(tile.indices)
    geometry.computeVertexNormals()
    geometry.computeBoundingSphere()
    result.push({key,geometry,ids:[...tile.ids],tiled:!!tile.uv})
  }
  return {tiles:result,count:strips.length}
}
