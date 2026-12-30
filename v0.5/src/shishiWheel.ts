import * as T from 'three'
import type {Pen} from './geometry'

// Keep these measurements together with axis, radius and cars in motian.py.
// The six colours repeat seven times. The speed is a scene setting.
const axis=68,radius=41.67,count=42,period=18*60_000
const colours=[0xcf3345,0xff8d24,0xffcf38,0x2aa9a1,0x42a0cb,0x805cb4]
const tau=Math.PI*2

/** A connected steel silhouette remains on the skyline when the GLB streams out. */
export function wheelOutline(q:Pen){
 const point=(j:number):[number,number,number]=>[radius*Math.sin(tau*j/count),axis+radius*Math.cos(tau*j/count),0]
 for(let j=0;j<count;j++){
  const p=point(j)
  q.line(p,point(j+1),.68,0x23539b,5)
  q.ball(p[0],p[1]-1.92,0,1.28,1.23,1.27,colours[j%6])
  if(j%3===0)q.line([0,axis,0],p,.227,0x6589ae,5)
 }
 for(const s of [-1,1])for(const k of [-1,1]){
  q.line([s*26.881,22.5,k*15.171],[0,axis,5.79*k],1.19,0xe0772d,7)
 }
}

export function animateWheel(model:T.Group){
 // Resolve the prototype's complete local transform before separating it
 // from the rim. gltfpack may have compensated quantization in a parent node.
 model.updateWorldMatrix(true,true)
 const inverse=model.matrixWorld.clone().invert()
 const templates:T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>[]=[]
 model.traverse(node=>{
  if(node instanceof T.Mesh&&node.material instanceof T.MeshStandardMaterial&&/^podRide/.test(node.material.name)){
   templates.push(node as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>)
  }
 })
 const pieces=templates.map(node=>{
  const matrix=inverse.clone().multiply(node.matrixWorld)
  const instances=new T.InstancedMesh(node.geometry,node.material,count)
  instances.name=node.material.name
  instances.castShadow=node.castShadow
  instances.receiveShadow=node.receiveShadow
  instances.instanceMatrix.setUsage(T.DynamicDrawUsage)
  instances.boundingSphere=new T.Sphere(new T.Vector3(0,axis,0),radius+4.5)
  if(/^podRidePaint/.test(node.material.name)){
   node.material.color.setHex(0xffffff)
   for(let i=0;i<count;i++)instances.setColorAt(i,new T.Color(colours[i%colours.length]))
  }
  node.removeFromParent()
  return {instances,matrix}
 })
 const rotor=new T.Group()
 rotor.position.y=axis
 const contents=[...model.children]
 model.add(rotor)
 for(const node of contents)rotor.attach(node)
 for(const {instances} of pieces)model.add(instances)
 const translation=new T.Matrix4(),result=new T.Matrix4()
 const step=(now:number)=>{
  // Reuse one phase across LOD replacements and re-entry. Only the steel
  // assembly rotates. The suspended cabins translate about their pins.
  const phase=(now%period)/period*tau
  rotor.rotation.z=-phase
  for(let i=0;i<count;i++){
   const a=phase+tau*i/count
   translation.makeTranslation(radius*Math.sin(a),radius*(Math.cos(a)-1),0)
   for(const {instances,matrix} of pieces)instances.setMatrixAt(i,result.multiplyMatrices(translation,matrix))
  }
  for(const {instances} of pieces)instances.instanceMatrix.needsUpdate=true
 }
 step(performance.now())
 return {step,dispose(){for(const {instances} of pieces)instances.dispose()}}
}
