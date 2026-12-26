import {createServer} from 'vite'
import {fileURLToPath} from 'node:url'
import {writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import * as T from 'three'
import {local,json,fingerprints} from './sceneSource.mjs'
import {coverage} from './scenePavement.mjs'

const id='network:rw11-666',original='q5-c-db571c290dd916d2'
const before=await json('tests/flight/slope666-before.json')
const route=(await json('src/roadRouterLinks.json')).find(r=>r.id===id)
const lower=(await json('expansion/region5/corridors.json')).find(r=>r.id===original)
const {roads}=await json('expansion/world/sceneGeometry.json')
const {traffic}= (await json('tests/rework/11/stations.json')).find(r=>r.id===id)
const grade=roads.find(r=>r.id===id&&r.heights)
const rows=await json('tests/flight/routerCoverage.json')
const footprint=coverage(roads.filter(r=>r.id===id||r.points.some(([x,z])=>Math.hypot(x-21415,z+12395)<700)))
const output={id,original,previous:before.row.deck,oldEntry:lower.entry,traffic,
  profile:grade,lower:[],upper:[],oldRoute:rows.rows.find(r=>r.id===id)}
const stamp=await json('tests/flight/export-sha256.json')
output.hashes=await fingerprints([...Object.keys(stamp.artifacts),'expansion/world/layers5.json'])
for(const [name,digest] of Object.entries(output.hashes))assert.equal(digest,stamp.artifacts[name]??stamp.inputs[name],name)
assert.equal(before.hashes['src/sceneLinks5.json'],output.hashes['src/sceneLinks5.json'])
assert.deepEqual(route.points,before.row.points)
assert.deepEqual([grade.start,grade.end,grade.ramp,grade.rise],[3.2,80.4,19,5.8])
assert.ok(traffic.every(([a,b])=>a>=grade.start+grade.ramp&&b<=grade.end-grade.ramp))
assert.equal(rows.summary.gaps,0)
const root=fileURLToPath(local(''))
const server=await createServer({root,cacheDir:fileURLToPath(local('tests/flight/.vite/slope')),
  configFile:false,logLevel:'error',optimizeDeps:{noDiscovery:true,include:[]},
  server:{middlewareMode:true,watch:null,hmr:false,ws:false,port:5197,strictPort:true}})
try{
  const {createPassage}=await server.ssrLoadModule('/src/sceneLinksLayers.ts')
  const {layers5,layerFloor}=await server.ssrLoadModule('/expansion/world/layers5.ts')
  const layer=layers5.find(r=>r.id===id),mesh=createPassage(layer)
  mesh.updateMatrixWorld(true)
  const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0),0,9)
  assert.deepEqual(grade.points,layer.deck);assert.deepEqual(grade.heights,layer.heights)
  assert.equal(grade.width,layer.width)
  for(const reverse of [false,true])for(const step of [.01,.2,.31,.4]){
    for(const type of ['lower','upper']){
      const points=type==='lower'?lower.points:route.points
      const path=reverse?[...points].reverse():points
      const result={step,reverse,samples:0,highest:0,maxStep:0,deckRays:0,covered:0}
      let y=0
      for(let i=1;i<path.length;i++){
        const [x,z]=path[i-1],[u,v]=path[i],n=Math.ceil(Math.hypot(u-x,v-z)/step)
        for(let j=i===1?0:1;j<=n;j++){
          const a=x+(u-x)*j/n,b=z+(v-z)*j/n
          const h=layerFloor(a,b,y)??0
          result.samples++
          result.maxStep=Math.max(result.maxStep,Math.abs(y-h))
          result.highest=Math.max(result.highest,h)
          y=h
          if(footprint.hit(a,b))result.covered++
          if(step!==.01)continue
          ray.ray.origin.set(a,8,b)
          const hits=ray.intersectObject(mesh,true)
          if(type==='lower')assert.ok(!hits.length,'Original route touches mesh '+[a,b])
          if(type==='upper'&&h>0){
            assert.ok(hits.some(t=>Math.abs(t.point.y-h)<.0001),'Ramp mismatch '+[a,b,h])
            result.deckRays++
          }
        }
      }
      assert.equal(result.highest,type==='lower'?0:5.8)
      assert.ok(result.maxStep<=.54)
      assert.equal(result.samples,result.covered,type+' continuity')
      output[type].push(result)
    }
  }
  await writeFile(local('tests/flight/slope666.json'),JSON.stringify(output,null,1)+'\n')
  console.log(output.lower[0],output.upper[0],'max step',Math.max(...output.upper.map(r=>r.maxStep)))
}finally{await server.close()}
