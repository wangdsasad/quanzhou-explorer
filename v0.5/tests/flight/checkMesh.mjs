import {createServer} from 'vite'
import {fileURLToPath} from 'node:url'
import {writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import * as T from 'three'
import {local,json} from './sceneSource.mjs'

// Load the production mesh builder without the map, renderer or world graph.
// This makes an all-strip ray check inexpensive during parallel data work.
const root=fileURLToPath(local(''))
const server=await createServer({root,cacheDir:fileURLToPath(local('tests/flight/.vite/mesh')),
  configFile:false,logLevel:'error',optimizeDeps:{noDiscovery:true,include:[]},
  server:{middlewareMode:true,watch:null,hmr:false,ws:false,port:5197,strictPort:true}})
try{
  const {installSceneLinks}=await server.ssrLoadModule('/src/sceneLinks.ts')
  const scene=new T.Scene()
  installSceneLinks(scene)
  scene.updateMatrixWorld(true)
  const strips=await json('src/sceneLinksData.json')
  const group=scene.getObjectByName('楼前步道与接路铺装')
  assert.equal(group.userData.stripCount,strips.length)
  const result={strips:strips.length,regional:0,triangles:0,tiles:group.children.length,meshBytes:0,misses:[]}
  const byId=new Map()
  for(const mesh of group.children){
    const g=mesh.geometry
    result.triangles+=g.index.count/3
    result.meshBytes+=g.index.array.byteLength
    for(const attribute of Object.values(g.attributes)){
      assert.equal(attribute.count,g.attributes.position.count)
      result.meshBytes+=attribute.array.byteLength
    }
    if(mesh.material.map)assert.ok(g.attributes.uv)
    for(const id of mesh.userData.linkIds){
      if(!byId.has(id))byId.set(id,[])
      byId.get(id).push(mesh)
    }
  }
  const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0),0,4)
  for(const [id,x,z,u,v,,,y] of strips){
    if(id.startsWith('q5-'))result.regional++
    ray.ray.origin.set(x+(u-x)*.471,2,z+(v-z)*.471)
    const hits=ray.intersectObjects(byId.get(id)??[],false)
    if(!hits.some(h=>Math.abs(h.point.y-y)<.002))result.misses.push({id,x,z,u,v,y})
  }
  console.log({...result,misses:result.misses.length})
  await writeFile(local('tests/flight/mesh-check.json'),JSON.stringify(result,null,1)+'\n')
  assert.equal(result.misses.length,0)
} finally {await server.close()}
