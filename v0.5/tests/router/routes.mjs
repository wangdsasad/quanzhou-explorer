import {withScene} from './scene.mjs'
import assert from 'node:assert/strict'

const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
await withScene(async({src,pass,doors,load,region})=>{
 const {createRoadRouter}=await load('roadRouter')
 let calls=0,t=performance.now()
 const router=createRoadRouter(src,(x,z,r)=>{calls++;return pass(x,z,r)})
 console.log('Index ms',Math.round(performance.now()-t))
 const all=process.argv.includes('--all')
 let ids=all?doors.slice(1).map((_,i)=>i+1):[1,2,3,4,5,6,7,8,9,10,13,15,18,21,35,41,44,46]
 if(process.argv.includes('--catalog')){
  const {buildPOIs}=await load('poiCatalog')
  const skipped=new Set(region.streetStats().byCorridor.flatMap(c=>c.skippedItems.map(item=>item.id)))
  const accepted=new Set(src.corridors.flatMap(c=>c.buildings.map(b=>b.id)).filter(id=>!skipped.has(id)))
  const entries=buildPOIs(src,accepted).filter(p=>all||p.kind!=='place')
  ids=entries.map(p=>doors.push([p.name,p.door])-1)
 }
 if(process.env.ONLY)ids=process.env.ONLY.split(',').map(Number)
 const verify=process.argv.includes('--verify')
 function test(a,b){
  calls=0
  const [name,from]=a,[dest,to]=b
  const t=performance.now(),result=router.route(from,to)
  const {ok,distance:d,path,reason}=result,ms=Math.round(performance.now()-t)
  const issue=[]
  if(ok){
   assert.deepEqual(path[0],from)
   assert.deepEqual(path.at(-1),to)
   let total=0,last=region.floor(...from)
   for(let i=1;i<path.length;i++){
    const [x,z]=path[i-1],[u,v]=path[i],len=distance(path[i-1],path[i])
    total+=len
    if(verify){
     const steps=Math.ceil(len/.33)
     for(let k=1;k<=steps;k++){
      const X=x+(u-x)*k/steps,Z=z+(v-z)*k/steps,y=region.floor(X,Z)
      if(!pass(X,Z)||y===null||Math.abs(y-last)>.54){
       if(issue.length<3)issue.push([X,Z,last,y])
      }
      last=y
     }
    }
   }
   assert(Math.abs(total-d)<1e-6)
  }else{assert.deepEqual(path,[]);assert.equal(d,0);assert(reason)}
  if(!process.argv.includes('--quiet')||!ok||issue.length)
   console.log(doors.indexOf(b),name,'→',dest,ok?Math.round(d)+' m':reason,ms+' ms',calls+' probes',issue.length?JSON.stringify(issue):'')
  return ok&&!issue.length
 }
 const failed=[]
 for(const i of ids)if(!test(doors[0],doors[i]))failed.push(i)
 console.log('Full paths',ids.length-failed.length,'/',ids.length,'failed indices',failed)
 if(failed.length)process.exitCode=1
 if(process.argv.includes('--pairs')){
  for(const [a,b] of [[3,5],[7,6],[6,0],[9,8],[21,35],[44,15],[13,10],[4,47]]){
   if(!test(doors[a],doors[b]))process.exitCode=1
  }
 }
 if(process.argv.includes('--progress')){
  const {along}=await load('navigation')
  const destination=doors[9][1],elapsed=[]
  let route=router.route(doors[0][1],destination)
  for(let i=0;i<20;i++){
   const point=along(route.path,13),t=performance.now()
   const next=router.route(point,destination)
   elapsed.push(performance.now()-t)
   assert(next.ok&&next.distance<route.distance)
   assert.deepEqual(next.path[0],point)
   assert.deepEqual(next.path.at(-1),destination)
   route=next
  }
  elapsed.sort((a,b)=>a-b)
  console.log('20 progress updates, median / max ms',elapsed[10].toFixed(1),elapsed[19].toFixed(1))
 }
})
