// Run with --check to verify only. Without it, regenerate the location backlog.
// A missing reference point says nothing about existing bus service.
import assert from 'node:assert/strict'
import {readFile,writeFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {villages as batch9Villages} from './bus9-plan.mjs'
import {towns as batch8Towns,villages as batch8Villages} from './bus8-plan.mjs'

const reviewFile=new URL('../tests/bus/南安村居选址复查.csv',import.meta.url)
const region=name=>new URL('../expansion/region5/'+name+'.json',import.meta.url)
const output=new URL('../tests/bus/南安村居定位待核.csv',import.meta.url)
const read=async name=>JSON.parse(await readFile(region(name),'utf8'))
const key=(town,name)=>town+'/'+name
const quote=value=>'"'+String(value).replaceAll('"','""')+'"'
const pair=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)

export function auditVillageDirectory(directory,settlements,connections=batch8Villages,ninth=batch9Villages){
 const villages=new Map(),townCounts=new Map(),sourceOwners=new Map(),folders=new Map()
 let records=0
 for(const [town,rows] of Object.entries(directory)){
  assert.ok(town.trim()&&Array.isArray(rows)&&rows.length,'缺少村居目录 '+town)
  townCounts.set(town,0)
  for(const {name,source,title} of rows){
   const id=key(town,name)
   assert.ok(name?.trim()&&name===name.trim()&&title?.includes(name),'村居名与目录标题不符 '+id)
   const folder=source?.match(/^https:\/\/www\.nanan\.gov\.cn\/zwgk\/ztzl\/jczwgkbzhgfh\/cjwgk\/([a-z0-9]+)\/\d{6}\/t\d{8}_\d+\.htm$/)?.[1]
   assert.ok(folder,'南安市村居公开目录来源不符 '+id)
   assert.ok(!folders.has(folder)||folders.get(folder)===town,'不同镇街共用来源目录 '+id)
   folders.set(folder,town)
   assert.ok(!sourceOwners.has(source)||sourceOwners.get(source)===id,'不同村居共用来源链接 '+id)
   sourceOwners.set(source,id)
   // 洪梅镇三梅村有两条公开记录。保留两条链接，任一均可校验参考点。
   if(!villages.has(id))villages.set(id,{town,name,title,sources:new Set()})
   villages.get(id).sources.add(source)
   records++
  }
 }
 assert.ok(records&&Array.isArray(settlements)&&settlements.length,'村居目录或定位样本为空')
 const located=new Set(),nodes=new Set()
 for(const {town,name,govSource,placeXZ,osmNodeId} of settlements){
  const id=key(town,name)
  assert.ok(villages.get(id)?.sources.has(govSource),'参考点缺少同镇同名目录来源 '+id)
  assert.ok(!located.has(id),'村居参考点重复 '+id)
  assert.ok(Number.isSafeInteger(osmNodeId)&&osmNodeId>0&&!nodes.has(osmNodeId),'参考节点无效或重复 '+id)
  assert.ok(pair(placeXZ),'参考坐标无效 '+id)
  located.add(id)
  nodes.add(osmNodeId)
  townCounts.set(town,townCounts.get(town)+1)
 }
 // 第八批只计游戏接入，不把道路、地标或估算点算作 settlements 底图点。
 // 同一车站可服务不同村居，逐一按镇街和村居核对目录及定位依据。
 const connected=new Set(),batch8Sources={}
 const batch8ByTown=Object.fromEntries(batch8Towns.map(town=>[town,0]))
 for(const {town,village,stop,source,point,access} of connections){
  const id=key(town,village),record=villages.get(id)
  assert.ok(batch8Towns.includes(town)&&record?.sources.size&&record.title.includes(town),'第八批缺少同镇同名目录来源 '+id)
  assert.ok(!located.has(id)&&!connected.has(id),'底图或第八批重复计入村居 '+id)
  const type=source?.match(/^(OSM(?:-way)?):[1-9]\d*(?:\s+\S.*)?$/)?.[1]??source?.match(/^(游戏|资料):\s*\S.+$/)?.[1]
  assert.ok(type,'缺少或无法识别第八批定位依据 '+id)
  assert.ok(stop?.trim()&&pair(point)&&pair(access?.entry)&&(access.id||access.roadId),'第八批缺少下车站或道路入口 '+id)
  connected.add(id)
  batch8ByTown[town]++
  batch8Sources[type]=(batch8Sources[type]??0)+1
 }
 const batch9ByTown={},batch9Sources={}
 const review=[['镇街','村居','下车站','批次','位置依据','入口类型','村居目录来源']]
 for(const {town,village,stop,source,point,access} of ninth){
  const id=key(town,village),record=villages.get(id)
  assert.ok(record?.sources.size&&!batch8Towns.includes(town),'第九批非目标村居 '+id)
  assert.ok(!located.has(id)&&!connected.has(id),'重复接入 '+id)
  const type=source?.match(/^(OSM(?:-way)?):[1-9]\d*(?:\s+\S.*)?$/)?.[1]??source?.match(/^(游戏|资料):\s*\S.+$/)?.[1]
  assert.ok(type&&stop?.trim()&&pair(point)&&pair(access?.entry)&&(access.id||access.roadId||access.court),'检查第九批选址 '+id)
  connected.add(id)
  batch9ByTown[town]=(batch9ByTown[town]??0)+1
  batch9Sources[type]=(batch9Sources[type]??0)+1
 }
 for(const [batch,items] of [['第八批',connections],['第九批',ninth]]){
  for(const {town,village,stop,source,access} of items){
   if(!source.startsWith('OSM'))review.push([town,village,stop,batch,source,access.court?'游戏村口接驳场':access.id?'街段':'村道',[...villages.get(key(town,village)).sources].join(' ')])
  }
 }
 const rows=[['镇街','村居','来源链接','待核原因','目录标题','同镇街已有参考点数','其他来源链接']]
 for(const [id,{town,name,title,sources}] of villages){
  if(batch8Towns.includes(town))assert.ok(connected.has(id),'第八批遗漏目录村居 '+id)
  if(located.has(id)||connected.has(id))continue
  const count=townCounts.get(town)
  const reason='缺少底图参考坐标和游戏接驳定位'
  const note=title.includes(town)?'':'，公开标题未注明镇街，需核实归属'
  const [source,...others]=sources
  rows.push([town,name,source,reason+note,title,count,others.join(' ')])
 }
 const emptyTowns=[...townCounts.keys()].filter(town=>!townCounts.get(town))
 const summary={towns:townCounts.size,records,unique:villages.size,duplicates:records-villages.size,
  located:located.size,emptyTowns,batch8:connections.length,batch8ByTown,batch8Sources,
  batch9:ninth.length,batch9ByTown,batch9Sources,review:review.length-1,
  accounted:located.size+connected.size,pending:rows.length-1}
 const csv=table=>'\uFEFF'+table.map(row=>row.map(quote).join(',')).join('\r\n')+'\r\n'
 return {summary,csv:csv(rows),review:csv(review)}
}

export async function checkVillageDirectory({check=true}={}){
 const {summary,csv,review}=auditVillageDirectory(await read('villageDirectory'),await read('settlements'))
 for(const [file,data] of [[output,csv],[reviewFile,review]]){
  if(check){
   const actual=await readFile(file,'utf8')
   assert.ok(actual.replaceAll('\r\n','\n')===data.replaceAll('\r\n','\n'),'村居表已过期，请运行 node tools/check-village-directory.mjs')
  }else await writeFile(file,data,'utf8')
 }
 return summary
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const args=process.argv.slice(2)
 assert.ok(args.length===0||args.length===1&&args[0]==='--check','用法 node tools/check-village-directory.mjs [--check]')
 console.log(await checkVillageDirectory({check:args.includes('--check')}))
}
