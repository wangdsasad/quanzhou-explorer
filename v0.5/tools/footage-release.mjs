// Publish the reviewed bytes only. This command does not rebuild on approval.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFile,writeFile,readdir,stat,cp,rename,mkdir,copyFile} from 'node:fs/promises'
import {spawnSync} from 'node:child_process'
import {auditFootage} from './check-footage.mjs'
import {checkSceneInputs,checkTransport} from './check-transport.mjs'

import {preserved} from './footage-supplement.mjs'
const fix=process.env.QZ_TRIAL_STAGE==='fix'
const stage='tests/integration/'+(fix?'footage-fix':'footage-release'),rootGame='../网上泉州·百镇漫游.html'
const candidate=stage+'/网上泉州·百镇漫游.html',manifest=stage+'/release.json'
const digest=async path=>createHash('sha256').update(await readFile(path)).digest('hex')
const read=async path=>JSON.parse(await readFile(path,'utf8'))
async function tree(dir){
 const result={}
 for(const name of (await readdir(dir,{recursive:true})).sort()){
  const path=dir+'/'+name
  if((await stat(path)).isFile())result[name]=await digest(path)
 }
 return result
}
function run(command,args){
 const windows=command==='npm'&&process.platform==='win32'
 const ret=spawnSync(windows?'npm.cmd':command,args,{stdio:'inherit',shell:windows,env:{...process.env,QZ_TRIAL_STAGE:fix?'fix':'release'}})
 if(ret.error)throw ret.error
 assert.equal(ret.status,0,command+' '+args.join(' '))
}
async function inputs(){
 const scene=await checkSceneInputs(),network=await checkTransport()
 const a=await auditFootage()
 assert.deepEqual(a.problems,[])
 assert.deepEqual(a.missingSourceDates,[])
 const counts=[a.associatedStreets,a.reviewedRecords,Object.values(a.parameterCounts).reduce((n,m)=>n+m,0),a.correctedLots.length]
 if(fix){
  const raw={}
  for(let n=11;n<=17;n++)raw[n+'.json']=await readFile('expansion/footage/'+n+'.json','utf8')
  await preserved(raw)
  const approved=await read('tests/footage/16/supplement/approved.json')
  for(const [file,data] of Object.entries(raw))assert.equal(createHash('sha256').update(data).digest('hex'),approved.digests[file],file+' has not been reviewed')
  assert.deepEqual(counts,approved.counts)
  assert.deepEqual([a.verifiedStreets,a.attachmentOnly,a.frames,a.sources,a.verifiedStreetModels],approved.details)
  assert.ok(a.verifiedStreets>=142&&a.verifiedStreetModels>=27)
  const baseline=await read('tests/integration/footage-release/release.json')
  assert.equal(await digest(rootGame),baseline.sha)
  assert.deepEqual(await tree('dist'),baseline.web)
 }else assert.deepEqual(counts,[152,56,213,15])
 assert.deepEqual(a.uncorrectedLots,[])
 const {matches,report}=await read('tests/footage/17/comparison.json')
 assert.deepEqual(matches.map(x=>x.id).sort(),a.correctedLots.slice().sort())
 assert.ok(matches.every(row=>row.delta<=.002))
 assert.equal(report.count,26299)
 if(fix){
  const before=await read('tests/integration/footage-release/evidence-822088/export-sha256.json')
  const after=await read('tests/flight/export-sha256.json')
  assert.deepEqual(after.artifacts,before.artifacts)
  assert.deepEqual(after.shared,before.shared)
  const changed=[...new Set([...Object.keys(before.inputs),...Object.keys(after.inputs)])].filter(k=>before.inputs[k]!==after.inputs[k])
  assert.deepEqual(changed.filter(k=>!/^src\/(county|footageProfiles|footageFacade)\.ts$|^expansion\/footage\/1[123]\.json$/.test(k)),[],'Unexpected change to routing, geography or scene')
  const prior=await read('tests/integration/footage-release/trial.json')
  assert.ok(prior.technicalPassed&&prior.sha===await digest(rootGame))
  const old=await read('tests/integration/footage-release/evidence-822088/scene-check.json')
  assert.equal(old.summary.buildingIds,56591)
  assert.deepEqual([old.checkedStreets,old.summary.roadParts,old.summary.linkCount,old.towns.length,old.sailing.length],[16012,26299,37087,72,2])
  await mkdir(stage,{recursive:true})
  await writeFile(stage+'/identity.json',JSON.stringify({previous:prior.sha,artifacts:after.artifacts,changed,previousScene:old.summary,network},null,2))
 }
 const src=await tree('src')
 for(const file of ['index.html','tests/flight/export-sha256.json','tests/flight/geometry-report.json','public/west.json','public/region.json'])src[file]=await digest(file)
 return {scene,network,footage:a.fingerprint,src,...fix?{counts}:{}}
}
async function bytes(){return {sha:await digest(candidate),bytes:(await stat(candidate)).size,web:await tree(stage+'/web')}}
const mode=process.argv[2]
if(mode==='stage'){
 assert.ok(fix,'822088 is archived. Select the separately approved fix stage.')
 const before=await inputs(),previous={hash:await digest(rootGame),dist:await tree('dist')}
 run('npm',['run','candidate:footage'])
 assert.deepEqual(await inputs(),before,'Inputs changed while staging')
 const snapshot={...await bytes(),previous,inputs:before,at:new Date().toISOString()}
 await writeFile(manifest,JSON.stringify(snapshot,null,2))
 console.log('Review file',candidate,snapshot.sha,snapshot.bytes)
}else if(mode==='check'||mode==='publish'){
 const snapshot=await read(manifest)
 assert.deepEqual(await inputs(),snapshot.inputs,'Stale release candidate')
 assert.deepEqual(await bytes(),{sha:snapshot.sha,bytes:snapshot.bytes,web:snapshot.web})
 assert.equal(await digest(rootGame),snapshot.previous.hash,'Installed version changed')
 assert.deepEqual(await tree('dist'),snapshot.previous.dist,'Installed web build changed')
 const required=['offline','footage','web','towns','labels','ferry','world','townData','motion','transport']
 if(fix)required.splice(0,required.length,'footage','temple','transport','offline','web','supplement')
 const checks=new Map()
 for(const file of (await readdir(stage)).filter(n=>/^(trial|retry-[a-zA-Z-]+)\.json$/.test(n))){
  const session=await read(stage+'/'+file)
  if(session.sha!==snapshot.sha||session.started<snapshot.at||!session.finished)continue
  if(fix)assert.ok(session.scope==='desktop'&&session.mobile==='not-run')
  for(const row of session.checks)if(!checks.has(row.id)||checks.get(row.id).started<row.started)checks.set(row.id,row)
 }
 for(const id of required)assert.ok(checks.get(id)?.passed,'Missing passing test '+id)
 assert.equal(checks.get('coverage')?.exitCode,1,'Independently report incomplete footage coverage')
 const checkPath=fix?'tests/integration/footage-release/evidence-822088/scene-check.json':'tests/flight/scene-check.json'
 if(!fix)assert.ok((await stat(checkPath)).mtimeMs>=(await stat('tests/flight/geometry-report.json')).mtimeMs,'Await current full scene regression')
 const scene=await read(checkPath)
 assert.deepEqual([scene.checkedStreets,scene.summary.roadParts,scene.summary.linkCount,scene.towns.length,scene.sailing.length],[16012,26299,37087,72,2])
 for(const field of ['rayFailures','errors','streetGaps','pathFailures','changedInputs'])assert.deepEqual(scene[field],[],field)
 assert.ok(scene.installed&&scene.rework.ok&&scene.legacyVisit.ok&&scene.towns.every(t=>t.ok)&&scene.sailing.every(t=>t.ok))
 for(const field of ['invalidBuildings','invalidRoads','invalidLinks'])assert.equal(scene.summary[field],0,field)
 for(const field of ['missingGeometry','unmatchedLinks','duplicateLinks'])assert.deepEqual(scene.summary[field],[],field)
 const coverage=await read('tests/coverage-report.json')
 assert.equal(coverage.reviewed.fingerprint,snapshot.inputs.footage)
 assert.equal(coverage.realFootage.status,'not-passed')
 assert.equal(coverage.realFootage.fullFrameCoverage,false)
 assert.deepEqual(coverage.technicalData.missingEvidenceFiles,[])
 assert.deepEqual(coverage.technicalData.missingTowns,[])
 assert.equal(coverage.technicalData.invalidSourceIdCount,0)
 const qa=await read(stage+'/views.json')
 assert.ok(qa.passed&&qa.offline&&qa.render)
 assert.deepEqual([qa.checked.length,qa.views.length,qa.parameters,qa.corrections.length],fix?snapshot.inputs.counts:[152,56,213,15])
 if(fix){
  assert.equal(qa.scope,'desktop')
  const temple=await read(stage+'/temple-candidate/check.json')
  assert.ok(temple.passed&&temple.sha===snapshot.sha)
  assert.deepEqual(temple.checks.map(c=>[c.width,c.height,c.pass]),[[1280,800,true],[1280,720,true],[1536,864,true]])
  for(const c of temple.checks)assert.equal(c.sha,await digest(stage+'/temple-candidate/'+c.width+'x'+c.height+'.png'))
  const tower=temple.additional.find(r=>r.id.includes('1355176874'))
  assert.ok(!tower.blocked&&Math.hypot(tower.cam[0]-545.6822,tower.cam[1]-5.428,tower.cam[2]-17543.9338)<.001)
  assert.ok(qa.anchors.some(r=>r.id==='fz-r2-b-777a2c14766e7415'&&r.name.includes('2022年东南历史侧面')&&r.keys.length===2))
  const prior=await read('tests/integration/footage-release/views.json')
  for(const item of prior.views){
   const match=qa.views.find(v=>v.id===item.id)
   assert.ok(match&&item.applied.every(k=>match.applied.includes(k)),'Missing verified field(s) '+item.id)
  }
 }
 assert.deepEqual(qa.pending,[])
 assert.deepEqual(qa.noCamera,[])
 console.log('All technical checks passed, incomplete footage coverage reported separately.',snapshot.sha,snapshot.bytes)
 if(mode==='publish'){
  const archive=stage+'/previous-'+snapshot.previous.hash.slice(0,12)
  await mkdir(archive)
  await copyFile(rootGame,archive+'/网上泉州·百镇漫游.html')
  assert.equal(await digest(archive+'/网上泉州·百镇漫游.html'),snapshot.previous.hash)
  await cp(stage+'/web',archive+'/staged-web',{recursive:true,errorOnExist:true,force:false})
  assert.deepEqual(await tree(archive+'/staged-web'),snapshot.web)
  await copyFile(candidate,archive+'/staged-game.tmp')
  assert.equal(await digest(archive+'/staged-game.tmp'),snapshot.sha)
  assert.equal(await digest(rootGame),snapshot.previous.hash)
  await rename('dist',archive+'/dist')
  try{
   await rename(archive+'/staged-web','dist')
   await rename(archive+'/staged-game.tmp',rootGame)
  }catch(error){
   if(await stat('dist').catch(()=>null))await rename('dist',archive+'/staged-web')
   await rename(archive+'/dist','dist')
   throw error
  }
  assert.deepEqual(await tree('dist'),snapshot.web)
  assert.equal(await digest(rootGame),snapshot.sha)
  await writeFile(stage+'/published.json',JSON.stringify({at:new Date().toISOString(),sha:snapshot.sha,bytes:snapshot.bytes,checks:[...checks.values()]},null,2))
  console.log('Published identical bytes',snapshot.sha,snapshot.bytes)
 }
}else if(mode==='preflight')console.log((await inputs()).scene)
else throw Error('Expected preflight, stage, check or publish')
