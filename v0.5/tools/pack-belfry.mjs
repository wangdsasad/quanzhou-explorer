// Only needed after a Blender re-export. Pass the gltfpack@0.25.0
// package directory as argv[2] if it isn't installed in this workspace.
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'

const source=await readFile('验收/钟楼精模/泉州钟楼.glb')
const json=b=>JSON.parse(b.subarray(20,20+b.readUInt32LE(12)))
const original=json(source)
const hand=/^(Hour|Minute)_[SENW]$/
for(const n of original.nodes){
 if(hand.test(n.name))continue
 delete n.name
 delete n.extras
}
// Let gltfpack batch the static architecture, preserving the 8 animated pivots.
const text=Buffer.from(JSON.stringify(original))
const padded=Buffer.alloc((text.length+3)&~3,32)
text.copy(padded)
const binary=Buffer.concat([source.subarray(0,20),padded,source.subarray(20+source.readUInt32LE(12))])
binary.writeUInt32LE(padded.length,12)
binary.writeUInt32LE(binary.length,8)
const pkg=process.argv.slice(2).find(arg=>arg!=='--check')
const packer=createRequire(import.meta.url)(pkg?resolve(pkg):'gltfpack')
let game
await packer.pack(['-i','tower.glb','-o','game.glb','-cc','-vp','16','-vt','14','-kn','-km','-ke'],{
 read(){return binary},
 write(path,bytes){assert.equal(path,'game.glb');game=Buffer.from(bytes)}
})
const g=json(game)
const pivots=g.nodes.filter(n=>hand.test(n.name))
assert.equal(new Set(pivots.map(n=>n.name)).size,8)
assert.ok(pivots.every(n=>Number.isFinite(n.extras?.poseMinutes)))
assert.equal(g.materials.filter(m=>m.occlusionTexture).length,10)
assert.equal(g.images.length,1)
assert.ok(g.extensionsRequired.includes('EXT_meshopt_compression'))
const triangles=asset=>asset.nodes.filter(n=>n.mesh!==undefined).flatMap(n=>asset.meshes[n.mesh].primitives)
 .reduce((sum,p)=>sum+asset.accessors[p.indices].count/3,0)
assert.equal(triangles(g),triangles(original))
const target='public/landmarks/belfry.glb'
if(process.argv.includes('--check'))assert.ok((await readFile(target)).equals(game),'Rebuild belfry.glb')
else{
 await mkdir('public/landmarks',{recursive:true})
 await writeFile(target,game)
}
console.log(source.length,'->',game.length,'bytes;',triangles(g),'triangles')
