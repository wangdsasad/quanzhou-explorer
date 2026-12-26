import {createServer} from 'vite'
import {readFile,writeFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import {Scene} from 'three'
const root=fileURLToPath(new URL('../../../',import.meta.url)).replaceAll('\\','/')
const raw=JSON.parse(await readFile(new URL('../../public/west.json',import.meta.url)))
const data=structuredClone(raw),gradient={addColorStop(){}}
globalThis.document={createElement:()=>{
 const canvas={width:256,height:256}
 const ctx=new Proxy({canvas,fillStyle:'#fff',getImageData:()=>({data:new Uint8ClampedArray(64)}),createLinearGradient:()=>gradient,createRadialGradient:()=>gradient,measureText:()=>({width:10})},{get:(t,k)=>k in t?t[k]:(()=>{})})
 return Object.assign(canvas,{getContext:()=>ctx})
}}
const vite=await createServer({root,configFile:false,appType:'custom',server:{port:5191,strictPort:true,middlewareMode:true,hmr:false,ws:false,fs:{allow:[root]}},logLevel:'error'})
try{
 const load=name=>vite.ssrLoadModule('/v0.4/'+name+'.ts')
 const {Bounds}=await load('src/geometry'),{city}=await load('src/city')
 const {corridors}=await load('expansion/world/streets')
 const {fitOldCity}=await load('src/oldCityFit')
 const walls=new Bounds(),scene=new Scene()
 const start=performance.now(),result=fitOldCity(data)
 console.log('fit ms',performance.now()-start,result.changes.length,'consumed',result.changes.filter(c=>!c.to).length,'links',result.extensions.map(s=>s.name))
 city(scene,data,walls)
 const {streetLife}=await load('src/actors')
 streetLife(scene,data,walls)
 const parked=scene.children.at(-1).children.map(o=>[o.position.x,o.position.z,o.rotation.y])
 console.log('parked',parked)
 assert.equal(parked.length,9)
 assert.ok(parked.some(([x,z])=>x===-12.65&&z===7.55))
 for(const [x,z] of parked)assert.ok(walls.obstructed(x,z,0,.1))
 const fronts=d=>d.houses.filter(h=>h[5]>=100)
 assert.deepEqual(fronts(data),fronts(raw))
 assert.deepEqual(data.houses.filter(([x,z])=>Math.hypot(x,z)<40),raw.houses.filter(([x,z])=>Math.hypot(x,z)<40))
 assert.equal(data.seedIds.length,data.houses.length)
 const locations=JSON.parse(await readFile(new URL('../../src/oldCityParcels.json',import.meta.url)))
 const moved=new Map(locations.map(([seed,x,z,u,v])=>[seed,{x,z,u,v}]))
 const {oldFront}=await load('src/rideOld')
 const missing=[]
 for(const [seed,{x,z,u,v}] of moved){
  const i=data.seedIds.indexOf(seed),h=data.houses[i]
  const before=result.changes.find(r=>r.seed===seed)?.to??raw.houses[raw.seedIds.indexOf(seed)]
  assert.deepEqual(h.slice(2),before.slice(2))
  assert.ok(Math.hypot(before[0]-x,before[1]-z)<.001)
  if(h[0]!==u||h[1]!==v||!walls.obstructed(u,v,0,.1))missing.push([seed,u,v,h,oldFront(u,v,h[2],h[3])])
 }
 console.log('old-town re-siting',locations.length,'missing',missing.length,JSON.stringify(missing.slice(0,12)))
 for(const {from,to,seed} of result.changes){
  if(!to)continue
  const [x,z,w,d,a]=from,[u,v,s,t,b]=to
  assert.equal(a,b)
  assert.ok(Math.abs((u-x)*Math.cos(a)+(v-z)*Math.sin(a))+s/2<=w/2+1e-6)
  assert.ok(Math.abs((v-z)*Math.cos(a)-(u-x)*Math.sin(a))+t/2<=d/2+1e-6)
  assert.ok(walls.obstructed(moved.get(seed)?.u??u,moved.get(seed)?.v??v,0,.1))
 }
 for(let i=0;i<data.houses.length;i++)if(data.houses[i][5]<100)assert.ok(raw.seedIds.includes(data.seedIds[i]))
 const samples=[]
 for(const {id,name,points} of corridors){
  let n=0,blocked=0,first
  for(let i=1;i<points.length;i++){
   const [x,z]=points[i-1],[u,v]=points[i]
   if(Math.min(x,u)>310||Math.max(x,u)<-960||Math.max(z,v)<-660||Math.min(z,v)>600)continue
   const steps=Math.ceil(Math.hypot(u-x,v-z))
   for(let j=i===1?0:1;j<=steps;j++){
    const a=x+(u-x)*j/steps,b=z+(v-z)*j/steps
    n++
    if(walls.obstructed(a,b,0,.65)){
     blocked++
     first??={a,b,owners:walls.around(a,b).filter(o=>Math.abs((a-o.x)*o.c+(b-o.z)*o.s)<o.u+.65&&Math.abs((b-o.z)*o.c-(a-o.x)*o.s)<o.v+.65)}
    }
   }
  }
  if(n)samples.push({id,name,n,blocked,first})
 }
 const summary={samples:samples.reduce((n,s)=>n+s.n,0),blocked:samples.reduce((n,s)=>n+s.blocked,0),streets:samples.length,
  frontages:fronts(data).length,original:raw.houses.length,adjusted:result.changes.filter(c=>c.to).length,consumed:raw.houses.length-data.houses.length,remaining:data.houses.length}
 console.log(summary,JSON.stringify(samples.filter(x=>x.blocked)).slice(0,2200))
 await writeFile(new URL('./oldCity.json',import.meta.url),JSON.stringify({summary,samples,parked,changes:result.changes,extensions:result.extensions},null,1))
 assert.equal(summary.blocked,0)
 assert.deepEqual(missing,[])
}finally{await vite.close()}

