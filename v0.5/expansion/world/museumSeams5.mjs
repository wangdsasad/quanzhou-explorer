import {createServer} from 'vite'
import {readFile,writeFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import * as T from 'three'
import {coverage} from '../../tests/flight/scenePavement.mjs'
const read=async f=>JSON.parse(await readFile(new URL(f,import.meta.url),'utf8'))
const root=fileURLToPath(new URL('../../',import.meta.url))
const vite=await createServer({root,configFile:false,optimizeDeps:{noDiscovery:true,include:[]},appType:'custom',server:{port:5192,strictPort:true,middlewareMode:true,watch:null,hmr:false,ws:false}})
try{
 const gradient={addColorStop(){}}
 const context=new Proxy({createLinearGradient:()=>gradient,createRadialGradient:()=>gradient,measureText:()=>({width:10})},{get:(t,k)=>k in t?t[k]:(()=>{})})
 globalThis.document={createElement:()=>({width:256,height:256,getContext:()=>context})}
 const {quanzhouMuseum,quanzhouSurface}=await vite.ssrLoadModule('/src/quanzhouMuseum.ts')
 const {installSceneLinks}=await vite.ssrLoadModule('/src/sceneLinks.ts')
 const scene=new T.Scene(),museum=quanzhouMuseum(0)
 const [x,z,yaw]=(await read('../../public/region.json')).sites[1]
 museum.position.set(x,0,z);museum.rotation.y=yaw
 scene.add(museum);installSceneLinks(scene);scene.updateMatrixWorld(true)
 const map=coverage((await read('sceneGeometry.json')).roads)
 const rows=[]
 for(const [id,u,v] of [['fz-r2-c9e6d097d0ad96',-540.2255102040816,-2475.8879591836735],['fz-r2-d632f7368420bf',-496.3891703056768,-2515.268253275109]]){
  const p=museum.worldToLocal(new T.Vector3(u,0,v))
  const hits=new T.Raycaster(new T.Vector3(u,.45,v),new T.Vector3(0,-1,0),0,.6).intersectObjects(scene.children,true)
  const faces=hits.filter(h=>h.object.isMesh&&!h.object.material.transparent).map(h=>{
   const colors=h.object.geometry.attributes.color
   return {mesh:h.object.name,y:h.point.y,hex:colors&&new T.Color().fromBufferAttribute(colors,h.face.a).getHexString()}
  })
  rows.push({id,u,v,local:[p.x,p.z],floor:quanzhouSurface(p.x,p.z),map:map.hit(u,v)??null,faces})
 }
 console.log(JSON.stringify(rows,null,1))
 await writeFile(new URL('museumSeams5.json',import.meta.url),JSON.stringify(rows)+'\n')
}finally{await vite.close()}
