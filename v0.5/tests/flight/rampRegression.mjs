// Test the three repaired crossings at both road levels using the real layer
// lookup and the rendered mesh. Ground routing is verified by the router audit.
import {createServer} from 'vite'
import {fileURLToPath} from 'node:url'
import {writeFile} from 'node:fs/promises'
import * as T from 'three'
import assert from 'node:assert/strict'
import {json,local,fingerprints} from './sceneSource.mjs'

const sourceFiles=['src/roadRouterLinks.json','expansion/world/layers5.json','expansion/world/sceneGeometry.json','src/sceneLinksData.json','src/sceneLinks5.json']
const stamp=await fingerprints(sourceFiles)
const {inputs,artifacts}=await json('tests/flight/export-sha256.json')
for(const name of sourceFiles)assert.equal(stamp[name],inputs[name]??artifacts[name],name)
const links=await json(sourceFiles[0]),{roads}=await json(sourceFiles[2])
const risks=(await json('tests/rework/14/before-ramp.json')).filter(r=>r.issues.length)
risks.push({id:'network:rw11-666',issues:[{a:[21381.49,-12394.31],b:[21394.59,-12396.2]}]})
const seams=await json('tests/flight/routerCoverage.json'),rows=[]
const root=fileURLToPath(local(''))
const server=await createServer({root,cacheDir:fileURLToPath(local('tests/flight/.vite/ramp')),
  configFile:false,logLevel:'error',optimizeDeps:{noDiscovery:true,include:[]},
  server:{middlewareMode:true,watch:null,hmr:false,ws:false,port:5197,strictPort:true}})
try{
  const {createPassage}=await server.ssrLoadModule('/src/sceneLinksLayers.ts')
  const {layers5,layerFloor}=await server.ssrLoadModule('/expansion/world/layers5.ts')
  const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0),0,9)
  for(const {id,issues} of risks){
    const row=layers5.find(r=>r.id===id),mesh=createPassage(row)
    mesh.updateMatrixWorld(true)
    const route=links.find(r=>r.id===id),map=roads.find(r=>r.id===id&&r.heights)
    assert.deepEqual(route.points,row.points)
    assert.deepEqual(map.points,row.deck)
    assert.deepEqual(map.heights,row.heights)
    const rendered=seams.rows.find(r=>r.id===id)
    assert.equal(rendered.miss+rendered.gaps,0)
    const audit={id,rendered,start:row.start,end:row.end,ramp:row.ramp,rise:row.rise,lower:[],upper:[]}
    for(const reverse of [false,true])for(const step of [.02,.2,.31,.4]){
      for(const path of [row.points,...issues.map(t=>[t.a,t.b])]){
        const under=path!==row.points
        const points=reverse?[...path].reverse():path
        let count=0,peak=0,maxStep=0,last=0,rays=0
        for(let i=1;i<points.length;i++){
          const [x,z]=points[i-1],[u,v]=points[i],n=Math.ceil(Math.hypot(u-x,v-z)/step)
          for(let j=i===1?0:1;j<=n;j++){
            const a=x+(u-x)*j/n,b=z+(v-z)*j/n
            const h=layerFloor(a,b,last)??0
            maxStep=Math.max(maxStep,Math.abs(h-last));last=h;peak=Math.max(peak,h)
            count++
            if(step>.02)continue
            ray.ray.origin.set(a,8,b)
            const hits=ray.intersectObject(mesh,true)
            if(under)assert.equal(hits.length,0,id+' former crossing '+[a,b])
            else if(h>0)assert.ok(hits.some(t=>Math.abs(t.point.y-h)<.0001),id+' missed deck '+[a,b,h])
            if(under||h>0)rays++
          }
        }
        assert.ok(maxStep<=.54);assert.equal(peak,under?0:5.8)
        audit[under?'lower':'upper'].push({reverse,step,count,peak,maxStep,rays})
      }
    }
    rows.push(audit)
    console.log(id,'max step',Math.max(...audit.upper.map(t=>t.maxStep)),'lower peak',Math.max(...audit.lower.map(t=>t.peak)))
  }
  assert.equal(rows.length,3)
  await writeFile(local('tests/flight/rampRegression.json'),JSON.stringify({stamp,rows},null,1)+'\n')
}finally{await server.close()}
