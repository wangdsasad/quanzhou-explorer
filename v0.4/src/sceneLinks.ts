import * as T from 'three'
import {surface} from './geometry'
import raw from './sceneLinksData.json?raw'

type Strip=[id:string,x:number,z:number,u:number,v:number,width:number,kind:'building'|'router'|'street',top?:number]
type Tile={positions:number[],colors:number[],indices:number[],ids:Set<string>}

/** The exporter has already clipped each strip against pavement, ground, water
 * and obstacles. No collider, walk mask, terrain height or road graph is added. */
export function installSceneLinks(scene:T.Scene):void{
  const strips=JSON.parse(raw) as Strip[]
  if(!strips.length)return
  const tiles=new Map<string,Tile>()
  const material=surface(new T.MeshLambertMaterial({vertexColors:true,depthFunc:T.LessDepth}))
  material.name='浅色石板与收边'
  const edge=new T.Color(0xa79480),stone=[0xd2be9e,0xd7c6ab,0xdacbb4,0xd6c5ad].map(v=>new T.Color(v))
  const group=new T.Group()
  group.name='楼前步道与接路铺装'
  let prev:{id:string,u:number,v:number,y:number,c:number,s:number,r:number}|undefined
  for(const [id,x,z,u,v,width,kind,y=-.009] of strips){
    const n=Math.hypot(u-x,v-z)
    if(n<.001||width<=0)continue
    const key=Math.floor((x+u)/768)+','+Math.floor((z+v)/768)
    if(!tiles.has(key))tiles.set(key,{positions:[],colors:[],indices:[],ids:new Set()})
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
        for(const color of [shade,edge,edge])tile.colors.push(color.r,color.g,color.b)
        tile.indices.push(k,cross>0?k+2:k+1,cross>0?k+1:k+2)
      }
    }
    prev={id,u,v,y,c,s,r}
    const slab=(a:number,b:number,l:number,h:number,color:T.Color)=>{
      const index=tile.positions.length/3
      for(const [along,side] of [[a,l],[a,h],[b,h],[b,l]]){
        tile.positions.push(x+c*along-s*side,y,z+s*along+c*side)
        tile.colors.push(color.r,color.g,color.b)
      }
      tile.indices.push(index,index+1,index+2,index,index+2,index+3)
    }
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
    geometry.setAttribute('color',new T.Float32BufferAttribute(tile.colors,3))
    geometry.setIndex(tile.indices)
    geometry.computeVertexNormals()
    geometry.computeBoundingSphere()
    const mesh=new T.Mesh(geometry,material)
    mesh.name='接路石板 · '+key
    mesh.userData.linkIds=[...tile.ids]
    mesh.receiveShadow=true
    group.add(mesh)
  }
  group.userData.stripCount=strips.length
  scene.add(group)
}
