import {writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import {json,local} from './sceneSource.mjs'

// Only use the finite width and length of a rendered rectangle. Do not
// extrapolate the street, use the nearest unrelated road, or extend a bridge.
// Index endpoints rather than duplicating the full county geometry.
export function joinRoads(links,streets,roads){
  const source=new Map(streets.map(c=>[c.id,c]))
  const cell=v=>Math.floor(v/48),key=(i,j)=>i*65536+j,grid=new Map(),rows=[]
  for(const link of links){
    const [x,z]=link.path.at(-1),k=key(cell(x),cell(z))
    const c=source.get(link.streetId)
    const restored=['base-lot:1542','base-lot:1543'].includes(link.id)
    assert.ok(restored?link.roadId==='base:571':c&&c.roadId===link.roadId,link.id)
    const row={x,z,link,expected:restored?link.roadId:c.baseIndex>=0?'base:'+c.baseIndex:null,score:Infinity}
    if(!grid.has(k))grid.set(k,[])
    grid.get(k).push(row);rows.push(row)
  }
  for(const {id,width,points,heights} of roads)for(let i=1;!heights&&i<points.length;i++){
    const [x,z]=points[i-1],[u,v]=points[i],r=width/2,n=Math.hypot(u-x,v-z)
    if(!n)continue
    const c=(u-x)/n,s=(v-z)/n
    const l=cell(Math.min(x,u)-r),h=cell(Math.max(x,u)+r),a=cell(Math.min(z,v)-r),b=cell(Math.max(z,v)+r)
    for(let j=l;j<=h;j++)for(let k=a;k<=b;k++){
      const bucket=grid.get(key(j,k))
      if(!bucket)continue
      for(const row of bucket){
        const dx=row.x-x,dz=row.z-z,along=dx*c+dz*s,across=Math.abs(dz*c-dx*s)
        if(along<0||along>n||across>r)continue
        // At overlapping junctions prefer the exact source way, otherwise
        // select the centreline nearest to the actual verified endpoint.
        const score=across+(id===row.expected?-1e6:0)
        if(score>=row.score)continue
        row.score=score;row.id=id;row.offset=across;row.half=r
      }
    }
  }
  const result={count:links.length,matched:0,expected:0,alternate:0,byLayer:{},maxOffset:0,minMargin:null,missing:[]}
  for(const row of rows){
    if(!row.id){result.missing.push({id:row.link.id,expected:row.expected,x:row.x,z:row.z});continue}
    if(!row.link.streetId)assert.equal(row.id,row.expected,row.link.id)
    row.link.sceneRoadId=row.id
    result.matched++
    if(row.id===row.expected)result.expected++
    else result.alternate++
    const layer=row.id.split(':')[0]
    result.byLayer[layer]=(result.byLayer[layer]??0)+1
    result.maxOffset=Math.max(result.maxOffset,row.offset)
    result.minMargin=Math.min(result.minMargin??Infinity,row.half-row.offset)
  }
  return result
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const links=await json('src/sceneLinks5.json')
  const report=joinRoads(links,await json('expansion/region5/corridors.json'),(await json('expansion/world/sceneGeometry.json')).roads)
  console.log({...report,missing:report.missing.slice(0,5)})
  await writeFile(local('tests/flight/road-joins.json'),JSON.stringify(report,null,1)+'\n')
  assert.equal(report.missing.length,0)
  if(process.argv.includes('--write'))await writeFile(local('src/sceneLinks5.json'),JSON.stringify(links)+'\n')
}
