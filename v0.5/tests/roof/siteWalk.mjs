import {createServer} from 'vite'
import {fileURLToPath} from 'node:url'
import {Scene} from 'three'
import {baseline,roads,json,siteFor,local,round} from './siteData.mjs'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const root=fileURLToPath(new URL('../../../',import.meta.url)).replaceAll('\\','/')
const gradient={addColorStop(){}}
globalThis.document={createElement:()=>{
 const canvas={width:256,height:256}
 const ctx=new Proxy({canvas,fillStyle:'#fff',getImageData:()=>({data:new Uint8ClampedArray(64)}),createLinearGradient:()=>gradient,createRadialGradient:()=>gradient,measureText:()=>({width:10})},{get:(t,k)=>k in t?t[k]:(()=>{})})
 return Object.assign(canvas,{getContext:()=>ctx})
}}
const vite=await createServer({root,configFile:false,appType:'custom',server:{port:5191,strictPort:true,middlewareMode:true,hmr:false,ws:false,fs:{allow:[root]}},logLevel:'error'})
try {
 const load=name=>vite.ssrLoadModule('/v0.4/'+name+'.ts')
 const {Bounds}=await load('src/geometry'),{city}=await load('src/city')
 const world=await load('expansion/world/index')
 const {regionWorld}=await load('src/views')
 const data=json('public/west.json'),area=json('public/region.json')
 const walls=new Bounds(),scene=new Scene(),town=new Scene()
 city(town,data,walls)
 const ledger=json('tests/roof/parcelLedger.json')
 const links=json('expansion/world/buildingLinks.json')
 const cityOnly=new Bounds(); cityOnly.cells=new Map([...walls.cells].map(([key,list])=>[key,list.slice()]))
 const cityWall=cityOnly.obstructed.bind(cityOnly)
 const cityRows=ledger.map(({id,kind,door,road})=>({id,kind,door,road,oldDoorBlocked:cityWall(...door,0,.65)}))
 const {clockTower,monastery}=await load('src/landmarks')
 clockTower(town,walls);monastery(town,data,walls)
 const region=regionWorld(scene,walls,area)
 for(const name of ['rideStreet','rideOld','rideNorth','rideStops','actors']){
  const mod=await load('src/'+name)
  if(name==='actors')mod.streetLife(town,data,walls)
  else if(name==='rideStops')mod.busStops(scene,walls)
  else mod[name](data,world.mergeArea(area),walls,scene)
 }
 const probes=(pts,step)=>{
  const rows=[];let start=0
  for(let i=1;i<pts.length;i++){
   const [x,z]=pts[i-1],[u,v]=pts[i],d=Math.hypot(u-x,v-z),n=Math.ceil(d/step)
   for(let j=i===1?0:1;j<=n;j++){
    const t=j/n,a=x+(u-x)*t,b=z+(v-z)*t
    const floor=region.floor(a,b),wall=walls.obstructed(a,b,0,.65)
    rows.push({m:+(start+d*t).toFixed(3),x:a,z:b,floor,wall,ok:floor!==null&&!wall})
   }
   start+=d
  }
  return rows
 }
 const siteHits=json('验收/通行返工/基线/修后-专属点位.json').map(({id,name,door})=>({id,name,door,y:region.floor(...door),blocked:walls.obstructed(...door,0,.65)}))
 const doors=siteHits.filter(b=>b.y===null||b.blocked)
 console.log('doors',siteHits.length,doors)
 const report=[]
 for(const s of baseline){
  const c=world.corridors.find(c=>c.id===s.id),r=roads.find(c=>c.id===s.id)
  const old=probes(r.points,1),current=probes(c.points,1),walk=probes(c.points,.2)
  const rows=s.runs.flatMap(run=>{
   const hit=old.filter(q=>q.m>=run.from&&q.m<=run.to)
   assert.equal(hit.length,run.n)
   return hit.map(q=>({...q,causes:run.causes}))
  })
  const cases=walk.filter((q,i)=>!q.ok||(i>0&&Math.abs(q.floor-walk[i-1].floor)>.4))
  console.log(s.id.slice(-6),'old/fail',rows.length,rows.filter(q=>!q.ok).length,'new',current.length,'fail',current.filter(q=>!q.ok).length,'fine',walk.length,cases.length,cases.slice(0,1).map(q=>[q,local(siteFor(s),[q.x,q.z]).map(round)]))
  report.push({id:s.id,original:rows,detour:c.detourReason,coarse:current.length,failed:current.filter(q=>!q.ok),fine:walk.length,cases})
 }
 const tree=walls.around(-170.75,-2346.4).filter(b=>b.x===-170.75)
 console.log('verge',tree)
 for(const r of cityRows){
  const link=links.find(l=>l.id===r.id)
  const path=link?.path??[r.door,r.road]
  const direct=probes([r.door,r.road],.2)
  r.direct=direct.length
  r.originalCityHits=direct.filter(q=>cityWall(q.x,q.z,0,.65)).length
  r.originalSceneHits=direct.filter(q=>!q.ok).length
  const samples=probes(path,.2)
  r.path=path;r.roadId=link?.roadId
  r.mapped=!!link
  r.samples=samples.length
  r.cityFaults=samples.filter(q=>cityWall(q.x,q.z,0,.65)).length
  r.sceneFaults=samples.filter(q=>!q.ok).length
 }
 console.log('baseline doors to original nearest road',cityRows.reduce((n,r)=>n+r.direct,0),cityRows.filter(r=>r.originalCityHits).length,cityRows.filter(r=>r.originalSceneHits).length)
 const mapped=cityRows.filter(r=>r.mapped)
 console.log('148 requested old entries obstructed by city:',cityRows.filter(r=>r.oldDoorBlocked).length,'links',mapped.length,'city blocked',mapped.filter(r=>r.cityFaults).length,'whole scene blocked',mapped.filter(r=>r.sceneFaults).length,'non-linked city blocked',cityRows.filter(r=>!r.mapped&&r.cityFaults).length)
 writeFileSync(new URL('oldCityDoors.json',import.meta.url),JSON.stringify(cityRows,null,2))
 const diagnostics={report,siteHits,tree}
 writeFileSync(new URL('siteWalk.json',import.meta.url),JSON.stringify(diagnostics,null,2))
 assert.equal(doors.length,0)
 assert.equal(report.flatMap(r=>r.cases).length,0)
 assert.equal(report.flatMap(r=>r.failed).length,0)
 assert.equal(tree.length,1)
} finally {await vite.close()}

