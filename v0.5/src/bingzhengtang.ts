import * as T from 'three'
import type {Bounds,Pair} from './geometry'
import type {POI} from './explorerTypes'
import type {CarryPose} from './performer'
import {disposeDetail,type DetailBuildings,type DetailSite,type DetailSet,type DetailAsset} from './detailBuildings'
import catalog from './detailCatalog.json'

// 天后路 3 号. Projected shop centre, with the frontage parallel to Tianhou Rd.
// Local u runs right as seen from the street, d runs inwards from the open door.
// Set the frontage 1.25 m along the street to keep the existing lamp clear.
const x=-260.86,z=1939.98,yaw=-.306,c=Math.cos(yaw),s=Math.sin(yaw)
function world(u:number,d:number):Pair{
 return [x+c*u+s*(4.86-d),z-s*u+c*(4.86-d)]
}
const across=(px:number,pz:number)=>c*(px-x)-s*(pz-z)
const depth=(px:number,pz:number)=>4.86-s*(px-x)-c*(pz-z)
const door=world(0,-4.65),curb=5.8,edge=4.34,porch=1.12
export const bingzhengPoint:POI={
 id:'shop:lc-bingzhengtang',name:'秉正堂四果汤（天后宫店）',category:'美食',kind:'place',
 district:'鲤城区',town:'临江街道',x,z,door,searchTerms:'石花膏 天后路3号 秉正堂天后宫总店',
 description:'天后路 3 号，天后宫旁。沿中间过道走到柜台，按 F 或点「取四果汤」带走一杯。'
}
export const bingzhengStart={x:door[0],z:door[1],a:Math.PI+yaw}
export const bingzhengCounter=world(0,6.39)

// Light granite flags follow the slope down to the existing kerb. Extend the
// two sides below grade so a change in the terrain grid cannot expose a gap.
function approach(height:(u:number,d:number)=>number){
 const pos:number[]=[],rgb:number[]=[],index:number[]=[]
 const corners=[[0,0],[0,1],[1,1],[1,0]]
 const color=new T.Color()
 function slab(x0:number,x1:number,z0:number,z1:number,tint:number,drop=false){
  const first=pos.length/3
  for(const [a,b] of corners){
   const u=a?x1:x0,v=b?z1:z0
   pos.push(u,drop&&a?-.65:height(u,-v),v)
   color.setHex(tint).toArray(rgb,rgb.length)
  }
  index.push(first,first+1,first+2,first,first+2,first+3)
 }
 slab(-edge,edge,porch,curb,0x77726a)
 for(const u of [-edge,edge])slab(u,u,porch,curb,0x958b79,true)
 const palette=[0xbab1a2,0xc7bfae,0xbdb6a9,0xb8b1a6,0xc5bcae]
 for(let j=0;j<10;j++){
  const v=porch+(curb-porch)*j/10
  for(let i=0;i<10;i++){
   const start=-edge+(i-(j%2)*.5)*2*edge/9
   const left=Math.max(-edge,start),right=Math.min(edge,start+2*edge/9)
   if(right<=left)continue
   const p=pos.length
   slab(left+.005,right-.005,v+.005,v+(curb-porch)/10-.005,palette[(i*7+j*j+3*j)%5])
   for(let k=p+1;k<pos.length;k+=3)pos[k]+=.007
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 geo.setIndex(index);geo.computeVertexNormals()
 const mesh=new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))
 mesh.receiveShadow=true
 return mesh
}

// One transparent layer anchors the furniture without adding lights or shadow
// passes per stool. The top edge of the canvas is the back wall.
function contactShadows(){
 const sheet=document.createElement('canvas')
 sheet.width=sheet.height=512
 const ctx=sheet.getContext('2d')!
 ctx.scale(512/8.12,512/9.5);ctx.translate(4.06,9.5)
 function soft(u:number,d:number,w:number,l:number,alpha:number){
  ctx.save();ctx.translate(u,-d);ctx.scale(w,l)
  const fade=ctx.createRadialGradient(0,0,0,0,0,1)
  fade.addColorStop(0,'rgba(41,17,9,'+alpha+')');fade.addColorStop(1,'rgba(41,17,9,0)')
  ctx.fillStyle=fade;ctx.fillRect(-1,-1,2,2);ctx.restore()
 }
 for(const side of [-1,1]){
  soft(side*4,4.2,.56,9,.51)
  for(const d of [1.566,3.352,5.138]){
   const u=side*1.924
   soft(u,d,1.25,1.25,.62)
   for(const a of [-1,1])for(const b of [-1,1]){
    soft(u+.285*a,d+.638*b,.37,.36,.57)
    soft(u+.507*a,d+.364*b,.15,.15,.86)
   }
  }
 }
 soft(0,7.22,8.5,.77,.72)
 const mesh=new T.Mesh(new T.PlaneGeometry(8.12,9.5),new T.MeshBasicMaterial({
  map:new T.CanvasTexture(sheet),transparent:true,depthWrite:false
 }))
 mesh.position.set(0,.199,-4.75);mesh.rotation.x=-Math.PI/2
 return mesh
}

// Shared, synchronous fallback. One draw for the street-visible silhouette.
// A tiny counter stands in for the hall when viewed through glass at a distance.
function simpleMesh(proxy:boolean){
 const positions:number[]=[],colors:number[]=[],color=new T.Color()
 function box(x:number,y:number,z:number,w:number,h:number,d:number,tint:number,angle=0){
  const cube=new T.BoxGeometry(w,h,d).rotateZ(angle).translate(x,y,z)
  const p=cube.getAttribute('position'),n=cube.index!
  color.setHex(tint)
  for(let i=0;i<n.count;i++){
   const j=n.getX(i)
   positions.push(p.getX(j),p.getY(j),p.getZ(j))
   colors.push(color.r,color.g,color.b)
  }
  cube.dispose()
 }
 if(proxy){
  box(0,2,-4.85,8.6,4.5,9.7,0xb76346)
  box(0,1.7,.025,7.8,3.1,.06,0x633422)
  box(0,1.8,.08,5.9,2.75,.07,0xe3b17b)
  box(0,1.72,.13,1.74,2.98,.05,0x562f23)
  box(0,3.92,.16,8.35,1.13,.27,0x352a28)
  box(0,3.93,.32,2.2,.38,.08,0xeebd70)
  box(0,4.96,-.21,9.4,.72,1.76,0xad5533)
  for(const side of [-1,1]){
   box(side*2.33,5.48,-4.95,5.5,.27,10.2,0xc36642,-side*.46)
   box(side*4.26,3.28,.72,.39,1.72,.39,0xe04022)
   box(side*2.26,4.78,-4.84,3.73,1.04,9.64,0xa95338)
  }
  box(0,5.74,-4.82,3.49,.98,9.62,0xb35c3e)
 }else{
  box(0,1.86,-8.96,8,3.4,.08,0xca9769)
  box(0,.66,-7.51,7.92,1.02,.8,0x8a4024)
  box(0,1.16,-7.51,7.94,.08,.89,0xffe2ae)
  box(0,3.12,-7.62,7.95,1.28,.19,0xe7a85c)
  for(const side of [-1,1])for(const d of [1.566,3.352,5.138]){
   box(side*1.924,.89,-d,1.17,.14,.92,0x743724)
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 const m=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true}))
 m.name=proxy?'Silhouette':'HallPreview'
 return m
}

function modelAsset(layer:keyof typeof catalog.bingzhengtang):DetailAsset{
 const key=catalog.bingzhengtang[layer]
 return {key,async load(signal){
  const {loadLandmark}=await import('./landmarkModel')
  const model=await loadLandmark(key,signal)
  try{
   model.traverse(obj=>{
    if(!(obj instanceof T.Mesh))return
    if(!obj.geometry.attributes.color)throw Error('门店模型缺少顶点色 '+obj.name)
    const glass=obj.name==='Glass'
    obj.material.dispose()
    obj.material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:glass,
     opacity:glass?.14:1,depthWrite:!glass,forceSinglePass:true})
    obj.castShadow=obj.name==='House'
   })
   if(layer==='interior'){
    if(!model.getObjectByName('Cup'))throw Error('缺少取餐杯')
    model.add(contactShadows())
   }
   if(layer==='exterior')model.add(simpleMesh(false))
   return model
  }catch(error){disposeDetail(model);throw error}
 },light:shade}
}
function shade(template:T.Group,hour:number){
 const day=T.MathUtils.smoothstep(hour,5.6,7.3)*(1-T.MathUtils.smoothstep(hour,17.3,19.5))
 for(const child of template.children){
  if(!(child instanceof T.Mesh)||!child.name)continue
  if(child.name==='Cup'||child.name==='Glass')continue
  const lamp=child.name==='Lamps'||child.name==='Lanterns'
  child.material.color.setScalar(lamp?1.26-.24*day:child.name==='Hall'?.93+.09*day:.44+.62*day)
 }
}
const assets:DetailSet={
 proxy:{key:'bingzhengtang-proxy',local:true,load:()=>new T.Group().add(simpleMesh(true)),light:shade},
 street:modelAsset('street'),exterior:modelAsset('exterior'),interior:modelAsset('interior')
}

// A visual placement needs no new gameplay registrations. The benchmark uses
// the same factory and substitutes per-site cache keys for unique buildings.
export function shopVisual(id:string,cx:number,cz:number,level:number,angle:number):DetailSite{
 const root=new T.Group()
 root.name=id
 root.position.set(cx+4.86*Math.sin(angle),level,cz+4.86*Math.cos(angle))
 root.rotation.y=angle
 return {id,center:new T.Vector3(cx,level+2,cz),root,assets,changed(models){
  const preview=models.exterior?.getObjectByName('HallPreview')
  if(preview)preview.visible=!models.interior?.visible
 }}
}

export function bingzhengtang(stream:DetailBuildings,walls:Bounds,ground:(x:number,z:number)=>number|null){
 const hand=new T.Group()
 hand.visible=false
 const level=Math.max(...[-4,0,4].flatMap(u=>[0,4.8,9.5].map(d=>ground(...world(u,d))??0)))
 const lip=(u:number)=>(ground(...world(u,-curb))??level)-level+.043
 const left=lip(-edge),right=lip(edge)
 const slope=(u:number,d:number)=>T.MathUtils.lerp(.072,T.MathUtils.lerp(left,right,(u+edge)/(2*edge)),(-d-porch)/(curb-porch))
 const [lx,lz]=world(0,.82)
 const porchLight=new T.Vector3(lx,level+3.08,lz)
 const block=(u:number,d:number,w:number,l:number,h:number)=>walls.add(...world(u,d),w,l,-yaw,h)
 for(const side of [-1,1]){
  block(side*4.18,4.86,.4,9.76,4.5)
  block(side*2.55,0,3.43,.24,3.25)
  block(side*.9,.47,.14,.91,3.25)
  block(side*1.924,3.35,1.2,5.24,1.1)
 }
 block(0,9.6,8.6,.28,4.5)
 block(0,7.64,7.94,1.03,2.42)
 block(2.63,-.66,1.89,.65,1.62)
 block(-3.56,-.6,1.2,.62,1.12)
 block(4,-.65,.55,.55,1.12)
 // One continuous walkable floor for the player's body, feet and landing checks.
 function surface(px:number,pz:number,y:number|null){
  if(y===null||Math.abs(px-x)>8||Math.abs(pz-z)>12||y>level+.25)return y
  const u=Math.abs(across(px,pz)),d=depth(px,pz)
  if(u>edge||d< -curb||d>9.75)return y
  if(d< -porch)return level+slope(across(px,pz),d)+.007
  return level+(d>=0?.197:d>=-.33?.172:d>=-1.1&&u<.97?.091:.072)
 }
 function inside(px:number,pz:number){
  const d=depth(px,pz)
  return d>0&&d<9.6&&Math.abs(across(px,pz))<4.11
 }
 function nearby(px:number,pz:number){
  const d=depth(px,pz)
  return d>=-6&&d<9.6&&Math.abs(across(px,pz))<4.32
 }
 function atCounter(px:number,pz:number){
  const d=depth(px,pz)
  return d>=5.64&&d<=7.14&&Math.abs(across(px,pz))<3.8
 }
 function framing(px:number,pz:number){
  const d=depth(px,pz)
  return d<9.7&&Math.abs(across(px,pz))<4.24?T.MathUtils.smoothstep(d,-1.8,1.5):0
 }
 function streetView(px:number,pz:number,heading:number){
  const out=-depth(px,pz)
  if(out<=1||out>=12)return 0
  const smooth=T.MathUtils.smoothstep
  const view=smooth(-Math.cos(heading-yaw),.58,.98)*(1-smooth(Math.abs(across(px,pz)),2,5))
  return .195*view*smooth(out,1,4.35)*(1-smooth(out,5.3,12))
 }
 let carrying=false,pavement:ReturnType<typeof approach>|undefined
 const grip:CarryPose={model:hand,lift:.115,grip:new T.Vector3(-.048,.078,-.039),turn:0}
 hand.name='秉正堂 · 外带四果汤'
 hand.position.set(-.31,0,.32)
 const site=shopVisual(bingzhengPoint.id,x,z,level,yaw)
 const change=site.changed!
 site.contains=inside
 site.changed=models=>{
  change(models)
  const displayCup=models.interior?.getObjectByName('Cup')
  if(displayCup)displayCup.visible=!carrying
  if(models.exterior&&!pavement){
   pavement=approach(slope);site.root.add(pavement)
  }else if(!models.exterior&&pavement){
   pavement.removeFromParent();disposeDetail(pavement);pavement=undefined
  }
 }
 const view=stream.register(site)
 function take(){
  const cup=view.models.interior?.getObjectByName('Cup')
  if(!view.room||!(cup instanceof T.Mesh)||carrying)return false
  // The handheld cup owns only its own vertex-coloured mesh. Walking away
  // can now evict every shop resource, including the counter's original cup.
  const held=new T.Mesh(cup.geometry.clone(),cup.material.clone())
  held.rotation.y=.5;held.scale.setScalar(1.42)
  hand.add(held)
  cup.visible=false;carrying=true
  return true
 }
 function putAway(){
  if(!carrying)return
  carrying=hand.visible=false
  hand.removeFromParent();disposeDetail(hand);hand.clear()
  const cup=view.models.interior?.getObjectByName('Cup')
  if(cup)cup.visible=true
 }
 function pose(enabled:boolean){
  hand.visible=carrying&&enabled
  return hand.visible?grip:undefined
 }
 return {surface,inside,nearby,atCounter,framing,streetView,take,putAway,pose,porchLight,
  get carrying(){return carrying},
  status(px:number,pz:number){
   return {ready:view.room,inside:inside(px,pz),atCounter:atCounter(px,pz),carrying,held:hand.visible&&carrying,
    u:across(px,pz),depth:depth(px,pz),level,visible:!!view.visible,far:view.visible==='street'||view.visible==='proxy',
    lod:view.visible??'off',resident:Object.keys(view.models),cupOnCounter:view.models.interior?.getObjectByName('Cup')?.visible??false}
  }}
}
