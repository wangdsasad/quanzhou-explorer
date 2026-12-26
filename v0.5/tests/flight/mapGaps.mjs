import {createServer} from 'vite'
import {fileURLToPath} from 'node:url'
import {json,local} from './sceneSource.mjs'
import {coverage,oldSurfaces} from './scenePavement.mjs'
import {writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const root=fileURLToPath(local('../'))
const server=await createServer({root,configFile:false,cacheDir:fileURLToPath(local('tests/flight/.vite/map')),
  optimizeDeps:{noDiscovery:true,include:[]},server:{middlewareMode:true,watch:null,hmr:false,ws:false,port:5197,strictPort:true}})
try{
  const {corridors}=await server.ssrLoadModule('/v0.5/expansion/world/streets.ts')
  const {roads}=await json('expansion/world/sceneGeometry.json'),old=oldSurfaces(await json('public/west.json'))
  const step=process.argv.includes('--strict')?.25:1
  const map=coverage(roads),missing=[]
  let samples=0,newSamples=0
  for(const {id,points} of corridors){
    const gaps=[],added=id.startsWith('q5-')
    for(let i=1;i<points.length;i++){
      const [x,z]=points[i-1],[u,v]=points[i],dx=u-x,dz=v-z,n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/step))
      for(let j=i===1?0:1;j<=n;j++){
        const t=j/n,a=x+t*dx,b=z+t*dz
        samples++
        if(added)newSamples++
        if(!map.hit(a,b))gaps.push({p:[a,b],index:i-1,t})
      }
    }
    if(gaps.length)missing.push({id,gaps})
  }
  const summary={streets:corridors.length,step,samples,newSamples,gaps:missing.length}
  console.log(summary)
  await writeFile(local('tests/flight/map-coverage.json'),JSON.stringify({summary,missing},null,1)+'\n')
  for(const {id,gaps} of missing.slice(0,25))console.log(id,gaps.length,gaps[0],'old paving',old.has(...gaps[0].p))
  assert.equal(missing.length,0,'Review missing mapped surfaces')
}finally{await server.close()}
