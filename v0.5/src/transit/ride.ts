import * as T from 'three'
import {releaseSceneGPU} from '../contextLoss'
import {clamp,sin,PI} from '../geometry'
import {cabin,doorX} from './rideCabin'
import {streets,travel} from './rideScenery'

export type RideOptions={
 line:string; color:string; from:string; to:string; retro:boolean
 area:'old'|'lake'|'coast'|'river'|'city'|'hills'
 night:boolean; rain:boolean; sunset:boolean; variant:number
}

type Paint=T.MeshLambertMaterial|T.MeshBasicMaterial

// Retain a bounded set of material slots for this renderer. Disposing the
// last user of each bus program after every stop forces a new driver link on
// the very next trip. Never retain a scene, geometry, map or station name.
export class RideMaterials {
 private free:Paint[]=[]
 take(unlit:boolean){
  const index=this.free.findIndex(m=>(m instanceof T.MeshBasicMaterial)===unlit)
  const m=index<0?(unlit?new T.MeshBasicMaterial():new T.MeshLambertMaterial()):this.free.splice(index,1)[0]
  m.color.setHex(0xffffff);m.fog=true;m.transparent=false;m.depthWrite=true
  m.needsUpdate=true
  return m
 }
 release(m:Paint){
  m.map=null
  if(this.free.length<16)this.free.push(m)
  else m.dispose()
 }
 dispose(){
  for(const m of this.free)m.dispose()
  this.free.length=0
 }
}

/** Geometry helpers also use the main world's materials and atlases. */
export class RideInk {
 private own=new Set<Paint>()
 constructor(private materials:RideMaterials){}
 paint(unlit:boolean){
  const m=this.materials.take(unlit)
  this.own.add(m)
  return m
 }
 art(w:number,h:number,paint:(c:CanvasRenderingContext2D)=>void,unlit=false){
  const el=document.createElement('canvas')
  el.width=w;el.height=h;paint(el.getContext('2d')!)
  const map=new T.CanvasTexture(el)
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  const m=this.paint(unlit)
  m.map=map
  return m
 }
 dispose(){
  for(const m of this.own){
   if(m.map){
    m.map.dispose()
    // All these canvases belong to this shot. Release their backing stores
    // now instead of waiting for the browser to collect the old scene.
    const canvas=m.map.image
    if(canvas instanceof HTMLCanvasElement)canvas.width=canvas.height=0
   }
   this.materials.release(m)
  }
  this.own.clear()
 }
}

const ease=(a:number,b:number,t:number)=>T.MathUtils.smootherstep(t,a,b)

export function createBusRide(opt:RideOptions,materials:RideMaterials){
 const scene=new T.Scene(),eye=new T.PerspectiveCamera(60,1,.025,220),ink=new RideInk(materials)
 const {night,rain,sunset}=opt
 const haze=night?0x253650:rain?0xacbfc1:sunset?0xffcea0:0xfff5dc
 scene.background=new T.Color(haze)
 scene.fog=new T.Fog(haze,10,rain?86:132)
 const sun=new T.DirectionalLight(night?0xa6c7ff:sunset?0xffb168:0xffefcf,night?.6:rain?1.2:2.72)
 sun.position.set(24,sunset?18:42,19)
 const fill=new T.HemisphereLight(night?0x9ab9ff:0xeaf4ff,night?0x876b89:0xf7e3d4,night?.88:2.1)
 const lamp=new T.PointLight(opt.retro?0xffce90:0xf6faff,night?6:2.8,3.3,1.5)
 lamp.position.set(-.86,2.36,1.66)
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 const deck=cabin(scene,opt,ink,reduced),outside=streets(scene,opt,ink)
 const sunLevel=sun.intensity
 scene.add(sun,fill,lamp)
 const view=new T.Vector3()
 return {
  render(renderer:T.WebGLRenderer,seconds:number){
   const t=clamp(seconds,0,7),move=clamp((t-1.25)/4.35,0,1)
   const speed=sin(PI*move)
   // Only the vignette moves. The real player stays safely on the original platform.
   const distance=travel*(.5-.5*Math.cos(PI*move))
   outside.world.position.x=distance
   outside.animate(t,speed,reduced)
   const seating=ease(.72,2.21,t)-ease(4.72,5.99,t)
   const door=1-ease(.4,1.08,t)+ease(5.84,6.55,t)
   deck(t,door,reduced?0:speed)
   const sway=reduced?0:speed
   // Each ride starts and ends at the same door. In between, a seated
   // passenger can lean to the glass or turn to follow a passing landmark.
   const glance=reduced?0:ease(1.6,3.15,t)-ease(3.8,5.28,t)
   const close=opt.variant===1?glance:0,angle=opt.variant===2?glance:0
   const track=(move-.5)*glance
   sun.intensity=sunLevel*(1-sway*(rain?.06:.16)*(.5+.5*sin(distance*.86)))
   eye.position.set(
    doorX+.017+seating*(.018-doorX)+.69*angle-.14*close+sway*(.055*sin(3.7*move)+.008*sin(t*5.1)),
    1.45-.173*seating+.092*close+.118*angle+sway*(.008*sin(t*8.8)+.003*sin(t*19)),
    2.31-.516*seating-.66*ease(6.43,7,t)-.75*close+.265*angle+sway*.007*sin(t*4))
   eye.lookAt(view.set(doorX*(1-seating)-.047*seating+.89*track+.088*angle,1.23+.091*seating+.095*glance,-.1))
   eye.rotateZ(sway*(.003*sin(4.3*t)+.002*sin(10.2*t)))
   const aspect=renderer.domElement.width/Math.max(1,renderer.domElement.height)
   const fov=60+Math.max(0,Math.min(15,(1.35-aspect)*21))-close*4+angle*5
   if(eye.aspect!==aspect||eye.fov!==fov){
    eye.aspect=aspect
    eye.fov=fov
    eye.updateProjectionMatrix()
   }
   renderer.render(scene,eye)
  },
  releaseGPU(){releaseSceneGPU(scene)},
  dispose(){
   const geometries=new Set<T.BufferGeometry>()
   scene.traverse(n=>{if(n instanceof T.Mesh)geometries.add(n.geometry)})
   for(const geometry of geometries)geometry.dispose()
   scene.clear()
   ink.dispose()
  }
 }
}
