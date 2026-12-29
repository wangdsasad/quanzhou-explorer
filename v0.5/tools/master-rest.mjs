// Produce the public glTF-space rest table from the neutral Blender export.
import {readFile,writeFile} from 'node:fs/promises'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {Vector3,Quaternion} from 'three'
import assert from 'node:assert/strict'
const b=await readFile('creator/master.glb')
const {scene}=await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')
scene.updateMatrixWorld(true)
const name=b=>b.userData.name??b.name
const clean=v=>v.toArray().map(n=>+n.toFixed(8))
const joints={}
scene.traverse(b=>{
 if(!b.isBone)return
 joints[name(b)]={parent:b.parent.isBone?name(b.parent):null,
  position:clean(b.getWorldPosition(new Vector3())),rotation:clean(b.getWorldQuaternion(new Quaternion()).normalize())}
})
assert.equal(Object.keys(joints).length,22)
assert.equal(joints.Root.parent,null)
const table={version:2,positionTolerance:.0001,angleToleranceDegrees:.05,mirrorTolerance:.005,
 ranges:{hipHeight:[.6,1.35],shoulderWidth:[.65,2],hipWidth:[.65,3],stance:[.7,3.4],collar:[.7,1.4],
  spine:[.55,1.8],headHeight:[.7,1.5],upperArm:[.7,1.3],forearm:[.7,1.3],thigh:[.6,1.35],shin:[.6,1.35]},joints}
const data=JSON.stringify(table,null,1)+'\n'
if(process.argv.includes('--write'))await writeFile('creator/rig-v2.json',data)
else assert.equal(await readFile('creator/rig-v2.json','utf8'),data,'the reference and the exported master differ')
console.log('QZ Biped v2 · 22 rest transforms verified')
