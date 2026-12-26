import {build} from 'esbuild'
import {readFile,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('../../../',import.meta.url))
const {outputFiles}=await build({
 stdin:{contents:"export {layerFloor,layers5} from './expansion/world/layers5'; export {createPassage} from './src/sceneLinksLayers'; export {Raycaster,Vector3} from 'three'",resolveDir:root},
 bundle:true,write:false,format:'esm',platform:'node',plugins:[{name:'read-layer-table',setup(b){
  b.onLoad({filter:/layers5\.json$/},async a=>({loader:'text',contents:await readFile(a.path,'utf8')}))
 }}]
})
const {layerFloor,layers5,createPassage,Raycaster,Vector3}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'))
const results=[]
for(const layer of layers5.filter(r=>/rw11-579$|rw11-666$|rw12-632$/.test(r.id))){
 const group=createPassage(layer);group.updateMatrixWorld(true)
 let rays=0,maxError=0
 const ray=new Raycaster()
 for(let i=1;i<layer.deck.length;i++){
  const [x,z]=layer.deck[i-1],[u,v]=layer.deck[i]
  const n=Math.ceil(Math.hypot(x-u,z-v)/.08)
  for(let j=0;j<n;j++){
   const t=(j+.5)/n,a=x+t*(u-x),b=z+t*(v-z),y=layerFloor(a,b)
   assert.equal(typeof y,'number')
   ray.set(new Vector3(a,y+.17,b),new Vector3(0,-1,0))
   const err=Math.min(...ray.intersectObject(group,true).map(h=>Math.abs(h.point.y-y)))
   maxError=Math.max(maxError,err);rays++
  }
 }
 assert.ok(maxError<.01)
 const checks=[]
 for(const line of [layer.points,layer.points.toReversed()])for(const spacing of [.01,.08,.2,.31,.4,.48]){
  let prev=0,maxJump=0,peak=0,n=0
  for(let i=1;i<line.length;i++){
   const [x,z]=line[i-1],[u,v]=line[i],steps=Math.ceil(Math.hypot(x-u,z-v)/spacing)
   for(let j=0;j<=steps;j++){
    const y=layerFloor(x+(u-x)*j/steps,z+(v-z)*j/steps,prev)??0
    maxJump=Math.max(maxJump,Math.abs(y-prev));prev=y;peak=Math.max(peak,y);n++
   }
  }
  assert.ok(maxJump<=.54&&peak===5.8&&prev===0)
  checks.push({spacing,peak,maxJump,n})
 }
 results.push({id:layer.id,rays,maxError,checks})
 console.log(layer.id,rays,maxError,Math.max(...checks.map(r=>r.maxJump)))
}
await writeFile(new URL('profileFinal.json',import.meta.url),JSON.stringify(results,null,1)+'\n')
