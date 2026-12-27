import * as T from 'three'
import {displayLauncher} from '../props/models'
import {displayShow} from '../props/show'
import {buildCar,displayBike} from './vehicles/models'
import {carSpec} from './garage'
import type {Product} from './catalog'

// An offline studio panorama. The narrow horizon, overhead strip lights and
// amber sunset are reflected in the paintwork, not drawn onto the background.
function studio(){
 const w=512,h=w/2,pixels=new Uint16Array(w*h*4)
 const half=T.DataUtils.toHalfFloat
 for(let y=0;y<h;y++){
  const v=Math.sin(Math.PI*((y+.5)/h-.5)),sky=Math.max(0,v)
  const band=(at:number,width:number)=>Math.max(0,1-Math.abs(v-at)/width)
  for(let x=0;x<w;x++){
   const a=((x+.5)/w-.5)*Math.PI*2
   const glow=band(.075,.21)*(1.3+2.7*Math.max(0,Math.cos(a+2.45))**8)
   const strip=(v>.48&&v<.64&&Math.sin(3*a)>.15?3.6:0)
    +(v>.16&&v<.23&&Math.cos(2*a+1)>.25?4.5:0)
    +(v>.93?1.8:0)
   const i=4*(x+y*w)
   pixels[i]=half(.034+sky*.42+glow+strip*.92)
   pixels[i+1]=half(.034+sky*.58+glow*.42+strip)
   pixels[i+2]=half(.056+sky*.86+glow*.16+strip*1.10)
   pixels[i+3]=half(1)
  }
 }
 const map=new T.DataTexture(pixels,w,h,T.RGBAFormat,T.HalfFloatType)
 map.mapping=T.EquirectangularReflectionMapping
 map.magFilter=map.minFilter=T.LinearFilter
 map.needsUpdate=true
 return map
}

// Sample each rigid model only once. A rotated bounding box leaves large gaps
// above a sloping bonnet and can also miss the nose under perspective.
function prepare(root:T.Group,car:boolean){
 const points:number[]=[],v=new T.Vector3(),bounds=new T.Box3()
 const matrix=new T.Matrix4()
 root.updateMatrixWorld(true)
 root.traverseVisible(o=>{
  if(!(o instanceof T.Mesh))return
  const paint=o.material
  if(car&&paint instanceof T.MeshStandardMaterial){
   if(paint.name==='日间灯')paint.emissiveIntensity=2.5
   if(paint.name==='制动灯带')paint.emissiveIntensity=1.15
   if(paint.name==='隔热玻璃'){paint.opacity=.75;paint.roughness=.16}
   if(paint.name==='珍珠车漆'){paint.roughness=.235;paint.metalness=.39}
  }
  const pos=o.geometry.getAttribute('position')
  for(let i=0;i<(o instanceof T.InstancedMesh?o.count:1);i++){
   if(o instanceof T.InstancedMesh){o.getMatrixAt(i,matrix);matrix.premultiply(o.matrixWorld)}
   else matrix.copy(o.matrixWorld)
   for(let n=0;n<pos.count;n++){
    v.fromBufferAttribute(pos,n).applyMatrix4(matrix)
    bounds.expandByPoint(v)
    points.push(v.x,v.y,v.z)
   }
  }
 })
 const size=bounds.getSize(new T.Vector3())
 return {root,points:new Float32Array(points),center:bounds.getCenter(new T.Vector3()),size,persistent:car}
}
type Display=ReturnType<typeof prepare>&{setRoof?:(closed:boolean)=>void}
const frontView=.91

function frameModel(camera:T.PerspectiveCamera,model:Display,p:Product,turn:number,aspect:number,stage:boolean){
 const {center,size,points}=model
 const car=p.kind==='car',show=p.kind==='show',skin=p.kind==='skin'
 const a=turn+(car ? frontView : show ? 2.85 : skin ? 1.9 : 1.13)
 const elevation=p.id==='nanfeng' ? .27 : p.id==='taohai' ? .16 : car ? .12 : show ? .28 : skin ? .19 : .24
 const distance=Math.max(size.x,size.y,size.z,.1)*(car?1.85:3.6)
 camera.position.set(Math.sin(a),elevation,Math.cos(a)).multiplyScalar(distance).add(center)
 camera.lookAt(center)
 camera.updateMatrixWorld()
 const e=camera.matrixWorldInverse.elements
 let left=Infinity,right=-Infinity,top=-Infinity,bottom=Infinity
 for(let i=0;i<points.length;i+=3){
  const x=points[i],y=points[i+1],z=points[i+2]
  const depth=-(e[2]*x+e[6]*y+e[10]*z+e[14])
  const u=(e[0]*x+e[4]*y+e[8]*z+e[12])/depth
  const v=(e[1]*x+e[5]*y+e[9]*z+e[13])/depth
  left=Math.min(left,u);right=Math.max(right,u);bottom=Math.min(bottom,v);top=Math.max(top,v)
 }
 const near=camera.near
 const width=car ? (stage ? .91 : .90) : show ? .85 : .87
 const height=car ? (stage ? .79 : .76) : show ? .80 : .82
 const h=near*Math.max((right-left)/(aspect*width),(top-bottom)/height,.001)
 const w=h*aspect
 const x=(left+right)*near*.5,y=(top+bottom)*near*.5+h*(car ? .043 : show ? .04 : 0)
 // Off-axis projection centres the silhouette without stretching the model.
 camera.projectionMatrix.makePerspective(x-w/2,x+w/2,y+h/2,y-h/2,near,camera.far)
 camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
}

// Project the footprint onto the same transparent bitmap as the vehicle.
// Contact patches stay under each tyre as the viewer orbits the model.
function shadow(ctx:CanvasRenderingContext2D,camera:T.PerspectiveCamera,p:Product){
 if(p.kind!=='car'&&p.kind!=='bike')return
 const {width,height}=ctx.canvas
 function ground(x:number,z:number){
  const v=new T.Vector3(x,0,z).project(camera)
  return {x:(v.x+1)*width/2,y:(1-v.y)*height/2}
 }
 function patch(x:number,z:number,w:number,d:number,alpha:number){
  const a=ground(x,z),b=ground(x+w,z),c=ground(x,z+d)
  ctx.save()
  ctx.setTransform(b.x-a.x,b.y-a.y,c.x-a.x,c.y-a.y,a.x,a.y)
  const g=ctx.createRadialGradient(0,0,0,0,0,1)
  g.addColorStop(0,'#0c0711');g.addColorStop(.48,'#0c0711bf');g.addColorStop(1,'#0c071100')
  ctx.fillStyle=g;ctx.globalAlpha=alpha
  ctx.fillRect(-1,-1,2,2)
  ctx.restore()
 }
 if(p.kind==='car'){
  const {halfLength,track,front,rear}=carSpec(p.id)!
  patch(0,0,1.6,halfLength*1.25,.56)
  patch(0,0,1.18,halfLength*1.02,.83)
  for(const s of [-1,1])for(const z of [front,rear])patch(track*s,z,.24,.39,.92)
 }else{
  patch(0,0,.55,1.15,.52)
  for(const s of [-1,1])patch(0,.565*s,.15,.22,.82)
 }
}

// A single, lazy showroom renderer. Cached thumbnails are bitmaps, not extra WebGL contexts.
export function showcase(){
 const cache=new Map<string,HTMLCanvasElement>()
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(36,1,.01,150)
 const sun=new T.DirectionalLight(0xfff0d8,2.6),rim=new T.DirectionalLight(0xff8b46,3.4)
 const fill=new T.DirectionalLight(0xbddaff,1.45),ambient=new T.HemisphereLight(0xe7efff,0xffd2be,1.32)
 sun.position.set(1.6,4.2,4.6);rim.position.set(-4,2,-3);fill.position.set(4,1,-2.1)
 scene.add(sun,rim,fill,ambient)
 let renderer:T.WebGLRenderer|undefined,active:Product|undefined,view:HTMLCanvasElement|undefined
 const cars=new Map<string,Display>()
 let current:Display|undefined,angle=0,pointer=-1,x=0,dirty=true,last=0,broken=false
 let closed=false
 let queue:{p:Product,c:HTMLCanvasElement}[]=[]
 function model(p:Product){
  if(p.kind==='car'){
   if(!cars.has(p.id)){
    const {root,setRoof}=buildCar(carSpec(p.id)!)
    cars.set(p.id,{...prepare(root,true),setRoof})
   }
   return cars.get(p.id)!
  }
  return prepare(p.kind==='skin'?displayLauncher(p.id):p.kind==='show'?displayShow(p.id):displayBike(p.id),false)
 }
 function release(m:Display){
  if(m.persistent)return
  m.root.removeFromParent()
  m.root.traverse(o=>{
   if(o instanceof T.InstancedMesh)o.dispose()
   if(o instanceof T.Mesh)o.geometry.dispose()
  })
 }
 function draw(c:HTMLCanvasElement,p:Product,m:Display,turn:number){
  renderer??=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'})
  const car=p.kind==='car'
  if(car&&!scene.environment&&renderer.extensions.has('EXT_color_buffer_float'))scene.environment=studio()
  scene.environmentIntensity=.84
  renderer.toneMapping=car?T.NeutralToneMapping:T.NoToneMapping
  rim.intensity=car?3.4:1.55
  ambient.intensity=car&&scene.environment ? .68 : 1.42
  frameModel(camera,m,p,turn,c.width/c.height,c===view)
  // Thumbnails always show the open car, independent of the current inspection.
  m.setRoof?.(c===view&&closed)
  if(renderer.domElement.width!==c.width||renderer.domElement.height!==c.height)renderer.setSize(c.width,c.height,false)
  scene.add(m.root)
  renderer.render(scene,camera)
  const ctx=c.getContext('2d')!
  ctx.clearRect(0,0,c.width,c.height)
  shadow(ctx,camera,p)
  ctx.drawImage(renderer.domElement,0,0)
  scene.remove(m.root)
 }
 function card(p:Product,c:HTMLCanvasElement){
  c.style.objectFit='contain'
  const saved=cache.get(p.id)
  if(saved&&saved.width===c.width&&saved.height===c.height)c.getContext('2d')!.drawImage(saved,0,0)
  else queue.push({p,c})
 }
 function select(p:Product,c:HTMLCanvasElement){
  if(active!==p){if(current)release(current);current=undefined}
  dirty=true;active=p;view=c;pointer=-1;closed=false;angle=0
  c.onpointerdown=e=>{
   if(pointer!==-1||e.button!==0)return
   pointer=e.pointerId;x=e.clientX;c.setPointerCapture(pointer)
  }
  c.onpointermove=e=>{
   if(e.pointerId!==pointer)return
   angle+=(e.clientX-x)*.018;x=e.clientX;dirty=true
  }
  c.onlostpointercapture=c.onpointercancel=e=>{if(e.pointerId===pointer)pointer=-1}
  c.onkeydown=e=>{
   if(['ArrowLeft','ArrowRight'].includes(e.key)){
    e.preventDefault();e.stopPropagation()
    angle+=e.key==='ArrowRight' ? .25 : -.25;dirty=true
   }
  }
 }
 function frame(now:number){
  if(broken)return
  try{
   if(active&&view&&view.isConnected){
    const w=Math.round(view.clientWidth*1.65),h=Math.round(view.clientHeight*1.65)
    if(w>0&&h>0&&(w!==view.width||h!==view.height)){view.width=w;view.height=h;dirty=true}
    if(w&&h&&dirty){
     current??=model(active);draw(view,active,current,angle);dirty=false
     return
    }
   }
   if(!queue.length||now-last<12)return
   last=now
   const {p,c}=queue.shift()!
   const m=model(p)
   draw(c,p,m,0);release(m);cache.set(p.id,c)
  }catch(err){
   broken=true
   console.warn('商品预览不可用',err)
   if(view)view.replaceWith(document.createTextNode('当前设备无法显示三维预览'))
  }
 }
 function clear(){
  queue=[];active=undefined;view=undefined;pointer=-1
  if(current)release(current)
  current=undefined
 }
 return {card,select,frame,clear,resetQueue(){queue=[]},
  roof(value:boolean){closed=value;dirty=true},
  rear(value:boolean){angle=value?Math.PI-2*frontView:0;dirty=true}
 }
}
