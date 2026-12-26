import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {checkSceneInputs} from './check-transport.mjs'
export const candidate=process.argv.includes('--candidate')
export const fixTrial=candidate&&process.env.QZ_TRIAL_STAGE==='fix'
export const releaseTrial=fixTrial||candidate&&process.env.QZ_TRIAL_STAGE==='release'
export const trialDir='tests/integration/'+(fixTrial?'footage-fix':releaseTrial?'footage-release':'footage-candidate')
export const trialGame=trialDir+'/网上泉州·百镇漫游.html'
export const game=candidate?trialGame:'../网上泉州·百镇漫游.html'
export const webDir=candidate?trialDir+'/web':'dist'
const read=async path=>JSON.parse(await readFile(path,'utf8'))
const hash=async path=>createHash('sha256').update(await readFile(path)).digest('hex')
let initial
// A development candidate is never a production release. Check the current
// exported snapshot and record any outstanding production locks explicitly.
export async function checkBuildScene(kind){
 if(!candidate)return checkSceneInputs()
 await mkdir(trialDir,{recursive:true})
 if(releaseTrial)return checkSceneInputs()
 let warning=''
 try{await checkSceneInputs()}catch(err){
  if(!String(err.message).startsWith('Scene export out of date:'))throw err
  warning=err.message
 }
 const current=await read('tests/flight/geometry-report.json')
 const required=['expansion/world/sceneGeometry.json','src/sceneLinks5.json','src/sceneLinksData.json','src/footageLots.json']
 const files=[...new Set([...Object.keys(current.sources),...required])]
 const hashes={},changes=[]
 for(const path of files){
  hashes[path]=await hash(path)
  if(current.sources[path]&&current.sources[path]!==hashes[path])changes.push(path)
 }
 // Changes in the video observation sheets are expected during review. Do
 // not accept a change to physical geometry since the latest scene export.
 const unexpected=changes.filter(p=>!/^expansion\/footage\/1[1-7]\.json$/.test(p)&&!/^src\/footage(Profiles|Facade)\.ts$/.test(p)&&!/^expansion\/footage\/(catalog|index)\.ts$/.test(p))
 assert.deepEqual(unexpected,[],'Stale physical scene sources, defer the candidate')
 if(initial)assert.deepEqual(hashes,initial,'Scene changed during candidate build')
 else initial=hashes
 const geometry=await read(required[0])
 const comparison=await read('tests/footage/17/comparison.json')
 assert.equal(geometry.roads.length,current.roads)
 assert.equal(new Set(geometry.buildings.map(b=>b.id)).size,56591)
 assert.equal(createHash('sha256').update(JSON.stringify(geometry.roads)).digest('hex'),comparison.report.roads)
 await writeFile(trialDir+'/'+kind+'-snapshot.json',JSON.stringify({candidate:true,productionLockPassed:!warning,warning,changes,hashes},null,2))
 if(warning)console.warn('TEST CANDIDATE ONLY. Production locks pending.',warning)
}
