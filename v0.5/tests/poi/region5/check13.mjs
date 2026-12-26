/** Runs the same physical checks as group 12 in an isolated v0.5 test directory. */
import {readFile,writeFile,unlink} from 'node:fs/promises'
import assert from 'node:assert/strict'
const arg=key=>process.argv[process.argv.indexOf(key)+1]
const dir=process.argv.includes('--draft')?arg('--draft'):null
if(dir)assert(/^[a-zA-Z0-9]+$/.test(dir))
const here=name=>new URL(name,import.meta.url)
let src=await readFile(here('../../../expansion/world/check5.mjs'),'utf8')
src=src.replace('port:5192','port:5193').replace('configFile:false',"configFile:false,cacheDir:'v0.5/tests/poi/region5/.vite13'")
 .replace("new URL('../../../',import.meta.url)","new URL('../../../../',import.meta.url)")
 .replace("new URL('../../'+name,import.meta.url)","new URL('../../../'+name,import.meta.url)")
 .replace("new URL('legacyIds5.json',import.meta.url)","new URL('../../../expansion/world/legacyIds5.json',import.meta.url)")
 .replace("import('../../tests/flight/scenePavement.mjs')","import('../../flight/scenePavement.mjs')")
if(dir){
 // Resolve only the three new source arrays to this test build. All geometry,
 // streaming, actor, collision, ground and pavement code remains unmodified.
 const key="if(id.endsWith('/v0.5/src/views.ts'))"
 assert(src.includes(key))
 src=src.replace(key,"if(id.endsWith('/v0.5/expansion/world/streets.ts'))return source.replace('../region5/{corridors,streets,footprints,towns}.json','../../tests/poi/region5/"+dir+"/{corridors,streets,footprints,towns}.json')\n  "+key)
 await writeFile(here(dir+'/towns.json'),await readFile(here('../../../expansion/region5/towns.json')))
}
const loader=here('.physical13.mjs')
await writeFile(loader,src)
try{await import(loader.href)}finally{await unlink(loader)}
