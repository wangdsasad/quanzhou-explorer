import * as T from 'three'
import {protagonist} from '../actors'
import type {Expression} from '../costumes'

// Only a portrait-sized canvas runs while the street scene is paused.
export function guestView(canvas:HTMLCanvasElement){
 const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'})
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-.45,.45,.45,-.45,.1,9)
 const sun=new T.DirectionalLight(0xffedcb,2.12),rim=new T.DirectionalLight(0xfff2d6,1.9)
 sun.position.set(-3,5,4);rim.position.set(3,4,-4)
 scene.add(sun,rim,new T.HemisphereLight(0xfffefd,0xf5e3d8,1.98))
 const cloth=new T.MeshLambertMaterial({vertexColors:true})
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 let actor:ReturnType<typeof protagonist>|undefined,key='',last=-1,elapsed=0
 function clear(){
  if(!actor)return
  actor.root.removeFromParent()
  actor.root.traverse(m=>{if(m instanceof T.Mesh)m.geometry.dispose()})
  actor=undefined;key=''
 }
 function show(id:number,expression:Expression){
  if(key===id+expression)return
  clear()
  key=id+expression
  actor=protagonist(id,expression)
  actor.root.traverse(m=>{if(m instanceof T.Mesh)m.material=cloth})
  scene.add(actor.root)
  const span=expression==='waiting'?.778:.963
  cam.top=cam.right=span/2;cam.bottom=cam.left=-span/2
  cam.position.set(0,1.88-span/2+.08,5);cam.lookAt(0,1.88-span/2,0);cam.updateProjectionMatrix()
  elapsed=0;last=-1;draw(0)
 }
 function draw(dt:number){
  if(!actor)return
  elapsed+=dt
  const pixels=Math.min(1200,Math.ceil(canvas.clientHeight*Math.min(2,devicePixelRatio*1.35)))
  if(!pixels)return
  if(pixels!==canvas.height)renderer.setSize(pixels,pixels,false)
  else if(last>=0&&(elapsed-last<1/30||reduced.matches))return
  last=elapsed
  actor.atCounter(reduced.matches?1:elapsed)
  renderer.render(scene,cam)
 }
 return {show,draw,clear}
}
