import * as T from 'three'
import type {HikePlan} from './hikeCore'

// Distance slots are anchored to the destination, so the leaves stay put when
// the player walks. The open centre of the ring keeps the scenery unobstructed.
export function hikeMarkers(scene:T.Scene,groundAt:(x:number,z:number)=>number|null){
 const sectors=40,leaves=8,spacing=2.5
 const capacity=sectors*6+leaves*12
 const attribute=()=>new T.BufferAttribute(new Float32Array(capacity*3),3).setUsage(T.DynamicDrawUsage)
 const positions=attribute(),colors=attribute()
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',positions)
 geo.setAttribute('color',colors)
 const material=new T.MeshBasicMaterial({
  vertexColors:true,side:T.DoubleSide,transparent:true,opacity:.91,
  depthWrite:false,forceSinglePass:true,toneMapped:false
 })
 const mesh=new T.Mesh(geo,material)
 mesh.name='清源山 · 山色印谱 · 金叶引路'
 mesh.visible=false
 mesh.frustumCulled=false
 mesh.renderOrder=6
 scene.add(mesh)
 const sun=new T.Color(0xffecaa),gold=new T.Color(0xffb037),jade=new T.Color(0x89ffce)
 let mark:HikePlan['marks'][number]|undefined
 let slot=0,progress=-1,count=0,ringSize=0,disposed=false,anchor=NaN

 function point(x:number,z:number,lift:number){
  const h=groundAt(x,z)
  return h===null?null:{x,y:h+lift,z}
 }
 type Point=ReturnType<typeof point>
 function vertex(p:NonNullable<Point>,c:T.Color){
  positions.setXYZ(count,p.x,p.y,p.z)
  colors.setXYZ(count++,c.r,c.g,c.b)
 }
 function quad(a:Point,b:Point,c:Point,d:Point,light:T.Color,shade:T.Color){
  if(!a||!b||!c||!d)return
  vertex(a,light);vertex(b,light);vertex(c,light)
  vertex(a,shade);vertex(c,shade);vertex(d,shade)
 }
 function ring(x:number,z:number){
  const edge=(u:number,r:number)=>{
   const a=u*2*Math.PI/sectors
   return point(x+r*Math.sin(a),z-r*Math.cos(a),.115)
  }
  for(let j=0;j<sectors;j++){
   const a=j+.04,b=j+.96,r=j%10===0?1.40:1.31
   quad(edge(a,1.22),edge(a,r),edge(b,r),edge(b,1.22),sun,gold)
  }
 }
 function pair(plan:HikePlan,s:number,dir:number){
  const {x,z,dx,dz}=plan.at(s)
  const at=(u:number,v:number,h=.11)=>point(x+dir*(v*dx+u*dz),z+dir*(v*dz-u*dx),h)
  const tip=at(0,.27,.14)
  for(const side of [-1,1]){
   quad(tip,at(side*.22,.15),at(side*.32,-.19),at(side*.07,-.01),sun,gold)
  }
 }
 function hide(){mesh.visible=false}
 function show(plan:HikePlan,index:number,from:number,focus:number,returnTo?:number){
  const target=plan.marks[index]
  if(disposed||!target||!Number.isFinite(from))return hide()
  // After a shortcut point back to the last verified step, just like the dial.
  const station=returnTo??target.s
  const delta=station-from,dir=Math.sign(delta)
  const next=dir*Math.floor(Math.abs(delta)/spacing)
  if(target!==mark||station!==anchor||next!==slot){
   mark=target;anchor=station;slot=next;progress=-1;count=0
   const goal=returnTo===undefined?target:plan.at(station)
   if(Math.abs(slot)<=leaves+1)ring(goal.x,goal.z)
   ringSize=count
   // Clip to the interval between the walker and the next stop. Walking
   // past a stop naturally reverses the pairs without changing the route.
   for(let j=Math.abs(slot);j>0&&j>Math.abs(slot)-leaves;j--){
    pair(plan,station-dir*j*spacing,dir)
   }
   geo.setDrawRange(0,count)
   positions.needsUpdate=true
   colors.needsUpdate=true
  }
  const filled=Math.round(Math.min(1,Math.max(0,focus))*ringSize/6)*6
  if(ringSize&&progress!==filled){
   for(let j=0;j<ringSize;j++){
    const c=j<filled?jade:j%6<3?sun:gold
    colors.setXYZ(j,c.r,c.g,c.b)
   }
   colors.needsUpdate=true
   progress=filled
  }
  mesh.visible=count>0
 }
 function dispose(){
  if(disposed)return
  disposed=true
  hide();mesh.removeFromParent();geo.dispose();material.dispose()
 }
 return {show,hide,dispose}
}
