import {readFile,writeFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {createServer} from 'vite'
import * as T from 'three'
import assert from 'node:assert/strict'
const root=fileURLToPath(new URL('../../../',import.meta.url))
const json=async file=>JSON.parse(await readFile(new URL('../region5/'+file+'.json',import.meta.url),'utf8'))
const vite=await createServer({root,configFile:false,optimizeDeps:{noDiscovery:true,include:[]},appType:'custom',server:{port:5192,strictPort:true,watch:null,middlewareMode:true,hmr:false,ws:false},logLevel:'error'})
try{
 const {frontage,districtFacade}=await vite.ssrLoadModule('/v0.5/expansion/world/frontage5.ts')
 const {Pen}=await vite.ssrLoadModule('/v0.5/src/geometry.ts')
 const fp=new Map((await json('footprints')).map(f=>[f.buildingId,f]))
 const rows=(await json('corridors')).flatMap(c=>c.buildings)
 const summary={buildings:rows.length,mapped:0,projected:0,meshes:0,rays:0,maxGapError:0,maxLateralError:0,minHit:Infinity,maxHit:0}
 const failures=[],mappedDoors=[]
 for(const [i,b] of rows.entries()){
  const exact=fp.get(b.id)
  const {main}=frontage(b,exact)
  const {width,center,gap,x,z,yaw}=main,c=Math.cos(yaw),s=Math.sin(yaw)
  const wall=[x+c*center,z-s*center],dx=b.door[0]-wall[0],dz=b.door[1]-wall[1]
  const error=Math.abs(gap-1.2),offset=Math.abs(dx*c-dz*s)
  summary.maxGapError=Math.max(summary.maxGapError,error)
  summary.maxLateralError=Math.max(summary.maxLateralError,offset)
  if(offset>.001||error>.001||width/2-Math.abs(center)<.5)failures.push({id:b.id,offset,error,width,center})
  else summary.projected++
  if(exact){
   summary.mapped++
   mappedDoors.push({id:b.id,door:b.door,wall,heading:Math.atan2(-s,-c)})
  }
  if(!exact&&!process.argv.includes('--full')&&i%137!==0)continue
  const pen=new Pen()
  districtFacade(pen,b,0,exact,Number.parseInt(b.wall.slice(1),16),Number.parseInt(b.roof.slice(1),16))
  const obj=pen.finish()
  obj.updateMatrixWorld(true)
  summary.meshes++
  for(const axis of [-.23,0,.23]){
   const from=new T.Vector3(b.door[0]+axis*c,1.44,b.door[1]-axis*s)
   const hit=new T.Raycaster(from,new T.Vector3(-s,0,-c),0,1.7).intersectObjects(obj.children,true)[0]
   summary.rays++
   if(!hit||hit.distance<.9||hit.distance>1.46)failures.push({id:b.id,axis,hit:hit?.distance})
   if(hit){summary.minHit=Math.min(summary.minHit,hit.distance);summary.maxHit=Math.max(summary.maxHit,hit.distance)}
  }
  for(const child of obj.children)child.geometry.dispose()
 }
 console.log(summary,'failures',failures.length,failures.slice(0,4))
 await writeFile(new URL('doors5.json',import.meta.url),JSON.stringify({summary,failures,mappedDoors})+'\n')
 assert.equal(failures.length,0)
 assert.equal(summary.mapped,fp.size)
}finally{await vite.close()}
