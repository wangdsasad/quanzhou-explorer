import assert from 'node:assert/strict'
import {readFile,writeFile} from 'node:fs/promises'
import {listDoors} from './listDoors.mjs'
const file=name=>new URL(name,import.meta.url)
const world=name=>file('../../expansion/world/'+name)
const json=async url=>JSON.parse(await readFile(url,'utf8'))
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
const csvRow=row=>row.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(',')
function gap(p,a,b){
 const u=b[0]-a[0],v=b[1]-a[1]
 const t=Math.min(1,Math.max(0,((p[0]-a[0])*u+(p[1]-a[1])*v)/(u*u+v*v||1)))
 return distance(p,[a[0]+t*u,a[1]+t*v])
}
function group(rows){
 const out=new Map()
 for(const row of rows){
  if(!out.has(row.id))out.set(row.id,[])
  out.get(row.id).push(row)
 }
 return out
}

export async function reportDoors(audit,flags){
 const {details,summary,links,regressions}=audit
 const geometry=await json(world('sceneGeometry.json')),roads=group(geometry.roads),buildings=group(geometry.buildings)
 const rows=[['基线ID','楼类','结论','入口依据（非实测门址）','外墙锚点XZ','墙外距离米','门外起点XZ','接入路面ID','接点XZ','路线米','0.25米检查点','0.16米检查点','0.31米检查点','导航反向检查点','墙段XZ','接入路段XZ','路宽米','连续路径XZ','待核原因']]
 const offRoad=[],offWall=[],missing=[],stale=[]
 const index=new Map(links.map(row=>[row.id,row]))
 assert.equal(index.size,links.length)
 assert.equal(details.length,556)
 assert.equal(new Set(details.map(row=>row.id)).size,556)
 for(const [id,model] of audit.actual){
  const mapped=buildings.get(id)
  if(!mapped){missing.push(id);continue}
  if(model.parts.some(part=>!mapped.some(({ring})=>part.every(p=>ring.some(q=>distance(p,q)<.003)))))stale.push(id)
 }
 for(const row of details){
  const {id,kind,path,reason,door,roadId,meters,probes,probes16,probes31,reverse,wall,road,width}=row
  const link=index.get(id)
  if(reason){
   assert(!link)
   rows.push([id,kind,'待核',...Array(15).fill(''),reason])
   continue
  }
  assert.deepEqual(link,{id,path,roadId})
  assert(path.length>=2&&distance(path[0],path.at(-1))>=.3)
  assert(Math.abs(distance(door.anchor,path[0])-door.gap)<.00003)
  assert(gap(door.anchor,...wall)<.00003)
  const atWall=buildings.get(id)?.some(({ring})=>ring.some((a,i)=>gap(door.anchor,a,ring[(i+1)%ring.length])<.003))
  const atRoad=roads.get(roadId)?.some(({points,width})=>width>0&&points.some((b,i)=>i&&gap(path.at(-1),points[i-1],b)<.005))
  if(!atWall)offWall.push(id)
  if(!atRoad)offRoad.push(id)
  rows.push([id,kind,path.length===2?'直达':'绕行','实体'+(door.part+1)+'外墙'+(door.edge+1)+'的'+(door.t*100).toFixed(2)+'%处',
   door.anchor,door.gap,path[0],roadId,path.at(-1),meters.toFixed(3),probes,probes16,probes31,reverse,
   JSON.stringify(wall),JSON.stringify(road),width,JSON.stringify(path),''])
 }
 const evidence={...summary,regressions,missingOnMap:missing,staleGeometry:stale,offWall,offRoad}
 await writeFile(file('逐栋接路核对.csv'),'\ufeff'+rows.map(csvRow).join('\r\n')+'\r\n')
 await writeFile(file('接路对账.json'),JSON.stringify(evidence,null,1)+'\n')
 console.log('Map',missing.length,'missing',stale.length,'stale',offWall.length,'off wall',offRoad.length,'off road')
 assert.deepEqual(summary.missing,[])
 if(flags.has('--map'))assert.deepEqual({missing,stale,offWall,offRoad},{missing:[],stale:[],offWall:[],offRoad:[]})
 if(regressions){
  const all=await listDoors()
  assert.equal(all.buildings,summary.current)
  assert.equal(all.pois,135)
  assert.deepEqual(regressions,[])
 }
 if(flags.has('--publish')){
  assert.deepEqual(regressions,[])
  assert.deepEqual(offRoad,[])
  assert.deepEqual(offWall,[])
  const previous=await json(world('buildingLinks.json'))
  assert.deepEqual(previous.filter(v=>!index.has(v.id)).map(v=>v.id),[],'拒绝覆盖仍含已接通楼栋的版本')
  await writeFile(world('buildingLinks.json'),JSON.stringify(links)+'\n')
  console.log('Published',links.length)
 }
}
