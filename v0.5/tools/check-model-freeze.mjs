// Run from v0.5. Save copies of the two distributables outside the release
// tree so that an independent rebuild cannot silently change a comparison.
import {readFile,writeFile,readdir,copyFile,mkdir,access} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {basename} from 'node:path'
import assert from 'node:assert/strict'
const manifest='tests/master-rig/freeze.json',dir='node_modules/.mother-lab/frozen'
const builds=['tests/integration/west100-v05.html','../网上泉州·百镇漫游.html']
const sources=['creator/master.blend','creator/master.glb','creator/master.json','creator/rig-v2.json','creator/README.md',
 'creator/examples/马步亮掌.json','tools/blender-kit.py','tools/master-rest.mjs','tools/check-models.mjs','tools/check-model-browser.mjs',
 'index.html','src/main.ts','src/performer.ts','src/rig.ts','src/wardrobe.ts','src/avatar.ts','src/locomotion.ts',
 ...(await readdir('src/models')).sort().map(n=>'src/models/'+n),
 ...(await readdir('src/actions')).sort().filter(n=>/\.(ts|css)$/.test(n)).map(n=>'src/actions/'+n)]
const hash=async name=>createHash('sha256').update(await readFile(name)).digest('hex')
if(process.argv.includes('--freeze')){
 await mkdir(dir,{recursive:true})
 const record={createdUTC:new Date().toISOString(),algorithm:'SHA-256',files:{}}
 for(const f of [...sources,...builds])record.files[f]=await hash(f)
 for(const f of builds)await copyFile(f,dir+'/'+basename(f))
 await writeFile(manifest,JSON.stringify(record,null,2)+'\n',{flag:'wx'})
}
const record=JSON.parse(await readFile(manifest,'utf8'))
for(const [f,h] of Object.entries(record.files)){
 let target=f
 if(builds.includes(f)&&!process.argv.includes('--live')){
  const copy=dir+'/'+basename(f)
  if(await access(copy).then(()=>true,()=>false))target=copy
 }
 assert.equal(await hash(target),h,'different file: '+target)
}
console.log(record.createdUTC,Object.keys(record.files).length,'unchanged files',builds.map(f=>record.files[f].slice(0,12)))
