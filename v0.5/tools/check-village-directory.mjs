// Run with --check to verify only. Without it, regenerate the location backlog.
// A missing reference point says nothing about existing bus service.
import assert from 'node:assert/strict'
import {readFile,writeFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'

const region=name=>new URL('../expansion/region5/'+name+'.json',import.meta.url)
const output=new URL('../tests/bus/南安村居定位待核.csv',import.meta.url)
const read=async name=>JSON.parse(await readFile(region(name),'utf8'))
const key=(town,name)=>town+'/'+name
const quote=value=>'"'+String(value).replaceAll('"','""')+'"'

export function auditVillageDirectory(directory,settlements){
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
  assert.ok(Array.isArray(placeXZ)&&placeXZ.length===2&&placeXZ.every(Number.isFinite),'参考坐标无效 '+id)
  located.add(id)
  nodes.add(osmNodeId)
  townCounts.set(town,townCounts.get(town)+1)
 }
 const rows=[['镇街','村居','来源链接','待核原因','目录标题','同镇街已有参考点数','其他来源链接']]
 for(const [id,{town,name,title,sources}] of villages){
  if(located.has(id))continue
  const count=townCounts.get(town)
  const reason=count?'本村居缺少参考坐标':'本镇街暂无村居参考坐标'
  const note=title.includes(town)?'':'，公开标题未注明镇街，需核实归属'
  const [source,...others]=sources
  rows.push([town,name,source,reason+note,title,count,others.join(' ')])
 }
 const emptyTowns=[...townCounts.keys()].filter(town=>!townCounts.get(town))
 const summary={towns:townCounts.size,records,unique:villages.size,duplicates:records-villages.size,
  located:located.size,pending:rows.length-1,emptyTowns}
 return {summary,csv:'\uFEFF'+rows.map(row=>row.map(quote).join(',')).join('\r\n')+'\r\n'}
}

export async function checkVillageDirectory({check=true}={}){
 const {summary,csv}=auditVillageDirectory(await read('villageDirectory'),await read('settlements'))
 if(check){
  const actual=await readFile(output,'utf8')
  assert.ok(actual.replaceAll('\r\n','\n')===csv.replaceAll('\r\n','\n'),
   '南安村居定位待核.csv 已过期，请运行 node tools/check-village-directory.mjs')
 }else await writeFile(output,csv,'utf8')
 return summary
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const args=process.argv.slice(2)
 assert.ok(args.length===0||args.length===1&&args[0]==='--check','用法 node tools/check-village-directory.mjs [--check]')
 console.log(await checkVillageDirectory({check:args.includes('--check')}))
}
