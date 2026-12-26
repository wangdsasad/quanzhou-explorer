// This is a studio view of the game's meshes. No changes to game scenes,
// save files or production exports are needed to photograph a single model.
import {build} from 'vite'
import {chromium} from 'playwright'
import {resolve} from 'node:path'
import {mkdir,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const bundle=await build({
 configFile:false,logLevel:'error',resolve:{dedupe:['three']},
 plugins:[{name:'inspect-street-house',transform(code,id){
  if(id.endsWith('/src/city.ts'))return code+'\nexport {house,floors}'
 }}],
 build:{minify:false,write:false,lib:{entry:'tools/design-studio.js',name:'Studio',formats:['iife']},rollupOptions:{output:{inlineDynamicImports:true}}}
})
const dir=resolve('tests/design/models')
await mkdir(dir,{recursive:true})
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',args:['--ignore-gpu-blocklist','--enable-unsafe-swiftshader']})
try{
 const p=await browser.newPage({offline:true})
 const errors=[]
 p.on('pageerror',err=>errors.push(err.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await p.addScriptTag({content:bundle[0].output.find(v=>v.type==='chunk'&&v.isEntry).code})
 const names=await p.evaluate(()=>Studio.prepare())
 assert.equal(names.length,new Set(names).size)
 const requested=process.argv.slice(2)
 for(const [i,id] of names.entries()){
  if(requested.length&&!requested.includes(id))continue
  const data=await p.evaluate(id=>Studio.render(id),id)
  assert.ok(data.startsWith('data:image/jpeg;base64,'),id)
  await writeFile(resolve(dir,id+'.jpg'),Buffer.from(data.split(',')[1],'base64'))
  if(i%15===0)console.log(i+1,'/',names.length,id)
 }
 assert.deepEqual(errors,[])
 console.log('Model previews',names.length)
}finally{await browser.close()}
