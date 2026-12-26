// Compatibility check only. Never publish a candidate until the regional
// catalogue and the live county renderer have both accepted it.
import assert from 'node:assert/strict'
import {writeFile} from 'node:fs/promises'
import {joinRoads} from './joinRoads.mjs'
import {json,local} from './sceneSource.mjs'

export async function checkDensity(scene){
const draft=scene?scene.world.corridors:await json('tests/poi/region5/density/corridors.json')
const actual=new Map()
if(scene)for(const cell of scene.I.cells.values())for(const b of cell.streetBuildings)if(b.id.startsWith('q5-'))actual.set(b.id,b)
const {roads}=await json('expansion/world/sceneGeometry.json')
const towns=new Map(),links=[],ids=new Set(),failures=[]
let checked=0,models=0
for(const c of draft)if(c.id.startsWith('q5-'))for(const b of c.buildings){
  const {id,x,z,yaw,w,d,door,roadPoint}=b
  assert.ok(!ids.has(id),id);ids.add(id)
  if(scene&&!actual.has(id))failures.push({id,reason:'missing-model'})
  models++
  if(!id.startsWith('q5-d-'))continue
  const key=c.district+'/'+c.town
  const link={id,path:b.doorPath??b.path??[door,roadPoint],streetId:c.id,roadId:c.roadId}
  links.push(link)
  if(scene)for(let i=1;i<link.path.length;i++){
    const [x,z]=link.path[i-1],[u,v]=link.path[i],n=Math.max(1,Math.ceil(Math.hypot(u-x,v-z)/.25))
    let last
    for(let j=0;j<=n;j++){
      const a=x+(u-x)*j/n,b=z+(v-z)*j/n,h=scene.region.floor(a,b)
      checked++
      if(h===null||scene.walls.obstructed(a,b,0,.65)||last!=null&&Math.abs(h-last)>.54){
        failures.push({id,reason:'blocked',a,b,h})
        break
      }
      last=h
    }
  }
  const dx=door[0]-x,dz=door[1]-z
  const u=dx*Math.cos(yaw)-dz*Math.sin(yaw),v=dx*Math.sin(yaw)+dz*Math.cos(yaw)
  if(Math.abs(u)>w/2||Math.abs(v-d/2-1.2)>.002||b.basis!=='inferred'||b.sourceIds.length||
    !link.path.every(p=>p.length===2&&p.every(Number.isFinite)))failures.push({key,id,u,v})
  towns.set(key,(towns.get(key)??0)+1)
}
const joins=joinRoads(links,draft,roads)
const result={live:!!scene,models,rendered:actual.size,buildings:links.length,checked,towns:towns.size,failures,joins,byTown:Object.fromEntries(towns)}
console.log(scene?'Live':'Draft',links.length,'in',towns.size,'towns, invalid',failures.length,'unmatched',joins.missing.length,'samples',checked)
await writeFile(local('tests/flight/density-check.json'),JSON.stringify(result,null,1)+'\n')
assert.equal(towns.size,72)
assert.equal(joins.missing.length,0)
assert.equal(failures.length,0)
}
if(!process.argv.includes('--live'))await checkDensity()
