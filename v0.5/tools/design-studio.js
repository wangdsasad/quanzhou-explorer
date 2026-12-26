import * as T from 'three'
import {Pen,Bounds,labels,solid,soft,glow,random} from '../src/geometry'
import {prepareArt} from '../src/art'
import {shopGlass} from '../src/storefront'
import {windows} from '../src/junction/materials'
import {house,floors,tree,shrub} from '../src/city'
import {arcadePlans} from '../src/arcadePlan'
import {planShops} from '../src/shopPlan'
import {frontage} from '../src/street'
import {avenue} from '../src/streetscape/trees'
import {pot,bed,bananaBed,cascading} from '../src/streetscape/gardens'
import * as kit from '../src/west100/index'
import {designs} from '../src/west100/houses'
import {clockTower} from '../src/belfry'
import {monastery} from '../src/landmarks'
import {mintai} from '../src/mintai'
import {quanzhouMuseum} from '../src/quanzhouMuseum'
import {lakePavilion} from '../src/lakePavilion'
import {luoyang} from '../src/luoyang'
import * as fz from '../expansion/fz/models'
import * as lc from '../expansion/lc/models'
import * as jn from '../expansion/jn/models'
import * as js from '../expansion/js/models'
import fzPlaces from '../expansion/fz/places.json'
import lcPlaces from '../expansion/lc/places.json'
import jnPlaces from '../expansion/jn/places.json'
import jsPlaces from '../expansion/js/places.json'
import data from '../public/west.json'

const samples=new Map()
function model(id,make,az=.38,height=.32){samples.set(id,{make,az,height})}
function draw(fn){
 const p=new Pen()
 fn(p)
 return p.finish()
}
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
renderer.setSize(960,600)
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFSoftShadowMap
const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,5000)
const light=new T.DirectionalLight(0xfff1d9,2.43)
light.castShadow=true
light.shadow.mapSize.set(1536,1536)
light.shadow.bias=-.0003
scene.background=new T.Color(0xf3f1e8)
const ground=new T.Mesh(new T.PlaneGeometry(5000,5000),new T.ShadowMaterial({opacity:.17}))
ground.receiveShadow=true
ground.rotation.x=-Math.PI/2
scene.add(ground,light,light.target,new T.HemisphereLight(0xfffaff,0xe7d9c4,1.95))
export async function prepare(){
 await prepareArt()
 labels.emissive.setHex(0xffcf86);labels.emissiveMap=labels.map;labels.emissiveIntensity=.14
 shopGlass.emissiveIntensity=.19
 windows.emissiveIntensity=.11
 solid.emissive.setHex(0x170e06);solid.emissiveIntensity=.2
 const rows=arcadePlans(data),ordinary=new Map(data.houses.filter(v=>v[5]<100).map((h,i)=>[h,data.seedIds[i]??i]))
 const shops=planShops(rows,ordinary)
 for(let kind=1;kind<=5;kind++){
  const [h,id]=[...ordinary].find(([h,i])=>h[5]===kind&&h[2]>6.5&&h[3]<14&&floors(h,i)===[0,2,3,3,4,1][kind])
  model('kind-'+kind,()=>draw(p=>house(p,[0,0,h[2],h[3],0,kind],id,2,shops.get(h))),.38,.29)
 }
 for(const [h,row] of rows){
  const code=row.front.code
  const create=sample=>draw(p=>frontage(p,{...row,house:[0,0,h[2],h[3],0,h[5]]},shops.get(h),2,sample))
  model(code,()=>create(undefined),.26,.255)
  if(designs[code])model('pilot-'+code,()=>create(kit),.28,.285)
 }
 for(const kind of ['banyan','plumeria','almond'])model(kind,()=>draw(p=>avenue(p,{x:0,z:0,s:1,seed:1123,kind},2)),kind==='banyan'?1.02:.31,.23)
 model('tree',()=>draw(p=>tree(p,0,0,1,random(13))),.37,.23)
 model('shrub',()=>draw(p=>shrub(p,0,.39,0,1.25,.83,random(321),17)))
 for(const kind of ['fern','blossom','sansevieria'])model(kind,()=>draw(p=>pot(p,0,0,0,1,kind,43)))
 model('bed',()=>draw(p=>bed(p,2.92,491)),.48,.37)
 model('banana',()=>draw(p=>bananaBed(p,115)),.44,.29)
 model('cascade',()=>draw(p=>{
  p.box(0,1.02,0,1.5,.37,.45,0x934e38)
  cascading(p,0,1.26,.15,.95,84)
 }))
 model('clock',()=>{const g=new T.Group();clockTower(g,new Bounds())(10.14);return g},.26,.22)
 model('temple',()=>{const g=new T.Group();monastery(g,data,new Bounds());return g},.17,.79)
 for(const [id,build] of Object.entries({mintai,quanzhouMuseum,lakePavilion,luoyang}))model(id,()=>build(0),id==='luoyang'?1.09:.48,.57)
 for(const [fn,places] of [[fz,fzPlaces],[lc,lcPlaces],[jn,jnPlaces],[js,jsPlaces]]){
  for(const {id} of places)model(id,()=>fn.build(id,0),.48,.66)
 }
 return [...samples.keys()]
}
export function render(id){
 const {make,az,height}=samples.get(id),group=make()
 group.updateMatrixWorld(true)
 const area=new T.Box3(),dir=new T.Vector3(Math.sin(az),height,Math.cos(az)).normalize()
 camera.position.copy(dir).multiplyScalar(1800)
 camera.lookAt(0,0,0)
 camera.updateMatrixWorld()
 const v=new T.Vector3(),mat=new T.Matrix4(),box=new T.Box3()
 group.traverseVisible(o=>{
  if(!o.isMesh||o.material===glow||o.material===soft)return
  const pos=o.geometry.attributes.position
  mat.multiplyMatrices(camera.matrixWorldInverse,o.matrixWorld)
  for(let k=0;k<pos.count;k++)area.expandByPoint(v.fromBufferAttribute(pos,k).applyMatrix4(mat))
  box.expandByObject(o)
  if(!o.material.transparent&&o.material!==labels)o.castShadow=true
  o.receiveShadow=true
 })
 const center=area.getCenter(new T.Vector3()),size=area.getSize(new T.Vector3())
 const half=Math.max(size.y,size.x/1.6)*.585
 if(!(half>0&&half<2000))throw Error('Missing geometry for '+id)
 camera.left=center.x-half*1.6;camera.right=center.x+half*1.6
 camera.top=center.y+half;camera.bottom=center.y-half;camera.updateProjectionMatrix()
 const dist=box.getSize(new T.Vector3()).length(),target=box.getCenter(new T.Vector3())
 light.position.set(.59,1,.73).multiplyScalar(dist).add(target)
 light.target.position.copy(target)
 const shadow=light.shadow.camera
 shadow.left=shadow.bottom=-dist*.68;shadow.right=shadow.top=dist*.68
 shadow.near=dist*.05;shadow.far=dist*3.2;shadow.updateProjectionMatrix()
 light.shadow.normalBias=dist*.0006
 ground.position.set(target.x,Math.min(-.013,box.min.y-.008),target.z)
 scene.add(group)
 renderer.render(scene,camera)
 const uri=renderer.domElement.toDataURL('image/jpeg',.93)
 scene.remove(group)
 group.traverse(o=>{if(o.isMesh)o.geometry.dispose()})
 return uri
}
