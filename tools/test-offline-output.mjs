import assert from 'node:assert/strict'
import {mkdir,mkdtemp,readFile,readdir,rm,writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {test} from 'node:test'
import {offlineOutput} from './offline-output.mjs'
import {offlineData} from '../v0.5/tools/offline-data.mjs'

async function directory(t){
 const dir=await mkdtemp(join(tmpdir(),'qz-offline-'))
 t.after(()=>rm(dir,{recursive:true,force:true}))
 return dir
}
test('both module identifiers and equal-sized payloads are independent of read order and checkout path',async t=>{
 async function render(order){
  const root=await directory(t),data=offlineData({root}),modules={},imports=[]
  for(const i of order){
   const file=join(root,i+'.json'),id=file+'?raw'
   await writeFile(file,JSON.stringify({s:'泉州'.repeat(25000)}))
   modules[id]={}
   imports[i]=await data.plugin.load(id)
  }
  assert.notEqual(imports[0],imports[1])
  return data.embed({modules,code:imports.join('\n')})
 }
 assert.equal(await render([0,1]),await render([1,0]))
})
test('shared v0.3 module has the same identifier through a nested workspace junction',async t=>{
 const dir=await directory(t),folder=join(dir,'v0.3','expansion','geo')
 await mkdir(folder,{recursive:true})
 const file=join(folder,'base.json')
 await writeFile(file,JSON.stringify({s:'泉州'.repeat(25000)}))
 const compile=root=>offlineData({root}).plugin.load(file+'?raw')
 assert.equal(await compile(join(dir,'v0.5')),await compile(join(dir,'isolated','build','v0.5')))
})
test('failed validation, concurrent edits, --check and --compare never replace a release',async t=>{
 const dir=await directory(t),file=join(dir,'release.html')
 await writeFile(file,'original')
 const publish=await offlineOutput(file)
 await assert.rejects(publish('update',()=>{throw Error('validation failed')}),/validation failed/)
 assert.equal(await readFile(file,'utf8'),'original')
 await writeFile(file,'concurrent edit')
 await assert.rejects(publish('update'),/Destination changed/)
 assert.deepEqual(await readdir(dir),['release.html'])
 for(const mode of ['--check','--compare']){
  process.argv.push(mode)
  try{
   const verify=await offlineOutput(file)
   if(mode==='--check')await verify('update')
   else{
    await assert.rejects(verify('update'),/Offline release mismatch/)
    await verify('concurrent edit')
   }
  }finally{process.argv.pop()}
  assert.equal(await readFile(file,'utf8'),'concurrent edit')
 }
 await (await offlineOutput(file))('updated')
 assert.equal(await readFile(file,'utf8'),'updated')
})
