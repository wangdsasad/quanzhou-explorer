import * as T from 'three'
import {relief,terrainY} from './height'

// Only for the game. Do not append this unsurveyed line to the map,
// the public road network or the merged data download.
export function crestWalk(){
 const {path,breaks,branch}=relief!
 const begin=breaks.at(-2)!,end=breaks.at(-1)!
 const trail=path.filter(p=>p[2]>=begin)
 const group=new T.Group()
 group.name='清源山 · 峰顶模拟段'
 const pos:number[]=[],rgb:number[]=[],indices:number[]=[],tint=new T.Color()
 const section=(s:number)=>{
  const j=Math.max(1,trail.findIndex(p=>p[2]>=s))
  const [x,z,a]=trail[j-1],[u,v,b]=trail[j]
  const t=(s-a)/(b-a)
  return {x:x+(u-x)*t,z:z+(v-z)*t}
 }
 function point(s:number,width:number,lift:number){
  const p=section(s),a=section(Math.max(begin,s-.85)),b=section(Math.min(end,s+.85))
  const k=width/Math.hypot(b.x-a.x,b.z-a.z)
  const x=p.x+k*(b.z-a.z),z=p.z-k*(b.x-a.x)
  pos.push(x,terrainY(x,z)+lift,z)
  rgb.push(tint.r,tint.g,tint.b)
 }
 const near=begin+4.2,n=Math.ceil((end-near)/.56)
 for(let k=0;k<n;k++){
  const s=near+(end-near)*k/n,t=near+(end-near)*(k+1)/n
  const w=1.18
  for(let j=0;j<5;j++){
   const side=j===0||j===4
   const a=[-w-.14,-w,-.34,.41,w,w+.14]
   const y=side?.048:.022
   const id=pos.length/3
   tint.setHex(side?0x94846e:[0xb7aa90,0xb8ac96,0xc0b39d,0xaea38d,0xb3a892][(k*3+j*j)%5])
   point(s+.004,a[j]+.004,y);point(s+.004,a[j+1]-.004,y)
   point(t-.004,a[j+1]-.004,y);point(t-.004,a[j]+.004,y)
   indices.push(id,id+1,id+2,id,id+2,id+3)
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 geo.setIndex(indices);geo.computeVertexNormals()
 const mesh=new T.Mesh(geo,new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true}))
 mesh.name='清源山 · 模拟山径';mesh.receiveShadow=true
 group.add(mesh)
 // Markers are off the tread. Neither asserts the existence of a real
 // monument, route designation or surveyed benchmark.
 function marker(x:number,z:number,yaw:number,top:boolean){
  const g=new T.Group()
  g.position.set(x,terrainY(x,z),z);g.rotation.y=yaw
  const box=(y:number,w:number,h:number,d:number,col:number)=>{
   const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshLambertMaterial({color:col}))
   m.position.y=y;m.castShadow=m.receiveShadow=true;g.add(m)
  }
  if(top){
   box(.10,1.84,.47,.95,0x766e64)
   box(.78,1.46,1.13,.5,0x888276)
   box(1.4,1.64,.14,.65,0xa09989)
  }else{
   box(.49,.14,1.65,.14,0x71533b)
   box(1.22,1.42,.60,.11,0x56402d)
  }
  const canvas=document.createElement('canvas')
  canvas.width=640;canvas.height=288
  const c=canvas.getContext('2d')!
  c.fillStyle=top?'#354840':'#4b382c';c.fillRect(0,0,640,288)
  c.lineWidth=5;c.strokeStyle='#bfaa75';c.strokeRect(12,12,616,264)
  c.fillStyle='#fff0cb';c.textAlign='center'
  c.font='bold 92px "Microsoft YaHei",sans-serif';c.fillText(top?'清 源 山':'模拟山径',320,135)
  c.font='48px "Microsoft YaHei",sans-serif';c.fillText(top?'峰 点   ·   游戏示意':'游戏示意  ·  '+Math.round(end-begin)+' m',320,226)
  const paint=new T.CanvasTexture(canvas);paint.colorSpace=T.SRGBColorSpace
  const sign=new T.Mesh(new T.PlaneGeometry(1.30,.57),new T.MeshBasicMaterial({map:paint}))
  sign.position.set(0,top?.85:1.22,top?.256:.061);g.add(sign);group.add(g)
 }
 const [x,z]=branch.peak
 // Shallow stone rings mark the turn here. Keep the centre clear, with
 // the same walkable height as the underlying summit lattice.
 const paving=new T.Group()
 paving.name='峰点 · 回转铺地'
 const topY=terrainY(x,z)
 for(const [inner,outer,col] of [[0,.58,0xa39170],[.59,.77,0x6d746b],[.78,3.43,0xb6ac93],[3.44,3.56,0x75786a],[3.57,4.2,0xac9e88]]){
  const top=new T.Mesh(new T.RingGeometry(inner,outer,48),new T.MeshLambertMaterial({color:col}))
  top.rotation.x=-Math.PI/2;top.position.set(x,topY+.035,z)
  top.receiveShadow=true;paving.add(top)
 }
 for(let i=0;i<16;i++){
  const f=i*Math.PI/8
  const joint=new T.Mesh(new T.BoxGeometry(.012,.006,3.42),new T.MeshLambertMaterial({color:0x938671}))
  joint.rotation.y=f;joint.position.set(x+2.49*Math.sin(f),topY+.035,z+2.49*Math.cos(f))
  paving.add(joint)
 }
 group.add(paving)
 // Weathered granite and low scrub outside the walking strip.
 const scrub=new T.InstancedMesh(new T.DodecahedronGeometry(1),new T.MeshLambertMaterial({color:0xffffff}),210)
 const at=new T.Vector3(),scale=new T.Vector3(),rot=new T.Quaternion(),matrix=new T.Matrix4()
 let seed=506190,count=0
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 for(let s=begin+13;s<end-5;s+=1.3+random()*2.8){
  const p=section(s),q=section(s+.8),side=random()>.48?1:-1
  for(let j=0;j<5;j++){
   const w=(3+random()*3)*side
   const u=p.x+w*(q.z-p.z)+random()-.5,v=p.z-w*(q.x-p.x)+random()-.5
   const rock=j<2,r=rock?.42+random()*.57:.24+random()*.44
   at.set(u,terrainY(u,v)+(rock?-.14:.12),v)
   scale.set(r*1.3,r*.73,r)
   rot.setFromEuler(new T.Euler(random()*.35,random()*6,random()*.38))
   scrub.setMatrixAt(count,matrix.compose(at,rot,scale))
   scrub.setColorAt(count++,tint.setHex(rock?(j?0x827b6c:0x9c9282):[0x5c732f,0x506336,0x72803a][j-2]))
  }
 }
 scrub.count=count;scrub.castShadow=scrub.receiveShadow=true
 group.add(scrub)
 marker(x+2.82,z+2.62,Math.PI+.59,true)
 const p=section(begin+12)
 marker(p.x+2.02,p.z-1.45,Math.PI+.68,false)
 return group
}
