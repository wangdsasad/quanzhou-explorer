import assert from 'node:assert/strict'
import {isDeepStrictEqual as same} from 'node:util'
import {createHash} from 'node:crypto'
import {readFile,writeFile,rename,mkdir,unlink} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {parseFootage,frameKey} from '../expansion/footage/catalog.ts'
import {auditFootage} from './check-footage.mjs'

const archive='tests/integration/footage-release/evidence-822088/'
const folder='tests/footage/16/supplement/'
const names={
 'lc-bld-osm-way-1509435150-p01-lc':'东街南排 · 黄顶候车亭后北面上层一跨',
 'jn-r2-building-osm-way-1217925587-p01-jn':'梧林 · 枪楼北侧红砖厝门墙',
 'jn-r2-building-osm-way-1355105535-p01-jn':'梧林 · 戏台以南临塘院落草地侧',
 'lc-bld-osm-way-1582797669-p01-lc':'永相逢庄府店 · 靠区政府一侧首层',
 'lc-bld-osm-way-1509403880-p01-lc':'东街北排 · 候车亭西端玻璃门面',
 'lc-bld-osm-way-1509435149-p01-lc':'东街南排 · 树下灰檐柱廊中段',
 'jn-r2-building-osm-way-1217925588-p01-jn':'梧林 · 枪楼南侧独立院落临巷长墙'
}
const groups=[11,12,13,14,15],kinds=['videos','frames','streets','buildings']
const read=async path=>readFile(path,'utf8')
const hash=value=>createHash('sha256').update(value).digest('hex')
const name=n=>'expansion/footage/'+n+'.json'
const useTail=process.env.QZ_SUPPLEMENT_PART==='tail'
const intake=n=>'tests/footage/'+n+'/'+(useTail?'tail':'supplement')+'.json'
const identifier=(kind,b)=>kind==='streets'?b.streetId:kind==='buildings'?b.buildingId:b.id
const count=a=>[a.associatedStreets,a.reviewedRecords,Object.values(a.parameterCounts).reduce((n,m)=>n+m,0),a.correctedLots.length]
const files=async()=>Object.fromEntries(await Promise.all([...groups,16,17].map(async n=>[n+'.json',await read(name(n))])))
const signatures=f=>Object.fromEntries(Object.entries(f).map(([k,v])=>[k,hash(v)]))

// Sole approved correction to the 822088 set. All other bytes of each
// parsed record, including other fields on this same building, must match.
export function correctTower(row){
 assert.equal(row.buildingId,'jn-r2-building-osm-way-1355176874-p01-jn')
 const before=row.params.wall,after=structuredClone(row)
 assert.equal(before.value,'#7D584E')
 const frames=['g13-culture-143','g13-culture-140']
 after.frameIds.push(...frames)
 after.params.wall={value:'#D6B29E',method:'estimate',frameIds:[...frames,...before.frameIds],
  note:'日间墙面估色取晋江电视台 02:23 画面中央枪楼，1280×720 左上为原点。顶层窗左墙心框 (673,108,688,121) 的 RGB 中位数为 (214,178,158)。02:20 枪楼在偏右侧，二层窗左 (884,165,899,181) 交叉核对。仅为漫射光下图像估计。旧色 #7D584E 源于元宵片 g13-lantern-32 的顶廊深阴影，取样框 (728,224,752,259)，保留作阴影参考。'}
 return after
}
export async function preserved(raw){
 const locks=JSON.parse(await read(archive+'export-sha256.json'))
 for(const n of [...groups,16,17]){
  const key=n+'.json',prior=await read(archive+key)
  assert.equal(hash(prior),locks.inputs[name(n)],'Broken original record '+key)
  const expected=JSON.parse(prior),actual=JSON.parse(raw[key])
  if(n===13){
   const i=expected.buildings.findIndex(b=>b.buildingId==='jn-r2-building-osm-way-1355176874-p01-jn')
   expected.buildings[i]=correctTower(expected.buildings[i])
  }
  for(const kind of kinds)assert.deepEqual(actual[kind].slice(0,expected[kind].length),expected[kind],key+' prior '+kind+' were changed')
 }
}
export function additions(base,supplement,n){
 assert.deepEqual(Object.keys(supplement).sort(),kinds.slice().sort(),'Expected four arrays, group '+n)
 const merged=structuredClone(base),changes=[]
 for(const kind of kinds){
  assert.ok(Array.isArray(supplement[kind]),kind)
  for(const row of supplement[kind]){
   const id=identifier(kind,row)
   if(id==='fz-r2-b-777a2c14766e7415')row.name='通源街284号 · 2022年东南历史侧面'
   if(kind==='buildings'&&!row.name&&names[id])row.name=names[id]
   assert.ok(id&&typeof id==='string','Missing '+kind+' id')
   const previous=merged[kind].filter(v=>identifier(kind,v)===id)
   if(previous.some(p=>same(p,row))){changes.push({kind,id,action:'existing'});continue}
   if(kind==='videos'||kind==='frames'){
    assert.ok(id.startsWith('g'+n+'-')||id.startsWith('g'+n+'b-'),'Wrong group '+id)
    assert.ok(!previous.length,'Conflicting '+kind+' '+id)
   }
   if(kind==='buildings'){
    for(const earlier of previous){
     for(const field of ['streetId','face','span'])assert.deepEqual(row[field],earlier[field],id+' changed '+field)
     if(earlier.name&&row.name)assert.equal(earlier.name,row.name,id+' renamed')
     for(const [key,p] of Object.entries(row.params)){
      const old=earlier.params[key]
      if(old)assert.deepEqual([old.value,old.method],[p.value,p.method],id+' conflict '+key)
     }
    }
    assert.ok(previous.length||row.name?.trim(),id+' needs a searchable name')
   }
   merged[kind].push(row)
   changes.push({kind,id,action:previous.length?'additional evidence':'new',...(kind==='buildings'?{name:row.name,street:row.streetId,parameters:Object.keys(row.params)}:{}),...(row.frameIds?{frameIds:row.frameIds}:{})})
  }
 }
 return {merged,changes}
}
async function inspect(selected){
 const active=await files(),next={...active},records=[]
 await preserved(active)
 const current=await auditFootage()
 assert.deepEqual(current.problems,[])
 for(const n of selected){
  const incoming=await read(intake(n)).catch(err=>{if(err.code!=='ENOENT')throw err})
  if(!incoming){records.push({group:n,status:'not submitted'});continue}
  const key=n+'.json'
  const {merged,changes}=additions(JSON.parse(active[key]),JSON.parse(incoming),n)
  if(changes.some(row=>row.action!=='existing'))next[key]=JSON.stringify(merged,null,1)+'\n'
  records.push({group:n,status:changes.length?'submitted':'empty',sha:hash(incoming),changes})
 }
 await preserved(next)
 const a=await auditFootage({overrides:next})
 assert.deepEqual(a.problems,[])
 assert.deepEqual(a.missingSourceDates,[])
 const corrections=JSON.parse(await read('src/footageLots.json'))
 const old=parseFootage(active,corrections),data=parseFootage(next,corrections)
 const times=new Map([...old.frames.values()].map(f=>[frameKey(f),f.id]))
 const duplicateTimes=[]
 for(const f of data.frames.values())if(!old.frames.has(f.id)){
  const prior=times.get(frameKey(f))
  if(prior)duplicateTimes.push({id:f.id,alreadyCounted:prior})
  else times.set(frameKey(f),f.id)
 }
 for(const [id,b] of old.buildings){
  const match=data.buildings.get(id)
  for(const [key,p] of Object.entries(b.params))assert.deepEqual([p.method,p.value],[match.params[key]?.method,match.params[key]?.value],id+' '+key)
  for(const fid of b.frameIds)assert.ok(match.frameIds.includes(fid),id+' missing old '+fid)
 }
 for(const [id,s] of old.streets){
  const changed=data.streets.get(id)
  for(const fid of s.roadFrameIds)assert.ok(changed.roadFrameIds.includes(fid),'lost road frame '+fid)
 }
 const totals=s=>({sources:s.sources,frames:s.frames,linked:s.linkedFrames,associated:s.associatedStreets,road:s.verifiedStreets,attachment:s.attachmentOnly,objects:s.reviewedRecords,models:s.verifiedStreetModels,parameters:s.parameterCounts,counts:count(s)})
 const report={groups:records,before:totals(current),after:totals(a),duplicateTimes,original:signatures(active),proposed:signatures(next)}
 return {active,next,report}
}
async function main(){
 await mkdir(folder,{recursive:true})
 const [mode='scan',group,digest]=process.argv.slice(2)
 assert.ok(['scan','apply'].includes(mode))
 const chosen=group?[Number(group)]:groups
 assert.ok(chosen.every(n=>groups.includes(n)))
 const target=folder+(useTail?'tail-':'')+(group||'all')+'.json'
 const {active,next,report}=await inspect(chosen)
 if(mode==='apply'){
  assert.ok(group&&digest&&digest===report.groups[0].sha,'Specify one reviewed group and its digest')
  assert.deepEqual(JSON.parse(await read(target)),report,'Review changed, repeat scan')
  const path=name(group),key=group+'.json',stage=folder+group+'-'+digest+'.tmp'
  assert.notEqual(active[key],next[key],'No new data')
  try{
   await writeFile(stage,next[key],{flag:'wx'})
   assert.deepEqual(await files(),active,'Formal data changed since preview')
   assert.equal(hash(await read(intake(group))),digest)
   assert.equal(hash(await read(stage)),report.proposed[key])
   await rename(stage,path)
  }finally{await unlink(stage).catch(e=>{if(e.code!=='ENOENT')throw e})}
  assert.deepEqual(await files(),next)
  const checked=await auditFootage({save:true})
  assert.deepEqual(checked.problems,[])
  await writeFile(folder+'applied-'+group+'-'+digest+'.json',JSON.stringify(report,null,2))
 }else await writeFile(target,JSON.stringify(report,null,2))
 console.log(mode,report.groups.map(g=>[g.group,g.status,g.changes?.length,g.sha]),report.before,report.after,report.duplicateTimes)
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)await main()

