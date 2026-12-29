import * as T from 'three'
import {Pen,Bounds,random,type Block,type V} from '../geometry'
import {drape} from '../terrain/drape'
import {spray} from '../streetscape/materials'
import {plaque} from './xinhuaFrontage'
import type {surfaces} from './surfaces'
import plan from './xinhuaGround.json'

// Local coordinates of the first straight of road 0. The GIS clip already
// includes the turn at 222.5 m. Never rotate a clipped patch a second time.
const a=Math.atan2(210.1,-73.3),c=Math.cos(a),d=Math.sin(a)
const point=(s:number,t:number)=>({x:-1056.8+c*s-d*t,z:-2512.7+d*s+c*t})
const dark=0x3b4645,stone=0xb7ad9e,wood=0x9c6745
const floorPlane=new T.PlaneGeometry().rotateX(-Math.PI/2)
const wheel=new T.TorusGeometry(.309,.026,4,14)
type Layer=ReturnType<typeof surfaces>
function paving(mat:T.Material){
 const vertices:number[]=[],colors:number[]=[],index:number[]=[],normals:number[]=[],uv:number[]=[]
 for(const entry of plan.surfaces){
  const color=new T.Color('#'+entry[0])
  const poly=(entry[1] as number[][][]).map(ring=>ring.map(([s,t])=>new T.Vector2(s,t)))
  const triangles=T.ShapeUtils.triangulateShape(poly[0],poly.slice(1))
  const base=vertices.length/3
  for(const {x:s,y:t} of poly.flat()){
   const {x,z}=point(s,t)
   vertices.push(x,.048,z);colors.push(color.r,color.g,color.b)
   normals.push(0,1,0);uv.push(x/4,z/4)
  }
  for(const [i,j,k] of triangles)index.push(base+i,base+k,base+j)
 }
 const g=new T.BufferGeometry()
 for(const [name,list] of Object.entries({position:vertices,normal:normals,color:colors,uv}))
  g.setAttribute(name,new T.Float32BufferAttribute(list,name==='uv'?2:3))
 g.setIndex(index)
 const m=new T.Mesh(g,mat)
 m.receiveShadow=true
 drape(m,true)
 return m
}

export function bicycle(p:Pen,color:number){
 for(const x of [-.536,.536]){
  p.primitive(wheel,x,.354,0,1,1,1,0x343639)
  for(let k=0;k<5;k++){
   const u=Math.cos(k*.628)*.281,v=Math.sin(k*.628)*.281
   p.line([x-u,.354-v,0],[x+u,.354+v,0],.006,0x91958e,3)
  }
  p.line([x,.356,0],[x*.75,.945,0],.02,dark)
 }
 const crank:V=[-.055,.342,0],saddle:V=[-.182,.879,0],head:V=[.405,.846,0]
 for(const [u,v] of [[saddle,crank],[saddle,head],[head,crank],[[-.535,.354,0],saddle],[[-.535,.354,0],crank]] as [V,V][])p.line(u,v,.024,color)
 p.box(-.18,.906,0,.238,.078,.168,0x42372f)
 p.line([.39,.85,0],[.42,1.064,0],.019,dark)
 p.line([.42,1.064,-.268],[.42,1.064,.268],.021,dark)
 p.cyl(-.055,.342,.035,.089,.089,.049,0x5b6968,9,Math.PI/2)
 p.box(.621,.896,0,.265,.199,.323,0x585c52)
 p.box(.621,1,0,.242,.019,.295,0x2c3838)
}

function bench(p:Pen){
 for(const x of [-.736,.736]){
  p.box(x,.251,0,.128,.418,.45,dark)
  p.box(x,.578,-.226,.081,.756,.091,dark,-.13)
 }
 for(let k=-2;k<=2;k++)p.box(0,.502,k*.112,2.02,.074,.096,wood)
 for(let k=0;k<3;k++)p.box(0,.695+k*.127,-.231-k*.017,2.02,.104,.064,wood,-.13)
}
function lockers(p:Pen){
 p.box(0,1.03,0,3.28,1.98,.65,0x485854)
 p.box(0,2.12,.09,3.62,.126,1.07,0x354843)
 for(let j=-4;j<=4;j++){
  if(!j)continue
  for(let i=0;i<6;i++){
   p.box(j*.355,.255+i*.289,.339,.339,.27,.054,(j+i)%4?0xd9d4bd:0xc16b38)
   p.box(j*.355+.108,.274+i*.289,.376,.064,.041,.019,0x665848)
  }
 }
 p.box(0,1.34,.347,.285,.355,.033,0xa8cdc5)
 plaque(p,10,0,1.96,.367,1.192,.218)
}
function notice(p:Pen){
 for(const s of [-1,1])p.box(s*1.27,1.14,0,.115,2.29,.104,dark)
 p.box(0,1.406,0,2.48,1.27,.088,0x456966)
 p.box(0,2.25,.028,2.93,.127,.65,0x415453)
 plaque(p,11,0,1.886,.071,1.18,.257)
 for(let i=-2;i<=2;i++){
  p.box(i*.459,1.35,.059,.392,.612,.011,i%2?0xe3ddc7:0xb0c8bd)
  p.box(i*.459,1.578,.068,.287,.057,.012,i%2?0x9e584a:0x25454b)
  for(let k=0;k<7;k++)p.box(i*.459,1.471-k*.049,.068,k%3?.285:.229,.011,.01,0x747971)
 }
}

// No per-object render loop. Street furniture and cut-out foliage are merged
// by material, with an independent medium range for the stone and garden.
function landscape(near:boolean,glow:T.Material){
 const cells=new Map<number,Pen>()
 const at=(s:number,t:number,angle=0)=>{
  // Slice along the street and separate the back gardens. The RNG order and
  // object coordinates are identical at tile boundaries.
  const key=near?Math.floor(s/42)*4+(t>39?2:t<0?0:1):0
  let chunk=cells.get(key)
  if(!chunk){chunk=new Pen();cells.set(key,chunk)}
  const {x,z}=point(s,t)
  return chunk.at(x,z,a+angle) // The finished batch is draped once, including cutouts.
 }
 const r=random(77264)
 const greens=[0x668040,0x485f32,0x769047,0x637938,0x365939,0x91a458]
 function plant(s:number,t:number,size:number,bloom:boolean){
  const p=at(s,t)
  const h=size*(.62+r()*.23),tone=greens[Math.floor(r()*greens.length)]
  p.ball(0,h*.43+.09,0,size*.445,h*.487,size*.35,tone,0,undefined,r()*3)
  for(let k=0;k<10;k++){
   const u=k*2.4,x=Math.cos(u)*size*.331,z=Math.sin(u)*size*.35
   const y=h*(.48+.46*r())+.133
   if(near||k<5)spray(p,k%3?1:3,x,y,z,size*1.071,h*1.183,u,-.42,.42,k%3?0xb4cc81:0x90aa62)
   if(bloom&&k%3===0)p.ball(x,y+.236,z,.084,.058,.097,k===3?0xf5a393:0xd06c7b)
  }
 }
 function border(s:number,t:number,l:number,w:number,turn=false,flowers=false){
  const n=Math.ceil(l/1.18)
  const p=at(s,t,turn?Math.PI/2:0)
  p.box(0,.114,0,l,.244,w,stone)
  p.box(0,.245,0,l-.123,.066,w-.134,0x695339)
  for(let i=0;i<n;i++){
   const u=((i+.5)/n-.5)*l,v=(r()-.5)*w*.32
   plant(s+(turn?v:u),t+(turn?u:v),.91+r()*.46,flowers&&i%3!==0)
  }
 }
 for(const [s,t] of plan.islands){
  const p=at(s,t)
  p.cyl(0,.077,0,.865,.89,.144,stone,12)
  p.cyl(0,.158,0,.756,.756,.042,0x625035,12)
  for(let i=0;i<(near?8:4);i++){
   const angle=i*(near?.7854:1.5708)
   spray(p,i%3?1:3,.528*Math.cos(angle),.34,.528*Math.sin(angle),.59,.514,angle,-.57,.4,0xbad88c)
  }
 }
 // Retain the running strip at 8–9 m, the gaps at 132.65 and 202 m,
 // the original building entrances and all slip-road splays.
 for(const [s,t,l,w] of [[98.6,14.42,5.1,1.26],[110.1,13.94,6.43,1.19],[122.1,13.86,5.18,1.16],
  [143.35,12.93,5.43,1],[156.55,12.9,4.65,.98],[168.2,14.59,6.7,1.24],
  [178,13.77,5.6,1.22],[190.89,13.88,6.22,1.19],[208.7,15.73,5.75,1.25],
  [225.3,14.6,5.85,1.24],[242.8,14.9,9.3,1.21],[260.82,14.55,8.5,1.28],
  [275.6,13.68,5.66,1.37],[292.83,13.2,5.85,1.32]])border(s,t,l,w,false,true)
 for(const [s,t,l] of [[126.97,24,11],[138.3,25.3,12.6],[161.11,24,11],[172.14,25.6,11],
  [195.78,26,10],[209.9,24.8,12.1],[239,29,14],[266.6,27,15]])border(s,t,l,1.68,true)
 for(const [s,t,l] of [[119,30.51,9.7],[150,30.08,14.4],[185.1,31.72,16.9],[216.5,29.42,11.8]])border(s,t,l,1.63)
 for(const [s,t,rad] of [[153,53,4.5],[182,69,5.5],[195,46,4.7],[178,81,3.28],[160,76,3.21],[210,61,3.9]]){
  for(let k=0;k<18;k++){
   const u=Math.cos(k*2.4)*rad*.228*Math.sqrt(k),v=Math.sin(k*2.4)*rad*.228*Math.sqrt(k)
   plant(s+u,t+v,1.56+r(),k%4===1)
  }
  const p=at(s,t)
  p.cyl(0,2.15,0,.112,.237,4.54,0x65523c,8)
  for(let k=0;k<6;k++){
   const u=Math.cos(k*2.4),v=Math.sin(k*2.4),y=3.5+k*.53
   p.line([0,2.09,0],[u*1.58,y,v*1.58],.135,0x685442,6,.51)
   p.ball(u*1.35,y+.48,v*1.35,1.42,1.21,1.47,greens[k],0)
   for(let j=0;j<9;j++)spray(p,j%4,u*(1.67+.88*r()),y+.71+r(),v*(1.67+.88*r()),3.28,2.61,j*2.4,-.54,j*.28,0xb9cc8d)
  }
 }
 // Separate door furniture from planting. Kiosks and racks face the path.
 for(const [s,t] of [[103.42,14.3],[163.2,14],[229.65,15.5]]){
  const p=at(s,t,Math.PI)
  if(near)lockers(p)
  else p.box(0,1.03,0,3.28,1.98,.65,0xa39279)
 }
 for(const [s,t] of [[136.83,15.81],[197.86,16.8],[250,16.76]]){
  const p=at(s,t,Math.PI)
  if(near)notice(p)
  else p.box(0,1.406,0,2.48,1.27,.088,0x456966)
 }
 for(const [s,t,angle] of seats){
  const p=at(s,t,angle);bench(p)
 }
 // Open-sided bike shelter. Keep a clear central axis between both buildings.
 for(const [s,t] of racks){
  const p=at(s,t)
  for(const side of [-1,1]){
   p.box(side*1.26,1.21,0,.114,2.49,.107,dark)
   p.box(side*1.26,2.355,0,.11,.16,5.93,dark)
  }
  p.box(0,2.52,0,3.14,.132,6.02,0x49645e)
  for(let j=-4;j<=4;j++)p.box(0,2.605,j*.68,3.19,.07,.06,0x849790)
  p.box(0,2.34,-2.97,3.14,.362,.078,dark)
  for(let j=-3;j<=3;j++)p.box(j*.401,2.34,0,.054,.082,5.75,dark)
  plaque(at(s,t,Math.PI),9,0,2.34,3.035,1.412,.323)
  if(near)for(let j=-3;j<=3;j++){
   if(j===2||j===-1||j===-3&&s>166)continue
   const p=at(s+(j%2)*.092,t+j*.77,j*.018)
   bicycle(p,[0x55a3ac,0xdeb246,0xba5843,0x88b894][(j+4)%4])
  }
 }
 // A shaded meeting spot on the inside curve of the garden path.
 for(const [s,t] of [[169,54],[187,79]]){
  const p=at(s,t)
  for(const i of [-1,1])for(const j of [-1,1])p.box(i*2.62,1.63,j*1.74,.211,3.24,.211,0x825539)
  for(const j of [-1,1])p.box(0,3.17,j*1.74,6.47,.251,.239,0x604638)
  for(let i=-8;i<=8;i++)p.box(i*.372,3.38,0,.144,.253,4.875,wood)
  p.box(0,3.038,-1.78,2.7,.056,.101,0xffe4af,0,0,0,glow)
 }
 for(const [s,t] of lamps){
  const p=at(s,t)
  p.cyl(0,1.96,0,.046,.093,3.91,dark,8)
  p.cyl(0,.26,0,.125,.151,.48,0x5f625c,8)
  p.cyl(0,3.98,0,.25,.155,.516,0xffdda7,8,0,0,glow)
  p.cyl(0,4.33,0,.072,.366,.21,dark,8)
  p.lightPool(0,0,5.5,5.5,.069)
  if(near)for(let i=0;i<4;i++)p.box(.168*Math.cos(i*1.571),3.91,.168*Math.sin(i*1.571),.032,.647,.032,dark)
 }
 for(const [s,t] of [[100.5,10.68],[177.42,10.72],[238.32,9.3]]){
  const p=at(s,t,Math.PI)
  p.cyl(0,1.51,0,.054,.065,3.08,dark,8)
  p.box(0,2.76,0,1.65,.51,.093,0x46575d)
  plaque(p,8,0,2.76,.062,1.59,.46)
  p.box(0,2.409,0,1.37,.137,.087,stone)
 }
 if(!near)return cells
 for(const [s,t,side] of [[129.56,16,1],[135.62,16,-1],[198.9,19,1],[205.24,19,-1]]){
  const p=at(s,t)
  p.box(0,.706,0,.423,1.41,.516,0x898477)
  p.box(0,1.445,0,.57,.087,.628,stone)
  p.box(0,1.63,0,.27,.29,.27,0xffd297,0,0,0,glow)
  p.box(0,1.825,0,.376,.088,.376,dark)
  const delta=-side*1.21
  for(let j=1;j<=2;j++)p.box(delta,j*.435,0,2.4,.069,.067,dark)
  for(let j=0;j<12;j++)p.box(-side*(j+.5)*.2,.491,0,.034,.855,.045,dark)
 }
 for(const [s,t] of [[132.7,20.3],[202,23.2]]){
  const p=at(s,t,Math.PI)
  for(let j=-2;j<=2;j++)p.primitive(floorPlane,j*.662,.074,0,.282,1,1.16,0xe1d8bd)
 }
 return cells
}
const racks=[[129.25,23.6],[199.02,25.83],[236.05,22.58]]
const seats=[[112.22,12.61,Math.PI],[154.83,11.98,Math.PI],[165.85,13,Math.PI],[192.49,12.65,Math.PI],
 [136.94,30,Math.PI*.5],[157.02,38.3,Math.PI],[168.89,52.74,0],[187,77.8,0],[190.28,58,.45],[219.4,13.51,Math.PI]]
const lamps=[[94.14,11.83],[119.54,12.55],[144.92,11.68],[175.07,11.78],[196.07,11.71],[222,11.38],[245,10.75],[270,10.74],[295,9.83],
 [135.45,19.4],[134.08,36.81],[152.6,33.07],[175.59,38.6],[200.66,35.86],[205.11,20.74],[156.04,46.58],[179.99,57.26],[196.76,73.7],[155.8,81.59]]

export function xinhuaStreet(scene:T.Scene,walls:Bounds,look:Layer,mat:T.Material){
 const granite=mat.clone()
 granite.customProgramCacheKey=()=>'xinhua-granite'
 granite.onBeforeCompile=(shader,renderer)=>{
  mat.onBeforeCompile(shader,renderer)
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
   #include <map_fragment>
   vec3 stone=diffuseColor.rgb;
   float grey=dot(stone,vec3(.28,.59,.13));
   diffuseColor.rgb=clamp(mix(stone,vec3(grey),.84)*1.59+.135,0.,1.);
  `)
 }
 const root=new T.Group()
 root.name='新华路 · 300 米样段'
 scene.add(root)
 const glow=new T.MeshBasicMaterial({vertexColors:true})
 const stats=scene.userData.xinhua={active:false,built:0,released:0,near:false,solids:0}
 const footprint=new Bounds()
 function solid(s:number,t:number,w:number,l:number,h:number,turn=0){
  const {x,z}=point(s,t)
  footprint.add(x,z,w,l,a+turn,h);stats.solids++
 }
 for(const [s,t,u] of seats)solid(s,t,2.02,.61,.98,u)
 for(const [s,t] of racks){
  for(const side of [-1,1])solid(s+side*1.26,t,.13,.13,2.55)
  solid(s,t,1.81,5.08,1.07)
 }
 for(const [s,t] of [[103.42,14.3],[163.2,14],[229.65,15.5]])solid(s,t,3.28,.67,2.18)
 for(const [s,t] of [[136.83,15.81],[197.86,16.8],[250,16.76]])solid(s,t,2.69,.11,2.29)
 for(const [s,t] of [[169,54],[187,79]])for(const i of [-1,1])for(const j of [-1,1])solid(s+i*2.62,t+j*1.74,.211,.211,3.24)
 for(const [s,t] of lamps)solid(s,t,.184,.184,4.18)
 for(const [s,t] of [[100.5,10.68],[177.42,10.72],[238.32,9.3]])solid(s,t,.131,.131,3.05)
 for(const [s,t] of [[128.38,16],[136.83,16],[197.71,19],[206.45,19]])solid(s,t,2.55,.37,1.13)
 for(const [s,t] of [[153,53],[182,69],[195,46],[178,81],[160,76],[210,61]])solid(s,t,.39,.39,4.1)
 let enabled=false
 function setWalls(on:boolean){
  if(enabled===on)return
  enabled=on
  for(const [key,blocks] of footprint.cells){
   const current=walls.cells.get(key)??[]
   const next=on?current.concat(blocks):current.filter((q:Block)=>!blocks.includes(q))
   if(next.length)walls.cells.set(key,next)
   else walls.cells.delete(key)
  }
 }
 let deck:T.Mesh|undefined,furniture:T.Group|undefined
 function clear(){
  if(!furniture)return
  root.remove(furniture)
  furniture.traverse(o=>{if(o instanceof T.Mesh)o.geometry.dispose()})
  furniture=undefined;stats.released++
 }
 function update(active:boolean,eye:T.Vector3,day:number,pressure:number){
  const dx=eye.x+1056.8,dz=eye.z+2512.7
  const s=c*dx+d*dz,t=-d*dx+c*dz
  const range=Math.hypot(Math.max(0,-s,s-300),Math.max(0,-t-15,t-88),eye.y-9)
  const visible=active&&range<(deck?458:395)
  setWalls(visible)
  root.visible=stats.active=visible
  if(!visible){
   clear()
   if(deck){root.remove(deck);deck.geometry.dispose();deck=undefined}
   return
  }
  if(!deck){deck=paving(granite);root.add(deck)}
  glow.color.setScalar(.65+1.85*(1-day))
  const near=range<(stats.near?58:43)+(pressure<.42?5:0)
  if(range>(furniture?315:270)){clear();return}
  if(!furniture||stats.near!==near){
   const group=new T.Group()
   for(const pen of landscape(near,glow).values())for(const m of pen.finish().children.slice()){
    if(!(m instanceof T.Mesh))continue
    drape(m);m.userData.caster=m.castShadow;group.add(m)
   }
   look.paint(group)
   clear();furniture=group;root.add(group)
   stats.built++;stats.near=near
  }
  for(const m of furniture.children as T.Mesh[]){
   const sphere=m.geometry.boundingSphere!
   const edge=eye.distanceTo(sphere.center)-sphere.radius
   m.visible=edge<(near?98:240)+(m.visible?9:0)
   m.castShadow=m.userData.caster&&edge<(near?44:94)
  }
 }
 return {update}
}
