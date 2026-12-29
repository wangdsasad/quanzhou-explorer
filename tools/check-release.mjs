// Node 24. Read-only by default. --stage builds in a NEW directory, then
// compares each staged file against a separate, fresh in-memory build.
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {main,west,shortcuts} from './release-shortcuts.mjs'
import {copyFile,mkdir,readFile,readdir,writeFile} from 'node:fs/promises'
import {basename,dirname,resolve} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {parseArgs} from 'node:util'

const root=fileURLToPath(new URL('../',import.meta.url))
const {values:opts}=parseArgs({options:{
 stage:{type:'string'},preview:{type:'string'},version:{type:'string'},browser:{type:'boolean'}
}})
assert.ok(!opts.version||opts.version==='v0.5','Only v0.5 is published. Use --version v0.5 or omit the flag.')
assert.ok(!('stage' in opts&&'preview' in opts),'Choose --stage or --preview')
const stage=opts.stage!==undefined,preview=stage||opts.preview!==undefined
const target=preview?resolve(opts.stage??opts.preview):root
if(stage)await mkdir(target)
const env={...process.env}
delete env.LOOK_FILE
delete env.QZ_OFFLINE_PREVIEW
if(preview)env.QZ_OFFLINE_PREVIEW=target
const pages=[['v0.5',main,'ride'],['v0.5',west,'west','--west100']]
const checks=[]
// Both editions and shortcuts must describe the same source revision.
async function inputs(){
 const dirs=['museum','v0.3/src','v0.3/expansion/geo','v0.5/src','v0.5/public','v0.5/expansion']
 const files=new Set(['tools/offline-output.mjs','tools/release-shortcuts.mjs','tools/check-release.mjs',
  'tools/release-browser.mjs','package-lock.json','v0.5/index.html','v0.5/package.json'])
 for(const name of ['offline','offline-data','terrain-gate','footage-candidate','check-transport','check-towns'])
  files.add('v0.5/tools/'+name+'.mjs')
 for(const dir of dirs){
  const path=resolve(root,dir)
  for(const item of await readdir(path,{recursive:true,withFileTypes:true})){
   if(resolve(item.parentPath,item.name)===resolve(root,'v0.5/src/transit/voice.json'))continue
   if(item.isFile()&&/\.(?:[cm]?js|ts|json|css|png|jpe?g|svg|webp|woff2?|glsl|txt)$/i.test(item.name))
    files.add(resolve(item.parentPath,item.name))
  }
 }
 const hashes={}
 for(const file of files)hashes[file]=createHash('sha256').update(await readFile(resolve(root,file))).digest('hex')
 return hashes
}
function run(version,...args){
 const result=spawnSync(process.execPath,args,{cwd:resolve(root,version),env,stdio:'inherit'})
 if(result.error)throw result.error
 if(result.status!==0)throw Error([version,...args].join(' ')+' failed')
}
run('v0.5','tools/terrain-gate.mjs')
const before=await inputs()
for(const [version,path,start,flag] of pages){
 const args=['tools/offline.mjs',...(flag?[flag]:[])]
 if(stage)run(version,...args)
 run(version,...args,'--compare')
 checks.push({version,file:resolve(target,preview?basename(path):path),start})
}
// The stand-alone preview is also consumed by specialist tests that expect
// a flat directory. Mirror West Street at its shipping path for the bookmark.
if(preview){
 const flat=resolve(target,basename(west)),nested=resolve(target,west)
 if(stage){
  await mkdir(dirname(nested),{recursive:true})
  await copyFile(flat,nested)
 }
 assert.ok((await readFile(nested)).equals(await readFile(flat)),'West Street shortcut points to stale bytes')
}
for(const {file:path,game,hash,html} of shortcuts){
 const file=resolve(target,path),source=resolve(root,path)
 const expected=html??await readFile(source,'utf8')
 if(stage){
  await mkdir(dirname(file),{recursive:true})
  await writeFile(file,expected,{flag:'wx'})
 }
 const text=await readFile(file,'utf8')
 assert.equal(text,expected,path+' shortcut changed')
 const url=pathToFileURL(resolve(target,game)).href+'#'+hash
 const href=text.match(/<a\b[^>]*\bhref="([^"]+)"/i)?.[1]
 assert.equal(new URL(href,pathToFileURL(file)).href,url,path+' link')
 if(html||hash==='bus')assert.equal(new URL(text.match(/;url=([^"]+)"/i)?.[1],pathToFileURL(file)).href,url,path+' redirect')
 else assert.match(text,/location\.replace\(document\.getElementById\('start'\)\.href\)/)
 checks.push({version:'v0.5',file,hash,url})
}
if(opts.browser){
 const {checkEntries}=await import('./release-browser.mjs')
 await checkEntries(checks)
}
const after=await inputs()
const changed=[...new Set([...Object.keys(before),...Object.keys(after)])].filter(f=>before[f]!==after[f])
assert.deepEqual(changed,[],'Release inputs changed during verification: '+changed.join(', '))
console.log('Offline releases and shortcuts OK',checks.length,target)
