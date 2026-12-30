import * as T from 'three'
import { buildMuseum } from '../../museum/architecture.js'
import { gardens } from '../../museum/garden.js'
import { makeMaterials } from '../../museum/surfaces.js'
import { reflectingPool } from '../../museum/world.js'
import { reducedMuseum } from './mintaiReduced.ts'

// Local origin = vertical axis of the circular terrace at grade. The museum
// faces +Z. The parent places and rotates the whole parcel once in map space.
const courtyardLift = .1
const { abs, min, max, floor, hypot } = Math

function addPool(court:T.Group){
  const pool=reflectingPool(court)
  // Three culls by bounding sphere, which is quite loose for this elongated
  // pool. Test the rectangle in its own coordinate frame before drawing the
  // reflected city. The museum's world position and yaw can change freely.
  const view=new T.Frustum(), clip=new T.Matrix4()
  pool.geometry.computeBoundingBox()
  const bounds=pool.geometry.boundingBox!
  const reflect=pool.onBeforeRender
  pool.onBeforeRender=function(...args){
    const camera=args[2]
    clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(pool.matrixWorld)
    view.setFromProjectionMatrix(clip)
    if(view.intersectsBox(bounds))reflect.apply(this,args)
  }
  // The city may dispose geometry independently of the surrounding group.
  pool.geometry.addEventListener('dispose',()=>pool.getRenderTarget().dispose())
}

// Pack the static geometry only. Keep all positions at full precision to
// maintain the alignment of steps, thresholds and the thin gold lettering.
function pack(mesh:T.Mesh) {
  const geo = mesh.geometry as T.BufferGeometry
  const { normal, color } = geo.attributes
  if(normal){
    const values = new Int8Array(normal.array.length)
    for(let i=0;i<values.length;i++) values[i]=Math.round(normal.array[i]*127)
    geo.setAttribute('normal',new T.Int8BufferAttribute(values,3,true))
  }
  if(color){
    const values = new Uint8Array(color.array.length)
    for(let i=0;i<values.length;i++) values[i]=Math.round(min(1,max(0,color.array[i]))*255)
    geo.setAttribute('color',new T.Uint8BufferAttribute(values,3,true))
  }
  if(!(mesh.material as T.MeshLambertMaterial).map)geo.deleteAttribute('uv')
  geo.computeBoundingSphere()
}

export function mintai(level:0|1|2):T.Group{
  const root=new T.Group()
  root.name='中国闽台缘博物馆 · '+['近景','中景','远景'][level]
  root.userData.lod=level
  if(level===0){
    const mats=makeMaterials()
    const building=buildMuseum(root,mats)
    building.userData.heritagePart='mintai-body'
    // Only bring over the courtyard. Terrain, trees outside the plot,
    // lighting and camera all belong to the surrounding city.
    const court=gardens(root,mats,true)
    court.position.y=courtyardLift
    addPool(court)
  }else{
    reducedMuseum(root,level)
  }
  let triangles=0
  root.traverse(obj=>{
    if(!(obj instanceof T.Mesh))return
    pack(obj)
    triangles+=(obj.geometry.index?.count??obj.geometry.attributes.position.count)/3
  })
  root.userData.triangles=triangles
  return root
}

// Walkability uses the same measurements for all three meshes, so the ground
// never jumps when the camera crosses a detail boundary.
function frontCourt(x:number,z:number):number|null{
  if(x>71.5||z<88.5||z>208.7)return z<89.95&&x<=77.4?courtyardLift-.055:0
  // Reflecting pool, side canals, flowerbeds, urns, light poles and stele.
  if(x<10.35&&z>=105.9&&z<=182.1)return null
  if(x>=51.87&&x<=68.54&&z>94&&z<194)return null
  if(abs(x-13.24)<3.02&&abs(z-195.16)<3.02)return null
  if(x<9.93&&abs(z-206)<1.72)return null
  if((abs(x-13.28)<1.41||abs(x-39.54)<1.41)&&abs(z-144)<27.5&&abs(z-144-26*Math.round((z-144)/26))<1.41)return null
  if(x>41.64&&x<42.98&&z>=93.3&&z<=192.38&&hypot(x-42.31,z-94-8.14*Math.round((z-94)/8.14))<.67)return null
  if(abs(x-70)<.65&&abs(z-104-26*Math.round((z-104)/26))<.65&&z<=183)return null
  if(x<11.4&&z>197.3)return courtyardLift+.065
  if(x<51.76&&z>90.94&&z<197.06&&abs(z-92-26*Math.round((z-92)/26))<1.06)return courtyardLift+.05
  if(z>=92&&z<=196){
    if(x<12)return courtyardLift+.017
    if(x<40.6)return courtyardLift+.022
  }
  return courtyardLift-.028
}

export function mintaiSurface(x:number,z:number):number|null{
  const u=abs(x),v=abs(z)
  if(v>=89.95)return z>0?frontCourt(u,z):0
  if(u>77.4)return 0
  const pavement=courtyardLift-.055
  if(v>=86.7)return z>88.5?frontCourt(u,z):pavement
  if(z>0&&abs(u-19.35)<1.64&&abs(z-84.33)<1.62)return null
  if(v>=82.1&&u<=21.5&&(v>85.2||u>17.08))return .233

  // Forty-eight steps with two intermediate landings at 16-step intervals.
  if(u<=17.08&&v>=57){
    if(u>11.73)return null
    const step=v-57,flight=floor(step/9.4),offset=step-flight*9.4
    if(abs(u-7.26)<1.02&&abs(offset-3.68*Math.round(offset/3.68))<1.02&&offset<4.71)return null
    const index=flight*16+min(15,floor(offset/.46))
    return max(.233,(48-index)*7.82/48+(u<5.9?.026:0))
  }
  // Raised terrace, recessed doors, columns and railings.
  if(v>=36.88&&v<57&&u<(v<46.91?24.5:17.08)){
    if(u>16.15&&(v>46.03||u>23.45))return null
    if(abs(v-38.67)<.99&&(abs(u-5.56)<.91||abs(u-11.64)<.91))return null
    if(abs(u-8.3)<1.02&&(abs(v-48.4)<1.02||abs(v-54.51)<1.02))return null
    if(abs(u-7.26)<1.02&&v>56)return null
    return u<7.2?7.88:v<46.4?7.79:7.845
  }
  if(v<36.88)return u<=(v<22.6?56.27:v<33.58?57.95:64.71)?null:pavement
  if(v<60.48){
    const inner=v<46.91?24.5:18.02+(v-22)*.552-.46
    if(u>=inner&&u<=max(64.71,29.8+42.2*(v/64)**1.65+.46))return null
  }
  // Symmetric stairs at the two corners on each elevation. The gates are
  // closed and the central handrail leaves an open lane on each side.
  if(v>=60.48&&v<=64.89&&u>=40.65&&u<=50.98)return null
  if(v>64.89&&v<=82.78&&abs(u-45.7)<5.22){
    if(abs(u-45.7)>3.63||abs(u-45.7)<.38)return null
    const d=v-64.15
    if(d>18.158)return pavement
    const index=d<9.854?min(23,floor(d/.346)):min(47,floor((d-1.55)/.346))
    return (48-index)*9.95/48
  }
  if(v>=60.48&&v<64.6&&abs(v-61.9)<1.32){
    if(abs(u-50.6)<1.32||abs(u-57.1)<1.32||abs(u-63.6)<1.32||abs(u-68.5)<1.32)return null
  }
  if(u>17&&u<40.91&&v>=46.9&&v<80.87){
    // Grass beds leave two curved access paths around the foot of the stairs.
    const radius=hypot(u-16.9,v-80.67)
    return radius>14.95&&radius<21.12?courtyardLift+.082:null
  }
  if(u>51.14&&u<76.88&&v>=64.6&&v<80.61)return null
  return pavement
}
