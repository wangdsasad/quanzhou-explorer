import * as T from 'three'
import type {Bounds} from './geometry'
import type {CarryPose} from './performer'
import {foodAt,foodSites,type FoodSite} from './foodSites'
import {disposeDetail,type DetailAsset,type DetailBuildings,type DetailSet} from './detailBuildings'
import {bingzhengtang} from './bingzhengtang'
import catalog from './detailCatalog.json'

const D=8.36
function template(key:string):DetailAsset{
 return {key,async load(signal){
  const {loadLandmark}=await import('./landmarkModel')
  const group=await loadLandmark(key,signal)
  try{
   group.traverse(o=>{
    if(!(o instanceof T.Mesh))return
    const glass=o.name==='Glass'
    o.material.dispose()
    o.material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:glass,
     opacity:glass?.155:1,depthWrite:!glass,forceSinglePass:true})
    o.castShadow=o.name==='Body'&&!key.startsWith('qz-hall-')
    if(o.name==='Parcel')o.position.set(0,1.217,-6.579)
   })
   return group
  }catch(error){disposeDetail(group);throw error}
 },light(group,hour){
  const day=T.MathUtils.smoothstep(hour,5.6,7.3)*(1-T.MathUtils.smoothstep(hour,17.3,19.5))
  for(const o of group.children)if(o instanceof T.Mesh){
   const bright=o.name==='Light'?1.38-.37*day:o.name==='Letters'?1.09:
    key.startsWith('qz-hall-')?.86+.16*day:.41+.61*day
   o.material.color.setScalar(bright)
  }
 }}
}
function assets(t:FoodSite):DetailSet{
 const keys=catalog[t.id as keyof typeof catalog]
 return {
  proxy:{key:'food-silhouette',local:true,load(){
   const geo=new T.BoxGeometry(1,1,1).translate(0,.5,-.5)
   const m=new T.Mesh(geo,new T.MeshBasicMaterial({color:0xb99e80}))
   return new T.Group().add(m)
  }},
  exterior:template(keys.exterior),street:template(keys.street),interior:template(keys.interior)
 }
}

// Paint dish and shop labels only when the room is loaded. Shared hall meshes
// never acquire per-store canvas textures or pickup state.
function printLabel(t:FoodSite,pack:boolean){
 const sheet=document.createElement('canvas')
 sheet.width=512;sheet.height=224
 const ctx=sheet.getContext('2d')!
 const main=t.hall==='seafood'?'#174b47':t.hall==='steam'?'#793918':'#941e17'
 ctx.fillStyle=main;ctx.fillRect(0,0,512,224)
 ctx.lineWidth=4;ctx.strokeStyle='#efcb80';ctx.strokeRect(9,9,494,206)
 ctx.fillStyle='#f4d090';ctx.textAlign='center';ctx.textBaseline='middle'
 ctx.font='600 40px "Microsoft YaHei",sans-serif';ctx.fillText(t.name,256,59,440)
 ctx.fillStyle='#fff1c2';ctx.font='bold 83px KaiTi,serif';ctx.fillText(t.dish,256,146,439)
 const texture=new T.CanvasTexture(sheet);texture.colorSpace=T.SRGBColorSpace
 const label=new T.Mesh(new T.PlaneGeometry(pack?.139:1.15,pack?.061:.515),
  new T.MeshBasicMaterial({map:texture,side:T.DoubleSide}))
 if(pack){
  label.position.set(0,.069,t.hall==='gifts'||t.hall==='banquet'?.135:t.hall==='steam'?.109:.126)
 }else label.position.set(-1.21,2.6,-7.699)
 return label
}
function pavement(t:FoodSite,level:number,floor:(x:number,z:number)=>number|null){
 const span=t.half,outer=Math.abs(t.d(...t.poi.door))+.34
 const lip=(u:number)=>(floor(...t.at(u,-outer))??level)-level+.035
 const left=lip(-span),right=lip(span)
 const height=(u:number,d:number)=>.184+(T.MathUtils.lerp(left,right,(u+span)/(span*2))-.184)*T.MathUtils.clamp(-d/outer,0,1)
 function build(){
  const pos:number[]=[],color:number[]=[],index:number[]=[],c=new T.Color()
  function slab(lo:number,hi:number,v:number,w:number,co:number,y:number){
   const n=pos.length/3
   for(const [u,f]of [[lo,v],[hi,v],[hi,w],[lo,w]]){
    pos.push(u,height(u,-f)+y,f);c.setHex(co).toArray(color,color.length)
   }
   index.push(n,n+2,n+1,n+2,n,n+3)
  }
  slab(-span,span,0,outer,0x706c63,-.013)
  const rows=Math.ceil(outer/.62),cols=Math.ceil(t.width/.91)
  for(let j=0;j<rows;j++)for(let i=0;i<=cols;i++){
   const u=(i-j%2*.5)*t.width/cols-span,lo=Math.max(-span,u),hi=Math.min(span,u+t.width/cols)
   if(hi-lo>.01)slab(lo+.004,hi-.004,outer*j/rows+.004,outer*(j+1)/rows-.004,[0xb9ae9b,0xbdb19f,0xada693,0xc1b5a5][(i+3*j)%4],0)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(color,3));g.setIndex(index)
  g.computeVertexNormals()
  const m=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));m.receiveShadow=true;return m
 }
 return {outer,height,build}
}

function install(t:FoodSite,stream:DetailBuildings,walls:Bounds,floor:(x:number,z:number)=>number|null){
 const {half,at,depth,width,a,stairs,rise}=t
 const level=Math.max(...[-half+.3,0,half-.3].flatMap(u=>[0,depth/2,depth].map(d=>floor(...at(u,d))??0)))
 const apron=pavement(t,level,floor)
 const root=new T.Group(),[x,z]=at(0,0)
 root.name='老店 · '+t.name;root.position.set(x,level,z);root.rotation.y=-a
 const roomScale=width/8
 function block(u:number,d:number,w:number,l:number,h:number){
  if(w>0)walls.add(...at(u,d),w,l,a,h)
 }
 const limit=rise+3.54,gap=width>=7?1.024:.887
 for(const s of [-1,1]){
  block(s*(half-.098),depth/2,.225,depth,limit)
  const inside=t.entry+s*gap
  block((inside+s*half)/2,.372,Math.abs(s*half-inside),1.051,limit)
  if(stairs)block(s*(half+1.091)/2,stairs/2,half-1.091,stairs,limit)
  if(t.hall==='gifts'){
   block(3.33*s*roomScale,3.27,roomScale,4.9,2.42)
   for(const v of [2.039,4.255])block(1.875*s*roomScale,v,1.083*roomScale,1.49,1.48)
  }else if(['banquet','seafood'].includes(t.hall)){
   for(const y of [1.818,4.486])block(2.34*s*roomScale,stairs+y,2.05*roomScale,2.18,limit)
  }else for(const y of [1.55,3.264,4.978])block(2.28*s*roomScale,y,1.247*roomScale,1.60,1.16)
 }
 block(0,depth-.081,width,.204,limit)
 block(0,stairs+6.884,width-.2,1.145,limit)
 if(t.id==='yuanfang')block(-.371,.093,.277,.302,3.35)
 const light=new T.Vector3(x,level+3.04,z)
 let path:ReturnType<typeof apron.build>|undefined,menu:ReturnType<typeof printLabel>|undefined
 let taken=false
 const view=stream.register({id:t.poi.id,center:new T.Vector3(t.x,level+1.67,t.z),root,assets:assets(t),contains:t.inside,
  changed(m){
   m.proxy?.scale.set(width,6.2,depth)
   if(m.exterior&&!path){path=apron.build();root.add(path)}
   if(!m.exterior&&path){path.removeFromParent();disposeDetail(path);path=undefined}
   const hall=m.interior
   if(hall){
    hall.scale.set(roomScale,1,1);hall.position.set(0,rise,-stairs)
    const parcel=hall.getObjectByName('Parcel')
    if(parcel){
     parcel.visible=!taken
     // Keep the package visible around the player's shoulders on approach.
     parcel.position.x=t.entry<-.13?.421:-.805
     parcel.scale.set(1.19/roomScale,1.19,1.19)
    }
    if(!menu){menu=printLabel(t,false);hall.add(menu)}
   }else if(menu){menu.removeFromParent();disposeDetail(menu);menu=undefined}
  }
 })
 return {
  t,level,light,
  ground(u:number,d:number,y:number|null){
   if(y===null||d< -apron.outer||d>depth||Math.abs(u)>half||y>level+.35)return y
   if(d<0)return level+apron.height(u,d)
   if(stairs&&d<stairs)return level+.184+rise*T.MathUtils.clamp((d+.082)/5.856,0,1)
   return level+rise+.189
  },
  atCounter(u:number,d:number){
   return Math.abs(u)<Math.min(half-.35,2.38)&&d>=stairs+5.19&&d<stairs+6.34
  },
  take(hand:T.Group){
   const original=view.models.interior?.getObjectByName('Parcel')
   if(!view.room||taken||!(original instanceof T.Mesh))return false
   const parcel=new T.Mesh(original.geometry.clone(),original.material.clone())
   const sticker=printLabel(t,true)
   parcel.add(sticker)
   const back=sticker.clone();back.rotation.y=Math.PI;back.position.z*=-1;parcel.add(back)
   parcel.rotation.y=.48;parcel.scale.setScalar(1.18)
   hand.add(parcel);hand.name=t.name+' · '+t.dish
   taken=true;original.visible=false
   return true
  },
  restore(){
   taken=false
   const parcel=view.models.interior?.getObjectByName('Parcel')
   if(parcel)parcel.visible=true
  },
  status(px:number,pz:number){
   const u=t.u(px,pz),d=t.d(px,pz)
   return {id:t.id,name:t.name,dish:t.dish,ready:view.room,inside:t.inside(px,pz),atCounter:this.atCounter(u,d),
    u,depth:d,stairs,level,visible:!!view.visible,lod:view.visible??'off',resident:Object.keys(view.models),
    onCounter:view.models.interior?.getObjectByName('Parcel')?.visible??false}
  }
 }
}

// Keep gameplay state separate from evictable shop models. Only a physical
// visit can take a parcel, even when the flight camera has loaded a room.
export function foodShops(stream:DetailBuildings,walls:Bounds,floor:(x:number,z:number)=>number|null,solo=false){
 const first=bingzhengtang(stream,walls,floor)
 const stores=new Map((solo?[]:foodSites).map(r=>[r,install(r,stream,walls,floor)]))
 const hand=new T.Group();hand.position.set(-.31,0,.32);hand.visible=false
 const pose:CarryPose={model:hand,lift:.095,grip:new T.Vector3(-.072,.061,-.03),turn:0}
 let order:ReturnType<typeof install>|undefined
 const get=(x:number,z:number)=>{
  const t=foodAt(x,z)
  return t&&stores.get(t)
 }
 const current=(x:number,z:number)=>get(x,z)?.t
 const atCounter=(x:number,z:number)=>{
  const q=get(x,z)
  return q?q.atCounter(q.t.u(x,z),q.t.d(x,z)):first.atCounter(x,z)
 }
 const carrying=()=>!!order||first.carrying
 return {
  first,current,atCounter,
  get dish(){return order?.t.dish??'四果汤'},
  get carrying(){return carrying()},
  inside(x:number,z:number){return current(x,z)?.inside(x,z)??first.inside(x,z)},
  nearby(x:number,z:number){return !!current(x,z)||first.nearby(x,z)},
  surface(x:number,z:number,y:number|null){
   const q=get(x,z)
   return q?q.ground(q.t.u(x,z),q.t.d(x,z),y):first.surface(x,z,y)
  },
  framing(x:number,z:number){
   const q=current(x,z)
   return q?T.MathUtils.smoothstep(q.d(x,z),-1.91,1.25):first.framing(x,z)
  },
  indoorArm(x:number,z:number){
   const t=current(x,z)
   // Get the camera under the lintel before the stairs lift it to sign height.
   return t?.stairs?T.MathUtils.clamp(t.d(x,z)-.48,1.18,2.84):2.84
  },
  streetView(x:number,z:number,yaw:number){
   const q=current(x,z)
   if(!q)return first.streetView(x,z,yaw)
   const d=-q.d(x,z),v=T.MathUtils.smoothstep(Math.cos(yaw-q.facing),.45,.99)
   return (q.width>9?.242:.167)*v*T.MathUtils.smoothstep(d,.74,3.86)
  },
  porchLight(x:number,z:number){return get(x,z)?.light??first.porchLight},
  take(x:number,z:number){
   if(carrying()||!atCounter(x,z))return false
   const q=get(x,z)
   if(!q)return first.take()
   if(!q.take(hand))return false
   order=q;return true
  },
  putAway(){
   first.putAway()
   if(!order)return
   order.restore();order=undefined;hand.visible=false
   hand.removeFromParent();disposeDetail(hand);hand.clear()
  },
  pose(enabled:boolean){
   hand.visible=!!order&&enabled
   return hand.visible?pose:first.pose(enabled)
  },
  status(x:number,z:number){
   const q=get(x,z)
   return {shop:q?.status(x,z)??(first.nearby(x,z)?{...first.status(x,z),id:'bingzhengtang',dish:'四果汤'}:null),
    carrying:carrying(),order:order?.t.id??(first.carrying?'bingzhengtang':null),held:order?hand.visible:first.status(x,z).held}
  }
 }
}

