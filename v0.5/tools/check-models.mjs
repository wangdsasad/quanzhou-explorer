import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import * as T from 'three'
import {createServer} from 'vite'
const srv=await createServer({configFile:false,server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true}})
try{
 const {decodeModel,joints,pruneModels}=await srv.ssrLoadModule('/src/models/asset.ts')
 const {protagonist}=await srv.ssrLoadModule('/src/performer.ts')
 const {Locomotion}=await srv.ssrLoadModule('/src/locomotion.ts')
 const {library}=await srv.ssrLoadModule('/src/actions/library.ts')
 const {template,parseAvatar}=await srv.ssrLoadModule('/src/avatar.ts')
 const {roadCar}=await srv.ssrLoadModule('/src/market/vehicles/models.ts')
 const {cars}=await srv.ssrLoadModule('/src/market/garage.ts')
 const bytes=b=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)
 const files=['creator/master.glb',...process.argv.slice(2)]
 const base=await readFile(files[0]),n=base.readUInt32LE(12)
 async function invalid(edit,reason){
  const meta=JSON.parse(base.subarray(20,20+n).toString())
  edit(meta)
  const s=Buffer.from(JSON.stringify(meta)),h=Buffer.alloc(20+Math.ceil(s.length/4)*4,32)
  base.copy(h,0,0,20);s.copy(h,20)
  const b=Buffer.concat([h,base.subarray(20+n)])
  b.writeUInt32LE(h.length-20,12);b.writeUInt32LE(b.length,8)
  await assert.rejects(decodeModel('bad.glb',bytes(b)),reason)
 }
 await invalid(j=>j.buffers[0].uri='unexpected.bin',/外部/)
 await invalid(j=>j.nodes.find(row=>row.name==='Head').name='Hair',/缺少骨骼/)
 await invalid(j=>j.nodes.find(row=>row.name==='QZ_Biped').scale=[1.1,1.1,1.1],/缩放/)
 await invalid(j=>j.nodes.find(row=>row.name==='QZ_Biped').translation=[0,.13,0],/原点/)
 await invalid(j=>j.nodes.find(row=>row.name==='Spine').translation[1]*=2,/高度/)
 await invalid(j=>j.nodes.find(row=>row.name==='Forearm_L').translation[1]*=.8,/镜像/)
 await invalid(j=>j.nodes.find(row=>row.name==='Mouth').translation[1]+=.005,/绑定矩阵/)
 await invalid(j=>{
  const index=j.nodes.findIndex(row=>row.name==='Mouth')
  j.nodes.find(row=>row.name==='Head').children=[]
  j.nodes.find(row=>row.name==='Chest').children.push(index)
 },/直接挂在/)
 await invalid(j=>j.meshes[0].primitives[0].attributes.JOINTS_1=0,/4 根/)
 await invalid(j=>j.accessors[j.meshes[0].primitives[0].indices].count=240001,/过大/)
 await invalid(j=>j.animations=[{}],/关闭动画/)
 await invalid(j=>j.materials=Array(9).fill({}),/8 种/)
 await invalid(j=>j.scenes[0].nodes.push(j.scenes[0].nodes[0]),/层级/)
 await assert.rejects(decodeModel('bad.glb',new ArrayBuffer(16*1024*1024)),/15 MB/)
 await assert.rejects(decodeModel('bad.glb',new ArrayBuffer(3)),/二进制/)
 console.log('Rejected bad headers, excessive sizes, resources, broken skeletons and weights')
 const previous=await readFile('tests/local-model/v1/compact.glb')
 await assert.rejects(decodeModel('master.glb',bytes(previous),undefined,true),/已锁定母骨架/)
 assert.equal((await decodeModel('anonymous.glb',bytes(previous))).stats.rest.locked,false)
 pruneModels([])
 for(const [i,path] of files.entries()){
  const data=await readFile(path),asset=await decodeModel('anonymous.glb',bytes(data))
  if(!i)assert.equal(asset.stats.rest.locked,true)
  if(asset.stats.rest.locked)assert.ok((await decodeModel('renamed.glb',bytes(data),undefined,true)).stats.rest.locked)
  else await assert.rejects(decodeModel('renamed.glb',bytes(data),undefined,true),/已锁定母骨架/)
  const look={...template(0),model:asset.id}
  assert.equal(parseAvatar(look).model,undefined)
  const a=protagonist(0,look),motion=new Locomotion(()=>0)
  const {get,byName}=joints(a.root)
  assert.equal(byName.size,asset.stats.bones)
  assert.ok(byName.size>=22)
  const position=k=>get(k).getWorldPosition(new T.Vector3())
  const original=get('Hips').position.clone()
  motion.reset(0,0,0,0)
  let count=0,maxGrip=0
  for(const riding of [false,true]){
   a.pose(0,0,0,riding,!riding)
   a.root.updateMatrixWorld(true)
   const box=new T.Box3()
   a.root.traverse(o=>{if(o.isSkinnedMesh)box.expandByObject(o,true)})
   if(!riding)assert.ok(Math.abs(box.min.y)<.051)
   else for(const [side,d] of [['_L',1],['_R',-1]]){
    maxGrip=Math.max(maxGrip,position('Grip'+side).distanceTo(new T.Vector3(.312*d,1.016,.337)))
   }
  }
  if(!i)assert.ok(maxGrip<.02,'handle error '+maxGrip)
  const byPose={}
  for(const clip of library){
   let gap=Infinity
   for(const f of clip.frames){
    a.root.rotation.y=0
    a.perform(motion,undefined,{pose:f.pose,weight:1,breath:0})
    a.root.updateMatrixWorld(true)
    count++
    for(const b of byName.values())assert.ok(b.matrixWorld.elements.every(Number.isFinite),b.name+' / '+clip.name)
    gap=Math.min(gap,position('Grip_L').distanceTo(position('Grip_R')))
    if(clip.id==='wave'&&f.at===1.24){
     assert.ok(position('Grip_R').y>position('UpperArm_R').y)
    }
   }
   if(clip.id==='clap')byPose.clap=gap
  }
  if(!i)assert.ok(byPose.clap<.112,'clap '+byPose.clap)
  const prop=new T.Group()
  prop.position.set(-.34,0,.355)
  a.root.rotation.y=0
  a.perform(motion,{model:prop,lift:.39,turn:0})
  const propError=position('Grip_R').distanceTo(prop.position)
  if(!i)assert.ok(propError<.005,'prop error '+propError)
  prop.removeFromParent()
  motion.requestJump()
  let highest=-Infinity
  for(let k=0;k<144;k++){
   const dt=1/120
   motion.plan(dt,0,0,0,0,0);motion.commit(dt,0,0,0,0,0)
   a.perform(motion)
   highest=Math.max(highest,position('Hips').y)
  }
  assert.ok(highest>asset.stats.hips+.75)
  const other=protagonist(0,look)
  assert.notEqual(joints(other.root).get('Head'),get('Head'))
  other.dispose()
  const car=roadCar(cars.find(c=>c.id==='taohai'))
  car.sit(look,a.root.getObjectByName('head'))
  assert.ok(joints(car.driver).byName.size>=22)
  car.clearDriver()
  assert.ok(get('Hips').position.distanceTo(original)<.1)
  a.dispose();pruneModels([])
  console.log(path,{rest:asset.stats.rest,bones:asset.stats.bones,tris:asset.stats.tris,actions:library.length,frames:count,handleError:maxGrip,propError,clapGap:byPose.clap,warnings:asset.stats.warnings})
 }
}finally{await srv.close()}
