import * as T from 'three'
import {clockTower} from './belfry'
import {type Bounds,glow,soft} from './geometry'
import type {loadBelfry} from './belfryDetail'

// Distance from the actual eye to the middle of the structure, in metres.
const preload=82,enter=46,leave=54
export function belfryLOD(quarter:T.Scene,walls:Bounds,invalidate:()=>void){
 const light=new T.Scene()
 light.name='钟楼 · 轻量'
 // Only the original clock registers collision shapes and footage metadata.
 const tick=clockTower(light,walls)
 // Keep the street contact shadow and pool of light for either representation.
 for(const node of [...light.children])for(const mesh of [...node.children]){
  if(mesh instanceof T.Mesh&&(mesh.material===soft||mesh.material===glow))quarter.add(mesh)
 }
 quarter.add(light)
 let detail:Awaited<ReturnType<typeof loadBelfry>>|undefined
 let status:'idle'|'loading'|'ready'|'failed'='idle'
 let distance=Infinity
 async function prepare(){
  status='loading'
  try{
   const {loadBelfry}=await import('./belfryDetail')
   const next=await loadBelfry()
   next.root.visible=false
   quarter.add(next.root)
   detail=next
   status='ready'
   invalidate()
  }catch(error){
   status='failed'
   console.warn('钟楼精模载入失败，保留轻量钟楼。',error)
  }
 }
 function update(eye:T.Vector3,hour:number){
  distance=Math.hypot(eye.x,eye.y-7,eye.z)
  if(status==='idle'&&distance<=preload)void prepare()
  // Switching whole groups also switches all eight clock hands in one frame.
  if(detail){
   detail.root.visible=distance<=(light.visible?enter:leave)
   light.visible=!detail.root.visible
   if(detail.root.visible){detail.tick(hour);return}
  }
  tick(hour)
 }
 return {update,get state(){
  return {status,distance,light:light.visible,detail:!!detail?.root.visible,visible:quarter.visible}
 }}
}
