import {build} from 'esbuild'
import {writeFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {Vector3,PerspectiveCamera} from 'three'
import assert from 'node:assert/strict'
const base=new URL('../../',import.meta.url)
const result=await build({entryPoints:[fileURLToPath(new URL('src/actors.ts',base))],format:'esm',bundle:true,write:false,platform:'node'})
const {protagonist,scooter}=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].contents).toString('base64'))
const results=[]
for(const id of [0,1,2,3,4]){
const hero=protagonist(id),bike=scooter()
bike.position.y=.009;bike.userData.mounted(true)
const sides=[hero.root.children.slice(1,7),hero.root.children.slice(7,13)]
function check(step){
 let minSole=Infinity,maxPlantError=0,maxAnkleGap=0
 for(let frame=0;frame<180;frame++){
  const phase=frame*Math.PI/90
  hero.pose(phase,step,0)
  hero.root.updateMatrixWorld(true)
  for(const [i,[,shin,foot]] of sides.entries()){
   const ankle=shin.localToWorld(new Vector3(0,-.402,0))
   maxAnkleGap=Math.max(maxAnkleGap,ankle.distanceTo(foot.position))
   let height=Infinity
   const mesh=foot.children[0],pos=mesh.geometry.attributes.position,v=new Vector3()
   for(let j=0;j<pos.count;j++)height=Math.min(height,v.fromBufferAttribute(pos,j).applyMatrix4(mesh.matrixWorld).y)
   minSole=Math.min(minSole,height)
   if((phase/Math.PI+i)%2<(step===.98?.68:1))maxPlantError=Math.max(maxPlantError,Math.abs(height-.015))
  }
 }
 return {step,minSole,maxAnkleGap,maxPlantError}
}
function projected(ride){
 hero.pose(0,0,0,ride)
 const cam=new PerspectiveCamera(60,16/9,.075,550)
 const [h,d]=ride?[3.48,9.2]:[2.83,7.5]
 cam.position.set(0,h,-d);cam.lookAt(0,h-d*Math.tan(Math.PI/15),0);cam.updateMatrixWorld(true)
 const v=new Vector3()
 let high=Infinity,low=0,top=0
 for(const group of ride?[hero.root,bike]:[hero.root]){
  group.updateMatrixWorld(true)
  group.traverseVisible(m=>{
   if(!m.isMesh||!m.castShadow)return
   const attr=m.geometry.attributes.position
   for(let j=0;j<attr.count;j++){
    v.fromBufferAttribute(attr,j).applyMatrix4(m.matrixWorld)
    top=Math.max(top,v.y)
    const y=50-50*v.project(cam).y
    high=Math.min(high,y);low=Math.max(low,y)
   }
  })
 }
 return {ride,top,head:high,foot:low,ratio:low-high}
}
const steps=[0,.69,.98].map(check)
const projection=[false,true].map(projected)
const contact=sides.map(([,shin,foot,arm,forearm,hand],i)=>{
 const grip=new Vector3((i?1:-1)*.38*.823,1.114*.904+.009,.368*.914)
 const wrist=forearm.localToWorld(new Vector3(0,-.254,0))
 const knee=shin.localToWorld(new Vector3(0,-.402,0))
 const mesh=foot.children[0],attr=mesh.geometry.attributes.position,v=new Vector3()
 let bottom=Infinity
 for(let j=0;j<attr.count;j++)bottom=Math.min(bottom,v.fromBufferAttribute(attr,j).applyMatrix4(mesh.matrixWorld).y)
 return {gripGap:hand.position.distanceTo(grip),wristToPalm:wrist.distanceTo(hand.position),ankleGap:knee.distanceTo(foot.position),soleToDeck:bottom-(.369*.904+.009)}
})
console.log(id,projection[0].ratio,projection[1].ratio,contact[0].wristToPalm)
results.push({id,steps,projection,contact})
for(const s of steps)assert.ok(s.minSole>=0&&s.maxPlantError<.002&&s.maxAnkleGap<.012)
for(const c of contact)assert.ok(c.gripGap<.003&&c.wristToPalm<.046&&c.ankleGap<.003&&Math.abs(c.soleToDeck)<.003)
assert.ok(projection[0].ratio>=18&&projection[0].ratio<=20)
assert.ok(projection[1].ratio>=16&&projection[1].ratio<=18)
}
await writeFile(new URL('人物设计/关节与投影.json',import.meta.url),JSON.stringify(results,null,2))
