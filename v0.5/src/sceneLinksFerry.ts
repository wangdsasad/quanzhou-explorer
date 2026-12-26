import * as T from 'three'
import {Pen} from './geometry'

type Point=readonly number[]
type Route={id:string,name?:string,main:Point,island:Point,water:readonly Point[]}
type Sailing={id:string,x:number,z:number,yaw:number,speed?:number}
const deck=.62,ivory=0xfff1cc,teal=0x176464,navy=0x163745,orange=0xeb652f,wood=0x985c3d
const distance=(a:Point,b:Point)=>Math.hypot(b[0]-a[0],b[1]-a[1])
const yaw=(a:Point,b:Point)=>Math.atan2(b[0]-a[0],b[1]-a[1])
const ring=new T.TorusGeometry(.261,.06,7,20)
function buoy(p:Pen,x:number,y:number,z:number,angle:number){
  p.primitive(ring,x,y,z,1,1,1,orange,0,angle)
  for(let i=0;i<4;i++){
    const u=Math.cos(i*Math.PI/2)*.261,v=Math.sin(i*Math.PI/2)*.261
    p.box(x+Math.cos(angle)*u,y+v,z-Math.sin(angle)*u,.126,.126,.116,ivory,0,angle)
  }
}
// A small, open, double-ended passenger launch. Both ends accept a gangway.
// Hull stations follow the keel, with a flared sheer and a flat deck at y=.62.
const outline=[[-.81,-2.74],[-1.18,-2.42],[-1.33,-1.45],[-1.33,1.62],[-1.11,2.53],[-.76,2.74],
  [.76,2.74],[1.11,2.53],[1.33,1.62],[1.33,-1.45],[1.18,-2.42],[.81,-2.74]]
function shell(low:number,high:number,foot:number,rim:number,cap=false){
  const vertices:number[]=[]
  for(let i=0;i<outline.length;i++){
    const [x,z]=outline[i],[u,v]=outline[(i+1)%outline.length]
    const a=[x*foot,low,z*foot],b=[u*foot,low,v*foot],c=[u*rim,high,v*rim],d=[x*rim,high,z*rim]
    vertices.push(...a,...b,...d,...d,...b,...c)
    if(cap)vertices.push(0,high,0,...d,...c)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  g.computeVertexNormals()
  return g
}
export function createFerryBoat(){
  const p=new Pen()
  for(const [g,col] of [[shell(-.58,.14,.69,.93),navy],[shell(.14,.27,.93,.96),orange],
    [shell(.27,.51,.96,1),ivory],[shell(.51,.59,1,1.01),navy],[shell(.59,deck,1.01,1,true),0xc98f5d]] as const){
    p.primitive(g,0,0,0,1,1,1,col);g.dispose()
  }
  for(const s of [-1,1]){
    // Boarding aisle along the centre, two timber benches and a covered bay.
    p.box(s*.93,.972,-.25,.45,.09,2.32,wood)
    p.box(s*1.12,1.22,-.25,.06,.37,2.27,teal)
    for(const z of [-1.23,.68])p.box(s*.94,.787,z,.31,.335,.095,navy)
    for(const z of [-1.72,1.44])p.cyl(s*1.1,1.73,z,.035,.045,2.22,ivory)
    for(const z of [-2.37,-1.57,-.55,.55,1.57,2.37]){
      const x=s*(Math.abs(z)>2?1.04:1.245)
      p.cyl(x,1,z,.025,.032,.76,teal)
      if(Math.abs(z)===1.57){
        p.line([x,1.3,z],[s*1.4,.47,z],.019,wood)
        p.cyl(s*1.39,.43,z,.097,.097,.5,navy)
      }
    }
    for(const y of [1.04,1.38]){
      p.line([s*1.245,y,-1.57],[s*1.245,y,1.57],.034,teal)
      for(const t of [-1,1])p.line([s*1.245,y,t*1.57],[s*1.04,y,t*2.37],.034,teal)
    }
    buoy(p,s*1.32,1.12,.33,Math.PI/2)
    p.box(s*.68,2.765,-.14,1.39,.084,3.69,teal,0,0,-s*.092)
    p.box(s*1.36,2.64,-.14,.065,.17,3.7,ivory)
    p.ball(s*1.32,2.776,1.52,.065,.09,.065,s>0?0x53b899:orange)
  }
  p.box(0,2.855,-.14,.105,.056,3.75,ivory)
  p.cyl(0,3.16,-1.58,.028,.045,.69,navy)
  p.cyl(0,3.52,-1.58,.08,.092,.13,0xffba4b)
  p.box(.226,3.285,-1.58,.435,.237,.025,orange)
  p.box(-.81,1.06,1.72,.49,.87,.4,teal)
  p.box(-.81,1.534,1.72,.55,.096,.49,ivory,-.14)
  p.primitive(ring,-.81,1.617,1.47,.52,.52,.52,navy,-.32)
  for(const s of [-1,1])p.cyl(s*.69,.69,-2.58,.06,.06,.14,navy)
  const boat=p.finish()
  boat.name='游戏渡船'
  boat.userData.deckHeight=deck
  return boat
}

function dock(id:string,side:string,land:Point,water:Point){
  const p=new Pen(),n=distance(land,water),h=.06,run=Math.max(.05,n-2.74)
  const pitch=Math.atan2(deck-h,run),planks=Math.max(1,Math.ceil(run/.27))
  // Align the plank top with the passenger ramp and meet the hull at 2.74 m.
  for(let i=0;i<planks;i++){
    const f=(i+.5)/planks
    p.box(0,h+(deck-h)*f-.06*Math.cos(pitch),run*f+.06*Math.sin(pitch),1.95,.12,
      run/planks/Math.cos(pitch),i%3?0xb88258:0xc89363,-pitch)
  }
  for(const s of [-1,1]){
    const count=Math.max(1,Math.ceil(run/2.12))
    for(let i=0;i<=count;i++){
      const y=h+(deck-h)*i/count,z=run*i/count
      p.cyl(s*.96,(y-.29)/2,z,.056,.085,y+2.19,wood)
      p.cyl(s*.96,y+.962,z,.075,.075,.1,ivory)
      if(i===0)continue
      for(const a of [.44,.87])p.line([s*.96,y+a-(deck-h)/count,z-run/count],[s*.96,y+a,z],.036,a>.5?ivory:teal)
    }
    p.cyl(s*1.08,.915,.07,.072,.089,2.55,teal)
    p.cyl(s*1.08,2.24,.07,.128,.129,.19,0xffbc60)
    p.cyl(s*1.08,2.367,.07,.153,.144,.065,navy)
  }
  buoy(p,-1.08,1.31,-.04,0)
  p.box(1.08,1.596,-.03,.698,.59,.094,ivory)
  p.box(1.08,1.596,-.085,.632,.525,.03,teal)
  // White ferry pictogram, visible from the bank, no place name claim.
  p.box(1.08,1.637,-.106,.212,.125,.027,ivory)
  p.box(1.08,1.51,-.106,.38,.071,.027,ivory)
  for(const s of [-1,1])p.box(1.08+s*.045,1.64,-.122,.059,.042,.016,teal)
  const group=p.finish()
  group.position.set(land[0],0,land[1]);group.rotation.y=yaw(land,water)
  group.name='游戏渡运码头 · '+id+' · '+side
  group.userData={ferryId:id,land,water,side,inferred:true}
  return group
}
export function installFerryDocks(scene:T.Object3D,routes:readonly Route[]){
  const group=new T.Group()
  group.name='游戏渡运 · 码头'
  for(const {id,water,main,island} of routes)if(water.length>=2){
    group.add(dock(id,'大陆',main,water[0]),dock(id,'岛屿',island,water[water.length-1]))
  }
  scene.add(group)
  return group
}
function wake(){
  const p=new Pen()
  for(const s of [-1,1])for(let i=0;i<3;i++)
    p.line([s*(1.12-i*.18),.028,-1.92-i*.83],[s*(3.2-i*.46),.025,-7.6-i*.51],.051,0xbbe8df,5,.19)
  const trail=p.finish()
  trail.name='渡船尾流'
  return trail
}
export function createFerryFleet(scene:T.Scene,routes:readonly Route[]){
  const group=new T.Group()
  group.name='游戏渡运'
  scene.add(group)
  installFerryDocks(group,routes)
  const base=createFerryBoat(),trail=wake()
  const berths=new Map<string,T.Group[]>()
  for(const {id,main,island,water} of routes)if(water.length>=2){
    const boats=[main,island].map((land,i)=>{
      const centre=water[i?water.length-1:0],boat=base.clone()
      boat.position.set(centre[0],0,centre[1])
      boat.rotation.y=yaw(land,centre)
      boat.userData.ferryId=id;boat.userData.side=i
      group.add(boat)
      return boat
    })
    berths.set(id,boats)
  }
  group.add(base);base.add(trail);base.visible=false
  let elapsed=0,previous:T.Vector3|undefined
  function update(dt:number,state?:Sailing|null){
    elapsed+=Math.max(0,dt)
    for(const [id,boats] of berths)for(const boat of boats)boat.visible=id!==state?.id
    base.visible=!!state
    if(!state){previous=undefined;return}
    const {id,x,z,yaw}=state
    const speed=state.speed??(previous&&dt>0?Math.hypot(x-previous.x,z-previous.z)/dt:0)
    base.userData.ferryId=id
    base.position.set(x,0,z);base.rotation.y=yaw
    previous=base.position
    trail.visible=speed>.12
    trail.scale.z=1+Math.min(speed/40,.8)+.06*Math.sin(5*elapsed)
    trail.scale.x=1+.034*Math.sin(7*elapsed)
  }
  function dispose(){
    group.removeFromParent()
    const buffers=new Set<T.BufferGeometry>()
    group.traverse(obj=>{if(obj instanceof T.Mesh)buffers.add(obj.geometry)})
    buffers.forEach(g=>g.dispose())
  }
  return {group,update,dispose}
}
