import {createServer} from 'vite'
import {fileURLToPath} from 'node:url'
import {json,local} from './sceneSource.mjs'
import {unpainted,oldSurfaces} from './scenePavement.mjs'
const root=fileURLToPath(local('../'))
const server=await createServer({root,configFile:false,server:{middlewareMode:true,watch:null,hmr:false,ws:false,port:5197,strictPort:true}})
try{
  const {corridors}=await server.ssrLoadModule('/v0.4/expansion/world/streets.ts')
  const {roads}=await json('expansion/world/sceneGeometry.json'),old=oldSurfaces(await json('public/west.json'))
  const missing=unpainted(corridors,roads)
  console.log('Checked',corridors.length,'gaps',missing.length)
  for(const {id,gaps} of missing.slice(0,25))console.log(id,gaps.length,gaps[0],'old paving',old.has(...gaps[0].p))
}finally{await server.close()}
