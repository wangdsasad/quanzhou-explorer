import {readFile,writeFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import {csv,roadDistance} from './checkRoutes.mjs'
const file=name=>new URL(name,import.meta.url)
const read=async name=>readFile(file(name),'utf8')
export async function listDoors(){
 const geometry=JSON.parse(await read('../../expansion/world/sceneGeometry.json'))
 const roads=new Map()
 for(const row of geometry.roads){
  if(!roads.has(row.id))roads.set(row.id,[])
  roads.get(row.id).push(row)
 }
 const list=[],issues=[],keys=new Set(),baseline=new Set()
 for(const name of ['逐栋通行','底图楼通行','专用地标通行']){
  const poi=name==='专用地标通行'
  const original=await read('../../验收/通行返工/基线/'+name+'.csv')
  for(const line of original.trim().split(/\r?\n/).slice(1))baseline.add(poi+'-'+line.split(',',2)[1])
  for(const line of (await read(name+'.csv')).trim().split(/\r?\n/).slice(1)){
   const row=csv(line),id=row[1],entry=[Number(row[4]),Number(row[5])],road=row[13],path=row[16]?JSON.parse(row[16]):[]
   const key=poi+'-'+id
   assert(!keys.has(key),id)
   keys.add(key)
   if(path.length){
    assert.deepEqual(entry,path[0],id)
    const gap=roadDistance(path.at(-1),roads.get(road)??[])
    if(gap>.003)issues.push({id,road,gap,point:path.at(-1)})
   }
   list.push({id,type:row[0],name:row[2],road,entry,path,poi})
  }
 }
 const missing=[...baseline].filter(k=>!keys.has(k))
 assert.deepEqual(missing,[])
 const result={count:list.length,buildings:list.filter(row=>!row.poi).length,pois:list.filter(row=>row.poi).length,
  missing,unverified:list.filter(r=>r.path.length<2).map(r=>r.id),offRoad:issues}
 await writeFile(file('全量通行清单.json'),JSON.stringify(list)+'\n')
 await writeFile(file('全量对照.json'),JSON.stringify(result,null,1)+'\n')
 console.log('Full ledger',list.length,'pending',result.unverified,'off road',issues.length)
 return result
}
if(process.argv[1]===fileURLToPath(import.meta.url))await listDoors()
