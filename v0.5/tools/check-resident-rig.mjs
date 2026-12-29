import assert from 'node:assert/strict'
import * as T from 'three'
import {createServer} from 'vite'

const server=await createServer({configFile:false,server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true}})
try{
 const get=path=>server.ssrLoadModule('/src/'+path+'.ts')
 const {residentRig}=await get('models/resident')
 const {joints}=await get('models/asset')
 const {inspectRest}=await get('models/master')
 const {protagonist}=await get('performer')
 const {Locomotion}=await get('locomotion')
 const {initialAvatar,parseAvatar,proportions,asResident,template,defaultBody}=await get('avatar')
 const {rollAppearance,fields}=await get('appearance')
 const {library}=await get('actions/library')
 const base=initialAvatar()
 const standard=residentRig({...base,...defaultBody})
 assert.equal(inspectRest(joints(standard.group).byName,true).locked,true)
 assert.equal(inspectRest(joints(residentRig(base).group).byName,false).locked,false)
 assert.deepEqual(parseAvatar({bird:true}),base)
 assert.deepEqual(parseAvatar(base),base)
 for(let i=0;i<5;i++){
  const migrated=asResident(template(i))
  assert.equal(migrated.hat,0)
  assert.equal(migrated.bag,false)
  assert.equal(migrated.shirt,base.shirt)
  assert.ok(migrated.resident)
 }
 let seed=12345
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 for(let i=0;i<150;i++){
  const a=rollAppearance(base,undefined,random)
  assert.deepEqual(parseAvatar(a),a)
  assert.ok(a.hat===0&&!a.bag&&a.jacket===base.jacket&&a.shirt===base.shirt&&a.nickname===base.nickname)
  const section=i%fields.length,b=rollAppearance(a,section,random)
  for(const key in a)if(!fields[section].includes(key))assert.equal(b[key],a[key],key)
  residentRig(a)
 }
 const shapes=[]
 for(let mask=0;mask<256;mask++){
  const a={...base}
  Object.entries(proportions).forEach(([k,range],i)=>{a[k]=range[mask>>i&1]})
  residentRig(a)
  if([0,85,170,255].includes(mask))shapes.push(a)
 }
 let frames=0
 for(const a of [base,...shapes]){
  const actor=protagonist(0,a),motion=new Locomotion(()=>0)
  const {byName,get}=joints(actor.root)
  assert.equal(byName.size,22)
  const world=k=>get(k).getWorldPosition(new T.Vector3())
  motion.reset(0,0,0,0)
  actor.pose(0,0,0,false,true);actor.root.updateMatrixWorld(true)
  assert.ok(world('Head').y>world('Hips').y)
  for(const side of ['_L','_R']){
   const foot=world('Foot'+side)
   assert.ok(Math.abs(foot.y-.079)<.04,'ankle '+foot.y)
  }
  actor.pose(0,0,0,true,false);actor.root.updateMatrixWorld(true)
  if(a===base)for(const [side,i] of [['_L',1],['_R',-1]]){
   const dist=world('Grip'+side).distanceTo(new T.Vector3(.312*i,1.016,.337))
   assert.ok(dist<.025,'grip '+dist)
  }
  for(const clip of library)for(const f of clip.frames){
   actor.root.rotation.y=0
   actor.perform(motion,undefined,{pose:f.pose,weight:1,breath:0})
   actor.root.updateMatrixWorld(true)
   for(const bone of byName.values())assert.ok(bone.matrixWorld.elements.every(Number.isFinite),bone.name+' '+clip.id)
   if(clip.id==='wave'&&f.at===1.24)assert.ok(world('Grip_R').y>world('UpperArm_R').y)
   frames++
  }
  actor.dispose()
 }
 console.log('22 master joints, 256 body limits, 150 randomized avatars,',library.length,'clips,',frames,'frames passed')
}finally{await server.close()}
