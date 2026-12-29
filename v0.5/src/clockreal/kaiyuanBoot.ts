import * as T from 'three'

import type {Art} from './assets'
import {treeMaterial} from './landscape'
import {sway} from './canopy'

// Flight hides both the traffic batch and the pedestrians. Request the
// colour-enabled traffic variant before the existing scene compile. Slot
// zero is still hidden and the simulation will set its paint on first use.
export function prepareKaiyuanLanding(scene:T.Scene,art:Art){
 const batch=scene.getObjectByName('街头车流') as T.BatchedMesh|undefined
 if(batch?.isBatchedMesh)batch.setColorAt(0,new T.Color(1,1,1))

 // Let the real directional shadow pass select the correct depth programs
 // for a skinned pedestrian and a swaying, double-sided tree crown. The
 // zero draw range keeps these probes out of the image and the shadow map.
 const empty=new T.BufferGeometry()
 empty.setAttribute('position',new T.Float32BufferAttribute([0,0,0],3))
 empty.setAttribute('normal',new T.Float32BufferAttribute([0,1,0],3))
 empty.setAttribute('uv',new T.Float32BufferAttribute([0,0],2))
 empty.setAttribute('skinIndex',new T.Uint16BufferAttribute([0,0,0,0],4))
 empty.setAttribute('skinWeight',new T.Float32BufferAttribute([1,0,0,0],4))
 empty.setDrawRange(0,0)
 const leaf=treeMaterial('bay',2,0xffffff)
 const crown=new T.Mesh(empty,leaf)
 sway(crown,'leaf')
 const walker=new T.SkinnedMesh(empty,art.people[0].material)
 const hip=new T.Bone()
 walker.add(hip)
 walker.bind(new T.Skeleton([hip]))
 const probes=new T.Group()
 for(const obj of [crown,walker]){
  obj.frustumCulled=false;obj.castShadow=true;probes.add(obj)
 }
 scene.add(probes)
 function release(){
  scene.remove(probes)
  empty.dispose();walker.skeleton.dispose();leaf.dispose()
 }
 const models=[...art.cars,...art.people,...art.riders]
 const buffers=models.map(m=>m.geometry)
 if(batch)buffers.push(batch.geometry)
 buffers.push(...art.trees.bay,...art.trees.elm)
 const maps=new Set<T.Texture>()
 for(const m of models)if(m.material.map)maps.add(m.material.map)
 return {buffers,maps:[...maps],release,present:presentWalkFrame}
}
type Landing=ReturnType<typeof prepareKaiyuanLanding>

// Synchronously rendering the walk pass only submits WebGL work. Let
// Chromium also paint the actual HUD, including the cached walking map,
// once behind the loading veil before switching to the flight controls.
function presentWalkFrame(){
 const overlay=document.getElementById('loading')
 if(!overlay||document.hidden)return
 overlay.style.backgroundColor='rgba(32,61,57,.985)'
 return new Promise<void>(resolve=>{
  let raf=0
  const timer=window.setTimeout(finish,300)
  function finish(){
   cancelAnimationFrame(raf)
   clearTimeout(timer)
   resolve()
  }
  raf=requestAnimationFrame(()=>{raf=requestAnimationFrame(finish)})
 })
}

// Send the static attributes once in small groups, using the original GL
// buffer identities. All animated transforms and simulation remain live.
function warmStreet(renderer:T.WebGLRenderer,{buffers,maps}:Landing){
 const target=new T.WebGLRenderTarget(1,1,{depthBuffer:false})
 const material=new T.MeshBasicMaterial({colorWrite:false,depthWrite:false})
 const root=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,5)
 const mesh=new T.Mesh(buffers[0],material)
 mesh.frustumCulled=false;root.add(mesh)
 let next=0,texture=0
 function upload(g:T.BufferGeometry){
  const {start,count}=g.drawRange
  const prior=renderer.getRenderTarget(),face=renderer.getActiveCubeFace(),mip=renderer.getActiveMipmapLevel()
  try{
   mesh.geometry=g;g.setDrawRange(0,3)
   renderer.setRenderTarget(target)
   renderer.render(root,camera)
  }finally{
   renderer.setRenderTarget(prior,face,mip)
   g.setDrawRange(start,count)
  }
 }
 function step(){
  for(let i=0;i<2&&texture<maps.length;i++)renderer.initTexture(maps[texture++])
  let budget=2200000
  while(next<buffers.length&&budget>0){
   const g=buffers[next++]
   upload(g)
   for(const attr of Object.values(g.attributes))budget-=attr.array.byteLength
   budget-=g.index?.array.byteLength??0
  }
  return next>=buffers.length&&texture>=maps.length
 }
 return {step,dispose:()=>{target.dispose();material.dispose();root.clear()}}
}

// Don't expose an interactive frame while the first reflection cube and
// first variant of the instanced facade are still linking. The game loop
// continues to paint the actual playable view. Never block on gl.finish().
export function settleKaiyuan(renderer:T.WebGLRenderer,scene:T.Scene,landing?:Landing){
 const probe=scene.userData.kaiyuanProbe as {completed:number,weight:number}|undefined
 const context=renderer.getContext()
 if(!probe||!('fenceSync' in context)||document.hidden)return
 const gl=context,view=probe
 const queue=landing?warmStreet(renderer,landing):undefined
 const overlay=document.getElementById('loading')
 const message=overlay?.querySelector('p')
 // Let the compositor rasterize the HUD while the reflection is prepared,
 // rather than uncovering all the fixed layers on the first input frame.
 if(overlay)overlay.style.backgroundColor='rgba(32,61,57,.96)'
 if(message)message.textContent='正在准备开元街道的树影和窗景…'
 return new Promise<void>(resolve=>{
  let fence:WebGLSync|null=null,raf=0
  const timer=window.setTimeout(done,2100)
  function done(){
   cancelAnimationFrame(raf);clearTimeout(timer)
   if(fence)gl.deleteSync(fence)
   queue?.dispose()
   resolve()
  }
  function poll(){
   if(document.hidden||gl.isContextLost())return done()
   const ready=queue?.step()??true
   if(!fence&&view.completed&&ready){
    fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0)
    gl.flush()
   }
   if(fence&&view.weight>=1&&gl.clientWaitSync(fence,0,0)!==gl.TIMEOUT_EXPIRED)return done()
   raf=requestAnimationFrame(poll)
  }
  raf=requestAnimationFrame(poll)
 })
}
