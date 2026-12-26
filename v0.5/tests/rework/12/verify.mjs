import {withRework} from '../14/shared.mjs'
import {readFile,writeFile} from 'node:fs/promises'
import {Raycaster,Vector3} from 'three'
const read=async path=>JSON.parse((await readFile(new URL(path+'.json',import.meta.url),'utf8')).replace(/^\uFEFF/,''))
const save=(path,t)=>writeFile(new URL(path+'.json',import.meta.url),JSON.stringify(t,null,1)+'\n')
const links=await read('../links12')
const targets=(await read('../../../验收/主路返工/基线/remaining')).filter(t=>['最近候选穿水','渠段待核','渡槽下层待核'].includes(t.reason))
const physical=process.argv.includes('--physical')
await withRework(async({src,pass,load,region,walls,byId,walk,router})=>{
 const {layers5,layerFloor}=await load('../expansion/world/layers5')
 const {createPassage}=await load('sceneLinksLayers')
 const terrain=region.terrain.inspect
 function traverse(path,r,step){
  let metres=0,samples=0,wet=0,up=0,last
  for(let i=1;i<path.length;i++){
   const [x,z]=path[i-1],a=path[i][0]-x,b=path[i][1]-z,n=Math.hypot(a,b),k=Math.ceil(n/step)
   for(let j=i===1?0:1;j<=k;j++){
    const u=x+a*j/k,v=z+b*j/k,y=layerFloor(u,v,last)??region.floor(u,v)
    if(y===null||!pass(u,v,r)||(last!==undefined&&Math.abs(last-y)>.54))return {ok:false,at:[u,v],height:y,last,wall:walls.obstructed(u,v,0,r),wet:terrain.waterAt(u,v),metres:metres+n*j/k,samples}
    wet+=+terrain.waterAt(u,v);up=Math.max(y,up);last=y;samples++
   }
   metres+=n
  }
  return {ok:true,metres,samples,wet,up}
 }
 const bridges=[]
 for(const layer of layers5){
  const group=createPassage(layer);group.updateMatrixWorld(true)
  const ray=new Raycaster();let samples=0,miss=0,outside=0,escaped=0,wet=0,maxError=0,first
  for(let i=1;i<layer.deck.length;i++){
   const [x,z]=layer.deck[i-1],a=layer.deck[i][0]-x,b=layer.deck[i][1]-z,n=Math.hypot(a,b),k=Math.max(1,Math.ceil(n/.25))
   for(let j=0;j<k;j++){
    const t=(j+.5)/k,u=x+a*t,v=z+b*t,y=layer.heights[i-1]*(1-t)+layer.heights[i]*t,h=layerFloor(u,v)
    ray.set(new Vector3(u,y+.15,v),new Vector3(0,-1,0))
    const hits=ray.intersectObject(group,true)
    const err=Math.min(...hits.map(e=>Math.abs(e.point.y-y)))
    const error=Math.max(err,Math.abs((h??Infinity)-y))
    if(error>.04||!pass(u,v,.65)){miss++;first??={u,v,y,h,error}}
    if(terrain.waterAt(u,v))wet++
    maxError=Math.max(maxError,error);samples++
    for(const sign of [-1,1]){
     const f=(layer.width/2+.3)*sign/n,U=u-b*f,V=v+a*f
     if(!terrain.waterAt(U,V)||layerFloor(U,V)!==undefined)continue
     outside++;escaped+=+!terrain.waterBlocked(U,V)
    }
   }
  }
  bridges.push({id:layer.id,kind:layer.kind,start:layer.start,samples,miss,first,wet,maxError,outside,escaped})
 }
 const checks=links.map(l=>({id:l.id,...traverse(l.points,.65,.05),back:traverse(l.points.toReversed(),.65,.05)}))
 const original=await read('../../../expansion/world/waterCrossings')
 const oldRoads=(await read('../../../src/roadRouterLinks')).filter(r=>!r.id.startsWith('network:rw'))
 const oldLinks=(await read('../../../expansion/world/buildingLinks')).concat((await read('../../../src/sceneLinks5')).filter(r=>r.id.startsWith('q5-')))
 const prior=(rows,spacing)=>rows.map(l=>({id:l.id,...traverse(l.points??l.path,.65,spacing)}))
 const base={crossings:prior(original,.05),network:prior(oldRoads,.05),buildings:prior(oldLinks,.2)}
 const retained=Object.fromEntries(Object.entries(base).map(([n,arr])=>[n,{total:arr.length,samples:arr.reduce((s,t)=>s+t.samples,0),faults:arr.filter(t=>!t.ok)}]))
 const levels=layers5.map(row=>{
  const p=row.deck[Math.floor(row.deck.length/2)],u=row.deck.length>2?row.deck[1]:p
  const top=layerFloor(...u),ordinary=region.floor(...u),under=layerFloor(...u,0)??ordinary
  const test=traverse(row.points,.65,.1)
  return {id:row.id,start:row.start,top,ordinary,under,...test,ok:test.ok&&(row.kind!=='overpass'||under===0&&top>5.7&&test.up>5.7)}
 })
 const gate=(await read('../doors13')).map(l=>({id:l.id,...traverse(l.path,.65,.05)}))
 console.log('Local',checks.length,checks.filter(r=>!r.ok||!r.back.ok),'doors',gate,'decks',bridges.length,bridges.filter(r=>r.miss||r.escaped).slice(0,6))
 const arch=await read('../../../expansion/world/arcade13')
 const archTest=arch.lines.map(line=>{
  const [x,z]=line[1],test=y=>walls.obstructed(x,z,y,.15)
  return {x,z,ground:test(0),below:test(arch.ceiling-.1),upper:test(arch.ceiling+.1),above:test(arch.top+.1)}
 })
 await save('local',{checks,gate,bridges,retained,levels,archTest})
 console.log('Prior',JSON.stringify(retained).slice(0,580),'layers',levels.filter(r=>!r.ok).slice(0,3))
 if(physical)return
 const all=[]
 const start=[16.7,8.06]
 for(const item of targets){
  const c=byId.get(item.id)
  if(JSON.stringify(c.entry)!==JSON.stringify(item.entry))throw Error('entry moved '+item.id)
  const res=router.route(start,item.entry)
  const walked=res.ok?traverse(res.path,.31,.38):null
  all.push({id:item.id,branch:item.branch,town:item.town,entry:item.entry,route:res.ok,reason:res.reason,walked,ok:!!walked?.ok})
  if(!walked?.ok)console.log('blocked',item.branch,item.id,res.reason,walked)
  if(all.length%10===0)console.log('from clock',all.length,all.filter(t=>t.ok).length)
 }
 await save('journeys',all)
 console.log('from clock',all.length,all.filter(t=>t.ok).length)
},{port:5192,groups:process.argv.includes('--candidate')?[11,12,13,14]:[],graph:!physical,router:!physical})
