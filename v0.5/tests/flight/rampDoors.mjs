// Intersect every building approach with the complete sloping deck (including
// both rail margins), and sample the unchanged floor lookup in both directions.
import {readFile,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {stripTypeScriptTypes} from 'node:module'
import {json,local,fingerprints} from './sceneSource.mjs'
const sources=['expansion/world/layers5.ts','expansion/world/layers5.json','expansion/world/buildingLinks.json','src/sceneLinks5.json']
const layers=await json(sources[1]),links=[...await json(sources[2]),...await json(sources[3])]
const source=(await readFile(local(sources[0]),'utf8')).replace("import raw from './layers5.json?raw'",()=> 'const raw='+JSON.stringify(JSON.stringify(layers)))
const {layerFloor}=await import('data:text/javascript;base64,'+Buffer.from(stripTypeScriptTypes(source)).toString('base64'))
const rows=[],checks=[],failed=[]
let samples=0
for(const layer of layers){
  const {id,width,deck,heights}=layer,r=width/2
  for(let i=1;i<deck.length;i++){
    const [x,z]=deck[i-1],[u,v]=deck[i],n=Math.hypot(u-x,v-z),c=(u-x)/n,s=(v-z)/n
    const l=Math.min(x,u)-r,h=Math.max(x,u)+r,t=Math.min(z,v)-r,b=Math.max(z,v)+r
    rows.push({id,x,z,n,c,s,l,h,t,b,r,y:heights[i-1],rise:heights[i]-heights[i-1]})
  }
}
for(const {id,path} of links){
  const overlap=[]
  for(let i=1;i<path.length;i++){
    const [x,z]=path[i-1],[u,v]=path[i],dx=u-x,dz=v-z
    for(const row of rows){
      if(Math.max(x,u)<row.l||Math.min(x,u)>row.h||Math.max(z,v)<row.t||Math.min(z,v)>row.b)continue
      const {c,s,n,r,y,rise}=row,a=x-row.x,b=z-row.z
      let lo=0,hi=1
      function clip(offset,rate,min,max){
        if(Math.abs(rate)<1e-10)return offset>=min&&offset<=max
        const f=(min-offset)/rate,g=(max-offset)/rate
        lo=Math.max(lo,Math.min(f,g));hi=Math.min(hi,Math.max(f,g))
        return lo<=hi
      }
      const start=a*c+b*s,rate=dx*c+dz*s
      if(!clip(start,rate,0,n)||!clip(b*c-a*s,dz*c-dx*s,-r,r))continue
      const height=f=>y+rise*(start+rate*f)/n
      overlap.push({layer:row.id,i,from:height(lo),to:height(hi),metres:(hi-lo)*Math.hypot(dx,dz)})
    }
  }
  const maxStep=[]
  for(const reverse of [false,true]){
    const points=reverse?[...path].reverse():path
    let previous,delta=0
    for(let i=1;i<points.length;i++){
      const [x,z]=points[i-1],[u,v]=points[i],n=Math.ceil(Math.hypot(u-x,v-z)/.1)
      for(let j=i===1?0:1;j<=n;j++){
        const a=x+(u-x)*j/n,b=z+(v-z)*j/n,h=layerFloor(a,b,previous)??0
        if(previous!==undefined)delta=Math.max(delta,Math.abs(h-previous))
        previous=h;samples++
      }
    }
    maxStep.push(delta)
  }
  const result={id,overlap,maxStep}
  if(overlap.length||id==='q5-i-292c048ddb71c742')checks.push(result)
  if(Math.max(...maxStep)>.54)failed.push(result)
}
const summary={links:links.length,samples,overlaps:checks.filter(r=>r.overlap.length).length,failures:failed.length}
const report={summary,hashes:await fingerprints(sources),failed,checks}
const suffix=process.argv.includes('--before')?'-before':''
await writeFile(local('tests/flight/rampDoors'+suffix+'.json'),JSON.stringify(report,null,1)+'\n')
console.log(summary,checks.slice(0,8))
assert.equal(links.length,37087)
if(!suffix){
  assert.equal(failed.length,0)
  assert.equal(checks.find(r=>r.id==='q5-i-292c048ddb71c742').overlap.length,0)
}
