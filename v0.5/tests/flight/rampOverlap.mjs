// Sweep original centre lines against the entire width of each constructed
// ramp, including the 8 cm rail strip that is outside the walkable band.
import {gunzipSync} from 'node:zlib'
import {readFile,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {json,local,fingerprints} from './sceneSource.mjs'

const live=process.argv.includes('--live')
const input='expansion/world/layers5.json'
const layers=await json(input)
const {pieces}=JSON.parse(gunzipSync(await readFile(local('tests/rework/14/current.json.gz'))))
const links=await json(live?'src/roadRouterLinks.json':'tests/rework/links12.json')
const roads=live?(await json('expansion/world/sceneGeometry.json')).roads.filter(r=>r.heights):null
const rows=[]
for(const {id,kind,width,points,deck,heights,start,end} of layers){
  const result={id,kind,start,end,profile:deck,near:0,hits:[]}
  if(live){
    assert.deepEqual(links.find(r=>r.id===id).points,points)
    const profile=roads.find(r=>r.id===id&&r.start===start&&r.end===end)
    assert.deepEqual(profile.points,deck);assert.deepEqual(profile.heights,heights)
    assert.equal(profile.width,width)
  }
  rows.push(result)
  const x=deck.map(p=>p[0]),z=deck.map(p=>p[1]),r=width/2
  const l=Math.min(...x)-r,right=Math.max(...x)+r,top=Math.min(...z)-r,bottom=Math.max(...z)+r
  for(const [,a,b] of pieces){
    if(Math.max(a[0],b[0])<l||Math.min(a[0],b[0])>right||Math.max(a[1],b[1])<top||Math.min(a[1],b[1])>bottom)continue
    result.near++
    for(let i=1;i<deck.length;i++){
      const y=heights[i-1],rise=heights[i]-y
      if(!rise)continue
      const [p,q]=deck[i-1],[u,v]=deck[i],n=Math.hypot(u-p,v-q),c=(u-p)/n,s=(v-q)/n
      const x=a[0]-p,z=a[1]-q,dx=b[0]-a[0],dz=b[1]-a[1]
      let lo=0,hi=1
      function cut(offset,rate,min,max){
        if(Math.abs(rate)<1e-10)return offset>=min&&offset<=max
        const f=(min-offset)/rate,g=(max-offset)/rate
        lo=Math.max(lo,Math.min(f,g));hi=Math.min(hi,Math.max(f,g))
        return lo<=hi
      }
      const d=x*c+z*s,rate=dx*c+dz*s
      if(!cut(d,rate,0,n)||!cut(z*c-x*s,dz*c-dx*s,-r,r))continue
      const h=t=>y+(d+t*rate)*rise/n
      if((hi-lo)*Math.hypot(dx,dz)<.000001)continue
      result.hits.push({a,b,i,from:h(lo),to:h(hi),metres:(hi-lo)*Math.hypot(dx,dz)})
    }
  }
}
const targets=rows.filter(r=>['network:rw11-579','network:rw11-666','network:rw12-632'].includes(r.id))
const summary={layers:rows.length,withOverlap:rows.filter(r=>r.hits.length).length,risks:targets.flatMap(r=>r.hits).length}
const hashes=await fingerprints([input,...live?['src/roadRouterLinks.json','expansion/world/sceneGeometry.json']:[]])
await writeFile(local('tests/flight/rampOverlap'+(live?'':'-pre')+'.json'),JSON.stringify({summary,hashes,rows},null,1)+'\n')
console.log(summary,rows.filter(r=>r.hits.length).map(r=>[r.id,r.hits.length]))
assert.equal(targets.length,3)
assert.equal(summary.risks,0)
