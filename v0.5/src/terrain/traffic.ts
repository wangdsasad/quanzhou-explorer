import * as T from 'three'
import {grade,relief,terrainY} from './height'

// The shared traffic simulator rejects nonzero road levels. Its projection
// uses a local camera and its two render batches are grounded after culling.
// No change to the shared v0.4 simulation or to its per-frame object pool.
export function vehicleView(camera:T.Camera){
 const local=relief?camera.clone():camera
 let cars:T.Object3D|undefined,shadows:T.Object3D|undefined
 const pose=new T.Matrix4(),pitch=new T.Matrix4()
 function transform(){
  const e=pose.elements,x=e[12],z=e[14],a=Math.atan2(e[8],e[10])
  e[13]+=terrainY(x,z)
  pose.multiply(pitch.makeRotationX(-Math.atan(grade(x,z,a,1.1))))
 }
 return {
  camera:local,
  prepare(x:number,z:number){
   if(!relief)return
   local.position.copy(camera.position);local.position.y-=terrainY(x,z)
   local.quaternion.copy(camera.quaternion);local.projectionMatrix.copy(camera.projectionMatrix)
   local.updateMatrixWorld()
  },
  finish(scene:T.Scene){
   if(!relief)return
   cars??=scene.getObjectByName('街头车流')
   shadows??=scene.getObjectByName('车底接触影')
   if(cars instanceof T.BatchedMesh&&cars.visible){
    for(let i=0;i<cars.instanceCount&&cars.getVisibleAt(i);i++){
     cars.getMatrixAt(i,pose);transform();cars.setMatrixAt(i,pose)
    }
   }
   if(shadows instanceof T.InstancedMesh&&shadows.visible){
    for(let i=0;i<shadows.count;i++){
     shadows.getMatrixAt(i,pose);transform();shadows.setMatrixAt(i,pose)
    }
    shadows.instanceMatrix.needsUpdate=true
   }
  }
 }
}
