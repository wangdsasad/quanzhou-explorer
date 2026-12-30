// Run under v0.5 after author.py. Merge draws per material, retain all geometry.
import {readFile,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {palette} from './palette.mjs'
import {createRequire} from 'node:module'
const packer=createRequire(import.meta.url)('gltfpack')
const ids=process.argv[2]==='--all'
 ?JSON.parse(await readFile('src/heritage.json','utf8')).map(s=>s.id)
 :[process.argv[2]]
for (const id of ids){
if(!/^[a-z0-9-]+$/.test(id))throw Error('Invalid name')
const source=process.argv[3]??'../../workspace/泉州地标/export'
const targets=[]
for(const suffix of ['','-mid','-far']){
 const name=id+suffix+'.glb'
 const raw=palette(await readFile(resolve(source,name)))
 const original=JSON.parse(raw.subarray(20,20+raw.readUInt32LE(12)))
 const faces=original.meshes.flatMap(m=>m.primitives).reduce((n,p)=>n+original.accessors[p.indices].count/3,0)
 const target=suffix==='-far'?4500:suffix==='-mid'?33800:164000
 const simplify=faces>target*1.09?['-si',String(target/faces),'-se','0.003']:[]
 let game
 await packer.pack(['-i','source.glb','-o','game.glb','-cc','-vp','16','-vt','14','-km',...simplify],{
   read(path){if(path!=='source.glb')throw Error(path);return raw},
   write(path,data){game=Buffer.from(data)}
 })
 const doc=JSON.parse(game.subarray(20,20+game.readUInt32LE(12)))
 const primitives=doc.meshes.flatMap(m=>m.primitives)
 const count=primitives.reduce((n,p)=>n+doc.accessors[p.indices].count/3,0)
 console.log(name,game.length,'bytes',count,'tris',primitives.length,'primitives')
 targets.push([name,game])
}
for (const [name,data] of targets) await writeFile(resolve('public/landmarks',name),data)
}
