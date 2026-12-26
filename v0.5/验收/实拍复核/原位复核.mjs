import {read,save,table,browser,label,opt} from './浏览器.mjs'
import {createHash} from 'node:crypto'
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex')
await browser('原位复核',21597,async({p,rep,check,snap})=>{
 const result=JSON.parse(await p.evaluate(()=>{
   const q=window.quanzhou,m=window.quanzhouMap,g=q.sceneGeometry
   const ids={},changed=[]
   for(const t of g.buildings)(ids[t.id]??=[]).push(t.ring)
   for(const [id,r] of Object.entries(ids)){
    const shown=m.building(id)?.rings
    if(JSON.stringify(shown)!==JSON.stringify(r))changed.push(id)
   }
   return JSON.stringify({ids,changed,roads:g.roads,links:q.buildingLinks,streets:q.streetIds.map(id=>{const t=q.getStreet(id);return [id,t.points,t.entry]}),transport:m.transport().connections})
 }))
 const hashes=Object.fromEntries(['roads','links','streets','transport'].filter(t=>result[t]).map(k=>[k,hash(result[k])]))
 check(result.changed.length===0,'地图与楼体不同 '+result.changed.length)
 rep.info={buildings:Object.keys(result.ids).length,parts:Object.values(result.ids).reduce((s,t)=>s+t.length,0),roads:result.roads.length,links:result.links.length,streets:result.streets.length,mismatch:result.changed.slice(0,5)}
 await save('全量轮廓',{hashes,ids:result.ids})
 if(opt('baseline'))return
 const old=await read('首测/全量轮廓.json'),e=await read(label+'/证据核对.json')
 const independent=new Set(e.buildings.filter(t=>t.buildingId.startsWith('base-lot:')).map(t=>t.buildingId))
 const diff=[...new Set([...Object.keys(result.ids),...Object.keys(old.ids)])].filter(id=>JSON.stringify(result.ids[id])!==JSON.stringify(old.ids[id]))
 const invalid=diff.filter(id=>!independent.has(id)||!old.ids[id]||!result.ids[id])
 rep.info.different=diff
 rep.info.unexpected=invalid
 for(const [k,v] of Object.entries(old.hashes))check(hashes[k]===v,'旧几何发生变化 '+k)
 check(!invalid.length,'非指定实拍独立地块发生变化 '+invalid.slice(0,5))
 const samples=await p.evaluate(ids=>{
   const q=window.quanzhou,m=window.quanzhouMap
   return ids.map(id=>{
    const info=m.building(id),shape=info?.rings??[],pts=shape.map(r=>r.reduce(([x,z],[u,v])=>[x+u/r.length,z+v/r.length],[0,0]))
    return {id,shape,link:!!info?.link,centers:pts.map(([x,z])=>[x,z,q.isWalkable(x,z),q.floorAt(x,z)])}
   })
 },[...independent])
 await save('独立地块比对',{diff,invalid,samples})
})
