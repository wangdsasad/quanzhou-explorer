import * as T from 'three'
import {trafficCar,paints,CAR_SHAPES} from './cars'
import {scooterGeometry} from './scooters/colors.js'
import {capacity,type Vehicle} from './flow'

// Simulation and collision tests use local road levels in both editions.
// Only the scene knows whether to add a terrain surface below those levels.
export type TrafficGround='flat'|{
 height:(x:number,z:number)=>number
 orient:(pose:T.Matrix4,x:number,z:number,yaw:number)=>void
}

// One atlas of fixed meshes, indexed by body + LOD. Every instance reuses its
// position and normal buffers. Only transforms and car paints change in motion.
export function trafficRenderer(scene:T.Scene,surface:TrafficGround){
 const lamps={value:0}
 const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 // Part 0 is fixed trim, 1 paint, 2 headlamp and 3 tail lamp. The night switch
 // applies to the entire batch. It never allocates lights or shadow maps.
 material.onBeforeCompile=shader=>{
  shader.uniforms.lampsOn=lamps
  shader.vertexShader='attribute float part; varying float lampLens;\n'+shader.vertexShader.replace('#include <color_vertex>',`
    #include <color_vertex>
    if (part != 1.0) vColor.xyz = color.xyz;
    lampLens = part;
  `)
  shader.fragmentShader='uniform float lampsOn; varying float lampLens;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',`
    #include <emissivemap_fragment>
    if (lampLens > 1.5)
     totalEmissiveRadiance += lampsOn * (lampLens < 2.5 ? vec3(1.7,1.41,.81) : vec3(.96,.022,.008));
  `)
 }
 const models:T.BufferGeometry[]=[]
 for(let body=0;body<CAR_SHAPES+10;body++)for(let lod=0;lod<3;lod++){
  const i=body-CAR_SHAPES
  const g=i<0?trafficCar(body,-1,false,lod):scooterGeometry(i>5?1:i,i>5?i-6:4,lod)
  models.push(g)
 }
 const counts=models.map(g=>g.attributes.position.count)
 const batch=new T.BatchedMesh(capacity,counts.reduce((a,b)=>a+b),0,material)
 batch.name='街头车流'
 batch.frustumCulled=batch.perObjectFrustumCulled=batch.sortObjects=false
 const ids=models.map(g=>batch.addGeometry(g))
 const slots=Array.from({length:capacity},()=>batch.addInstance(0))
 const colors=paints.map(rgb=>new T.Color(rgb))
 const white=new T.Color(0xffffff)
 const previous=new Int16Array(capacity).fill(-1)
 for(const id of slots)batch.setVisibleAt(id,false)
 const fog=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2)
 const shadow=new T.MeshBasicMaterial({transparent:true,depthWrite:false,opacity:.37,color:0x0b1017})
 const alpha=new Uint8Array(32*32*4)
 for(let i=0;i<1024;i++){
  const r=((i%32-15.5)/16)**4+((Math.floor(i/32)-15.5)/16)**4
  alpha.fill(255,4*i,4*i+3);alpha[4*i+3]=255*Math.max(0,1-r)**2
 }
 shadow.map=new T.DataTexture(alpha,32,32)
 shadow.map.magFilter=shadow.map.minFilter=T.LinearFilter;shadow.map.needsUpdate=true
 const shadows=new T.InstancedMesh(fog,shadow,capacity)
 shadows.instanceMatrix.setUsage(T.DynamicDrawUsage)
 shadows.frustumCulled=false;shadows.name='车底接触影'
 scene.add(batch,shadows)
 const m=new T.Matrix4(),scale=new T.Vector3()
 const clip=new T.Frustum(),ball=new T.Sphere()
 let last=0,triangles=0
 function hide(){batch.visible=shadows.visible=false;triangles=0}
 function draw(vehicles:Vehicle[],camera:T.Camera,night:boolean,low:boolean){
  lamps.value=night?1:0
  camera.updateMatrixWorld()
  clip.setFromProjectionMatrix(m.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
  const eye=camera.position,near=low?7:13,mid=low?27:47
  let shown=0,ground=0
  triangles=0
  for(const a of vehicles){
   const d2=(a.x-eye.x)**2+(a.z-eye.z)**2
   const close=near+(a.lod===0?1.5:0),far=mid+(a.lod===1?4:0)
   a.lod=d2<close**2?0:d2<far**2?1:2
   // Cull in the same world space as the camera, even across a steep slope.
   const y=a.y+(surface==='flat'?0:surface.height(a.x,a.z))
   ball.center.set(a.x,y+.85,a.z);ball.radius=a.car?2.75:1.48
   if(!clip.intersectsSphere(ball))continue
   const mesh=a.car?a.shape:CAR_SHAPES+(a.shape===1&&a.paint!==4?6+a.paint:a.shape)
   const gi=mesh*3+a.lod,id=slots[shown]
   // Three r180 caches draw ranges when per-object sorting and culling are
   // off. Changing only a geometry ID does not invalidate that cache.
   if(batch.getGeometryIdAt(id)!==ids[gi]){
    batch.setVisibleAt(id,false)
    batch.setGeometryIdAt(id,ids[gi])
   }
   batch.setVisibleAt(id,true)
   const paint=a.car?a.paint:paints.length
   if(previous[shown]!==paint){
    batch.setColorAt(id,a.car?colors[paint]:white)
    previous[shown]=paint
   }
   if(surface==='flat')m.makeRotationY(a.yaw)
   else surface.orient(m,a.x,a.z,a.yaw)
   m.setPosition(a.x,y,a.z)
   batch.setMatrixAt(id,m);shown++
   triangles+=counts[gi]/3
   if(a.lod<2){
    m.scale(scale.set(a.car?2.22:1,1,a.car?5.02:2.28))
    m.setPosition(a.x,y+.031,a.z)
    shadows.setMatrixAt(ground++,m)
   }
  }
  for(let i=shown;i<last;i++)batch.setVisibleAt(slots[i],false)
  last=shown;batch.visible=shown>0;shadows.visible=ground>0
  shadows.count=ground
  if(ground)shadows.instanceMatrix.needsUpdate=true
 }
 return {hide,draw,get visible(){return batch.visible?last:0},get triangles(){return triangles+(shadows.visible?shadows.count*2:0)}}
}
