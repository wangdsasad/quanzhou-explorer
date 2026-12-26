import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'

export async function verifyJourneys(page){
 const original=JSON.parse(await readFile('验收/主路返工/基线/街段.json','utf8'))
 const report=await page.evaluate(original=>{
  const q=window.quanzhou,m=window.quanzhouMap,clock=[16.7,8.06]
  const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
  const check=(ok,msg)=>{if(!ok)throw Error(msg)}
  const near=(p,r)=>p&&r&&Math.hypot(p[0]-r[0],p[1]-r[1])<.01
  const moved=original.filter(([id,entry])=>!same(q.getStreet(id)?.entry,entry))
  const walks=new Map(),islands=[],doors=[],layers=[]
  function walk(path,a,b,id){
   check(near(path[0],a)&&near(path.at(-1),b),id+' endpoint mismatch')
   const key=JSON.stringify(path)
   if(!walks.has(key))walks.set(key,q.inspectPath(path,.2))
   const result=walks.get(key)
   check(result.ok,id+' '+JSON.stringify(result))
   return result.distance
  }
  for(const r of q.ferryRoutes){
   for(const id of r.streetIds){
    const destination=q.getStreet(id).entry
    const route=q.journeyBetween(clock,destination)
    check(route.ok&&route.ferries?.length===1,id+' missing transfer '+route.reason)
    const [leg]=route.ferries
    check(leg.id===r.id&&!leg.reverse&&same(leg.from,r.main)&&same(leg.to,r.island)&&same(leg.water,r.water),id+' wrong crossing')
    check(!q.routeBetween(clock,destination).ok,id+' invalid walking shortcut')
    const before=walk(route.path,clock,leg.from,id)
    const after=walk(leg.after,leg.to,destination,id)
    check(Math.abs(before+leg.distance+after-route.distance)<.01,id+' incomplete distance')
    islands.push({id,route:r.id,before,crossing:leg.distance,after,distance:route.distance})
   }
  }
  for(const id of ['base-lot:1542','base-lot:1543']){
   const link=q.getBuildingLink(id)
   check(link?.roadId==='base:571'&&same(m.building(id).link,link),id+' approach map mismatch')
   const path=link.path,door=path[0]
   const approach=walk(path,door,path.at(-1),id)
   const route=q.routeBetween(clock,door)
   check(route.ok,id+' '+route.reason)
   const distance=walk(route.path,clock,door,id)
   check(!q.probePoint(...door).blocked&&q.probePoint(...door).floor!==null,id+' clearance')
   doors.push({id,door,approach,distance})
  }
  // A prior upper ramp caught walks on an existing road at its side edge.
  const traces=[
   ['rw11-666',[21381.49,-12394.31],[21394.59,-12396.2]],
   ['rw11-579',[14389.16142857143,-4343.048571428571],[14377.85,-4425.13]],
   ['rw12-632',[23199.916666666668,-18210.93],[23264.11,-18201.42]],
   ['rw12-632',[23352.78,-18193.88],[23277.97,-18199.27]]
  ]
  const lowerChecks=traces.flatMap(([id,a,b])=>[[a,b],[b,a]].map(line=>({id,...q.inspectPath(line,.05)})))
  check(lowerChecks.every(t=>t.ok),'lower streets '+JSON.stringify(lowerChecks.filter(t=>!t.ok)))
  const lowerTarget=q.getStreet('q5-c-db571c290dd916d2').entry
  const lowerRoute=q.routeBetween(clock,lowerTarget)
  check(lowerRoute.ok,'rw11-666 '+lowerRoute.reason)
  const lowerMetres=walk(lowerRoute.path,clock,lowerTarget,'rw11-666 lower street')
  const door632=q.getBuildingLink('q5-i-292c048ddb71c742').path[0]
  const route632=q.routeBetween(clock,door632)
  check(route632.ok,'rw12-632 door '+route632.reason)
  const door632Metres=walk(route632.path,clock,door632,'rw12-632 door')
  const east=q.getRoadLink('network:q5-path-d0a1927b6e842540')
  const eastCheck=q.inspectPath(east.points,.05)
  check(eastCheck.ok,'Donghai '+JSON.stringify(eastCheck))
  for(const l of q.layers){
   const passage=q.inspectPath(l.deck,.1)
   check(passage.ok,l.id+' '+JSON.stringify(passage))
   check(q.getSceneRoads(l.id).some(r=>r.kind===l.kind&&same(r.heights,l.heights)&&same(r.points,l.deck)),l.id+' 3D geometry')
   layers.push({id:l.id,kind:l.kind,start:l.start,samples:passage.samples})
  }
  return {moved,islands,doors,eastCheck,lowerChecks,lowerMetres,door632Metres,layers,walkSamples:[...walks.values()].reduce((n,r)=>n+r.samples,0)}
 },original.map(t=>[t.id,t.entry]))
 console.log('Clock tower itineraries',report.islands,report.doors,'layers',report.layers.length,'walk samples',report.walkSamples)
 assert.deepEqual(report.moved,[])
 assert.equal(report.islands.length,5)
 assert.equal(report.doors.length,2)
 assert.equal(report.layers.length,JSON.parse(await readFile('expansion/world/layers5.json','utf8')).length)
 return report
}
