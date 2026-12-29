import * as T from 'three'

// A 256 KiB ground mask in world metres follows the actual tree placements.
// Repaint only when the street cells change. It attenuates diffuse bounce
// near roots and under crowns, in addition to the moving shadow map.
type Stem={x:number,z:number,h:number}
const maps=new WeakMap<T.Scene,ReturnType<typeof createGroundShade>>()
function createGroundShade(){
 const size=512,scale=size/128
 const data=new Uint8Array(size*size),texture=new T.DataTexture(data,size,size,T.RedFormat)
 texture.magFilter=texture.minFilter=T.LinearFilter
 texture.needsUpdate=true
 function paint(rows:Iterable<Stem>){
  data.fill(0)
  for(const {x,z,h} of rows){
   const u=(x+300)*scale-.5,v=(z+1312)*scale-.5
   const span=Math.max(1.2,.49*h)*scale
   for(let j=Math.max(0,Math.floor(v-span));j<=Math.min(size-1,v+span);j++)
   for(let i=Math.max(0,Math.floor(u-span));i<=Math.min(size-1,u+span);i++){
    const d2=((i-u)**2+(j-v)**2)/(span*span)
    if(d2>=1)continue
    const shade=.563*(1-d2)**2+.39*Math.exp(-95*d2)
    data[j*size+i]=Math.max(data[j*size+i],Math.round(255*shade))
   }
  }
  texture.needsUpdate=true
 }
 // The verge samples the same moving cover map as the ground. Keep the
 // wrappers stable when the land shader is relinked after a light change.
 const cover={
  map:{value:null as T.Texture|null},origin:{value:new T.Vector2()},zoom:{value:0},
  enabled:undefined as T.IUniform<number>|undefined,
  bind(u:Record<string,T.IUniform>){
   if(!u.qzCover||!u.qzCoverStart||!u.qzCoverOn)return
   this.map.value=u.qzCover.value
   this.origin.value=u.qzCoverStart.value
   this.enabled=u.qzCoverOn
  }
 }
 return {texture,paint,cover}
}
export function groundShade(scene:T.Scene){
 let map=maps.get(scene)
 if(!map){map=createGroundShade();maps.set(scene,map)}
 return map
}
