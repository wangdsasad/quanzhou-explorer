import {indexHTML} from './footage-index.mjs'
import {readFile,writeFile,readdir,mkdir,stat} from 'node:fs/promises'
import {resolve} from 'node:path'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import {canonicalVideo,frameKey,parseFootage,describeFootage} from '../expansion/footage/catalog.ts'
import assert from 'node:assert/strict'
import {isDeepStrictEqual} from 'node:util'
const read=async p=>JSON.parse(await readFile(p,'utf8'))
const folder='tests/footage/16/',source='expansion/footage/',base='验收/实拍复核/首测/'
const count=(arr,fn)=>new Set(arr.map(fn)).size
const group=(arr,fn)=>{const map=new Map();for(const row of arr){const key=fn(row);if(!map.has(key))map.set(key,[]);map.get(key).push(row)}return map}
const methods=bs=>{
 const result={visible:0,estimate:0,scaled:0}
 for(const row of bs)for(const p of Object.values(row.params))result[p.method]++
 return result
}
export async function footageDigest(){
 const files=(await readdir(source)).filter(f=>/^1[1-7]\.json$/.test(f)).sort().map(f=>source+f)
 files.push(source+'catalog.ts',source+'index.ts','src/footagePanel.ts','src/footagePanel.css','src/footageLots.json','src/footageStands.ts','src/explorer.ts','src/explorerFootage.ts','src/footageProfiles.ts','src/footageFacade.ts','src/main.ts','src/godFlight.ts','src/streets.ts')
 const hash=createHash('sha256')
 for(const file of files)hash.update(file+'\0').update(await readFile(file)).update('\0')
 return hash.digest('hex')
}
export async function auditFootage({save=false,overrides,allowSourceIndex=false}={}){
 if(allowSourceIndex&&(save||overrides))throw Error('Review and source changes require original frames')
 if(save&&overrides)throw Error('Cannot write review tables for unmerged data')
 const fingerprint=await footageDigest()
 const files={}
 for(const name of (await readdir(source)).filter(f=>/^1[1-7]\.json$/.test(f)))files[name]=await readFile(source+name,'utf8')
 if(overrides)for(const [name,raw] of Object.entries(overrides)){assert.ok(Object.hasOwn(files,name));files[name]=raw}
 const corrections=await read('src/footageLots.json')
 const data=parseFootage(files,corrections),{problems}=data
 const streets=await read(base+'三地街段.json'),models=await read(base+'三地楼体.json')
 const sid=new Map(streets.map(t=>[t.id,t])),bid=new Map(models.map(t=>[t.id,t]))
 assert.equal(sid.size,7476);assert.equal(bid.size,8972)
 const rings=group((await read('expansion/world/sceneGeometry.json')).buildings,r=>r.id)
 const sameRing=(input,output)=>input.length===output.length&&output.some((_,start)=>
  [1,-1].some(d=>input.every(([x,z],n)=>{const [a,b]=output[(start+d*n+output.length)%output.length];return Math.hypot(x-a,z-b)<=.002})))
 const matchedLots=[]
 for(const {id,parts} of data.adjusted.values()){
  const available=(rings.get(id)??[]).map(b=>b.ring)
  const matched=parts.every(part=>{
   const n=available.findIndex(r=>sameRing(part,r))
   if(n<0)return false
   available.splice(n,1);return true
  })
  if(!matched||available.length)problems.push(id+' 纠偏后轮廓与导出的地图不一致，请重新导出后核对')
  else matchedLots.push(id)
 }
 const specials=new Set(['old:0','old:2','old:3','old:4','old:5','site:0','site:1','site:2'])
 for(const area of ['fz','lc','jn','js'])for(const p of await read('expansion/'+area+'/places.json'))specials.add(p.id)
 const sourceRows=[...data.frames.values()],frames=sourceRows.filter(f=>f.kind==='frame')
 for(const [name,raw] of Object.entries(files)){
  const file=JSON.parse(raw),n=name.slice(0,2)
  for(const id of [...file.videos,...file.frames].map(v=>v.id))if(!id?.startsWith('g'+n+'-')&&!id?.startsWith('g'+n+'b-'))problems.push(name+' 未使用分组 ID '+id)
 }
 // The repository omits local video stills. A game-only build can verify an
 // exact archived timestamp record, in addition to the scene source hashes.
 // Auditing and regenerating the index itself always require the local media.
 let index,usedIndex=0
 for(const frame of sourceRows){
  const proof=frame.proof.split('#')[0].replaceAll('\\','/')
  if(!/^tests\/footage\/1[1-7]\//.test(proof)||proof.includes('..')||!(/\.(?:jpg|jpeg|png|webp|html|md|json|csv)$/i.test(proof))){problems.push(frame.id+' 复查路径无效');continue}
  const meta=await stat(proof).catch(()=>undefined)
  if(!meta&&allowSourceIndex&&/\.(?:jpg|jpeg|png|webp)$/i.test(proof)){
   index??=new Map((await read(folder+'sources.json')).flatMap(s=>s.timestamps).map(f=>[f.id,f]))
   const {video,...entry}=frame
   if(isDeepStrictEqual(index.get(frame.id),entry)){usedIndex++;continue}
  }
  if(!meta?.isFile()||!meta.size)problems.push(frame.id+' 缺少实际复查图或索引 '+proof)
 }
 if(usedIndex)console.info('使用已归档的逐帧索引校验 '+usedIndex+' 条实拍记录，未复查原图')
 const rendered=[],standalone=[],manual=[],bindings=[]
 for(const a of data.streets.values())if(!sid.has(a.streetId))problems.push(a.streetId+' 超出三地范围')
 for(const row of data.buildings.values()){
  const id=row.buildingId,model=bid.get(id),mesh=rings.get(id)
  if(model&&(model.street!==row.streetId||!mesh)){problems.push(id+' 实装楼与街段或三维实物不一致');continue}
  if(!model&&!mesh&&!specials.has(id)){problems.push(id+' 未知三维对象');continue}
  if(mesh&&!data.adjusted.has(id)&&row.face?.edge!==undefined&&!mesh.some(r=>row.face.edge<r.ring.length)){problems.push(id+' 立面编号越界');continue}
  const manualAsset=specials.has(id)||id.startsWith('front:')
  const bucket=model?rendered:manualAsset?manual:standalone
  bucket.push(row)
  const {name,kind,warning,adjusted}=describeFootage(id,row,data.adjusted.get(id))
  const scope=model?(model.basis==='inferred'?'inferredStreetModel':'streetFootprint'):id.startsWith('front:P')?'kiosk':
   id.startsWith('front:')?'frontage':manualAsset?'landmark':/^(region|base)-lot:/.test(id)?'baseLot':'outline'
  bindings.push({...row,id,name,kind,warning,adjusted,scope,appliedFaces:data.adjusted.get(id)?.fronts,osm:data.adjusted.get(id)?.osm,setbacks:data.adjusted.get(id)?.setbacks})
 }
 const streetList=[...data.streets.values()],visibleStreets=streetList.filter(s=>!s.attachmentOnly)
 const bySource=group(sourceRows,f=>canonicalVideo(f.video.url))
 const sources=[]
 for(const [url,items] of bySource){
  const ids=new Set(items.map(f=>f.id)),has=r=>r.frameIds.some(f=>ids.has(f))
  const bs=bindings.filter(has)
  sources.push({url,title:items[0].video.title,platform:items[0].video.platform,date:items[0].video.date,access:items[0].video.access,videoIds:[...new Set(items.map(f=>f.videoId))],
   frames:count(items.filter(f=>f.kind==='frame'),frameKey),previews:count(items.filter(f=>f.kind==='preview'),frameKey),
   streets:streetList.filter(has).map(r=>r.streetId),visibleStreets:streetList.filter(r=>r.roadFrameIds.some(f=>ids.has(f))).map(r=>r.streetId),buildings:bs.map(r=>r.id),
   timestamps:items.map(({video,...f})=>f)})
 }
 const district=[]
 for(const [name,rows] of group(streets,t=>t.district)){
  const bs=models.filter(t=>t.district===name)
  district.push({name,totalStreets:rows.length,withStreetModels:rows.filter(r=>r.bodies>0).length,associatedStreets:rows.filter(t=>data.streets.has(t.id)).length,verifiedStreets:rows.filter(t=>data.streets.get(t.id)?.roadFrameIds.length).length,attachmentOnly:rows.filter(t=>data.streets.get(t.id)?.attachmentOnly).length,totalBuildings:bs.length,verifiedBuildings:bs.filter(t=>data.buildings.has(t.id)).length})
 }
 const legacy=await read(base+'原有实拍.json')
 assert.equal(legacy.filter(t=>t.kind==='frame').length,37);assert.equal(legacy.filter(t=>t.kind==='preview').length,5)
 const newFrames=frames.map(frameKey)
 const oldKeys=new Set(legacy.filter(t=>t.kind==='frame').map(t=>frameKey({...t,video:t})))
 const linkedFrameKeys=new Set(streetList.flatMap(s=>s.frameIds.map(id=>frameKey(data.frames.get(id)))))
 const scopes=Object.fromEntries([...group(bindings,row=>row.scope)].map(([scope,rows])=>[scope,rows.length]))
 const reviewedIds=new Set(rendered.map(b=>b.buildingId))
 const combined={
  frames:new Set([...newFrames,...oldKeys]).size,
  previews:new Set([...legacy.filter(t=>t.kind==='preview').map(t=>frameKey({...t,video:t})),...sourceRows.filter(f=>f.kind==='preview').map(frameKey)]).size,
  sources:new Set([...legacy.map(t=>canonicalVideo(t.url)),...sources.map(t=>t.url)]).size
 }
 if(fingerprint!==await footageDigest())problems.push('本轮读取期间实拍数据发生更新，请重试')
 const sum={fingerprint,streetTarget:sid.size,streetModelsTarget:bid.size,streetsWithModels:streets.filter(t=>t.bodies>0).length,
  sources:sources.length,missingSourceDates:sources.filter(s=>!s.date).map(s=>s.videoIds),frames:new Set(newFrames).size,netNewFrames:new Set(newFrames.filter(k=>!oldKeys.has(k))).size,previews:count(sourceRows.filter(f=>f.kind==='preview'),frameKey),
  unassignedFrames:count(frames.filter(f=>!linkedFrameKeys.has(frameKey(f))),frameKey),linkedFrames:linkedFrameKeys.size,combined,
  reviewedRecords:bindings.length,scopes,correctedLots:matchedLots,uncorrectedLots:bindings.filter(b=>b.scope==='baseLot'&&!matchedLots.includes(b.id)).map(b=>b.id),unit:'按实机对象 ID 统计局部或楼体，不表示完整独立实楼的栋数。单栋多面、折面与专模构件不额外换算为实楼。',
  associatedStreets:streetList.length,verifiedStreets:visibleStreets.length,attachmentOnly:streetList.length-visibleStreets.length,streetOnly:streetList.filter(r=>!r.buildings.length).length,verifiedStreetModels:rendered.length,
  standaloneBuildings:standalone.length,manualAssets:manual.length,withoutStreetEvidence:sid.size-visibleStreets.length,withoutModelEvidence:bid.size-reviewedIds.size,parameterCounts:methods(bindings),district,
  fullCoverage:visibleStreets.length===sid.size&&rendered.length===bid.size&&!problems.length,problems}
 if(save){
  await mkdir(folder,{recursive:true})
  const write=(file,obj)=>writeFile(folder+file,JSON.stringify(obj,null,2)+'\n')
  await writeFile(folder+'index.html',indexHTML(data,sum,bindings,await read(folder+'legacy.json')))
  await write('status.json',sum);await write('sources.json',sources);await write('bindings.json',bindings)
  await write('streets.json',streets.map(({id,district,town,name,bodies,legacy})=>{
   const linked=data.streets.get(id)
   return {id,district,town,name,bodies,legacy,attachmentOnly:linked?.attachmentOnly??false,roadFrameIds:linked?.roadFrameIds??[],frameIds:linked?.frameIds??[],anchors:linked?.anchors??[],buildings:linked?.buildings.map(r=>r.buildingId)??[],
    reason:linked?.attachmentOnly?'仅楼体归属，未核对应路面。'+linked.note:linked?.note??(legacy.length?'仅旧版引用，未达到本轮街段核对要求':'未收到可匹配该街段的实拍锚点')}
  }))
  await write('buildings.json',models.map(({id,street,district,town,legacy})=>{
   const linked=data.buildings.get(id)
   return {id,street,district,town,legacy,basis:bid.get(id).basis,...linked?describeFootage(id,linked):{},frameIds:linked?.frameIds??[],parameters:Object.keys(linked?.params??{}),
    reason:linked?.note??(legacy.length?'旧版样式或预览，未核定实际门面':data.streets.has(street)?'所在街已见，缺本栋独立锚点或参数':'尚无可定位到该栋的实拍画面')}
  }))
 }
 return sum
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 const result=await auditFootage({save:true})
 console.log(JSON.stringify(result,null,2))
 if(result.problems.length)process.exitCode=1
}
