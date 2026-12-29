import * as T from 'three'

export function modelGuides(scene:T.Scene){
 const limits=new T.Group()
 const lines=(g:T.BufferGeometry,color:number)=>{
  const material=new T.LineBasicMaterial({color,transparent:true,opacity:.65,depthTest:false})
  const wire=new T.LineSegments(g,material)
  wire.renderOrder=5
  limits.add(wire)
  return wire
 }
 const box=new T.BoxGeometry(1.8,2.2,1.5)
 lines(new T.EdgesGeometry(box),0x849c96).position.y=1.1
 box.dispose()
 for(const [radius,color] of [[.31,0xbd6f26],[.55,0x118a70]]){
  const vertices:number[]=[]
  for(let j=0;j<64;j++){
   const a=j*Math.PI/32,b=(j+1)*Math.PI/32
   const x=radius*Math.cos(a),z=radius*Math.sin(a)
   for(const y of [.008,1.25])vertices.push(x,y,z,radius*Math.cos(b),y,radius*Math.sin(b))
   if(j%16===0)vertices.push(x,.008,z,x,1.25,z)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  lines(g,color)
 }
 let helper:T.SkeletonHelper|undefined
 scene.add(limits)
 return (root?:T.Group,base?:T.Group,guide?:{bones:boolean,bounds:boolean})=>{
  if(helper&&(helper.root!==root||!guide?.bones)){
   scene.remove(helper);helper.dispose();helper=undefined
  }
  limits.visible=!!(guide?.bounds&&root)
  if(limits.visible&&base)limits.quaternion.copy(base.quaternion)
  if(!root||!guide?.bones)return
  if(!helper){
   helper=new T.SkeletonHelper(root)
   helper.renderOrder=10;helper.frustumCulled=false
   scene.add(helper)
  }
 }
}
